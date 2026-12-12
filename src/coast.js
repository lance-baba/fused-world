
// ===== neuralspec-ocean source/demo.js — verbatim extracts (see build.mjs) =====

function buildCoastGeometry(segs) {
  const geo = new THREE.PlaneGeometry(350, 350, segs, segs);
  geo.rotateX(-Math.PI / 2);
  // Concentrate z-resolution around the surf & swash zone (z in -45..+38) while keeping ±175m boundary exact!
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getZ(i) / 175;
    const s = u - 0.21 * Math.sin(Math.PI * u);
    pos.setZ(i, Math.max(-175, Math.min(175, s * 175)));
  }
  pos.needsUpdate = true;
  // Checkerboard alternating diagonal triangulation eliminates '/' directional mesh normal & specular diamond bias!
  if (geo.index) {
    const idx = geo.index.array;
    const cols = segs + 1;
    let ptr = 0;
    for (let iz = 0; iz < segs; iz++) {
      for (let ix = 0; ix < segs; ix++) {
        const a = iz * cols + ix;
        const b = (iz + 1) * cols + ix;
        const c = (iz + 1) * cols + (ix + 1);
        const d = iz * cols + (ix + 1);
        if ((ix + iz) & 1) {
          idx[ptr++] = a; idx[ptr++] = b; idx[ptr++] = c;
          idx[ptr++] = a; idx[ptr++] = c; idx[ptr++] = d;
        } else {
          idx[ptr++] = a; idx[ptr++] = b; idx[ptr++] = d;
          idx[ptr++] = b; idx[ptr++] = c; idx[ptr++] = d;
        }
      }
    }
    geo.index.needsUpdate = true;
  }
  return geo;
}


function uploadLongPrevious() {
  long.syncPrevious();
  longPrevious = long.previousTexture;
  ocean.uniforms.longPrevious.value = longPrevious;
  ocean.uniforms.longWave.value = long.texture;
}

function sampleLong(x, z, channel = 0) {
  const mix = ocean.uniforms.longMix.value;
  const prevBuf = long.previousPixels;
  if (mix <= 0) return long.sampleHeight(x, z, channel, prevBuf);
  if (mix >= 1) return long.sampleHeight(x, z, channel);
  return long.sampleHeight(x, z, channel, prevBuf) * (1 - mix) + long.sampleHeight(x, z, channel) * mix;
}

function syncBound() {
  const bound = long.spectralGradientBound + short.spectralGradientBound;
  const limit = 0.80 / Math.max(1e-8, ocean.uniforms.amplitude.value * bound);
  ocean.uniforms.chop.value = Math.min(requestedChop, limit);
  const used = ocean.uniforms.amplitude.value * ocean.uniforms.chop.value * bound;
  ocean.uniforms.midScale.value = Math.min(1, Math.max(0, (0.85 - used) / Math.max(0.00001, ocean.uniforms.amplitude.value * 0.375)));
}

const surfMidOut3 = new Float32Array(3);
function smoothStep01(a, b, v) {
  const q = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return q * q * (3 - 2 * q);
}

function surfaceHeightAtWorld(x, z) {
  let qx = x, qz = z;
  const A = ocean.uniforms.amplitude.value, C = ocean.uniforms.chop.value, ms = A * ocean.uniforms.midScale.value;
  const bSample = bathymetry.sample(x, z);
  const d0 = Math.max(0, -bSample.bed);
  const chopAtten = ocean.uniforms.beachMode.value > 0.5 ? smoothStep01(0.04, 0.68, d0) : 1.0;
  const offshoreAtten = ocean.uniforms.beachMode.value > 0.5 ? smoothStep01(0.02, 0.88, d0) : 1.0;

  for (let it = 0; it < 6; it++) {
    let mdx = 0, mdz = 0;
    if (ms > 0) {
      mediumWaveOut(qx, qz, phase, surfMidOut3);
      mdx = surfMidOut3[1];
      mdz = surfMidOut3[2];
    }
    qx = x - (A * C * (sampleLong(qx, qz, 1) + short.sampleHeight(qx, qz, 1)) + ms * mdx) * chopAtten;
    qz = z - (A * C * (sampleLong(qx, qz, 2) + short.sampleHeight(qx, qz, 2)) + ms * mdz) * chopAtten;
  }
  let h = A * (sampleLong(qx, qz) + short.sampleHeight(qx, qz));
  h += ocean.uniforms.crestShape.value * (Math.sqrt(h * h + 0.09) - 0.3);
  if (ms > 0) h += ms * mediumWaveOut(qx, qz, phase, surfMidOut3)[0];
  h *= offshoreAtten;

  if (ocean.uniforms.beachMode.value > 0.5) {
    h += evaluateCoastalSurfaceJS(bathymetry.sample(qx, qz), qx, qz, phase, A);
  }
  return h;
}

// Offshore whitecap foam field helpers
let foamClock = 0;
const foamPrevX = new Float32Array(64 * 64), foamPrevZ = new Float32Array(64 * 64);
let foamFlowReady = false;
const foamMid0 = new Float32Array(3);
const foamMidX = new Float32Array(3);
const foamMidZ = new Float32Array(3);
const foamSampleOut = [0, 0, 0];
let foamActiveDt = 0.1;
let foamActiveAC = 0, foamActiveA = 0, foamActiveMs = 0;

function prepareFoamStepParams(elapsed) {
  foamActiveDt = Math.max(1e-3, elapsed);
  foamActiveA = ocean.uniforms.amplitude.value;
  foamActiveAC = foamActiveA * ocean.uniforms.chop.value;
  foamActiveMs = 0;
}

// Strictly 240m-periodic offshore Jacobian whitecap source (eliminates 28m/240m non-integer wrap seams & cuts CPU cost >65%!)
function evalOffshoreFoamCell(x, z, i, j) {
  const e = 3.75;
  const AC = foamActiveAC, A = foamActiveA;
  const idx = j * 64 + i;
  const dx = AC * sampleLong(x, z, 1);
  const dz = AC * sampleLong(x, z, 2);
  const vx = foamFlowReady ? Math.max(-3, Math.min(3, (dx - foamPrevX[idx]) / foamActiveDt)) : 0;
  const vz = foamFlowReady ? Math.max(-3, Math.min(3, (dz - foamPrevZ[idx]) / foamActiveDt)) : 0;
  foamPrevX[idx] = dx;
  foamPrevZ[idx] = dz;
  const dxx = (AC * sampleLong(x + e, z, 1) - dx) / e;
  const dxz = (AC * sampleLong(x, z + e, 1) - dx) / e;
  const dzx = (AC * sampleLong(x + e, z, 2) - dz) / e;
  const dzz = (AC * sampleLong(x, z + e, 2) - dz) / e;
  const J = (1 + dxx) * (1 + dzz) - dxz * dzx;
  const h = A * sampleLong(x, z);
  let gate = Math.max(0, Math.min(1, (h - 0.16) / 0.44));
  gate = gate * gate * (3 - 2 * gate);
  foamSampleOut[0] = Math.max(0, 0.92 - J) * 4.8 * gate;
  foamSampleOut[1] = vx + 0.12;
  foamSampleOut[2] = vz;
  return foamSampleOut;
}

function updateOffshoreFoam(elapsed) {
  prepareFoamStepParams(elapsed);
  foamField.update(elapsed, evalOffshoreFoamCell, [0.65, 0.18]);
  foamFlowReady = true;
}

function createSeabedMaterialFromDemo(ocean, shoreDetail, shoreDebug, hostContactTexture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...terrainUniforms,
      bathymetryMap: ocean.uniforms.bathymetryMap,
      swashStateMap: ocean.uniforms.swashStateMap,
      coastalContactMap: { value: hostContactTexture },
      detailMap: ocean.uniforms.detailMap,
      foamMaterialMap: ocean.uniforms.foamMaterialMap,
      foamWorldDetail: ocean.uniforms.foamWorldDetail,
      foamFilamentMode: ocean.uniforms.foamFilamentMode,
      foamTransport: ocean.uniforms.foamTransport,
      foamTransportMix: ocean.uniforms.foamTransportMix,
      foamBoost: ocean.uniforms.foamBoost,
      longWave: ocean.uniforms.longWave,
      longPrevious: ocean.uniforms.longPrevious,
      shortWave: ocean.uniforms.shortWave,
      longMix: ocean.uniforms.longMix,
      amplitude: ocean.uniforms.amplitude,
      midScale: ocean.uniforms.midScale,
      time: ocean.uniforms.time,
      beachMode: ocean.uniforms.beachMode,
      sunDirection: ocean.uniforms.sunDirection,
      skyTop: ocean.uniforms.skyTop,
      skyHorizon: ocean.uniforms.skyHorizon,
      skyEnvMap: ocean.uniforms.skyEnvMap,
      skyEnvReady: ocean.uniforms.skyEnvReady,
      rockShadowMap: ocean.uniforms.rockShadowMap,
      rockShadowMatrix: ocean.uniforms.rockShadowMatrix,
      rockShadowEnabled: ocean.uniforms.rockShadowEnabled,
      uNightMix: ocean.uniforms.uNightMix,
      shoreDetail,
      shoreDebug,
      foamScaleDebug: ocean.uniforms.foamScaleDebug,
      naturalRevision: ocean.uniforms.naturalRevision,
      uWaveLinear: ocean.uniforms.uWaveLinear,
      waterDepthScale: ocean.uniforms.waterDepthScale,
      bedStyle: { value: 1 },
      caustics: { value: 1.04 },
      uCausticsQuality: { value: 1.0 },
      uIsDepthCapture: ocean.uniforms.uIsDepthCapture
    },
    vertexShader: BS_BEACH+`varying vec3 w;varying vec3 n;
uniform float bsWater;
void main(){
  w = (modelMatrix * vec4(position, 1.0)).xyz;
  n = normalize(mat3(modelMatrix) * normal);
  if(bsWater>.5){
    w.y=min(w.y,-.18*backshore(w.xz));
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }else gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: BS_BEACH+ATMO_GLSL_COMMON+VERGE_GLSL+`varying vec3 w;varying vec3 n;
uniform float fwLife,bsWater,withLand;
uniform sampler2D rootMap, detailMap, longWave, longPrevious, shortWave;
uniform float longMix, amplitude, midScale, bedStyle, caustics, uCausticsQuality, beachMode, naturalRevision, shoreDetail, shoreDebug, foamScaleDebug, uWaveLinear, waterDepthScale, uIsDepthCapture;
${shoreVisualGLSL}
${coastalBackshoreGLSL}
${mediumWaveGLSL}

float opticalHash(float q){ return fract(sin(q * 127.1 + 17.7) * 43758.5453); }
void opticalMicro(vec2 p, float t, float amp, out vec2 slope, out vec3 curvature){
  slope = vec2(0.0); curvature = vec3(0.0);
  float ampScale = clamp(amp / 0.6, 0.0, 2.4);
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    float angle = fi * 2.3999632 + 0.34 * (opticalHash(fi + 3.0) - 0.5);
    vec2 dir = vec2(cos(angle), sin(angle));
    vec2 q = vec2(-dir.y, dir.x) * (0.52 + 0.34 * opticalHash(fi + 14.0));
    vec2 r = vec2(cos(angle + 1.15), sin(angle + 1.15)) * 0.38;
    float wavelength = 0.52 + 1.18 * (fi / 8.0) + 0.12 * (opticalHash(fi + 8.0) - 0.5);
    float k = 6.2831853 / wavelength;
    float A = 0.0028 * pow(wavelength, 1.55) * (0.86 + 0.28 * opticalHash(fi + 23.0)) * ampScale;
    float seed = 6.2831853 * opticalHash(fi + 31.0);
    float psi = dot(q, p) - t * 0.21 + seed, chi = dot(r, p) + t * 0.13 + seed * 1.7;
    float ph = k * dot(dir, p) - sqrt(9.81 * k) * t + seed + 1.45 * sin(psi);
    float a = A * (0.62 + 0.38 * sin(chi));
    vec2 ga = A * 0.38 * cos(chi) * r, gp = k * dir + 1.45 * cos(psi) * q;
    vec3 ha = -A * 0.38 * sin(chi) * vec3(r.x * r.x, r.y * r.y, r.x * r.y);
    vec3 hp = -1.45 * sin(psi) * vec3(q.x * q.x, q.y * q.y, q.x * q.y);
    slope += ga * sin(ph) + a * cos(ph) * gp;
    curvature += ha * sin(ph) + cos(ph) * (vec3(2.0 * ga.x * gp.x, 2.0 * ga.y * gp.y, ga.x * gp.y + ga.y * gp.x) + a * hp) - a * sin(ph) * vec3(gp.x * gp.x, gp.y * gp.y, gp.x * gp.y);
  }
}

float waveSample(sampler2D tex, vec2 p, float len, float res){
  float outH;
  if (uWaveLinear > 0.5) {
    outH = texture2D(tex, p / len).r;
  } else {
    vec2 xy = fract(p / len) * res - 0.5, i = floor(xy), f = fract(xy);
    float a = texture2D(tex, fract((i + 0.5) / res)).r;
    float b = texture2D(tex, fract((i + vec2(1.5, 0.5)) / res)).r;
    float c = texture2D(tex, fract((i + vec2(0.5, 1.5)) / res)).r;
    float d = texture2D(tex, fract((i + 1.5) / res)).r;
    outH = mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  return outH;
}

float wave(vec2 p){
  return amplitude * (mix(waveSample(longPrevious, p, 240.0, 128.0), waveSample(longWave, p, 240.0, 128.0), longMix)
    + waveSample(shortWave, p, 28.0, 64.0) + midScale * mediumWave(p, time).x);
}

void main(){
  // During DepthCapture, dry backshore sand & cliffs (>0.90m above MSL) are never underwater-refracted; skip wet-film/shadow/hydro!
  if (uIsDepthCapture > 0.5 && beachMode > 0.5 && w.y > 0.90) {
    float broadFast = texture2D(detailMap, w.xz * 0.08).r;
    vec3 fastSand = mix(vec3(0.45, 0.375, 0.265), vec3(0.65, 0.55, 0.395), broadFast);
    vec3 skyIrrF = pbrHemisphereIrradiance(vec3(0.0, 1.0, 0.0), skyTop, skyHorizon);
    vec3 tintF = clamp(pbrSunIrradiance(normalize(sunDirection)) * 0.24 + skyIrrF * 0.36, vec3(0.002), vec3(1.16));
    float diffF = 0.42 + 0.68 * max(dot(normalize(n), normalize(sunDirection)), 0.0);
    gl_FragColor = vec4(coastalBackshore(fastSand * diffF * tintF, w), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  float broad = texture2D(detailMap, w.xz * 0.08).r;
  float sediment = texture2D(detailMap, w.xz * 0.31 + vec2(2.1, 1.3)).r;
  float domainA = texture2D(detailMap, w.xz * 0.16 + vec2(0.7, 1.2)).r;

  float across = dot(w.xz, vec2(0.94, 0.34)) + 0.38 * sin(dot(w.xz, vec2(-0.34, 0.94)) * 0.65) + 0.19 * sin(dot(w.xz, vec2(0.61, -0.79)) * 1.07) + 1.1 * (domainA - 0.5);
  across += 0.32 * sin(w.x * 0.41 + w.z * 0.16) + 0.24 * sin(w.z * 0.33 - w.x * 0.27);
  float phi = 6.2831853 * across / 0.46;
  float aa = 1.0 - smoothstep(1.0, 3.14, fwidth(phi));
  float aa2 = 1.0 - smoothstep(1.0, 3.14, 2.0 * fwidth(phi));
  float coverage = smoothstep(0.40, 0.72, sediment + 0.26 * (broad - 0.5));
  float ridge = (sin(phi) * aa + 0.18 * sin(2.0 * phi) * aa2) * coverage;

  float pixelMeters = max(length(dFdx(w.xz)), length(dFdy(w.xz)));
  float grains = pixelMeters < 0.02 ? (texture2D(detailMap, w.xz * 36.0).r - 0.5) * (1.0 - smoothstep(0.004, 0.02, pixelMeters)) : 0.0;

  vec3 baseSand = mix(vec3(0.45, 0.375, 0.265), vec3(0.65, 0.55, 0.395), broad * 0.62 + sediment * 0.38) * (1.0 + ridge * 0.09 + grains * 0.08);
  float dPhi = cos(phi) * aa * coverage * (6.2831853 / 0.46);
  vec2 rippleGrad = vec2(0.94, 0.34) * dPhi * 0.0085 * (1.0 - smoothstep(12.0, 58.0, length(cameraPosition - w)));
  vec3 bedNormal = normalize(n + vec3(-rippleGrad.x, 0.0, -rippleGrad.y));
  float bedSunShadow = pbrEvaluateSunShadow(rockShadowMap, rockShadowMatrix, rockShadowEnabled, w, vec3(0.0, 0.038, 0.0), gl_FragCoord.xy);
  vec3 bedSkyIrr = pbrHemisphereIrradiance(vec3(0.0, 1.0, 0.0), skyTop, skyHorizon);
  vec3 minBedTint = mix(vec3(0.018), vec3(0.0016), clamp(uNightMix, 0.0, 1.0));
  vec3 sunTintBed = clamp(pbrSunIrradiance(normalize(sunDirection)) * 0.24 + bedSkyIrr * 0.36, minBedTint, vec3(1.16));
  float sunDiffuse = 0.42 + 0.68 * max(dot(bedNormal, normalize(sunDirection)), 0.0) * bedSunShadow;

  bool nearShoreBelt = bsWater<.5 && beachMode > 0.5 && w.y > -1.15 && w.y < 1.25;
  float offshoreWaveH = nearShoreBelt ? wave(w.xz) * smoothstep(0.02, 0.88, max(0.0, -w.y)) : 0.0;
  float hydroX = nearShoreBelt ? evaluateCoastalHydro(w.xz, time, amplitude).x : 0.0;
  float liveColDepth = beachMode > 0.5 ? (offshoreWaveH + hydroX - w.y) : -w.y;
  float underwaterWeight = beachMode > 0.5 ? smoothstep(0.06, 0.68, max(0.0, liveColDepth)) : 1.0;
  vec3 subSandBase = beachMode > 0.5 ? pbrWetPorousAlbedo(baseSand, 0.72, 0.40) : baseSand;
  vec3 subSand = subSandBase * sunDiffuse * sunTintBed;
  vec3 c = subSand;

  // Skip evaluateBeachSand completely on deep submerged ocean floor (underwaterWeight >= 0.998) AND reuse bedSunShadow + liveColDepth!
  if(bsWater>.5){
    float shore=-w.y*25.;
    float pulse=sin(shore*.62+time*1.65+sin(w.x*.19)*2.+sin(w.z*.23)*2.);
    float wet=1.-smoothstep(.048,.21,w.y-.038*pulse+.065*(broad-.5));
    c=mix(baseSand*sunDiffuse*sunTintBed,subSand,wet);
    if(withLand>.5 && abs(w.y)<.35 && w.z>0. && w.z<38.){
      float reach=sandReach(w.xz)*(1.-smoothstep(28.,62.,distance(cameraPosition,w)));
      vec4 grit=textureLod(detailMap,w.xz*1.43,max(0.,log2(pixelMeters*220.)));
      float fine=1.-smoothstep(.009,.047,pixelMeters);
      float now=swashHeight(w.xz,shore,time);
      float prev=swashHeight(w.xz,shore,time-1.15);
      float dampHeight=max(now,prev-.009)+.014*(sediment-.5);
      float damp=1.-smoothstep(.0,.057,w.y-dampHeight);
      float gloss=1.-smoothstep(-.003,.032,w.y-now);
      vec3 wetSand=baseSand*sunDiffuse*sunTintBed*mix(vec3(1.),vec3(.49,.46,.41),.36*wet+.64*damp);
      vec3 eye=normalize(cameraPosition-w);
      float sheen=pow(1.-clamp(dot(eye,bedNormal),.0,1.),3.);
      vec3 H=normalize(eye+normalize(sunDirection));
      float specular=pow(max(.0,dot(H,bedNormal)),95.);
      wetSand*=1.+fine*(.54*(grit.r-.5)+.26*(grit.g-.5)+.32*(grit.b-.92)+.64*grains);
      wetSand*=1.-.16*damp*(1.-gloss);
      wetSand+=gloss*(.65+.43*grit.g)*(skyHorizon*(.052+.58*sheen)+sunTintBed*specular*bedSunShadow*.65);
      c=mix(c,wetSand,reach*(1.-smoothstep(.16,.25,w.y)));
    }
  }else if (beachMode > 0.5 && underwaterWeight < 0.998) {
    float sandBed = (w.z > -88.0 && w.z < 58.0 && abs(w.x) < 178.0) ? sampleBathymetry(w.xz).r : w.y;
    vec3 beachShaded = evaluateBeachSandDirect(baseSand, w, bedNormal, underwaterWeight, ridge, offshoreWaveH + hydroX - sandBed, bedSunShadow);
    c = mix(beachShaded, subSand, underwaterWeight);
  }

  // Quality-scaled Dynamic Snell Refracted Solar Caustics (off in Low, fast Hessian in Med, full 9-wave chromatic in High!)
  float optBedDepth = max(0.06, -w.y) * waterDepthScale;
  if (bsWater<.5 && uCausticsQuality > 0.5 && underwaterWeight > 0.01 && caustics > 0.01 && pixelMeters < 0.62 && optBedDepth < 8.6) {
    float depth = max(0.06, -w.y), e = 0.42;
    vec2 sunSlant = normalize(sunDirection.xz + vec2(1e-5, 0.0)) * (-depth * 0.36);
    vec2 p = w.xz + sunSlant;
    float h = wave(p);
    float xx = (wave(p + vec2(e, 0.0)) - 2.0 * h + wave(p - vec2(e, 0.0))) / (e * e);
    float zz = (wave(p + vec2(0.0, e)) - 2.0 * h + wave(p - vec2(0.0, e))) / (e * e);
    float xz = (wave(p + vec2(e, e)) - wave(p + vec2(e, -e)) - wave(p + vec2(-e, e)) + wave(p - vec2(e, e))) / (4.0 * e * e);
    if (uCausticsQuality > 1.5) {
      vec2 microSlope; vec3 microCurvature;
      opticalMicro(p, time, amplitude, microSlope, microCurvature);
      xx += microCurvature.x; zz += microCurvature.y; xz += microCurvature.z;
    }
    vec3 travelRGB = min(depth, 12.0) * vec3(1.0 - 1.0 / 1.331, 1.0 - 1.0 / 1.334, 1.0 - 1.0 / 1.339);
    vec3 detRGB = (1.0 + travelRGB * xx) * (1.0 + travelRGB * zz) - travelRGB * travelRGB * (xz * xz);
    float footprint = max(0.20, 0.68 * fwidth(detRGB.g));
    vec3 focusRGB = clamp(1.0 / max(abs(detRGB), vec3(footprint)), vec3(0.62), vec3(2.95));
    float contrast = 1.65 * exp(-optBedDepth * 0.34) / (1.0 + pow(optBedDepth / 2.4, 4.0))
                   * smoothstep(0.04, 0.24, depth) * (1.0 - smoothstep(0.15, 0.62, pixelMeters)) * bedSunShadow;
    c *= vec3(1.0) + caustics * underwaterWeight * contrast * (max(focusRGB - vec3(1.0), vec3(0.0)) - 0.40 * max(vec3(1.0) - focusRGB, vec3(0.0)));
  }

  if (beachMode > 0.5) {
    c = coastalBackshore(c, w);
    if(bsWater>.5&&w.y>.2){
      vec2 q=w.xz;
      float a=texture2D(detailMap,q*.012).r;
      float b=texture2D(detailMap,q*.053).r;
      float r=texture2D(detailMap,q*.003).r;
      float scrub=smoothstep(.3,.74,.39*a+.18*b+.43*r);
      vec3 hillside=mix(vec3(.057,.084,.018),vec3(.31,.234,.073),scrub);
      float verge=smoothstep(.26,.92,w.y+.32*(a-.5))*smoothstep(2.,13.,-backshore(q));
      vec3 lit=hillside*(.42+.88*b+.55*sediment)*sunTintBed*(.27+.73*bedSunShadow);
      c=mix(c,lit,verge);
    }
    if(fwLife>.5 && w.y>.28){
      // Meadows stop short of the existing swash zone. Match the fence opening.
      vec2 q=w.xz;
      float reach=min(min(length(q-vec2(36.,43.)),length(q-vec2(-30.,43.))),length(q-vec2(5.,34.))+7.);
      float field=(1.-smoothstep(18.,33.,reach))*smoothstep(.28,.73,w.y);
      float grain=texture2D(detailMap,q*.41).g;
      float path=abs(q.x-34.-(q.y-37.)*.32-1.3*sin((q.y-37.)*.26));
      float passage=(1.-smoothstep(.51,1.12,path+grain*.25))*smoothstep(37.,40.,q.y);
      float turf=texture2D(detailMap,q*1.7).g;
      float fleck=texture2D(detailMap,q*3.4).r;
      vec3 meadow=mix(vec3(.056,.085,.014),vec3(.245,.184,.052),smoothstep(.31,.81,broad*.76+grain*.31));
      meadow*=.51+.62*turf+.37*fleck;
      vec3 albedo=mix(meadow,vec3(.46,.34,.185)*(.65+.35*turf+.33*fleck),passage);
      c=mix(c,albedo*(.56+grain*.69)*sunTintBed*(.33+.67*bedSunShadow),field);
    }
    if(withLand>.5 && fwLife>.5 && w.y>.045 && abs(w.x)<64. && w.z>8. && w.z<72.){
      vec2 uv=(w.xz-vec2(-64.,8.))/vec2(128.,64.);
      vec2 clump=textureLod(rootMap,uv,0.).rg;
      float sod=textureLod(detailMap,w.xz*.52,0.).g;
      float litter=textureLod(detailMap,w.xz*vec2(1.62,2.7),0.).r;
      float turf=smoothstep(.05,.245,w.y+.06*(sod-.5))*smoothstep(.02,.91,clump.r+.24*(sod-.5));
      float range=1.-smoothstep(8.,29.,length(cameraPosition-w));
      vec3 straw=mix(vec3(.061,.079,.016),vec3(.26,.184,.064),smoothstep(.19,.85,sediment*.43+.57*sod));
      straw*=.68+.63*litter;
      vec3 ground=straw*sunTintBed*(.37+.63*bedSunShadow);
      c=mix(c,ground,turf*range*.94);
      c*=1.-.54*clump.g*range*turf;
    }
    float holdLand=bsWater*.73*smoothstep(.04,1.2,w.y);
    c = mix(pbrAerialPerspective(c, w, cameraPosition, sunDirection, skyTop, skyHorizon), c, max(holdLand,underwaterWeight));
    if(withLand>.5 && w.z>84. && w.y>1.){
      float joinBand=smoothstep(84.,158.,w.z)*(1.-smoothstep(170.,210.,abs(w.x)))*smoothstep(1.,3.,w.y);
      c=mix(c,verge(detailMap,w,bedSunShadow),joinBand);
    }
    if (shoreDebug > 0.5) c = shoreDebugColor(w, underwaterWeight);
  }
  if (foamScaleDebug > 0.5 && beachMode > 0.5) c = vec3(foamWorldDiagnostic(w.xz, foamScaleDebug));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
  });
}

const PBR_SUN_SHADOW_GLSL = "float pbrEvaluateSunShadow(\n  sampler2D shadowDepthTex,\n  mat4 shadowMatrix,\n  float shadowEnabled,\n  vec3 worldPos,\n  vec3 normalBiasVec,\n  vec2 fragCoord\n){\n  if (shadowEnabled < 0.5) return 1.0;\n  // Fast spatial AABB pre-reject before matrix projection & depth fetches!\n  if (abs(worldPos.x) > 195.0 || worldPos.z < -225.0 || worldPos.z > 195.0) return 1.0;\n  vec4 sc = shadowMatrix * vec4(worldPos + normalBiasVec, 1.0);\n  vec3 proj = sc.xyz / max(sc.w, 1e-4) * 0.5 + 0.5;\n  if (proj.x <= 0.003 || proj.x >= 0.997 || proj.y <= 0.003 || proj.y >= 0.997 || proj.z >= 0.999) {\n    return 1.0;\n  }\n  float edgeFade = smoothstep(0.003, 0.035, min(min(proj.x, 1.0 - proj.x), min(proj.y, 1.0 - proj.y)));\n  vec2 texSize = max(vec2(textureSize(shadowDepthTex, 0)), vec2(1.0));\n  vec2 invTex = 1.0 / texSize;\n  vec2 st = proj.xy * texSize - 0.5;\n  vec2 baseUv = (floor(st) + 0.5) * invTex;\n  vec2 f = fract(st);\n\n  // Separable quadratic B-spline weights (sum == 1.0, C^1 smooth across texel boundaries, zero stipple noise!)\n  float wx0 = 0.5 * (1.0 - f.x) * (1.0 - f.x);\n  float wx1 = 0.75 - (f.x - 0.5) * (f.x - 0.5);\n  float wx2 = 0.5 * f.x * f.x;\n  float wy0 = 0.5 * (1.0 - f.y) * (1.0 - f.y);\n  float wy1 = 0.75 - (f.y - 0.5) * (f.y - 0.5);\n  float wy2 = 0.5 * f.y * f.y;\n\n  float refZ = proj.z - 0.0022;\n  float r0 = wx0 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(-invTex.x, -invTex.y), 0.0).r)\n           + wx1 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(0.0,       -invTex.y), 0.0).r)\n           + wx2 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2( invTex.x, -invTex.y), 0.0).r);\n  float r1 = wx0 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(-invTex.x, 0.0), 0.0).r)\n           + wx1 * step(refZ, textureLod(shadowDepthTex, baseUv,                        0.0).r)\n           + wx2 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2( invTex.x, 0.0), 0.0).r);\n  float r2 = wx0 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(-invTex.x,  invTex.y), 0.0).r)\n           + wx1 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(0.0,        invTex.y), 0.0).r)\n           + wx2 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2( invTex.x,  invTex.y), 0.0).r);\n\n  float lit = wy0 * r0 + wy1 * r1 + wy2 * r2;\n  return mix(1.0, lit, edgeFade);\n}";
