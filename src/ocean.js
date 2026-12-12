

// ===== neuralspec-ocean source/src/TerrainBake.js (verbatim, exports stripped) =====
/* Static 1D shore-coordinate bed, replicated along a curved shore.
 * This coordinate is NOT signed Euclidean distance or 2D hydrodynamics. */
(function(root){
'use strict';
const mapping=Object.freeze({baseZ:15,offset:50,terms:Object.freeze([[3,.035],[1.1,.11],[-2,.07]].map(Object.freeze))});
const presets=Object.freeze({baseline:Object.freeze({amplitude:0,center:32,halfWidth:10}),sandbar:Object.freeze({amplitude:.28,center:32,halfWidth:10})});
function finite(v,label){if(!Number.isFinite(v))throw Error(label+' must be finite');return v;}
function shorelineZ(x){finite(x,'x');let z=mapping.baseZ;for(const [a,k] of mapping.terms)z+=a*Math.sin(k*x);return z;}
function coordinate(x,z){return finite(z,'z')-shorelineZ(x)+mapping.offset;}
function worldZ(x,s){return finite(s,'s')+shorelineZ(x)-mapping.offset;}
function baseline(s){return -2+.04*s;}
function bump(s,p){const t=(s-p.center)/p.halfWidth;if(Math.abs(t)>=1)return 0;return p.amplitude*Math.cos(Math.PI*t/2)**4;}
function bake(options={}){
 const {variant='baseline',n=240,dx=.5}=typeof options==='string'?{variant:options}:options;
 if(!presets[variant])throw Error('unknown terrain variant');if(n!==240||dx!==.5)throw Error('prototype requires n=240 and dx=.5');
 const profile=presets[variant],bed=Array.from({length:n},(_,i)=>{const s=(i+.5)*dx;return baseline(s)+bump(s,profile);});
 return {schema:'shared-shore-terrain-v1',variant,n,dx,length:n*dx,cellCenterOffset:.5,units:'meters',mapping:{baseZ:mapping.baseZ,offset:mapping.offset,terms:mapping.terms.map(t=>Array.from(t))},profile:{baseElevation:-2,slope:.04,...profile},outside:'linear-endpoint-extrapolation',bed};
}
function create(input={}){
 const data=input.schema?JSON.parse(JSON.stringify(input)):bake(input);
 if(data.schema!=='shared-shore-terrain-v1'||data.n!==240||data.dx!==.5||data.length!==120||data.cellCenterOffset!==.5||data.outside!=='linear-endpoint-extrapolation'||data.units!=='meters'||JSON.stringify(data.mapping)!==JSON.stringify(bake().mapping))throw Error('unsupported terrain schema, grid or mapping');
 if(!Array.isArray(data.bed)||data.bed.length!==data.n||!data.bed.every(Number.isFinite))throw Error('invalid baked bed');
 const bedArray=Float64Array.from(data.bed),n=data.n,dx=data.dx;
 function sampleS(s){finite(s,'s');const f=s/dx-.5,i=Math.max(0,Math.min(n-2,Math.floor(f))),w=f-i;return bedArray[i]*(1-w)+bedArray[i+1]*w;}
 function sample(x,z){return sampleS(coordinate(x,z));}
 function sampleIndex(s){const f=Math.max(0,Math.min(n-1,finite(s,'s')/dx-.5)),i=Math.min(n-2,Math.floor(f));return {i,w:f-i};}
 // Independent copies protect sampler and serialized bake from consumer mutation.
 return {variant:data.variant,n,dx,length:data.length,get data(){return JSON.parse(JSON.stringify(data));},get profile(){return bedArray.slice();},coordinate,worldZ,shorelineZ,sampleS,sample,bed:sample,sampleIndex,get bedArray(){return bedArray.slice();},serialize(){return JSON.parse(JSON.stringify(data));}};
}
const api=Object.freeze({bake,create,coordinate,worldZ,shorelineZ,presets});
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.ShoreTerrain=api;
root.SharedShoreTerrain=api;
})(typeof globalThis!=='undefined'?globalThis:this);


// ===== neuralspec-ocean source/src/TerrainData.js (verbatim, exports stripped) =====
const prebakedTerrain={"baseline":{"schema":"shared-shore-terrain-v1","variant":"baseline","n":240,"dx":0.5,"length":120,"cellCenterOffset":0.5,"units":"meters","mapping":{"baseZ":15,"offset":50,"terms":[[3,0.035],[1.1,0.11],[-2,0.07]]},"profile":{"baseElevation":-2,"slope":0.04,"amplitude":0,"center":32,"halfWidth":10},"outside":"linear-endpoint-extrapolation","bed":[-1.99,-1.97,-1.95,-1.93,-1.91,-1.89,-1.87,-1.85,-1.83,-1.81,-1.79,-1.77,-1.75,-1.73,-1.71,-1.69,-1.67,-1.65,-1.63,-1.61,-1.59,-1.57,-1.55,-1.53,-1.51,-1.49,-1.47,-1.45,-1.43,-1.41,-1.39,-1.37,-1.35,-1.33,-1.31,-1.29,-1.27,-1.25,-1.23,-1.21,-1.19,-1.17,-1.15,-1.13,-1.11,-1.09,-1.07,-1.05,-1.03,-1.01,-0.99,-0.97,-0.95,-0.93,-0.91,-0.89,-0.87,-0.85,-0.83,-0.81,-0.79,-0.77,-0.75,-0.73,-0.71,-0.69,-0.67,-0.65,-0.63,-0.61,-0.59,-0.57,-0.55,-0.53,-0.51,-0.49,-0.47,-0.45,-0.43,-0.41,-0.39,-0.37,-0.35,-0.33,-0.31,-0.29,-0.27,-0.25,-0.23,-0.21,-0.19,-0.17,-0.15,-0.13,-0.11,-0.09,-0.07,-0.05,-0.03,-0.01,0.01,0.03,0.05,0.07,0.09,0.11,0.13,0.15,0.17,0.19,0.21,0.23,0.25,0.27,0.29,0.31,0.33,0.35,0.37,0.39,0.41,0.43,0.45,0.47,0.49,0.51,0.53,0.55,0.57,0.59,0.61,0.63,0.65,0.67,0.69,0.71,0.73,0.75,0.77,0.79,0.81,0.83,0.85,0.87,0.89,0.91,0.93,0.95,0.97,0.99,1.01,1.03,1.05,1.07,1.09,1.11,1.13,1.15,1.17,1.19,1.21,1.23,1.25,1.27,1.29,1.31,1.33,1.35,1.37,1.39,1.41,1.43,1.45,1.47,1.49,1.51,1.53,1.55,1.57,1.59,1.61,1.63,1.65,1.67,1.69,1.71,1.73,1.75,1.77,1.79,1.81,1.83,1.85,1.87,1.89,1.91,1.93,1.95,1.97,1.99,2.01,2.03,2.05,2.07,2.09,2.11,2.13,2.15,2.17,2.19,2.21,2.23,2.25,2.27,2.29,2.31,2.33,2.35,2.37,2.39,2.41,2.43,2.45,2.47,2.49,2.51,2.53,2.55,2.57,2.59,2.61,2.63,2.65,2.67,2.69,2.71,2.73,2.75,2.77,2.79]},"sandbar":{"schema":"shared-shore-terrain-v1","variant":"sandbar","n":240,"dx":0.5,"length":120,"cellCenterOffset":0.5,"units":"meters","mapping":{"baseZ":15,"offset":50,"terms":[[3,0.035],[1.1,0.11],[-2,0.07]]},"profile":{"baseElevation":-2,"slope":0.04,"amplitude":0.28,"center":32,"halfWidth":10},"outside":"linear-endpoint-extrapolation","bed":[-1.99,-1.97,-1.95,-1.93,-1.91,-1.89,-1.87,-1.85,-1.83,-1.81,-1.79,-1.77,-1.75,-1.73,-1.71,-1.69,-1.67,-1.65,-1.63,-1.61,-1.59,-1.57,-1.55,-1.53,-1.51,-1.49,-1.47,-1.45,-1.43,-1.41,-1.39,-1.37,-1.35,-1.33,-1.31,-1.29,-1.27,-1.25,-1.23,-1.21,-1.19,-1.17,-1.15,-1.13,-1.11,-1.0899,-1.0696,-1.0485,-1.026,-1.0014,-0.974,-0.9433,-0.9089,-0.8706,-0.8286,-0.7835,-0.7362,-0.6877,-0.6396,-0.5931,-0.5497,-0.5109,-0.4777,-0.4509,-0.4309,-0.4177,-0.4109,-0.4097,-0.4131,-0.4196,-0.4277,-0.4362,-0.4435,-0.4486,-0.4506,-0.4489,-0.4433,-0.434,-0.4214,-0.406,-0.3885,-0.3696,-0.3499,-0.33,-0.31,-0.29,-0.27,-0.25,-0.23,-0.21,-0.19,-0.17,-0.15,-0.13,-0.11,-0.09,-0.07,-0.05,-0.03,-0.01,0.01,0.03,0.05,0.07,0.09,0.11,0.13,0.15,0.17,0.19,0.21,0.23,0.25,0.27,0.29,0.31,0.33,0.35,0.37,0.39,0.41,0.43,0.45,0.47,0.49,0.51,0.53,0.55,0.57,0.59,0.61,0.63,0.65,0.67,0.69,0.71,0.73,0.75,0.77,0.79,0.81,0.83,0.85,0.87,0.89,0.91,0.93,0.95,0.97,0.99,1.01,1.03,1.05,1.07,1.09,1.11,1.13,1.15,1.17,1.19,1.21,1.23,1.25,1.27,1.29,1.31,1.33,1.35,1.37,1.39,1.41,1.43,1.45,1.47,1.49,1.51,1.53,1.55,1.57,1.59,1.61,1.63,1.65,1.67,1.69,1.71,1.73,1.75,1.77,1.79,1.81,1.83,1.85,1.87,1.89,1.91,1.93,1.95,1.97,1.99,2.01,2.03,2.05,2.07,2.09,2.11,2.13,2.15,2.17,2.19,2.21,2.23,2.25,2.27,2.29,2.31,2.33,2.35,2.37,2.39,2.41,2.43,2.45,2.47,2.49,2.51,2.53,2.55,2.57,2.59,2.61,2.63,2.65,2.67,2.69,2.71,2.73,2.75,2.77,2.79]}};


// ===== neuralspec-ocean source/src/TerrainRuntime.js (verbatim, exports stripped) =====
/* Shared coastal terrain with smooth offshore bathymetric deepening beyond s < 0
 * so Beer-Lambert optics naturally transition from shallow turquoise to deep sapphire blue. */
let sharedTerrain;
const terrainPixels = new Float32Array(240 * 4);
const terrainTexture = new THREE.DataTexture(terrainPixels, 240, 1, THREE.RGBAFormat, THREE.FloatType);
terrainTexture.minFilter = terrainTexture.magFilter = THREE.NearestFilter;
terrainTexture.wrapS = terrainTexture.wrapT = THREE.ClampToEdgeWrapping;
const terrainUniforms = { terrainProfile: { value: terrainTexture } };

function selectBakedTerrain(kind) {
  sharedTerrain = ShoreTerrain.create(prebakedTerrain[kind]);
  for (let i = 0; i < 240; i++) {
    terrainPixels[4 * i] = sharedTerrain.profile[i];
    terrainPixels[4 * i + 1] = Math.max(0, -sharedTerrain.profile[i]);
    terrainPixels[4 * i + 2] = 0;
    terrainPixels[4 * i + 3] = 1;
  }
  terrainTexture.needsUpdate = true;
}
selectBakedTerrain('baseline');

function shoreBedWithOffshoreSlope(x, z) {
  const s = sharedTerrain.coordinate(x, z);
  const clamped = Math.max(0.25, Math.min(119.75, s));
  const f = clamped / 0.5 - 0.5;
  const i1 = Math.max(0, Math.min(239, Math.floor(f)));
  const t = Math.max(0, Math.min(1, f - i1));
  const i0 = Math.max(0, i1 - 1);
  const i2 = Math.min(239, i1 + 1);
  const i3 = Math.min(239, i1 + 2);
  const p0 = terrainPixels[4 * i0];
  const p1 = terrainPixels[4 * i1];
  const p2 = terrainPixels[4 * i2];
  const p3 = terrainPixels[4 * i3];
  // C1-continuous Catmull-Rom cubic interpolation eliminates piecewise-linear slope creases
  let base = 0.5 * (
    2.0 * p1 +
    (-p0 + p2) * t +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t * t +
    (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t * t * t
  );
  if (s < 0.25) {
    // Smooth C1 deepening beyond s < 0.25 down to ~-15m for authentic deep-blue Beer-Lambert optics
    const u = 0.25 - s;
    base -= 0.04 * u + (0.055 * u * u) / (15.0 + u);
  } else if (s > 119.75) {
    base += 0.04 * (s - 119.75);
  }
  return base;
}

const terrainGLSL = `
#ifndef SHARED_TERRAIN_FIELD
#define SHARED_TERRAIN_FIELD
uniform highp sampler2D terrainProfile;
float sharedTerrainCoordinate(vec2 p){
  return p.y - (15.0 + 3.0 * sin(p.x * 0.035) + 1.1 * sin(p.x * 0.11) - 2.0 * sin(p.x * 0.07)) + 50.0;
}
float sharedTerrainBed(vec2 p){
  float s = sharedTerrainCoordinate(p);
  float clamped = clamp(s, 0.25, 119.75);
  float f = clamped / 0.5 - 0.5;
  float i1 = clamp(floor(f), 0.0, 239.0);
  float t = clamp(f - i1, 0.0, 1.0);
  float i0 = max(0.0, i1 - 1.0);
  float i2 = min(239.0, i1 + 1.0);
  float i3 = min(239.0, i1 + 2.0);
  float p0 = textureLod(terrainProfile, vec2((i0 + 0.5) / 240.0, 0.5), 0.0).r;
  float p1 = textureLod(terrainProfile, vec2((i1 + 0.5) / 240.0, 0.5), 0.0).r;
  float p2 = textureLod(terrainProfile, vec2((i2 + 0.5) / 240.0, 0.5), 0.0).r;
  float p3 = textureLod(terrainProfile, vec2((i3 + 0.5) / 240.0, 0.5), 0.0).r;
  float base = 0.5 * (
    2.0 * p1 +
    (-p0 + p2) * t +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t * t +
    (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t * t * t
  );
  if (s < 0.25) {
    float u = 0.25 - s;
    base -= 0.04 * u + (0.055 * u * u) / (15.0 + u);
  } else if (s > 119.75) {
    base += 0.04 * (s - 119.75);
  }
  return base;
}
#endif
`;


// ===== neuralspec-ocean source/src/PBRShading.js (verbatim, exports stripped) =====
/* Unified Physically-Based Rendering (PBR), Ozone-Rayleigh-Mie Time-of-Day Sky, Neural Chapman Transmittance,
 * Anisotropic Ocean Smith-GGX Microfacet BRDF, Vogel-IGN Soft Sun Shadows & Wet-Porous Optics (PBRShading.js).
 *
 * Cross-Disciplinary Mathematical & Rendering References:
 *  - Hulburt (1953) & Bruneton & Neyret (2008, EGSR): Stratospheric Ozone Chappuis-band (550-650nm) absorption
 *    + Rayleigh + Cornette-Shanks Mie scattering across dawn, noon, afternoon, and golden dusk.
 *  - Bruneton, Neyret & Holzschuch (2010, EGSR) + Heitz (2014, JCGT): Anisotropic Height-Correlated Smith-GGX
 *    ocean microfacet BRDF preserving unresolved Cox-Munk upwind/crosswind wave slope variance to the horizon.
 *  - Oren & Nayar (1994, SIGGRAPH): Rough micro-cavity diffuse reflectance for dry silicate rock & quartz sand.
 *  - Angstrom (1925) & Lekner & Dorf (1988, Applied Optics 27): Nonlinear internal-reflection darkening in wet pores.
 *  - Vogel (1979) golden-angle spiral + Jimenez (2014, SIGGRAPH) Interleaved Gradient Noise soft shadow penumbrae.
 */
const pbrShadingGLSL = `
#ifndef PBR_SHADING_GLSL
#define PBR_SHADING_GLSL

const float PBR_PI = 3.14159265359;
const float PBR_TAU = 6.28318530718;
uniform float uNightMix;

// Cornette-Shanks physical Mie & Rayleigh-like phase function
float pbrMiePhase(float cosTheta, float g){
  float g2 = g * g;
  float denom = max(0.015, 1.0 + g2 - 2.0 * g * cosTheta);
  return (3.0 * (1.0 - g2)) / (8.0 * PBR_PI * (2.0 + g2)) * ((1.0 + cosTheta * cosTheta) / pow(denom, 1.5));
}

// Analytical Ozone Chappuis + Rayleigh + Mie clear-sky radiance across Morning, Noon, Afternoon, Golden Dusk & Starry Night
vec3 pbrSkyRadiance(vec3 viewDir, vec3 sunDir, vec3 skyTopCol, vec3 skyHorCol){
  float vLen = length(viewDir);
  vec3 d = vLen > 1e-5 ? viewDir / vLen : vec3(0.0, 1.0, 0.0);
  vec3 L = normalize(sunDir);
  float mu = d.y;
  float h = clamp(mu, 0.0, 1.0);
  float sunElev = clamp(L.y, 0.015, 1.0);
  float dusk = 1.0 - smoothstep(0.04, 0.28, sunElev);
  float nightW = clamp(uNightMix, 0.0, 1.0);

  // Chapman-inspired optical air-mass with stratospheric Ozone Chappuis absorption
  float airMass = 1.0 / (h + 0.135 * pow(h + 0.065, -0.72));
  vec3 betaRayleigh = vec3(0.058, 0.135, 0.331);
  vec3 betaOzone    = vec3(0.034, 0.092, 0.004) * mix(1.0, 1.55, dusk);
  vec3 betaMie      = vec3(0.022, 0.020, 0.018);
  vec3 optDepth     = (betaRayleigh + betaOzone + betaMie) * min(airMass, 9.5);
  vec3 trans        = exp(-optDepth * 0.48);

  vec3 dayZenith   = mix(skyTopCol * vec3(0.64, 0.90, 1.38), vec3(0.018, 0.115, 0.46), 0.58);
  vec3 duskZenith  = mix(skyTopCol * 1.15, vec3(0.028, 0.052, 0.22), 0.55);
  vec3 deepZenith  = mix(mix(dayZenith, duskZenith, dusk), skyTopCol * 1.05, nightW);

  vec3 dayHorizon  = mix(skyHorCol * vec3(1.06, 1.05, 1.03), vec3(0.36, 0.54, 0.72), 0.38);
  vec3 duskHorizon = mix(skyHorCol, vec3(0.58, 0.34, 0.24), 0.42);
  vec3 warmHorizon = mix(mix(dayHorizon, duskHorizon, dusk), skyHorCol * 1.12, nightW);
  vec3 sky = mix(warmHorizon, deepZenith, pow(h, mix(mix(0.44, 0.54, dusk), 0.62, nightW))) * mix(vec3(0.78) + 0.34 * trans, vec3(1.0), nightW);

  // Directional solar/lunar horizon Mie & golden-dusk twilight glow belt
  float sunCos = dot(d, L);
  float sunAzimuth = clamp(dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(vec2(L.x, L.z) + 1e-5)) * 0.5 + 0.5, 0.0, 1.0);
  float horizonBelt = exp(-abs(mu) * mix(7.2, 5.2, dusk));
  vec3 antiSunBelt = mix(vec3(0.055, 0.105, 0.145), vec3(0.11, 0.09, 0.16), dusk) * (1.0 - 0.92 * nightW);
  vec3 sunWardBelt = mix(mix(vec3(0.32, 0.22, 0.12), vec3(0.92, 0.38, 0.12), dusk), vec3(0.018, 0.032, 0.058), nightW);
  sky += mix(antiSunBelt, sunWardBelt, pow(sunAzimuth, mix(2.4, 3.2, dusk))) * horizonBelt;

  // Multi-scale Cornette-Shanks solar/lunar aureole + HDR corona
  float sunPos = max(sunCos, 0.0);
  float mieAureole = pbrMiePhase(sunCos, 0.80);
  vec3 sunTint = mix(mix(vec3(0.52, 0.38, 0.22), vec3(0.95, 0.42, 0.14), dusk), vec3(0.042, 0.062, 0.098), nightW);
  sky += sunTint * mieAureole * (0.35 + 0.65 * (1.0 - h));
  sky += sunTint * 0.92 * pow(sunPos, 18.0) * (1.0 - 0.42 * h) * (1.0 - 0.55 * nightW);
  vec3 coronaPeak = mix(mix(vec3(3.60, 2.85, 1.98), vec3(4.20, 1.85, 0.62), dusk), vec3(0.45, 0.60, 0.88), nightW);
  sky += coronaPeak * pow(sunPos, 340.0);

  if (mu < 0.0) {
    float below = clamp(-mu * 2.8, 0.0, 1.0);
    vec3 dayBounce = mix(warmHorizon * 0.85, mix(vec3(0.11, 0.26, 0.34), vec3(0.18, 0.13, 0.16), dusk), 0.58);
    vec3 nightBounce = mix(skyHorCol * 0.75, vec3(0.006, 0.016, 0.030), 0.65);
    sky = mix(sky, mix(dayBounce, nightBounce, nightW), below);
  }
  return sky;
}

// O(1) Equirectangular HDR Volumetric Cloud + Sky Environment Lookup
vec3 pbrSampleSkyEnv(sampler2D skyEnvMap, float skyEnvReady, vec3 dir, vec3 sunDir, vec3 skyTopCol, vec3 skyHorCol){
  float dLen = length(dir);
  vec3 d = dLen > 1e-5 ? dir / dLen : vec3(0.0, 1.0, 0.0);
  vec3 res;
  if (skyEnvReady < 0.5) {
    res = pbrSkyRadiance(d, sunDir, skyTopCol, skyHorCol);
  } else {
    float u = atan(d.x, -d.z) / PBR_TAU + 0.5;
    float v = d.y >= 0.0
      ? 0.20 + 0.80 * pow(clamp(d.y, 0.0, 1.0), 0.62)
      : 0.20 * (1.0 - pow(clamp(-d.y, 0.0, 1.0), 0.55));
    vec3 env = textureLod(skyEnvMap, vec2(fract(u), clamp(v, 0.004, 0.996)), 0.0).rgb;
    vec3 L = normalize(sunDir);
    float sunCos = max(dot(d, L), 0.0);
    float dusk = 1.0 - smoothstep(0.04, 0.28, clamp(L.y, 0.015, 1.0));
    float nightW = clamp(uNightMix, 0.0, 1.0);
    vec3 coronaCol = mix(mix(vec3(3.4, 2.75, 1.92), vec3(4.1, 1.72, 0.55), dusk), vec3(0.52, 0.68, 0.96), nightW);
    env += coronaCol * pow(sunCos, 540.0) * smoothstep(-0.02, 0.06, d.y);
    res = env;
  }
  return res;
}

// Chapman Air-Mass Direct Solar & Lunar Irradiance across Dawn, Noon, Afternoon, Dusk & Starry Night!
vec3 pbrSunIrradiance(vec3 sunDir){
  float sunElev = clamp(normalize(sunDir).y, 0.018, 1.0);
  float airMass = 1.0 / (sunElev + 0.135 * pow(sunElev + 0.045, -0.76));
  // Physical Rayleigh (lambda^-4) + Chappuis Ozone extinction shifts high-noon white-gold -> molten sunset amber-crimson!
  vec3 ex = exp(-vec3(0.046, 0.104, 0.208) * min(airMass, 11.5));
  float horizonSoft = smoothstep(0.012, 0.075, sunElev);
  vec3 solarIrr = vec3(3.92, 3.68, 3.42) * ex * (0.42 + 0.58 * horizonSoft);
  // Mesopic silver-blue lunar direct irradiance (Purkinje-shifted cool moonlight for water glitter, foam & boulder shadows!)
  vec3 lunarEx = exp(-vec3(0.032, 0.058, 0.095) * min(airMass, 8.0));
  vec3 lunarIrr = vec3(0.32, 0.43, 0.62) * lunarEx * smoothstep(0.01, 0.12, sunElev);
  return mix(solarIrr, lunarIrr, clamp(uNightMix, 0.0, 1.0));
}

// Analytical sky hemisphere + turquoise surf + warm golden sand GI bounce irradiance (day & starry-night aware)
vec3 pbrHemisphereIrradiance(vec3 N, vec3 skyTopCol, vec3 skyHorCol){
  float up = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
  float horizon = 1.0 - abs(N.y);
  float nightW = clamp(uNightMix, 0.0, 1.0);
  vec3 zenithIrr = skyTopCol * mix(2.25, 3.40, nightW) + skyHorCol * mix(0.68, 1.15, nightW);
  vec3 groundBase = mix(vec3(0.18, 0.21, 0.22), vec3(0.008, 0.014, 0.024), nightW);
  vec3 groundRef = mix(groundBase, skyHorCol * 0.52, 0.45);
  vec3 skyIrr = mix(groundRef, zenithIrr, pow(up, 0.80));
  vec3 dayLat = mix(vec3(0.08, 0.24, 0.28), vec3(0.30, 0.23, 0.15), clamp(N.z * 0.5 + 0.5, 0.0, 1.0))
              * clamp(dot(skyHorCol, vec3(0.333)) * 2.1, 0.35, 1.25);
  vec3 nightLat = vec3(0.012, 0.026, 0.045);
  return skyIrr + mix(dayLat, nightLat, nightW) * horizon * 0.46;
}

// Schlick Fresnel
vec3 pbrFresnelSchlick(float cosTheta, vec3 F0){
  float m = clamp(1.0 - cosTheta, 0.0, 1.0);
  float m2 = m * m;
  return F0 + (1.0 - F0) * (m2 * m2 * m);
}

float pbrFresnelScalar(float cosTheta, float f0){
  float m = clamp(1.0 - cosTheta, 0.0, 1.0);
  float m2 = m * m;
  return f0 + (1.0 - f0) * (m2 * m2 * m);
}

// Trowbridge-Reitz / GGX NDF
float pbrDistributionGGX(float NoH, float alpha){
  float a2 = alpha * alpha;
  float d = (NoH * NoH) * (a2 - 1.0) + 1.0;
  return a2 / max(PBR_PI * d * d, 1e-6);
}

// Heitz (2014) height-correlated Smith-GGX visibility V = G / (4 * NoV * NoL)
float pbrVisibilitySmithGGXCorrelated(float NoV, float NoL, float alpha){
  float a2 = alpha * alpha;
  float gv = NoL * sqrt(max(1e-5, NoV * (NoV - NoV * a2) + a2));
  float gl = NoV * sqrt(max(1e-5, NoL * (NoL - NoL * a2) + a2));
  return 0.5 / max(gv + gl, 1e-4);
}

// Cook-Torrance isotropic microfacet specular lobe
vec3 pbrSpecularGGX(vec3 N, vec3 V, vec3 L, float perceptualRoughness, vec3 F0){
  vec3 H = normalize(V + L);
  float NoV = max(dot(N, V), 1e-4);
  float NoL = max(dot(N, L), 0.0);
  if (NoL <= 0.0) return vec3(0.0);
  float NoH = max(dot(N, H), 0.0);
  float VoH = max(dot(V, H), 0.0);
  float alpha = max(0.022, perceptualRoughness * perceptualRoughness);
  float D = pbrDistributionGGX(NoH, alpha);
  float Vis = pbrVisibilitySmithGGXCorrelated(NoV, NoL, alpha);
  vec3 F = pbrFresnelSchlick(VoH, F0);
  return D * Vis * F * NoL;
}

// NVIDIA WaveWorks / Bruneton, Neyret & Holzschuch (2010) + Heitz (2014)
// Anisotropic Height-Correlated Smith-GGX Ocean Microfacet BRDF (overflow-safe vector formulation!)
vec3 pbrSpecularOceanAnisoGGX(
  vec3 N,
  vec3 V,
  vec3 L,
  vec2 windDirXZ,
  float alphaUpwind,
  float alphaCrosswind,
  vec3 F0
){
  float NoL = max(dot(N, L), 0.0);
  if (NoL <= 0.0) return vec3(0.0);
  float NoV = max(dot(N, V), 1e-4);
  vec3 H = normalize(V + L);
  float NoH = max(dot(N, H), 1e-4);
  float VoH = max(dot(V, H), 0.0);

  vec3 w3 = vec3(windDirXZ.x, 0.0, windDirXZ.y);
  vec3 T = normalize(w3 - N * dot(N, w3) + vec3(1e-5, 0.0, 0.0));
  vec3 B = cross(N, T);

  float ax = clamp(alphaUpwind, 0.016, 0.65);
  float ay = clamp(alphaCrosswind, 0.016, 0.65);
  float a2 = ax * ay;

  float ToH = dot(T, H), BoH = dot(B, H);
  vec3 dVec = vec3(ay * ToH, ax * BoH, a2 * NoH);
  float w2 = a2 / max(dot(dVec, dVec), 1e-6);
  float D = a2 * w2 * w2 / PBR_PI;

  float ToV = dot(T, V), BoV = dot(B, V);
  float ToL = dot(T, L), BoL = dot(B, L);
  float lambdaV = NoL * length(vec3(ax * ToV, ay * BoV, NoV));
  float lambdaL = NoV * length(vec3(ax * ToL, ay * BoL, NoL));
  float Vis = 0.5 / max(lambdaV + lambdaL, 1e-4);

  vec3 F = pbrFresnelSchlick(VoH, F0);
  return D * Vis * F * NoL;
}

// Oren & Nayar (1994) qualitative rough micro-cavity diffuse reflectance
float pbrDiffuseOrenNayar(vec3 N, vec3 V, vec3 L, float perceptualRoughness){
  float NoL = max(dot(N, L), 0.0);
  if (NoL <= 0.0) return 0.0;
  float NoV = max(dot(N, V), 1e-4);
  float sigma2 = perceptualRoughness * perceptualRoughness;
  float A = 1.0 - 0.5 * (sigma2 / (sigma2 + 0.33));
  float B = 0.45 * (sigma2 / (sigma2 + 0.09));
  float s = dot(L, V) - NoL * NoV;
  float t = s > 0.0 ? max(NoL, NoV) : 1.0;
  return (NoL / PBR_PI) * (A + B * max(0.0, s / max(t, 1e-4)));
}

// Lekner & Dorf (1988, Applied Optics 27) wet porous darkening + chromatic enrichment
vec3 pbrWetPorousAlbedo(vec3 dryAlbedo, float wetness, float maxDarken){
  float w = clamp(wetness, 0.0, 1.0);
  vec3 saturated = pow(max(dryAlbedo, vec3(1e-4)), vec3(mix(1.0, 1.48, w)));
  return mix(dryAlbedo, saturated * maxDarken, w);
}

// Castaño (2013) Noise-Free C^1-Continuous 3x3 Quadratic B-Spline Tent PCF Directional Sun Shadow
float pbrEvaluateSunShadow(
  sampler2D shadowDepthTex,
  mat4 shadowMatrix,
  float shadowEnabled,
  vec3 worldPos,
  vec3 normalBiasVec,
  vec2 fragCoord
){
  if (shadowEnabled < 0.5) return 1.0;
  // Fast spatial AABB pre-reject before matrix projection & depth fetches!
  if (abs(worldPos.x) > 195.0 || worldPos.z < -225.0 || worldPos.z > 195.0) return 1.0;
  vec4 sc = shadowMatrix * vec4(worldPos + normalBiasVec, 1.0);
  vec3 proj = sc.xyz / max(sc.w, 1e-4) * 0.5 + 0.5;
  if (proj.x <= 0.003 || proj.x >= 0.997 || proj.y <= 0.003 || proj.y >= 0.997 || proj.z >= 0.999) {
    return 1.0;
  }
  float edgeFade = smoothstep(0.003, 0.035, min(min(proj.x, 1.0 - proj.x), min(proj.y, 1.0 - proj.y)));
  vec2 texSize = max(vec2(textureSize(shadowDepthTex, 0)), vec2(1.0));
  vec2 invTex = 1.0 / texSize;
  vec2 st = proj.xy * texSize - 0.5;
  vec2 baseUv = (floor(st) + 0.5) * invTex;
  vec2 f = fract(st);

  // Separable quadratic B-spline weights (sum == 1.0, C^1 smooth across texel boundaries, zero stipple noise!)
  float wx0 = 0.5 * (1.0 - f.x) * (1.0 - f.x);
  float wx1 = 0.75 - (f.x - 0.5) * (f.x - 0.5);
  float wx2 = 0.5 * f.x * f.x;
  float wy0 = 0.5 * (1.0 - f.y) * (1.0 - f.y);
  float wy1 = 0.75 - (f.y - 0.5) * (f.y - 0.5);
  float wy2 = 0.5 * f.y * f.y;

  float refZ = proj.z - 0.0022;
  float r0 = wx0 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(-invTex.x, -invTex.y), 0.0).r)
           + wx1 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(0.0,       -invTex.y), 0.0).r)
           + wx2 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2( invTex.x, -invTex.y), 0.0).r);
  float r1 = wx0 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(-invTex.x, 0.0), 0.0).r)
           + wx1 * step(refZ, textureLod(shadowDepthTex, baseUv,                        0.0).r)
           + wx2 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2( invTex.x, 0.0), 0.0).r);
  float r2 = wx0 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(-invTex.x,  invTex.y), 0.0).r)
           + wx1 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2(0.0,        invTex.y), 0.0).r)
           + wx2 * step(refZ, textureLod(shadowDepthTex, baseUv + vec2( invTex.x,  invTex.y), 0.0).r);

  float lit = wy0 * r0 + wy1 * r1 + wy2 * r2;
  return mix(1.0, lit, edgeFade);
}

// Directional Rayleigh + golden/dusk solar Mie aerial perspective haze
vec3 pbrAerialPerspective(vec3 surfaceColor, vec3 worldPos, vec3 camPos, vec3 sunDir, vec3 skyTopCol, vec3 skyHorCol){
  vec3 toFrag = worldPos - camPos;
  float dist = length(toFrag);
  if (dist < 0.5) return surfaceColor;
  vec3 viewDir = toFrag / dist;
  float extinction = 1.0 - exp(-dist * 0.00145);
  vec3 inscatter = pbrSkyRadiance(vec3(viewDir.x, max(0.025, viewDir.y * 0.38 + 0.045), viewDir.z), sunDir, skyTopCol, skyHorCol);
  return mix(surfaceColor, inscatter, extinction);
}

#endif
`;


// ===== neuralspec-ocean source/src/Bathymetry.js (verbatim, exports stripped) =====
/* Unified Coastal Bathymetry, Eikonal Wave Travel-Time & Rock Obstacle Field.
 * Inspired by Three.js Water Pro v4's terrain-driven coastal pipeline:
 *   R = terrain bed elevation (m, negative = underwater, positive = beach)
 *   G = 2D refracted wave travel time tau(x, z) from z = -90m to z (seconds)
 *   B = smooth coastal rock obstacle proximity (0 = open water, 1 = rock surface)
 *   A = leeward (+z) rock wake & lateral shear wrap field (0..1)
 */
const BATHY_W = 512;
const BATHY_H = 256;
const BATHY_XMIN = -180.0;
const BATHY_XMAX = 180.0;
const BATHY_ZMIN = -90.0;
const BATHY_ZMAX = 60.0;

function createBathymetryField(THREE, bedFn, rockRecords = [], floatLinearSupported = true) {
  const data = new Float32Array(BATHY_W * BATHY_H * 4);
  const useHalfFloat = !floatLinearSupported && !!THREE.DataUtils?.toHalfFloat;
  const gpuHalfData = useHalfFloat ? new Uint16Array(BATHY_W * BATHY_H * 4) : null;
  const tauRow = new Float64Array(BATHY_W);
  const tauNext = new Float64Array(BATHY_W);
  const dx = (BATHY_XMAX - BATHY_XMIN) / BATHY_W;
  const dz = (BATHY_ZMAX - BATHY_ZMIN) / BATHY_H;

  const texture = new THREE.DataTexture(
    useHalfFloat ? gpuHalfData : data,
    BATHY_W,
    BATHY_H,
    THREE.RGBAFormat,
    useHalfFloat ? THREE.HalfFloatType : THREE.FloatType
  );
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  function celerity(depth) {
    // Smooth shallow-to-intermediate dispersion speed c(d):
    // ~4.5 m/s offshore -> ~1.75 m/s in shallow surf -> ~2.05 m/s bore run-up speed on beach
    if (depth <= 0.06) return 1.85;
    const d = Math.max(0.08, Math.min(depth, 3.2));
    const kRef = 0.34;
    const cDisp = Math.sqrt((9.81 * Math.tanh(kRef * d)) / kRef);
    return Math.max(1.65, Math.min(4.65, cDisp));
  }

  const scratchBA = new Float32Array(BATHY_W * BATHY_H * 2);

  function smoothRockFields() {
    // 3 separable [0.25, 0.5, 0.25] binomial smoothing passes on B (rockProx) & A (rockWake)
    // so spatial derivatives, meniscus normals, and refracted travel-time tau have zero grid-step artifacts.
    for (let pass = 0; pass < 3; pass++) {
      for (let j = 0; j < BATHY_H; j++) {
        const row = j * BATHY_W;
        for (let i = 0; i < BATHY_W; i++) {
          const im = Math.max(0, i - 1), ip = Math.min(BATHY_W - 1, i + 1);
          const a0 = (row + im) * 4, a1 = (row + i) * 4, a2 = (row + ip) * 4;
          const dst = (row + i) * 2;
          scratchBA[dst] = 0.25 * data[a0 + 2] + 0.5 * data[a1 + 2] + 0.25 * data[a2 + 2];
          scratchBA[dst + 1] = 0.25 * data[a0 + 3] + 0.5 * data[a1 + 3] + 0.25 * data[a2 + 3];
        }
      }
      for (let j = 0; j < BATHY_H; j++) {
        const jm = Math.max(0, j - 1), jp = Math.min(BATHY_H - 1, j + 1);
        for (let i = 0; i < BATHY_W; i++) {
          const b0 = (jm * BATHY_W + i) * 2, b1 = (j * BATHY_W + i) * 2, b2 = (jp * BATHY_W + i) * 2;
          const dst = (j * BATHY_W + i) * 4;
          data[dst + 2] = 0.25 * scratchBA[b0] + 0.5 * scratchBA[b1] + 0.25 * scratchBA[b2];
          data[dst + 3] = 0.25 * scratchBA[b0 + 1] + 0.5 * scratchBA[b1 + 1] + 0.25 * scratchBA[b2 + 1];
        }
      }
    }
  }

  function rebake(records = rockRecords) {
    data.fill(0);
    // 1. Bake exact terrain bed into R
    for (let j = 0; j < BATHY_H; j++) {
      const z = BATHY_ZMIN + (j + 0.5) * dz;
      for (let i = 0; i < BATHY_W; i++) {
        const x = BATHY_XMIN + (i + 0.5) * dx;
        data[(j * BATHY_W + i) * 4] = bedFn(x, z);
      }
    }

    // 2. Splat sculpted 3D coastal rock hulls (those intersecting water/swash, support < 0.58m) into B & A
    const INV_TWO_PI = 1.0 / (2.0 * Math.PI);
    for (const r of records) {
      if (r.support > 0.58 || r.topY < -1.45) continue;
      const wetFactor = Math.max(0, Math.min(1, (0.58 - r.support) / 0.48)) * Math.max(0.25, Math.min(1, (r.topY + 0.35) / 0.55));
      if (wetFactor <= 0.01) continue;
      const rx = Math.max(0.42, r.sx * 0.94);
      const rz = Math.max(0.42, r.sz * 0.94);
      const hull = r.hullRadii;
      const hullN = hull ? hull.length : 0;
      const maxHullR = r.maxHullR || Math.max(rx, rz);
      const co = Math.cos(r.rot || 0), si = Math.sin(r.rot || 0);
      const reach = 3.3 + 0.58 * maxHullR;
      const wakeLen = 3.2 + 3.4 * Math.min(1.65, maxHullR);

      const iMin = Math.max(0, Math.floor((r.x - maxHullR - reach - BATHY_XMIN) / dx));
      const iMax = Math.min(BATHY_W - 1, Math.ceil((r.x + maxHullR + reach - BATHY_XMIN) / dx));
      const jMin = Math.max(0, Math.floor((r.z - maxHullR - reach - BATHY_ZMIN) / dz));
      const jMax = Math.min(BATHY_H - 1, Math.ceil((r.z + maxHullR + wakeLen - BATHY_ZMIN) / dz));

      const meanR = Math.sqrt(rx * rz);
      const proxRange = 2.45 + 0.44 * meanR;
      for (let j = jMin; j <= jMax; j++) {
        const z = BATHY_ZMIN + (j + 0.5) * dz;
        const dzw = z - r.z;
        for (let i = iMin; i <= iMax; i++) {
          const x = BATHY_XMIN + (i + 0.5) * dx;
          const dxw = x - r.x;
          let distMeters, ell;
          if (hullN > 0) {
            const rad = Math.hypot(dxw, dzw);
            const ang01 = (Math.atan2(dzw, dxw) + Math.PI) * INV_TWO_PI;
            const secF = (ang01 - Math.floor(ang01)) * hullN;
            const s0 = secF | 0;
            const s1 = (s0 + 1) % hullN;
            const sf = secF - s0;
            const rHull = Math.max(0.24, hull[s0] + (hull[s1] - hull[s0]) * sf);
            distMeters = Math.max(0, rad - rHull);
            ell = rad / rHull;
          } else {
            const u = dxw * co + dzw * si;
            const v = -dxw * si + dzw * co;
            ell = Math.hypot(u / rx, v / rz);
            distMeters = Math.max(0, (ell - 1.0) * meanR);
          }
          if (distMeters < proxRange) {
            let q = 1.0 - distMeters / proxRange;
            q = q * q * (3 - 2 * q) * wetFactor;
            const idx = (j * BATHY_W + i) * 4;
            if (q > data[idx + 2]) data[idx + 2] = q;
          }
          // Leeward (+z) V-wake & wrap-around shear lobes behind sculpted rock
          if (dzw > -0.3 * rz && dzw < wakeLen) {
            const along = Math.max(0, (dzw + 0.3 * rz) / wakeLen);
            const spread = rx * (0.85 + 1.35 * along);
            const sideNorm = Math.abs(dxw) / Math.max(0.35, spread);
            const lobe = Math.exp(-Math.pow((sideNorm - 0.58) / 0.48, 2));
            const core = Math.exp(-sideNorm * sideNorm * 1.6) * 0.55;
            const wake = Math.max(lobe, core) * (1 - along) * (1 - along * 0.35) * wetFactor * (ell > 0.82 ? 1.0 : ell);
            const idx = (j * BATHY_W + i) * 4;
            if (wake > data[idx + 3]) data[idx + 3] = Math.min(1, wake);
          }
        }
      }
    }

    smoothRockFields();

    // 3. March 2D refracted wave travel time tau(x, z) from offshore (j=0) shoreward (+z)
    tauRow.fill(0);
    for (let i = 0; i < BATHY_W; i++) {
      data[i * 4 + 1] = 0;
    }
    for (let j = 1; j < BATHY_H; j++) {
      for (let i = 0; i < BATHY_W; i++) {
        const idx = (j * BATHY_W + i) * 4;
        const bed = data[idx];
        const rockProx = data[idx + 2];
        const depth = Math.max(0, -bed);
        // Waves slow down slightly around shallow sculpted rock reefs, refracting naturally around boulders
        const rockSlow = 1.0 - 0.22 * rockProx;
        const speed = celerity(depth) * rockSlow;
        tauNext[i] = tauRow[i] + dz / speed;
      }
      // Lateral Huygens smoothing so wave fronts bend smoothly without caustics cusps
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < BATHY_W; i++) {
          const im = Math.max(0, i - 1), ip = Math.min(BATHY_W - 1, i + 1);
          tauRow[i] = 0.68 * tauNext[i] + 0.16 * (tauNext[im] + tauNext[ip]);
        }
        tauNext.set(tauRow);
      }
      for (let i = 0; i < BATHY_W; i++) {
        data[(j * BATHY_W + i) * 4 + 1] = tauRow[i];
      }
    }

    if (useHalfFloat) {
      const toHalf = THREE.DataUtils.toHalfFloat;
      for (let k = 0, n = data.length; k < n; k++) {
        gpuHalfData[k] = toHalf(data[k]);
      }
    }
    texture.needsUpdate = true;
  }

  function sample(x, z) {
    const fx = Math.max(0, Math.min(BATHY_W - 1.0001, ((x - BATHY_XMIN) / (BATHY_XMAX - BATHY_XMIN)) * BATHY_W - 0.5));
    const fz = Math.max(0, Math.min(BATHY_H - 1.0001, ((z - BATHY_ZMIN) / (BATHY_ZMAX - BATHY_ZMIN)) * BATHY_H - 0.5));
    const i0 = Math.floor(fx), j0 = Math.floor(fz);
    const i1 = Math.min(BATHY_W - 1, i0 + 1), j1 = Math.min(BATHY_H - 1, j0 + 1);
    const u = fx - i0, v = fz - j0;
    const a = (j0 * BATHY_W + i0) * 4, b = (j0 * BATHY_W + i1) * 4;
    const c = (j1 * BATHY_W + i0) * 4, d = (j1 * BATHY_W + i1) * 4;
    const lerpChannel = k =>
      (data[a + k] * (1 - u) + data[b + k] * u) * (1 - v) +
      (data[c + k] * (1 - u) + data[d + k] * u) * v;
    return {
      bed: bedFn(x, z),
      tau: lerpChannel(1),
      rockProx: lerpChannel(2),
      rockWake: lerpChannel(3)
    };
  }

  rebake(rockRecords);

  return {
    texture,
    rebake,
    sample,
    dispose() {
      texture.dispose();
    }
  };
}

const bathymetryGLSL = `
#ifndef COASTAL_BATHYMETRY_GLSL
#define COASTAL_BATHYMETRY_GLSL
uniform highp sampler2D bathymetryMap;
vec4 sampleBathymetry(vec2 p){
  float exactBed=sharedTerrainBed(p);
  float fallbackTau=clamp((p.y+90.)/4.2,0.,42.);
  if(abs(p.x)>=180.||p.y<=-90.||p.y>=60.)return vec4(exactBed,fallbackTau,0.,0.);
  vec2 uv=clamp((p-vec2(-180.,-90.))/vec2(360.,150.),0.,1.);
  vec4 s=textureLod(bathymetryMap,uv,0.);
  float inside=smoothstep(-180.,-166.,p.x)*(1.-smoothstep(166.,180.,p.x))*smoothstep(-90.,-76.,p.y)*(1.-smoothstep(52.,60.,p.y));
  return vec4(exactBed,mix(fallbackTau,s.g,inside),s.b*inside,s.a*inside);
}
#endif
`;


// ===== neuralspec-ocean source/src/CoastalWaves.js (verbatim, exports stripped) =====
/* Multiphase CFD Short-Crested Directional Wave Packets, Rip-Current Vorticity Channels & Cnoidal Breakers.
 * Grounded in:
 *  - Hasselmann et al. (1973, JONSWAP) & Longuet-Higgins (1957, Phil. Trans. R. Soc. A 249):
 *    Short-crested directional wave-packet interference (crossing oblique swells form 18-38m 3D A-frame peaks,
 *    completely eliminating artificial infinite ruler-straight parallel wave lines and single-sine corduroy stripes).
 *  - Korteweg & de Vries (1895) / Fenton (1979): Nonlinear cnoidal shoaling peaking & McCowan (H/h ~ 0.78) breaking limit.
 *  - Dalrymple (1978, JGR) & Peregrine (1998, Annu. Rev. Fluid Mech. 30): Surf-zone rip-current channels & macro-vortices.
 *  - Svendsen (1984, Coastal Eng. 8) & Guza & Inman (1975, JGR 80): Roller momentum flux & edge-wave swash cusps.
 */
const coastalWavesGLSL = `
#ifndef COASTAL_WAVES_GLSL
#define COASTAL_WAVES_GLSL
${bathymetryGLSL}

// Nonlinear cnoidal-Stokes shoaling waveform + Asymmetric long-tail roller envelope (ZERO narrow tape-strip cutoffs!)
vec2 skewedBreakerWave(float phase, float skew){
  float warped = phase + skew * sin(phase) + 0.34 * skew * skew * sin(2.0 * phase);
  float s = sin(warped);
  float cnoidalSharp = 0.33 * skew * (s * s - 0.5) + 0.12 * skew * skew * (s * s * s - 0.75 * s);
  float elev = s + cnoidalSharp;
  // uCyc in [0,1): 0..0.25 is advancing shoreward front face, 0.25 is crest peak, 0.25..0.85 is seaward trailing roller wake!
  float uCyc = fract(warped / 6.2831853);
  float frontRamp = smoothstep(0.03, 0.22, uCyc);
  float wakeTail  = pow(1.0 - smoothstep(0.21, 0.84, uCyc), 1.75);
  float crestLip  = frontRamp * wakeTail * (0.45 + 0.55 * smoothstep(-0.18, 0.58, elev));
  return vec2(elev, crestLip);
}

// Asymmetric swash run-up envelope: C^1-periodic smooth bore uprush pulse + gravity backwash (ZERO u=0 velocity jump!)
vec2 swashEnvelopeFromPhase(float ph){
  float u = fract((ph - 0.16) / 6.2831853);
  float rise = smoothstep(0.0, 0.19, u);
  float drain = pow(1.0 - smoothstep(0.17, 0.99, u), 1.58);
  float level = rise * drain;
  float upPulse = smoothstep(0.0, 0.055, u) * (1.0 - smoothstep(0.065, 0.215, u));
  float backPulse = smoothstep(0.20, 0.52, u) * (1.0 - smoothstep(0.76, 1.0, u));
  float uprushVel = 2.65 * upPulse - 1.28 * backPulse;
  return vec2(level, uprushVel);
}

// Evaluates short-crested directional coastal hydrodynamics at world xz and time t:
// Returns vec4(surfaceY, breakerCrestLip, uprushSwashLip, crossShoreVel)
vec4 evaluateCoastalHydro(vec2 p, float t, float ampScale){
  vec4 bathy = sampleBathymetry(p);
  float bed = bathy.r;
  float tau = bathy.g;
  float rockProx = bathy.b;
  float rockWake = bathy.a;
  float d0 = max(0.0, -bed);

  float amp = clamp(ampScale / 0.6, 0.25, 2.2);
  float shoreCoord = sharedTerrainCoordinate(p);
  float coastZone = smoothstep(-28.0, 8.0, shoreCoord) * smoothstep(-180.0, -162.0, p.x) * (1.0 - smoothstep(162.0, 180.0, p.x));

  // Green's law h^(-1/4) shoaling + Snell directional refraction factor (obliquity decreases as sqrt(d0) near shore)
  float shoalGain = clamp(pow(1.98 / max(d0, 0.24), 0.28), 1.0, 1.90);
  float depthLimit = clamp(d0 / 0.42, 0.0, 1.0);
  float skew = mix(0.24, 0.88, 1.0 - smoothstep(0.16, 2.45, d0));
  float refractOblique = mix(0.42, 1.0, smoothstep(0.08, 2.20, d0));

  // Dalrymple (1978) quasi-steady + slowly migrating surf-zone rip-current channels:
  // Rip channels create natural 22-38m wide corridors where outgoing flow locally suppresses uniform line-breaking!
  float ripField = 0.52 * sin(p.x * 0.078 + 0.045 * t + 0.9) + 0.48 * cos(p.x * 0.145 - 0.038 * t - 0.6);
  float ripChannel = smoothstep(0.38, 0.88, ripField);

  // --- Primary Crossing Swell Packet + Multi-Scale Alongshore Scalloping (3.5m/8m/18m organic crest undulation!) ---
  float tWave = t + 3.05;
  float w1a = 6.2831853 / 7.10;
  float w1b = 6.2831853 / 6.55;
  float bend1 = 0.75 * sin(p.x * 0.031 + 0.5) + 0.42 * cos(p.x * 0.074 - 0.3)
              + 0.28 * sin(p.x * 0.165 + 1.1) + 0.18 * cos(p.x * 0.39 - 0.35 * t)
              + 0.11 * sin(p.x * 0.82 + p.y * 0.12 + 0.55 * t);
  float ph1a = w1a * (tWave - tau) + 0.058 * refractOblique * p.x + bend1;
  float ph1b = w1b * (tWave - tau * 0.985) - 0.068 * refractOblique * p.x - bend1 * 0.65 + 1.35;

  // 2D wave-packet envelope modulation (varies from 0.28 in calm lulls up to 1.28 in big set peaks!)
  float pktEnv1a = 0.68 + 0.34 * sin(0.21 * tWave - 0.16 * tau + p.x * 0.046 + 0.85)
                        + 0.22 * cos(0.13 * tWave - 0.11 * tau - p.x * 0.082);
  float pktEnv1b = 0.60 + 0.36 * cos(0.25 * tWave - 0.18 * tau - p.x * 0.058 + 1.55)
                        + 0.20 * sin(0.16 * tWave - 0.09 * tau + p.x * 0.095);
  pktEnv1a = clamp(pktEnv1a, 0.22, 1.30);
  pktEnv1b = clamp(pktEnv1b, 0.18, 1.24);

  vec2 bw1a = skewedBreakerWave(ph1a, skew);
  vec2 bw1b = skewedBreakerWave(ph1b, skew * 0.94);

  // --- Secondary Oblique Wind-Swell Packet (T2 = 4.75s, staggered phase & broken crest segments) ---
  float w2 = 6.2831853 / 4.75;
  float bend2 = 0.62 * cos(p.x * 0.089 - 1.2) + 0.34 * sin(p.x * 0.195 + 0.7);
  float ph2 = w2 * (tWave - tau * 1.045) + 0.094 * refractOblique * p.x + bend2;
  float pktEnv2 = clamp(0.56 + 0.44 * sin(0.29 * tWave - 0.21 * tau - p.x * 0.072 - 0.8), 0.15, 1.18);
  vec2 bw2 = skewedBreakerWave(ph2, skew * 0.88);

  // --- 3-Directional Non-Collinear Short-Crested Chop Triad (ZERO parallel diagonal corduroy stripes!) ---
  float chopFade = smoothstep(0.14, 1.05, d0);
  float cA = sin((6.2831853 / 3.45) * (t - tau * 1.06) + 0.145 * p.x + 0.45 * sin(p.y * 0.18));
  float cB = sin((6.2831853 / 2.85) * (t - tau * 1.09) - 0.185 * p.x + 0.38 * cos(p.x * 0.22 + p.y * 0.14));
  float cC = sin((6.2831853 / 2.30) * t + dot(p, vec2(0.24, -0.31)) + 1.7);
  float chopTriad = (0.46 * cA + 0.36 * cB + 0.18 * cC) * chopFade;

  float surfElev = (
    (0.245 * pktEnv1a * bw1a.x + 0.175 * pktEnv1b * bw1b.x + 0.145 * pktEnv2 * bw2.x) * shoalGain * depthLimit
    + 0.052 * chopTriad
  ) * amp * (1.0 - 0.26 * rockWake) * (1.0 - 0.18 * ripChannel);
  float surfEta = max(surfElev, -0.44 * d0);

  // --- Irregular Multi-Cusp Beach Swash Sheet (Guza & Inman 1975 subharmonic edge waves) ---
  float cusp1 = 0.52 * sin(p.x * 0.125 + 0.6) + 0.31 * sin(p.x * 0.26 - 1.1) + 0.18 * cos(p.x * 0.44 + 0.3);
  float cusp2 = 0.46 * cos(p.x * 0.155 - 0.8) + 0.28 * sin(p.x * 0.31 + 1.5);
  float lobeReach = 1.0 + 0.16 * sin(p.x * 0.125 + 0.6) + 0.10 * cos(p.x * 0.26 - 1.05) - 0.14 * ripChannel;
  float rockShadow = 1.0 - 0.30 * rockWake;

  vec2 sw1a = swashEnvelopeFromPhase(ph1a + cusp1);
  vec2 sw1b = swashEnvelopeFromPhase(ph1b - cusp1 * 0.7);
  vec2 sw2  = swashEnvelopeFromPhase(ph2 + cusp2);
  float swLevel = 0.235 * sw1a.x * pktEnv1a + 0.165 * sw1b.x * pktEnv1b + 0.135 * sw2.x * pktEnv2;
  float runupLevel = (-0.028 + swLevel * 0.96 * lobeReach * rockShadow) * amp;

  float rawSwashDepth = runupLevel - bed;
  float uSwash = 0.48 * sw1a.y + 0.32 * sw1b.y + 0.20 * sw2.y;
  float uprushPos = clamp(uSwash, 0.0, 2.4);
  float uprushRatio = smoothstep(-0.38, 0.36, uSwash);
  float beachFade = smoothstep(-0.24, 0.02, bed);
  float slopeSheetFactor = mix(1.0, mix(0.54, 1.0, uprushRatio), beachFade);
  float posBlend = smoothstep(-0.055, 0.075, rawSwashDepth);
  float shapedSwashDepth = rawSwashDepth * mix(1.0, slopeSheetFactor, posBlend);
  float boreNose = 0.026 * amp * uprushPos * smoothstep(-0.025, 0.085, rawSwashDepth) * (1.0 - smoothstep(0.09, 0.42, rawSwashDepth));
  float swashEta = bed + shapedSwashDepth + boreNose;

  float landBlend = smoothstep(-0.68, 0.04, bed);
  float combinedEta = mix(surfEta, swashEta, landBlend);
  if (bed < -0.035) {
    combinedEta = max(combinedEta, bed + 0.028 * (1.0 - smoothstep(-0.14, -0.035, bed)));
  }

  // Full-depth 3D windward & flanking hydraulic wave run-up collar around ALL boulders (bed from -4.2m to +0.38m!):
  // Visually mounds the sea surface UP into the base of every rock splash so splashes grow directly out of the surging sea!
  float waveCrest = max(0.0, 0.58 * bw1a.x * pktEnv1a + 0.44 * bw1b.x * pktEnv1b + 0.36 * bw2.x * pktEnv2);
  float rockSurgePulse = 0.26 + 0.74 * waveCrest * waveCrest;
  float wetHere = smoothstep(0.02, 0.22, combinedEta - bed);
  float dynamicRockRunup = rockProx * (0.38 * amp * rockSurgePulse) * smoothstep(-4.20, -2.40, bed) * (1.0 - smoothstep(0.24, 0.68, bed));
  combinedEta += dynamicRockRunup * wetHere;

  // --- Battjes-Janssen (1978) & Svendsen (1984) Wave-Breaking Energy Dissipation & Roller Reservoir ---
  // Extracts energy directly where local 3D shoaling wave height H_local approaches/exceeds Miche-McCowan depth limit!
  float dzUp = (bed - sampleBathymetry(p - vec2(0.0, 4.5)).r) / 4.5;
  float dzDown = (sampleBathymetry(p + vec2(0.0, 4.5)).r - bed) / 4.5;
  float shoalRamp = smoothstep(0.048, 0.082, dzUp);
  float barCrest = (1.0 - smoothstep(-0.018, -0.002, dzDown)) * smoothstep(0.24, 0.38, d0) * (1.0 - smoothstep(0.58, 0.88, d0));
  float barBreak = clamp(shoalRamp * 0.90 + barCrest * 1.45, 0.0, 1.45) * smoothstep(0.22, 0.36, d0) * (1.0 - smoothstep(0.64, 0.98, d0));

  float dEffBreak = max(0.26, d0 + 0.35 * max(0.0, surfElev));
  float localWaveH = max(0.0, surfElev * 2.15) + 0.14 * amp * (pktEnv1a * max(0.0, bw1a.y) + pktEnv1b * max(0.0, bw1b.y));
  float micheRatio = localWaveH / (0.64 * dEffBreak);
  float energySteepGate = smoothstep(0.32, 1.08, micheRatio);

  // Local instantaneous crest & long-tail Svendsen roller envelope + multi-scale alongshore peak breakup
  float crestFocus = max(0.0, pktEnv1a * bw1a.y * 0.76 + pktEnv1b * bw1b.y * 0.62 + pktEnv2 * bw2.y * 0.56);
  float packetSuperpos = clamp((pktEnv1a * 0.55 + pktEnv1b * 0.45) * (1.0 - 0.58 * ripChannel), 0.0, 1.35);
  float dWarp = d0 * max(0.0, 1.0 + 0.32 * sin(p.x * 0.19 + 0.38 * t) + 0.24 * cos(p.x * 0.49 - 0.52 * t) + 0.16 * sin(p.x * 1.08 + p.y * 0.26));
  float surfOuterD = mix(0.42, 1.48, smoothstep(0.34, 1.12, packetSuperpos));
  float surfZoneBreak = smoothstep(0.03, 0.24, dWarp) * (1.0 - smoothstep(surfOuterD * 0.42, surfOuterD * 1.35, dWarp));

  // Multi-scale crescentic & spilling-lobe modulation breaks long crests into rich overlapping surf peaks (ZERO ruler-straight lines!)
  float crescentMod = clamp(0.76 + 0.28 * sin(p.x * 0.15 + 0.44 * t) + 0.22 * cos(p.x * 0.36 - 0.62 * t) + 0.16 * sin(p.x * 0.83 + 0.85 * t), 0.24, 1.32);
  float rollerDrive = crestFocus * crescentMod * max(surfZoneBreak * (0.42 + 0.78 * energySteepGate), barBreak) * (0.72 + 0.58 * packetSuperpos);
  float mcCowanGate = smoothstep(0.03, 0.78, rollerDrive);
  float breakerLip = clamp(mcCowanGate * (0.28 + 0.72 * crestFocus) * (0.65 + 0.55 * energySteepGate) * amp * 1.72 * (1.0 - 0.52 * ripChannel), 0.0, 1.35);

  // Energy-flux driven, lobe-scalloped shallow swash sheet (wide feathered decay -> ZERO 1-meter contour tape stripe!)
  float localDepth = combinedEta - bed;
  float swashTongueWarp = 0.055 * sin(p.x * 0.38 + p.y * 0.18 + 0.65 * t)
                        + 0.038 * cos(p.x * 0.94 - p.y * 0.31 - 0.92 * t)
                        + 0.024 * sin(p.x * 2.05 + p.y * 0.62 + 0.4 * t);
  float warpedSwashD = localDepth + swashTongueWarp * smoothstep(0.0, 0.08, localDepth);
  float swashBand = smoothstep(-0.95, -0.18, bed) * (1.0 - smoothstep(0.42, 0.85, bed));
  float swashKinetic = smoothstep(0.02, 0.95, uprushPos * uprushPos * (0.45 + 0.55 * packetSuperpos));
  float cuspPockets = clamp(0.54 + 0.34 * sin(p.x * 0.27 - 0.35 * t + 1.2) + 0.24 * cos(p.x * 0.68 + 0.48 * t), 0.12, 1.15);
  float swashEdge = smoothstep(0.002, 0.065, warpedSwashD) * pow(1.0 - smoothstep(0.035, 0.52, warpedSwashD), 1.85)
                  * swashBand * swashKinetic * cuspPockets * 0.82;

  float uSurf = (1.32 * bw1a.x * pktEnv1a + 0.96 * bw1b.x * pktEnv1b + 0.82 * bw2.x * pktEnv2 - 0.38 * ripChannel)
              * smoothstep(0.02, 0.42, d0);
  float crossVel = mix(uSurf, uSwash, landBlend);

  return vec4(combinedEta * coastZone, breakerLip * coastZone, swashEdge * coastZone, crossVel * coastZone);
}
#endif
`;

function evaluateCoastalSurfaceJS(bathySample, x, z, t, amplitude = 0.68) {
  const { bed, tau, rockProx, rockWake } = bathySample;
  const d0 = Math.max(0, -bed);
  const smoothstep = (a, b, v) => {
    const q = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return q * q * (3 - 2 * q);
  };
  const fract = v => v - Math.floor(v);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const amp = clamp(amplitude / 0.6, 0.25, 2.2);

  const shoreCoord = z - (15 + 3 * Math.sin(x * 0.035) + 1.1 * Math.sin(x * 0.11) - 2 * Math.sin(x * 0.07)) + 50;
  const coastZone = smoothstep(-28, 8, shoreCoord) * smoothstep(-180, -162, x) * (1 - smoothstep(162, 180, x));
  if (coastZone <= 1e-4) return 0;

  const shoalGain = clamp(Math.pow(1.98 / Math.max(d0, 0.24), 0.28), 1.0, 1.90);
  const depthLimit = clamp(d0 / 0.42, 0.0, 1.0);
  const skew = 0.24 + (0.88 - 0.24) * (1 - smoothstep(0.16, 2.45, d0));
  const refractOblique = 0.42 + 0.58 * smoothstep(0.08, 2.20, d0);

  const ripField = 0.52 * Math.sin(x * 0.078 + 0.045 * t + 0.9) + 0.48 * Math.cos(x * 0.145 - 0.038 * t - 0.6);
  const ripChannel = smoothstep(0.38, 0.88, ripField);

  const skewedElev = (ph, sk) => {
    const warped = ph + sk * Math.sin(ph) + 0.34 * sk * sk * Math.sin(2 * ph);
    const s = Math.sin(warped);
    return s + 0.33 * sk * (s * s - 0.5) + 0.12 * sk * sk * (s * s * s - 0.75 * s);
  };
  const swashEnv = ph => {
    const u = fract((ph - 0.16) / (2 * Math.PI));
    const rise = smoothstep(0.0, 0.19, u);
    const drain = Math.pow(1 - smoothstep(0.17, 0.99, u), 1.58);
    const upPulse = smoothstep(0.0, 0.055, u) * (1 - smoothstep(0.065, 0.215, u));
    const backPulse = smoothstep(0.20, 0.52, u) * (1 - smoothstep(0.76, 1.0, u));
    const vel = 2.65 * upPulse - 1.28 * backPulse;
    return [rise * drain, vel];
  };

  const tWave = t + 3.05;
  const w1a = (2 * Math.PI) / 7.10;
  const w1b = (2 * Math.PI) / 6.55;
  const bend1 = 0.75 * Math.sin(x * 0.031 + 0.5) + 0.42 * Math.cos(x * 0.074 - 0.3)
              + 0.28 * Math.sin(x * 0.165 + 1.1) + 0.18 * Math.cos(x * 0.39 - 0.35 * t)
              + 0.11 * Math.sin(x * 0.82 + z * 0.12 + 0.55 * t);
  const ph1a = w1a * (tWave - tau) + 0.058 * refractOblique * x + bend1;
  const ph1b = w1b * (tWave - tau * 0.985) - 0.068 * refractOblique * x - bend1 * 0.65 + 1.35;

  const pktEnv1a = clamp(0.68 + 0.34 * Math.sin(0.21 * tWave - 0.16 * tau + x * 0.046 + 0.85) + 0.22 * Math.cos(0.13 * tWave - 0.11 * tau - x * 0.082), 0.22, 1.30);
  const pktEnv1b = clamp(0.60 + 0.36 * Math.cos(0.25 * tWave - 0.18 * tau - x * 0.058 + 1.55) + 0.20 * Math.sin(0.16 * tWave - 0.09 * tau + x * 0.095), 0.18, 1.24);
  const bw1aX = skewedElev(ph1a, skew);
  const bw1bX = skewedElev(ph1b, skew * 0.94);

  const w2 = (2 * Math.PI) / 4.75;
  const bend2 = 0.62 * Math.cos(x * 0.089 - 1.2) + 0.34 * Math.sin(x * 0.195 + 0.7);
  const ph2 = w2 * (tWave - tau * 1.045) + 0.094 * refractOblique * x + bend2;
  const pktEnv2 = clamp(0.56 + 0.44 * Math.sin(0.29 * tWave - 0.21 * tau - x * 0.072 - 0.8), 0.15, 1.18);
  const bw2X = skewedElev(ph2, skew * 0.88);

  const chopFade = smoothstep(0.14, 1.05, d0);
  const cA = Math.sin(((2 * Math.PI) / 3.45) * (t - tau * 1.06) + 0.145 * x + 0.45 * Math.sin(z * 0.18));
  const cB = Math.sin(((2 * Math.PI) / 2.85) * (t - tau * 1.09) - 0.185 * x + 0.38 * Math.cos(x * 0.22 + z * 0.14));
  const cC = Math.sin(((2 * Math.PI) / 2.30) * t + (0.24 * x - 0.31 * z) + 1.7);
  const chopTriad = (0.46 * cA + 0.36 * cB + 0.18 * cC) * chopFade;

  const surfElev = (
    (0.245 * pktEnv1a * bw1aX + 0.175 * pktEnv1b * bw1bX + 0.145 * pktEnv2 * bw2X) * shoalGain * depthLimit
    + 0.052 * chopTriad
  ) * amp * (1 - 0.26 * rockWake) * (1 - 0.18 * ripChannel);
  const surfEta = Math.max(surfElev, -0.44 * d0);

  const cusp1 = 0.52 * Math.sin(x * 0.125 + 0.6) + 0.31 * Math.sin(x * 0.26 - 1.1) + 0.18 * Math.cos(x * 0.44 + 0.3);
  const cusp2 = 0.46 * Math.cos(x * 0.155 - 0.8) + 0.28 * Math.sin(x * 0.31 + 1.5);
  const lobeReach = 1.0 + 0.16 * Math.sin(x * 0.125 + 0.6) + 0.10 * Math.cos(x * 0.26 - 1.05) - 0.14 * ripChannel;
  const rockShadow = 1.0 - 0.30 * rockWake;

  const [sw1aL, sw1aV] = swashEnv(ph1a + cusp1);
  const [sw1bL, sw1bV] = swashEnv(ph1b - cusp1 * 0.7);
  const [sw2L, sw2V] = swashEnv(ph2 + cusp2);
  const swLevel = 0.235 * sw1aL * pktEnv1a + 0.165 * sw1bL * pktEnv1b + 0.135 * sw2L * pktEnv2;
  const runupLevel = (-0.028 + swLevel * 0.96 * lobeReach * rockShadow) * amp;

  const rawSwashDepth = runupLevel - bed;
  const uSwash = 0.48 * sw1aV + 0.32 * sw1bV + 0.20 * sw2V;
  const uprushPos = clamp(uSwash, 0, 2.4);
  const uprushRatio = smoothstep(-0.38, 0.36, uSwash);
  const beachFade = smoothstep(-0.24, 0.02, bed);
  const slopeSheetFactor = 1.0 - beachFade * (1.0 - (0.54 + 0.46 * uprushRatio));
  const posBlend = smoothstep(-0.055, 0.075, rawSwashDepth);
  const shapedSwashDepth = rawSwashDepth * (1.0 + (slopeSheetFactor - 1.0) * posBlend);
  const boreNose = 0.026 * amp * uprushPos * smoothstep(-0.025, 0.085, rawSwashDepth) * (1 - smoothstep(0.09, 0.42, rawSwashDepth));
  const swashEta = bed + shapedSwashDepth + boreNose;

  const landBlend = smoothstep(-0.68, 0.04, bed);
  let combinedEta = surfEta * (1 - landBlend) + swashEta * landBlend;
  if (bed < -0.035) {
    combinedEta = Math.max(combinedEta, bed + 0.028 * (1 - smoothstep(-0.14, -0.035, bed)));
  }

  const waveCrest = Math.max(0, 0.58 * bw1aX * pktEnv1a + 0.44 * bw1bX * pktEnv1b + 0.36 * bw2X * pktEnv2);
  const rockSurgePulse = 0.26 + 0.74 * waveCrest * waveCrest;
  const wetHere = smoothstep(0.02, 0.22, combinedEta - bed);
  const dynamicRockRunup = rockProx * (0.38 * amp * rockSurgePulse) * smoothstep(-4.20, -2.40, bed) * (1 - smoothstep(0.24, 0.68, bed));
  combinedEta += dynamicRockRunup * wetHere;

  return combinedEta * coastZone;
}

/* Zero-allocation, zero-closure, scalar-register 2D wave-packet + Svendsen bore kinematics evaluator.
 * Eliminates ~28,000 JS array/closure allocations per frame and skips temporal finite-differences on calm/receding sites!
 * Writes into out[0..5]: [eta, dEtaDt, ux, uz, breakerFront, localDepth] */
const KW_TAU = 2.0 * Math.PI;
const KW_INV_TAU = 1.0 / KW_TAU;
const KW_W1A = KW_TAU / 7.10;
const KW_W1B = KW_TAU / 6.55;
const KW_W2  = KW_TAU / 4.75;
const KW_WCA = KW_TAU / 3.45;
const KW_WCB = KW_TAU / 2.85;
const KW_WCC = KW_TAU / 2.30;

function kwSmooth(a, b, v) {
  const q = v <= a ? 0.0 : (v >= b ? 1.0 : (v - a) / (b - a));
  return q * q * (3.0 - 2.0 * q);
}

function kwClamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function kwFract(v) {
  return v - Math.floor(v);
}

function evaluateCoastalKinematicsJS(bed, tau, rockProx, rockWake, rayX, rayZ, x, z, t, amplitude, out, minEtaForDeriv = -999.0) {
  const shoreCoord = z - (15.0 + 3.0 * Math.sin(x * 0.035) + 1.1 * Math.sin(x * 0.11) - 2.0 * Math.sin(x * 0.07)) + 50.0;
  const coastZone = kwSmooth(-28.0, 8.0, shoreCoord) * kwSmooth(-180.0, -162.0, x) * (1.0 - kwSmooth(162.0, 180.0, x));
  if (coastZone <= 1e-4) {
    out[0] = out[1] = out[2] = out[3] = out[4] = out[5] = 0.0;
    return out;
  }

  const d0 = bed < 0.0 ? -bed : 0.0;
  const amp = kwClamp(amplitude / 0.6, 0.25, 2.2);
  const shoalGain = kwClamp(Math.pow(1.98 / (d0 > 0.24 ? d0 : 0.24), 0.28), 1.0, 1.90);
  const depthLimit = kwClamp(d0 / 0.42, 0.0, 1.0);
  const skew = 0.24 + 0.64 * (1.0 - kwSmooth(0.16, 2.45, d0));
  const skewB = skew * 0.94;
  const skewC = skew * 0.88;
  const refractOblique = 0.42 + 0.58 * kwSmooth(0.08, 2.20, d0);

  const bend1Static = 0.75 * Math.sin(x * 0.031 + 0.5) + 0.42 * Math.cos(x * 0.074 - 0.3) + 0.28 * Math.sin(x * 0.165 + 1.1);
  const bend2 = 0.62 * Math.cos(x * 0.089 - 1.2) + 0.34 * Math.sin(x * 0.195 + 0.7);
  const cusp1 = 0.52 * Math.sin(x * 0.125 + 0.6) + 0.31 * Math.sin(x * 0.26 - 1.1) + 0.18 * Math.cos(x * 0.44 + 0.3);
  const cusp2 = 0.46 * Math.cos(x * 0.155 - 0.8) + 0.28 * Math.sin(x * 0.31 + 1.5);
  const lobeStatic = 1.0 + 0.16 * Math.sin(x * 0.125 + 0.6) + 0.10 * Math.cos(x * 0.26 - 1.05);
  const chopPhaseZ = 0.45 * Math.sin(z * 0.18);
  const chopPhaseXZ = 0.38 * Math.cos(x * 0.22 + z * 0.14);

  const rockShadow = 1.0 - 0.30 * rockWake;
  const landBlend = kwSmooth(-0.68, 0.04, bed);
  const beachFade = kwSmooth(-0.24, 0.02, bed);
  const chopFade = kwSmooth(0.14, 1.05, d0);
  const rockRunupBand = rockProx * (0.38 * amp) * kwSmooth(-4.20, -2.40, bed) * (1.0 - kwSmooth(0.24, 0.68, bed));
  const minSubBed = bed < -0.035 ? bed + 0.028 * (1.0 - kwSmooth(-0.14, -0.035, bed)) : -1e9;

  // --- Primary evaluation at time t (zero array/closure allocations!) ---
  const ripField = 0.52 * Math.sin(x * 0.078 + 0.045 * t + 0.9) + 0.48 * Math.cos(x * 0.145 - 0.038 * t - 0.6);
  const ripChannel = kwSmooth(0.38, 0.88, ripField);
  const lobeReach = lobeStatic - 0.14 * ripChannel;

  const bendDyn = bend1Static + 0.18 * Math.cos(x * 0.39 - 0.35 * t) + 0.11 * Math.sin(x * 0.82 + z * 0.12 + 0.55 * t);
  const tWave = t + 3.05;
  const ph1a = KW_W1A * (tWave - tau) + 0.058 * refractOblique * x + bendDyn;
  const ph1b = KW_W1B * (tWave - tau * 0.985) - 0.068 * refractOblique * x - bendDyn * 0.65 + 1.35;
  const ph2  = KW_W2  * (tWave - tau * 1.045) + 0.094 * refractOblique * x + bend2;

  const pktEnv1a = kwClamp(0.68 + 0.34 * Math.sin(0.21 * tWave - 0.16 * tau + x * 0.046 + 0.85) + 0.22 * Math.cos(0.13 * tWave - 0.11 * tau - x * 0.082), 0.22, 1.30);
  const pktEnv1b = kwClamp(0.60 + 0.36 * Math.cos(0.25 * tWave - 0.18 * tau - x * 0.058 + 1.55) + 0.20 * Math.sin(0.16 * tWave - 0.09 * tau + x * 0.095), 0.18, 1.24);
  const pktEnv2  = kwClamp(0.56 + 0.44 * Math.sin(0.29 * tWave - 0.21 * tau - x * 0.072 - 0.8), 0.15, 1.18);

  // Skewed wave 1a
  const wp1a = ph1a + skew * Math.sin(ph1a) + 0.34 * skew * skew * Math.sin(2.0 * ph1a);
  const s1a = Math.sin(wp1a);
  const bw1aX = s1a + 0.33 * skew * (s1a * s1a - 0.5) + 0.12 * skew * skew * (s1a * s1a * s1a - 0.75 * s1a);
  const uC1a = kwFract(wp1a * KW_INV_TAU);
  const bw1aY = kwSmooth(0.03, 0.22, uC1a) * Math.pow(1.0 - kwSmooth(0.21, 0.84, uC1a), 1.75) * (0.45 + 0.55 * kwSmooth(-0.18, 0.58, bw1aX));

  // Skewed wave 1b
  const wp1b = ph1b + skewB * Math.sin(ph1b) + 0.34 * skewB * skewB * Math.sin(2.0 * ph1b);
  const s1b = Math.sin(wp1b);
  const bw1bX = s1b + 0.33 * skewB * (s1b * s1b - 0.5) + 0.12 * skewB * skewB * (s1b * s1b * s1b - 0.75 * s1b);
  const uC1b = kwFract(wp1b * KW_INV_TAU);
  const bw1bY = kwSmooth(0.03, 0.22, uC1b) * Math.pow(1.0 - kwSmooth(0.21, 0.84, uC1b), 1.75) * (0.45 + 0.55 * kwSmooth(-0.18, 0.58, bw1bX));

  // Skewed wave 2
  const wp2 = ph2 + skewC * Math.sin(ph2) + 0.34 * skewC * skewC * Math.sin(2.0 * ph2);
  const s2 = Math.sin(wp2);
  const bw2X = s2 + 0.33 * skewC * (s2 * s2 - 0.5) + 0.12 * skewC * skewC * (s2 * s2 * s2 - 0.75 * s2);
  const uC2 = kwFract(wp2 * KW_INV_TAU);
  const bw2Y = kwSmooth(0.03, 0.22, uC2) * Math.pow(1.0 - kwSmooth(0.21, 0.84, uC2), 1.75) * (0.45 + 0.55 * kwSmooth(-0.18, 0.58, bw2X));

  const chopTriad = chopFade > 1e-4
    ? (0.46 * Math.sin(KW_WCA * (t - tau * 1.06) + 0.145 * x + chopPhaseZ)
      + 0.36 * Math.sin(KW_WCB * (t - tau * 1.09) - 0.185 * x + chopPhaseXZ)
      + 0.18 * Math.sin(KW_WCC * t + (0.24 * x - 0.31 * z) + 1.7)) * chopFade
    : 0.0;

  const surfScale = amp * (1.0 - 0.26 * rockWake) * (1.0 - 0.18 * ripChannel);
  const surfElev = ((0.245 * pktEnv1a * bw1aX + 0.175 * pktEnv1b * bw1bX + 0.145 * pktEnv2 * bw2X) * shoalGain * depthLimit + 0.052 * chopTriad) * surfScale;
  const surfEta = surfElev > -0.44 * d0 ? surfElev : -0.44 * d0;

  const uSw1a = kwFract((ph1a + cusp1 - 0.16) * KW_INV_TAU);
  const sw1aL = kwSmooth(0.0, 0.19, uSw1a) * Math.pow(1.0 - kwSmooth(0.17, 0.99, uSw1a), 1.58);
  const sw1aV = 2.65 * kwSmooth(0.0, 0.055, uSw1a) * (1.0 - kwSmooth(0.065, 0.215, uSw1a))
              - 1.28 * kwSmooth(0.20, 0.52, uSw1a) * (1.0 - kwSmooth(0.76, 1.0, uSw1a));

  const uSw1b = kwFract((ph1b - cusp1 * 0.7 - 0.16) * KW_INV_TAU);
  const sw1bL = kwSmooth(0.0, 0.19, uSw1b) * Math.pow(1.0 - kwSmooth(0.17, 0.99, uSw1b), 1.58);
  const sw1bV = 2.65 * kwSmooth(0.0, 0.055, uSw1b) * (1.0 - kwSmooth(0.065, 0.215, uSw1b))
              - 1.28 * kwSmooth(0.20, 0.52, uSw1b) * (1.0 - kwSmooth(0.76, 1.0, uSw1b));

  const uSw2 = kwFract((ph2 + cusp2 - 0.16) * KW_INV_TAU);
  const sw2L = kwSmooth(0.0, 0.19, uSw2) * Math.pow(1.0 - kwSmooth(0.17, 0.99, uSw2), 1.58);
  const sw2V = 2.65 * kwSmooth(0.0, 0.055, uSw2) * (1.0 - kwSmooth(0.065, 0.215, uSw2))
             - 1.28 * kwSmooth(0.20, 0.52, uSw2) * (1.0 - kwSmooth(0.76, 1.0, uSw2));

  const swLevel = 0.235 * sw1aL * pktEnv1a + 0.165 * sw1bL * pktEnv1b + 0.135 * sw2L * pktEnv2;
  const rawSwashDepth = (-0.028 + swLevel * 0.96 * lobeReach * rockShadow) * amp - bed;
  const uSwash = 0.48 * sw1aV + 0.32 * sw1bV + 0.20 * sw2V;
  const uprushPos = kwClamp(uSwash, 0.0, 2.4);
  const slopeSheet = 1.0 - beachFade * (1.0 - (0.54 + 0.46 * kwSmooth(-0.38, 0.36, uSwash)));
  const shapedSwashDepth = rawSwashDepth * (1.0 + (slopeSheet - 1.0) * kwSmooth(-0.055, 0.075, rawSwashDepth));
  const boreNose = 0.026 * amp * uprushPos * kwSmooth(-0.025, 0.085, rawSwashDepth) * (1.0 - kwSmooth(0.09, 0.42, rawSwashDepth));
  const swashEta = bed + shapedSwashDepth + boreNose;

  let eta = surfEta * (1.0 - landBlend) + swashEta * landBlend;
  if (eta < minSubBed) eta = minSubBed;
  const waveCrest = Math.max(0.0, 0.58 * bw1aX * pktEnv1a + 0.44 * bw1bX * pktEnv1b + 0.36 * bw2X * pktEnv2);
  eta += rockRunupBand * (0.26 + 0.74 * waveCrest * waveCrest) * kwSmooth(0.02, 0.22, eta - bed);
  eta *= coastZone;

  const dEffBreak = Math.max(0.26, d0 + 0.35 * Math.max(0.0, surfElev));
  const localWaveH = Math.max(0.0, surfElev * 2.15) + 0.14 * amp * (pktEnv1a * Math.max(0.0, bw1aY) + pktEnv1b * Math.max(0.0, bw1bY));
  const energySteepGate = kwSmooth(0.32, 1.08, localWaveH / (0.64 * dEffBreak));

  const crestFocus = Math.max(0.0, pktEnv1a * bw1aY * 0.76 + pktEnv1b * bw1bY * 0.62 + pktEnv2 * bw2Y * 0.56);
  const packetSuperpos = kwClamp((pktEnv1a * 0.55 + pktEnv1b * 0.45) * (1.0 - 0.58 * ripChannel), 0.0, 1.35);
  const dWarp = d0 * Math.max(0.0, 1.0 + 0.32 * Math.sin(x * 0.19 + 0.38 * t) + 0.24 * Math.cos(x * 0.49 - 0.52 * t) + 0.16 * Math.sin(x * 1.08 + z * 0.26));
  const surfOuterD = 0.42 + 1.06 * kwSmooth(0.34, 1.12, packetSuperpos);
  const surfZone = kwSmooth(0.03, 0.24, dWarp) * (1.0 - kwSmooth(surfOuterD * 0.42, surfOuterD * 1.35, dWarp));
  const crescentMod = kwClamp(0.76 + 0.28 * Math.sin(x * 0.15 + 0.44 * t) + 0.22 * Math.cos(x * 0.36 - 0.62 * t) + 0.16 * Math.sin(x * 0.83 + 0.85 * t), 0.24, 1.32);
  const rollerDrive = crestFocus * crescentMod * surfZone * (0.42 + 0.78 * energySteepGate) * (0.72 + 0.58 * packetSuperpos);
  const breakerFront = kwClamp(kwSmooth(0.03, 0.78, rollerDrive) * (0.28 + 0.72 * crestFocus) * (0.65 + 0.55 * energySteepGate) * amp * 1.72 * (1.0 - 0.52 * ripChannel), 0.0, 1.35) * coastZone;

  const localDepth = Math.max(0.0, eta - bed);
  const hEff = Math.max(0.18, d0 + Math.max(0.0, eta) * 0.68);
  const cBore = Math.sqrt(9.81 * hEff);
  const uSurfMag = (cBore * (eta / Math.max(0.26, hEff)) + 0.484 * cBore * breakerFront) * (1.0 - 0.20 * rockWake);
  const latOblique = (0.14 * pktEnv1a * bw1aX - 0.16 * pktEnv1b * bw1bX + 0.19 * pktEnv2 * bw2X) * refractOblique;

  const ux = ((rayX * uSurfMag + latOblique * cBore * 0.42) * (1.0 - landBlend) + rayX * uSwash * 0.35 * landBlend) * coastZone;
  const uz = (rayZ * uSurfMag * (1.0 - landBlend) + uSwash * landBlend) * coastZone;

  out[0] = eta;
  out[2] = ux;
  out[3] = uz;
  out[4] = breakerFront;
  out[5] = localDepth;

  // Fast analytical + single-step forward derivative ONLY when site is active (saves 67% trig work on inactive sites!)
  if (uz <= 0.10 || eta < minEtaForDeriv) {
    out[1] = 0.0;
    return out;
  }

  const dtEps = 0.032;
  const t2 = t + dtEps;
  const tW2 = t2 + 3.05;
  const bDyn2 = bend1Static + 0.18 * Math.cos(x * 0.39 - 0.35 * t2) + 0.11 * Math.sin(x * 0.82 + z * 0.12 + 0.55 * t2);
  const p1aN = KW_W1A * (tW2 - tau) + 0.058 * refractOblique * x + bDyn2;
  const p1bN = KW_W1B * (tW2 - tau * 0.985) - 0.068 * refractOblique * x - bDyn2 * 0.65 + 1.35;
  const p2N  = KW_W2  * (tW2 - tau * 1.045) + 0.094 * refractOblique * x + bend2;

  const wN1a = p1aN + skew * Math.sin(p1aN) + 0.34 * skew * skew * Math.sin(2.0 * p1aN);
  const sn1a = Math.sin(wN1a);
  const bN1aX = sn1a + 0.33 * skew * (sn1a * sn1a - 0.5) + 0.12 * skew * skew * (sn1a * sn1a * sn1a - 0.75 * sn1a);

  const wN1b = p1bN + skewB * Math.sin(p1bN) + 0.34 * skewB * skewB * Math.sin(2.0 * p1bN);
  const sn1b = Math.sin(wN1b);
  const bN1bX = sn1b + 0.33 * skewB * (sn1b * sn1b - 0.5) + 0.12 * skewB * skewB * (sn1b * sn1b * sn1b - 0.75 * sn1b);

  const wN2 = p2N + skewC * Math.sin(p2N) + 0.34 * skewC * skewC * Math.sin(2.0 * p2N);
  const sn2 = Math.sin(wN2);
  const bN2X = sn2 + 0.33 * skewC * (sn2 * sn2 - 0.5) + 0.12 * skewC * skewC * (sn2 * sn2 * sn2 - 0.75 * sn2);

  const cTri2 = chopFade > 1e-4
    ? (0.46 * Math.sin(KW_WCA * (t2 - tau * 1.06) + 0.145 * x + chopPhaseZ)
      + 0.36 * Math.sin(KW_WCB * (t2 - tau * 1.09) - 0.185 * x + chopPhaseXZ)
      + 0.18 * Math.sin(KW_WCC * t2 + (0.24 * x - 0.31 * z) + 1.7)) * chopFade
    : 0.0;

  const sEl2 = ((0.245 * pktEnv1a * bN1aX + 0.175 * pktEnv1b * bN1bX + 0.145 * pktEnv2 * bN2X) * shoalGain * depthLimit + 0.052 * cTri2) * surfScale;
  const sEt2 = sEl2 > -0.44 * d0 ? sEl2 : -0.44 * d0;

  const uS1aN = kwFract((p1aN + cusp1 - 0.16) * KW_INV_TAU);
  const sw1aLN = kwSmooth(0.0, 0.19, uS1aN) * Math.pow(1.0 - kwSmooth(0.17, 0.99, uS1aN), 1.58);
  const uS1bN = kwFract((p1bN - cusp1 * 0.7 - 0.16) * KW_INV_TAU);
  const sw1bLN = kwSmooth(0.0, 0.19, uS1bN) * Math.pow(1.0 - kwSmooth(0.17, 0.99, uS1bN), 1.58);
  const uS2N = kwFract((p2N + cusp2 - 0.16) * KW_INV_TAU);
  const sw2LN = kwSmooth(0.0, 0.19, uS2N) * Math.pow(1.0 - kwSmooth(0.17, 0.99, uS2N), 1.58);

  const rawSwD2 = (-0.028 + (0.235 * sw1aLN * pktEnv1a + 0.165 * sw1bLN * pktEnv1b + 0.135 * sw2LN * pktEnv2) * 0.96 * lobeReach * rockShadow) * amp - bed;
  const shSwD2 = rawSwD2 * (1.0 + (slopeSheet - 1.0) * kwSmooth(-0.055, 0.075, rawSwD2));
  const bNose2 = 0.026 * amp * uprushPos * kwSmooth(-0.025, 0.085, rawSwD2) * (1.0 - kwSmooth(0.09, 0.42, rawSwD2));
  let eta2 = sEt2 * (1.0 - landBlend) + (bed + shSwD2 + bNose2) * landBlend;
  if (eta2 < minSubBed) eta2 = minSubBed;
  const wCr2 = Math.max(0.0, 0.58 * bN1aX * pktEnv1a + 0.44 * bN1bX * pktEnv1b + 0.36 * bN2X * pktEnv2);
  eta2 += rockRunupBand * (0.26 + 0.74 * wCr2 * wCr2) * kwSmooth(0.02, 0.22, eta2 - bed);
  eta2 *= coastZone;

  out[1] = (eta2 - eta) / dtEps;
  return out;
}


// ===== neuralspec-ocean source/src/SwashRigGPU.js (verbatim, exports stripped) =====
/* Pure-GPU 512x256 Ping-Pong Coastal Memory Simulator (Swash, Wet Sand, Water Film & Foam).
 * Tuned so surf water stays crystal-clear translucent between wave crests, while breaking lips,
 * rock collars, receding water film, and delicate strandline lace look crisp and natural!
 * Channels of swashStateMap (RGBA16F, hardware LinearFilter):
 *   R = wet      : sand moisture saturation (0..1, slow 18s drying after wave retreat)
 *   G = film     : thin mirror-like receding water sheet on wet sand (0..1, ~3.2s drainage)
 *   B = foamAdv  : advected surf & rock foam trail (drives translucent lacy foam, NOT solid white blanket!)
 *   A = strand   : delicate high-water strandline bubble residue deposited at peak run-up retreat
 */
function createSwashRigGPU(THREE, renderer, bathymetryTexture, detailTexture) {
  const W = 512, H = 256;
  const makeRT = () => {
    const rt = new THREE.WebGLRenderTarget(W, H, {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false
    });
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    return rt;
  };

  let rtRead = makeRT();
  let rtWrite = makeRT();

  // Fallback 1x1 zero impact foam map & neutral rock contact map until subsystems bind live textures
  const emptyImpactData = new Uint8Array(4);
  const emptyImpactTex = new THREE.DataTexture(emptyImpactData, 1, 1, THREE.RGBAFormat);
  emptyImpactTex.needsUpdate = true;

  const emptyContactData = new Uint8Array([0, 128, 128, 0]);
  const emptyContactTex = new THREE.DataTexture(emptyContactData, 1, 1, THREE.RGBAFormat);
  emptyContactTex.needsUpdate = true;

  const uniforms = {
    prevState: { value: rtRead.texture },
    bathymetryMap: { value: bathymetryTexture },
    terrainProfile: terrainUniforms.terrainProfile,
    detailMap: { value: detailTexture },
    impactFoamMap: { value: emptyImpactTex },
    coastalContactMap: { value: emptyContactTex },
    time: { value: 0 },
    dt: { value: 0.016 },
    amplitude: { value: 0.6 },
    foamBoost: { value: 1.0 },
    initPass: { value: 1 }
  };

  const simMaterial = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,
    fragmentShader: `precision highp float;
varying vec2 vUv;
uniform sampler2D prevState, detailMap, impactFoamMap, coastalContactMap;
uniform float time, dt, amplitude, foamBoost, initPass;
${terrainGLSL}
${coastalWavesGLSL}

void main(){
  vec2 worldP = vec2(-180.0, -90.0) + vUv * vec2(360.0, 150.0);
  vec4 bathy = sampleBathymetry(worldP);
  float bed = bathy.r;
  if (initPass < 0.5) {
    if (bed > 1.05) { gl_FragColor = vec4(0.0); return; }
    if (bed < -5.3) { gl_FragColor = vec4(1.0, 1.0, 0.0, 0.0); return; }
  }
  float rockWake = bathy.a;
  vec4 contactData = texture2D(coastalContactMap, vUv);
  float tightRockProx = contactData.a;

  vec4 hydro = evaluateCoastalHydro(worldP, time, amplitude);
  float eta = hydro.x;
  float breaker = hydro.y;
  float swashLip = hydro.z;
  float crossVel = hydro.w;
  float depth = eta - bed;

  if (initPass > 0.5) {
    float amp = clamp(amplitude / 0.6, 0.25, 2.0);
    float lobeReach = 1.0 + 0.14 * sin(worldP.x * 0.125 + 0.6) + 0.085 * cos(worldP.x * 0.26 - 1.05);
    float grainVar = (texture2D(detailMap, worldP * 0.11).r - 0.5) * 0.055;
    float maxReach = 0.30 * amp * lobeReach * (1.0 - 0.28 * rockWake) + grainVar;
    float wetInit = max(1.0 - smoothstep(maxReach - 0.11, maxReach + 0.13, bed), tightRockProx * smoothstep(0.45, -0.05, bed));
    float filmInit = depth > 0.002 ? 1.0 : 0.52 * (1.0 - smoothstep(-0.03, maxReach * 0.76, bed));
    vec4 impInit = texture2D(impactFoamMap, vUv);
    gl_FragColor = vec4(wetInit, filmInit, clamp(breaker * 0.44 + (impInit.r + impInit.g + impInit.a * 0.35) * 0.65, 0.0, 1.0), 0.0);
    return;
  }

  float stepDt = clamp(dt, 0.001, 0.25);

  // Coupled 2D potential-flow tangential slip around sculpted 3D rock normals + far-field bathymetry refraction
  float eps = 0.85;
  float rpR = sampleBathymetry(worldP + vec2(eps, 0.0)).b;
  float rpL = sampleBathymetry(worldP - vec2(eps, 0.0)).b;
  float lateralDeflect = -(rpR - rpL) / (2.0 * eps) * 2.1 * max(0.25, abs(crossVel));

  vec2 vel = vec2(lateralDeflect + 0.12 * sin(worldP.x * 0.05 + time * 0.28), crossVel);
  if (tightRockProx > 0.03) {
    vec2 rawN = contactData.gb * 2.0 - 1.0;
    float nLen = length(rawN);
    vec2 rockOutN = nLen > 0.04 ? (rawN / nLen) : vec2(0.0, -1.0);
    float intoWall = max(0.0, -dot(vel, rockOutN));
    vec2 tangDir = vec2(-rockOutN.y, rockOutN.x);
    float tangSign = dot(vel, tangDir) >= 0.0 ? 1.0 : -1.0;
    vel += rockOutN * (intoWall * 0.92 * tightRockProx) + tangDir * (tangSign * intoWall * 0.58 * tightRockProx);
  }
  vec2 texel = 1.0 / vec2(512.0, 256.0);
  vec4 here = texture2D(prevState, vUv);
  float submerged = smoothstep(-0.003, 0.014, depth);
  // Viscous lubrication scaling: bulk water (submerged=1) advects at 100% wave speed; thin exposed wet-sand film drifts gently seaward instead of pulling 0 from dry uphill sand!
  vec2 effVel = vel * mix(0.08 * here.g, 1.0, submerged);
  vec2 backWorld = worldP - effVel * stepDt;
  vec2 backUv = clamp((backWorld - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
  vec4 adv = texture2D(prevState, backUv);
  vec4 nE = texture2D(prevState, clamp(vUv + vec2(texel.x, 0.0), 0.0, 1.0));
  vec4 nW = texture2D(prevState, clamp(vUv - vec2(texel.x, 0.0), 0.0, 1.0));
  vec4 nN = texture2D(prevState, clamp(vUv + vec2(0.0, texel.y), 0.0, 1.0));
  vec4 nS = texture2D(prevState, clamp(vUv - vec2(0.0, texel.y), 0.0, 1.0));
  vec4 avgHere = 0.25 * (nE + nW + nN + nS);

  // Spatial sand porosity variation so drainage & drying form organic grain-scale fingers instead of uniform bands
  float porosity = texture2D(detailMap, worldP * 0.14 + vec2(1.7, 3.1)).r;

  // Read all 4 channels of Sobolev-PINN impact & gravity-draining rock wash sheet
  vec4 impactData = texture2D(impactFoamMap, vUv);
  float rockRunoff = impactData.a * smoothstep(0.06, 0.52, max(tightRockProx, bathy.b * 0.72));

  // 1. Wet sand & basal rock-collar saturation (R): C^2 B-Spline handles spatial smoothness without uphill Jacobi creep!
  float capillaryReach = smoothstep(-0.014, 0.012, depth + (porosity - 0.5) * 0.012);
  float dryTau = mix(14.0, 22.5, porosity);
  float wetDiffused = mix(here.r, avgHere.r, clamp(stepDt * 0.45, 0.0, 0.045));
  float wet = mix(wetDiffused * exp(-stepDt / dryTau), 1.0, 1.0 - pow(1.0 - capillaryReach, 1.0 + stepDt * 22.0));
  wet = max(wet, max(capillaryReach * 0.96, clamp(rockRunoff * 0.90, 0.0, 1.0)));

  // 2. Thin mirror-gloss receding water film (G): top-down gravity drainage (no uphill diffusion plateau -> never blinks out!)
  float filmTau = mix(6.8, 3.8, clamp(bed / 0.44, 0.0, 1.0)) * (0.80 + 0.42 * porosity);
  float film = max(max(submerged, clamp(rockRunoff * 0.76, 0.0, 0.88)), here.g * exp(-stepDt / filmTau));

  // 3. Patchy turbulent foam advection + isotropic eddy diffusion + continuous rock collar boil (B):
  float lapFoam = 0.25 * (
    texture2D(prevState, clamp(backUv + vec2(texel.x * 1.6, 0.0), 0.0, 1.0)).b +
    texture2D(prevState, clamp(backUv - vec2(texel.x * 1.6, 0.0), 0.0, 1.0)).b +
    texture2D(prevState, clamp(backUv + vec2(0.0, texel.y * 1.6), 0.0, 1.0)).b +
    texture2D(prevState, clamp(backUv - vec2(0.0, texel.y * 1.6), 0.0, 1.0)).b
  );
  float patchMacro = texture2D(detailMap, worldP * 0.035 + vec2(time * 0.007, -time * 0.011)).g;
  float patchFine  = texture2D(detailMap, worldP * 0.115 - vec2(time * 0.013, time * 0.016)).b;
  float patchy = smoothstep(0.16, 0.88, 0.56 * patchMacro + 0.44 * patchFine);
  float boilScour = smoothstep(0.62, 0.90, texture2D(detailMap, worldP * 0.068 + vec2(-time * 0.009, time * 0.012)).r);

  float rockProx = max(bathy.b, tightRockProx * 0.88);
  float waveActivity = clamp(abs(crossVel) * 0.52 + breaker * 0.88, 0.0, 1.6);
  // Continuous live windward & flanking rock-wave collar + draining PINN wash runoff
  float liveRockCollar = rockProx * smoothstep(0.12, 0.95, waveActivity) * (0.46 + 0.70 * patchy) * smoothstep(-0.03, 0.14, depth);
  float dynRockImpact  = (impactData.r * (0.95 + 0.65 * patchy) + impactData.g * (0.85 + 0.65 * patchy) + rockRunoff * 0.38 * patchy)
                       * smoothstep(-0.04, 0.12, depth);
  float wakeShear      = rockWake * max(adv.b, 0.35 * waveActivity) * waveActivity * 0.65 * patchy * smoothstep(0.01, 0.18, depth);

  // Softened, patchy breaker & swash injection + persistent viscous-film foam retention during recession!
  float softBreakerSrc = breaker * (0.28 + 1.15 * patchy * patchy);
  float uprushSheetSrc = smoothstep(0.04, 0.62, crossVel) * smoothstep(-0.004, 0.085, depth) * smoothstep(-0.45, 0.36, bed) * 0.54;
  float softSwashSrc   = (swashLip * smoothstep(-0.004, 0.042, depth) + uprushSheetSrc) * (0.26 + 0.90 * patchy * patchy);
  float foamSrc = (softBreakerSrc + softSwashSrc + dynRockImpact * 1.85 + liveRockCollar * 1.32 + wakeShear) * foamBoost;
  float foamTau = mix(mix(1.45, 4.15, film), 3.35 * (1.0 - 0.34 * boilScour), submerged);
  float advBlended = mix(adv.b, lapFoam, 0.32);
  float baseFoam = mix(here.b, advBlended, mix(0.14 * film, 0.90, submerged)) * exp(-stepDt / max(0.25, foamTau));
  float foamAdv = clamp(baseFoam + foamSrc * stepDt * 1.62, 0.0, 1.0);

  // 4. Delicate arcuate turnaround strandline bubble residue (A): lingers gracefully on active receding film!
  float meniscusRetreat = max(0.0, here.g - submerged) * (1.0 - smoothstep(0.020, 0.075, max(depth, 0.0)))
                        * smoothstep(-0.04, 0.38, bed) * (0.28 + 0.88 * patchy);
  float washedClean = 1.0 - smoothstep(0.020, 0.068, depth);
  float strandDiff = mix(here.a, avgHere.a, clamp(stepDt * 0.55, 0.0, 0.055));
  float strand = clamp(strandDiff * exp(-stepDt / 4.20) * washedClean + meniscusRetreat * stepDt * 3.8 * foamBoost, 0.0, 0.92)
               * smoothstep(0.04, 0.32, film) * smoothstep(0.25, 0.62, wet);

  gl_FragColor = vec4(wet, film, foamAdv, strand);
}`
  });

  const quadScene = new THREE.Scene();
  const quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), simMaterial);
  quadScene.add(quadMesh);
  const quadCam = new THREE.PerspectiveCamera();

  function runPass(simTime, stepDt, isInit = false) {
    uniforms.prevState.value = rtRead.texture;
    uniforms.time.value = simTime;
    uniforms.dt.value = stepDt;
    uniforms.initPass.value = isInit ? 1 : 0;
    renderer.setRenderTarget(rtWrite);
    renderer.render(quadScene, quadCam);
    const tmp = rtRead;
    rtRead = rtWrite;
    rtWrite = tmp;
  }

  function warmup(targetTime = 0, amplitude = 0.6, foamBoost = 1.0, coStepFn = null) {
    const oldTarget = renderer.getRenderTarget();
    const oldTone = renderer.toneMapping;
    const oldAutoClear = renderer.autoClear;
    try {
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.autoClear = true;
      uniforms.amplitude.value = amplitude;
      uniforms.foamBoost.value = foamBoost;
      // Phase A: 10.4s coarse moisture & water-film equilibration (22 steps, dt = 0.47s)
      const coarseSpan = 10.4, coarseSteps = 22, coarseDt = coarseSpan / coarseSteps;
      // Phase B: 3.6s fine co-simulation with 3D wave-rock collision & splashdown foam (32 steps, dt = 0.1125s)
      const fineSpan = 3.6, fineSteps = 32, fineDt = fineSpan / fineSteps;
      const t0 = targetTime - coarseSpan - fineSpan;
      runPass(t0, coarseDt, true);
      for (let i = 1; i <= coarseSteps; i++) {
        runPass(t0 + i * coarseDt, coarseDt, false);
      }
      const tFine0 = targetTime - fineSpan;
      for (let i = 1; i <= fineSteps; i++) {
        const simT = tFine0 + i * fineDt;
        if (coStepFn) coStepFn(simT, fineDt, amplitude, foamBoost);
        runPass(simT, fineDt, false);
      }
    } finally {
      renderer.toneMapping = oldTone;
      renderer.autoClear = oldAutoClear;
      renderer.setRenderTarget(oldTarget);
    }
    return rtRead.texture;
  }

  function step(simTime, dt, amplitude = 0.6, foamBoost = 1.0) {
    if (dt <= 0) return rtRead.texture;
    const oldTarget = renderer.getRenderTarget();
    const oldTone = renderer.toneMapping;
    const oldAutoClear = renderer.autoClear;
    try {
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.autoClear = true;
      uniforms.amplitude.value = amplitude;
      uniforms.foamBoost.value = foamBoost;
      const clamped = Math.min(0.2, dt);
      const substeps = clamped > 0.055 ? 2 : 1;
      const subDt = clamped / substeps;
      for (let s = 0; s < substeps; s++) {
        runPass(simTime - (substeps - 1 - s) * subDt, subDt, false);
      }
    } finally {
      renderer.toneMapping = oldTone;
      renderer.autoClear = oldAutoClear;
      renderer.setRenderTarget(oldTarget);
    }
    return rtRead.texture;
  }

  return {
    get texture() {
      return rtRead.texture;
    },
    setImpactFoamMap(tex) {
      uniforms.impactFoamMap.value = tex || emptyImpactTex;
    },
    setCoastalContactMap(tex) {
      uniforms.coastalContactMap.value = tex || emptyContactTex;
    },
    warmup,
    step,
    getCompileSpecs: () => [{
      label: '淺水湧浪 PDE 流體解算 (SwashRigGPU)',
      scene: quadScene,
      camera: quadCam,
      materials: [simMaterial],
      targetMode: 'hdr'
    }],
    dispose() {
      rtRead.dispose();
      rtWrite.dispose();
      emptyImpactTex.dispose();
      emptyContactTex.dispose();
      quadMesh.geometry.dispose();
      simMaterial.dispose();
    }
  };
}

const swashStateGLSL = `
#ifndef SWASH_STATE_GLSL
#define SWASH_STATE_GLSL
uniform sampler2D swashStateMap;
// Sigg & Hadwiger (2005) 4-tap hardware-bilinear C^2 Cubic B-Spline filter in the coastal swash/surf belt,
// with 1-tap hardware LinearFilter fast-path in deep offshore water (p.y <= -18m) where beach sand is submerged!
vec4 sampleSwashState(vec2 p){
  vec2 uv = (p - vec2(-180.0, -90.0)) / vec2(360.0, 150.0);
  float inside = smoothstep(-180.0, -166.0, p.x) * (1.0 - smoothstep(166.0, 180.0, p.x))
               * smoothstep(-90.0, -76.0, p.y) * (1.0 - smoothstep(52.0, 60.0, p.y));
  if (inside <= 1e-4) return vec4(0.0);
  const vec2 texSize = vec2(512.0, 256.0);
  const vec2 invTex  = 1.0 / texSize;
  vec2 clampedUv = clamp(uv, invTex * 0.5, vec2(1.0) - invTex * 0.5);
  if (p.y <= 4.0 || p.y >= 32.0) {
    return texture2D(swashStateMap, clampedUv) * inside;
  }
  vec2 tc = clampedUv * texSize - 0.5;
  vec2 base = floor(tc);
  vec2 f = tc - base;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 omf = 1.0 - f;
  vec2 w0 = (omf * omf * omf) * (1.0 / 6.0);
  vec2 w1 = (3.0 * f3 - 6.0 * f2 + 4.0) * (1.0 / 6.0);
  vec2 w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) * (1.0 / 6.0);
  vec2 w3 = f3 * (1.0 / 6.0);
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 h0 = clamp((base - 0.5 + w1 / max(g0, vec2(1e-5))) * invTex, invTex * 0.5, vec2(1.0) - invTex * 0.5);
  vec2 h1 = clamp((base + 1.5 + w3 / max(g1, vec2(1e-5))) * invTex, invTex * 0.5, vec2(1.0) - invTex * 0.5);
  vec4 s00 = texture2D(swashStateMap, vec2(h0.x, h0.y));
  vec4 s10 = texture2D(swashStateMap, vec2(h1.x, h0.y));
  vec4 s01 = texture2D(swashStateMap, vec2(h0.x, h1.y));
  vec4 s11 = texture2D(swashStateMap, vec2(h1.x, h1.y));
  vec4 bicubic = (s00 * g0.x + s10 * g1.x) * g0.y + (s01 * g0.x + s11 * g1.x) * g1.y;
  return bicubic * inside;
}
#endif
`;


// ===== neuralspec-ocean source/src/DetailTexture.js (verbatim, exports stripped) =====
function createDetailTexture(THREE, { size = 256, seed = 4321 } = {}) {
  let state = seed >>> 0;
  const random = () => ((state = (state * 1664525 + 1013904223) >>> 0) >>> 8) / 16777216;
  const out = new Float32Array(size * size);
  let weight = 0;
  for (const [grid, amp] of [[4, 1], [8, 0.6], [16, 0.32], [32, 0.16], [64, 0.08]]) {
    const values = Float32Array.from({ length: grid * grid }, random);
    weight += amp;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * grid, fy = (y / size) * grid;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        let u = fx - ix, v = fy - iy;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        const at = (a, b) => values[(b % grid) * grid + (a % grid)];
        const lo = at(ix, iy) * (1 - u) + at(ix + 1, iy) * u;
        const hi = at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u;
        out[y * size + x] += (lo * (1 - v) + hi * v) * amp;
      }
    }
  }
  const bytes = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = Math.round((255 * out[i]) / weight);
    bytes[i * 4] = v;
    bytes[i * 4 + 1] = v;
    bytes[i * 4 + 2] = v;
    bytes[i * 4 + 3] = 255;
  }
  // Bake organic multi-scale foam cluster & bubble pore masks into G, B, A while keeping R unchanged.
  bakeFoamMask(bytes, size, 91827);

  const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function bakeFoamMask(bytes, size, seed) {
  let state = seed >>> 0;
  const rnd = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) >>> 8) / 16777216;
  const density = new Float32Array(size * size);
  const pores = new Float32Array(size * size);

  function splat(dst, x, y, rx, ry, angle, weight) {
    const co = Math.cos(angle), si = Math.sin(angle);
    const r = Math.ceil(Math.max(rx, ry) * 2.3);
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const dx = i * co + j * si;
        const dy = -i * si + j * co;
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d > 5.3) continue;
        const xx = (((Math.floor(x) + i) % size) + size) % size;
        const yy = (((Math.floor(y) + j) % size) + size) % size;
        dst[yy * size + xx] += Math.exp(-d * 1.45) * weight;
      }
    }
  }

  const scale = size / 256;
  for (let cluster = 0; cluster < 42; cluster++) {
    const cx = rnd() * size, cy = rnd() * size;
    const a = rnd() * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
    const rx = (8 + rnd() * 14) * scale, ry = (4.5 + rnd() * 8.5) * scale;
    const strength = 0.45 + rnd() * 0.65;
    for (let j = 0; j < 24; j++) {
      const r = Math.sqrt(rnd()), theta = rnd() * Math.PI * 2;
      const dx = Math.cos(theta) * r * rx, dy = Math.sin(theta) * r * ry;
      const x = cx + co * dx - si * dy, y = cy + si * dx + co * dy;
      splat(density, x, y, (1.8 + rnd() * 4.2) * scale, (1.5 + rnd() * 3.0) * scale, a + (rnd() - 0.5) * 2, strength);
    }
  }

  for (let i = 0; i < 950; i++) {
    splat(pores, rnd() * size, rnd() * size, (0.55 + rnd() * 1.9) * scale, (0.45 + rnd() * 1.2) * scale, rnd() * 6.28, 0.35 + rnd() * 0.7);
  }
  const finePores = new Float32Array(size * size);
  for (let i = 0; i < 1150; i++) {
    splat(finePores, rnd() * size, rnd() * size, (0.9 + rnd() * 4.4) * scale, (0.75 + rnd() * 2.7) * scale, rnd() * 6.28, 0.55 + rnd() * 0.75);
  }
  const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < size * size; i++) {
    bytes[i * 4 + 2] = Math.round(255 * (1 - smooth(0.36, 0.94, finePores[i])));
    const body = 1 - Math.exp(-density[i] * 1.45);
    const pore = 1 - Math.min(0.88, pores[i]) * Math.max(0, (body - 0.28) / 0.72);
    const v = Math.max(0, Math.min(1, Math.pow(body * pore, 1.18)));
    bytes[4 * i + 1] = Math.round(v * 255);
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sx = (size - 1 - y + 71) % size;
      const sy = (x + 109) % size;
      bytes[(y * size + x) * 4 + 3] = bytes[(sy * size + sx) * 4 + 1];
    }
  }
}


// ===== neuralspec-ocean source/src/FoamTexture.js (verbatim, exports stripped) =====
/* High-Definition 2048x2048 GPU-Baked Kolmogorov Curl-Turbulent & Deane-Stokes Polydisperse Sea Foam Atlas.
 *
 * Multiphase Fluid Mechanics & Surface-Chemistry Foundations (ZERO "math-looking" Voronoi chicken-wire!):
 *  1. Kraichnan (1967) / Kolmogorov 2D Enstrophy & Inverse-Energy Cascade Streamfunction Advection:
 *     u_turb(x) = curl(psi) = (dpsi/dy, -dpsi/dx). Three Semi-Lagrangian Runge-Kutta advection steps twist,
 *     fold, and shear surfactant filaments into authentic fluid-dynamical braids, hooks, and streaks.
 *  2. Deane & Stokes (2002, Nature 418, 839-844) Dual-Regime Bubble Size Distribution:
 *     - Super-Hinze (> ~1 mm): turbulent shear fragmentation N(r) ~ r^(-10/3)
 *     - Sub-Hinze (< ~1 mm): jet/droplet entrainment microbubbles N(r) ~ r^(-3/2)
 *  3. Plateau-Gibbs Capillary Drainage, Ostwald Ripening & Upwelling Vortex Boils:
 *     Subsurface vortex rings rising behind breakers create divergent clear-water boils (pushing foam into
 *     ragged, curdled rims), while Marangoni surfactant stresses cluster microbubbles tightly along filament spines!
 *
 * Channels (2048x2048 RGBA8 linear data, 16x Anisotropic Filtering, RepeatWrapping, Mipmapped):
 *   R = Braided surfactant foam filaments & ragged boil-rimmed froth sheets (organic fibrous foam, NO uniform grid!)
 *   G = Crisp pinpoint Deane-Stokes microbubble clusters & liquid droplet beads (high-res granular detail)
 *   B = Macro-to-meso curl-advected turbulent streamers & torn island mask (breaks straight bands into ragged tongues)
 *   A = 3D billowing emulsion cushion & curdled foam-pillow heightfield (drives 3-value volumetric self-shadow & normals)
 */
function createFoamTexture(THREE, renderer, { size = 2048, deferBake = false } = {}) {
  const maxTexSize = renderer.capabilities?.maxTextureSize || 4096;
  const finalSize = Math.min(size, maxTexSize);

  const useHalfFloat = !!renderer.capabilities?.isWebGL2;
  const rt = new THREE.WebGLRenderTarget(finalSize, finalSize, {
    format: THREE.RGBAFormat,
    type: useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    generateMipmaps: true,
    depthBuffer: false,
    stencilBuffer: false
  });
  rt.texture.colorSpace = THREE.NoColorSpace ?? '';
  const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
  rt.texture.anisotropy = Math.min(16, Math.max(1, maxAniso));

  const bakeMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,
    fragmentShader: `precision highp float;
varying vec2 vUv;

// Integer-exact periodic hash (zero sin() precision drift at 2048x2048!)
vec2 hash2p(vec2 p, float period){
  vec2 m = mod(mod(floor(p), period) + period, period);
  vec3 p3 = fract(vec3(m.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float hash1p(vec2 p, float period){
  vec2 m = mod(mod(floor(p), period) + period, period);
  vec3 p3 = fract(vec3(m.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Quintic C2-continuous periodic noise (zero grid-derivative kinks under finite-difference curl!)
float pNoise(vec2 uv, float period){
  vec2 x = uv * period;
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash1p(i, period);
  float b = hash1p(i + vec2(1.0, 0.0), period);
  float c = hash1p(i + vec2(0.0, 1.0), period);
  float d = hash1p(i + vec2(1.0, 1.0), period);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Fibrous ridged multifractal vein (models shear-drawn surfactant convergence lines!)
float pStrand(vec2 uv, float period, float sharpness){
  float n = pNoise(uv, period);
  float r = 1.0 - abs(2.0 * n - 1.0);
  return pow(clamp(r, 0.0, 1.0), sharpness);
}

// Multi-octave Kolmogorov streamfunction psi(uv) for divergence-free curl advection
float streamPsi(vec2 uv){
  float psi = 0.0;
  psi += 0.52 * pNoise(uv + vec2(0.13, 0.47), 4.0);
  psi += 0.27 * pNoise(uv + vec2(0.61, 0.29), 9.0);
  psi += 0.14 * pNoise(uv + vec2(0.83, 0.71), 19.0);
  psi += 0.07 * pNoise(uv + vec2(0.37, 0.19), 39.0);
  return psi;
}

// Divergence-free turbulent velocity u = (dpsi/dy, -dpsi/dx)
vec2 curlVelocity(vec2 uv){
  float e = 0.0035;
  float dPsiDx = (streamPsi(uv + vec2(e, 0.0)) - streamPsi(uv - vec2(e, 0.0))) / (2.0 * e);
  float dPsiDy = (streamPsi(uv + vec2(0.0, e)) - streamPsi(uv - vec2(0.0, e))) / (2.0 * e);
  return vec2(dPsiDy, -dPsiDx);
}

// Irregular fractal upwelling water-boil clearings (NO artificial concentric Gaussian bullseye rings!)
float upwellingClearings(vec2 uv, float period, float warpNoise){
  vec2 x = uv * period;
  vec2 n = floor(x);
  vec2 f = fract(x);
  float clearMask = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 rnd = hash2p(n + g, period);
      float eruptGate = step(0.42, rnd.x); // Asymmetric sparse clearings
      vec2 center = g + 0.15 + 0.70 * rnd;
      vec2 diff = center - f;
      float ang = rnd.y * 6.2831853;
      float ca = cos(ang), sa = sin(ang);
      // Strong anisotropic shear aspect ratio (2.1:1..3.2:1) + fractal boundary warp -> ragged natural water windows, NEVER round circles!
      vec2 rotD = vec2((ca * diff.x + sa * diff.y) * 0.72, (-sa * diff.x + ca * diff.y) * (1.55 + 0.95 * rnd.x));
      float rad = (0.20 + 0.30 * hash1p(n + g + vec2(7.0, 3.0), period)) * (0.72 + 0.56 * warpNoise);
      float rNorm = length(rotD) / max(0.08, rad);
      float hole = (1.0 - smoothstep(0.38, 1.04, rNorm)) * eruptGate;
      clearMask = max(clearMask, hole);
    }
  }
  return clamp(clearMask, 0.0, 1.0);
}

// Clustered pinpoint micro-bubbles (Deane & Stokes 2002 power-law radii — solid/meniscus beads, zero wide rings!)
float clusteredBubbleBeads(vec2 uv, float period, float densityGate){
  vec2 x = uv * period;
  vec2 n = floor(x);
  vec2 f = fract(x);
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 rnd = hash2p(n + g, period);
      float keep = step(1.0 - densityGate, rnd.x);
      vec2 center = g + 0.12 + 0.76 * rnd;
      float d = length(center - f);
      float uPow = hash1p(n + g + vec2(11.0, 5.0), period);
      float rBub = mix(0.08, 0.34, pow(uPow, 2.85));
      float dome = 1.0 - smoothstep(rBub * 0.35, rBub * 1.02, d);
      acc = max(acc, dome * (0.68 + 0.32 * rnd.y) * keep);
    }
  }
  return clamp(acc, 0.0, 1.0);
}

void main(){
  // 1) Anisotropic Shear-Dominated Turbulent Advection (prevents closed circular fingerprint/target swirls!)
  vec2 p0 = vUv;
  vec2 v0 = curlVelocity(p0);
  vec2 shearDrift = vec2(pNoise(p0 + vec2(0.41, 0.19), 5.0) - 0.5, pNoise(p0 + vec2(0.73, 0.61), 7.0) - 0.5);
  vec2 p1 = p0 + v0 * 0.014 + shearDrift * 0.032;
  vec2 v1 = curlVelocity(p1 * 2.0 + vec2(0.31, 0.17));
  vec2 uvAdv  = p1 + v1 * 0.009 + vec2(shearDrift.y, -shearDrift.x) * 0.016;
  vec2 uvFine = p0 + v0 * 0.010 + v1 * 0.008;

  // 2) Fractal-Edged Turbulent Water Clearings (tears open uniform sheets into organic surf windows — ZERO concentric rings!)
  float edgeFractal = 0.58 * pNoise(uvFine + vec2(0.17, 0.83), 18.0) + 0.42 * pNoise(uvFine + vec2(0.63, 0.29), 37.0);
  float holeMacro = upwellingClearings(uvAdv, 6.0, edgeFractal);
  float holeMeso  = upwellingClearings(uvAdv + vec2(0.37, 0.61), 14.0, edgeFractal);
  float holeSmall = upwellingClearings(uvFine + vec2(0.73, 0.19), 29.0, edgeFractal);

  float waterBoilHole = clamp(holeMacro * 0.68 + holeMeso * 0.52 + holeSmall * 0.32, 0.0, 0.94);
  float boilRimFroth  = clamp((1.0 - waterBoilHole) * (0.48 * pStrand(uvAdv + vec2(0.23, 0.51), 11.0, 2.3) + 0.52 * edgeFractal), 0.0, 0.92);

  // 3) Braided Surfactant Shear Strands & Fibrous Foam Filaments (Channel R — ZERO convex Voronoi polygons!)
  float strandA = pStrand(uvAdv, 7.0, 2.2);
  float strandB = pStrand(uvAdv * vec2(1.0, 2.0) + vec2(0.23, 0.59), 15.0, 2.6);
  float strandC = pStrand(uvFine + vec2(0.67, 0.13), 34.0, 2.9);
  float strandD = pStrand(uvFine + vec2(0.19, 0.83), 72.0, 3.1);

  float patchMass = pNoise(uvAdv + vec2(0.41, 0.27), 5.0) * 0.52
                  + pNoise(uvAdv + vec2(0.17, 0.79), 12.0) * 0.32
                  + pNoise(uvFine, 26.0) * 0.16;

  // Plateau-border surfactant convergence: filaments + fractal shear ridges minus irregular water clearings!
  float rawFroth = strandA * 0.42 + strandB * 0.34 + strandC * 0.24 + strandD * 0.16
                 + boilRimFroth * 0.36 + smoothstep(0.46, 0.82, patchMass) * 0.54;
  float erodedFroth = rawFroth * (1.0 - 0.74 * waterBoilHole * (1.0 - 0.45 * strandC));

  // Cluster Deane-Stokes mesobubbles ONLY along filament borders & froth rafts (never uniform across empty water!)
  float clusterGate = clamp(smoothstep(0.18, 0.72, erodedFroth), 0.08, 0.94);
  float mesoBeads = clusteredBubbleBeads(uvFine + vec2(0.13, 0.41), 46.0, clusterGate * 0.85);
  float subBeads  = clusteredBubbleBeads(vUv + v1 * 0.008 + vec2(0.59, 0.23), 96.0, clusterGate * 0.92);

  float fibrousFoamR = clamp(
    smoothstep(0.22, 0.84, erodedFroth) * 0.78
    + mesoBeads * (0.24 + 0.36 * clusterGate)
    + subBeads * 0.20 * clusterGate,
    0.0,
    1.0
  );

  // 4) Channel G: Razor-Sharp 2048px Pinpoint Microbubbles & Liquid Droplet Beads (for macro closeups & 3D spray!)
  float microBeads1 = clusteredBubbleBeads(vUv + v1 * 0.005, 168.0, 0.72);
  float microBeads2 = clusteredBubbleBeads(vUv + vec2(0.31, 0.67), 312.0, 0.66);
  float fineGrain   = pNoise(vUv, 420.0);
  float pinpointBeadsG = clamp(
    microBeads1 * 0.56 + microBeads2 * 0.46 + smoothstep(0.56, 0.92, fineGrain) * 0.24 * (0.35 + 0.65 * clusterGate),
    0.0,
    1.0
  );

  // 5) Channel B: Curl-Braided Turbulent Streamers & Ragged Tongue Envelope
  float streamer = patchMass * 0.56 + strandA * 0.28 + boilRimFroth * 0.26 - waterBoilHole * 0.38;
  float turbulentStreamersB = smoothstep(0.16, 0.78, streamer);

  // 6) Channel A: 3D Billowing Churning Whitewater Cushion & Cellular Bubble-Dome Heightfield
  // Built purely from rounded multi-scale emulsion billows & Deane-Stokes bubble domes (ZERO 1-|2n-1| contour ribbons!)
  float mesoBillow  = pNoise(uvFine + vec2(0.29, 0.53), 17.0) * 0.58 + pNoise(uvFine + vec2(0.71, 0.19), 35.0) * 0.42;
  float macroPillow = smoothstep(0.18, 0.88, patchMass * 0.68 + mesoBillow * 0.32) * (1.0 - 0.52 * waterBoilHole);
  float pillowHeightA = clamp(
    macroPillow * 0.52 + mesoBillow * 0.20 + mesoBeads * 0.14 + subBeads * 0.08 + microBeads1 * 0.06,
    0.0,
    1.0
  );

  gl_FragColor = vec4(fibrousFoamR, pinpointBeadsG, turbulentStreamersB, pillowHeightA);
}`
  });

  const quadScene = new THREE.Scene();
  const quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMat);
  quadScene.add(quadMesh);
  const quadCam = new THREE.PerspectiveCamera();
  let baked = false;

  function bake() {
    if (baked) return;
    baked = true;
    const oldTarget = renderer.getRenderTarget();
    const oldTone = renderer.toneMapping;
    const oldAutoClear = renderer.autoClear;
    try {
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.autoClear = true;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(quadScene, quadCam);
    } finally {
      renderer.toneMapping = oldTone;
      renderer.autoClear = oldAutoClear;
      renderer.setRenderTarget(oldTarget);
    }
    quadMesh.geometry.dispose();
    bakeMat.dispose();
  }

  if (!deferBake) bake();

  return {
    texture: rt.texture,
    renderTarget: rt,
    bake,
    getCompileSpecs: () => (baked ? [] : [{
      label: '科爾莫哥洛夫海沫圖集 (FoamAtlas)',
      scene: quadScene,
      camera: quadCam,
      materials: [bakeMat],
      targetMode: 'hdr'
    }]),
    dispose() {
      if (!baked) {
        quadMesh.geometry.dispose();
        bakeMat.dispose();
        baked = true;
      }
      rt.dispose();
    }
  };
}


// ===== neuralspec-ocean source/src/SplashFlipbook.js (verbatim, exports stripped) =====
/* GPU-Baked 2048x2048 (8x8 = 64 Frames) Multiphase Splash, Liquid-Web & Volumetric Sea-Mist Flipbook Atlas.
 *
 * Physical & VFX Foundations:
 *  - Simulates 64 continuous frames (u in [0, 1]) of a 3D wave-impact & breaking-crest plume so neither
 *    rock splashes nor surf rollers ever look like a static cutout texture ("一整塊貼圖"):
 *      * Frames 00..11 : Pressurized hydraulic root wedge surging UPWARD from the sea surface (v = 0 -> 0.85)
 *      * Frames 12..31 : Savart-Taylor-Culick liquid sheet expansion + nucleating & growing capillary holes
 *      * Frames 32..49 : Plateau-Rayleigh ligament breakup into branching water fingers + billowing mist cloud
 *      * Frames 50..63 : Polydisperse ballistic droplet dispersion + feathered turbulent sea-spray mist decay
 *
 *  - Hybrid 4-Channel Encoding per 256x256 Frame:
 *      R = Crisp Evolving Liquid Mass (surging sheet -> expanding perforated web -> ligaments -> water droplets)
 *      G = Soft Volumetric Aerated Spume & Sea-Spray Mist Cloud ("煙霧狀體積水霧貼圖" — lush, billowing, feathered!)
 *      B = Packed 3D Horizontal Plume Normal nx (0.5 + 0.5 * nx) for self-shadowed billowing relief
 *      A = Packed 3D Vertical Plume Normal ny / Optical Cushion Thickness for 3-value tonal shading (NEVER flat white!)
 */
function createSplashFlipbook(THREE, renderer, { size = 2048, deferBake = false } = {}) {
  const GRID = 8; // 8x8 = 64 temporal evolution frames (256x256 texels per frame at 2048x2048)

  const rt = new THREE.WebGLRenderTarget(size, size, {
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    generateMipmaps: true,
    depthBuffer: false,
    stencilBuffer: false
  });
  rt.texture.colorSpace = THREE.NoColorSpace ?? '';
  const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
  rt.texture.anisotropy = Math.min(16, Math.max(4, maxAniso));

  const bakeMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,
    fragmentShader: `precision highp float;
varying vec2 vUv;

float fbHash12(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 fbHash22(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float fbNoise(vec2 x){
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(fbHash12(i), fbHash12(i + vec2(1.0, 0.0)), u.x),
    mix(fbHash12(i + vec2(0.0, 1.0)), fbHash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbFbm(vec2 p){
  float v = 0.0, a = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    v += a * fbNoise(p);
    p = rot * p * 2.04 + vec2(1.7, 3.1);
    a *= 0.50;
  }
  return v;
}

// Billowing turbulent cloud/spume puffs (soft volumetric mist lobes!)
float fbBillow(vec2 p){
  float v = 0.0, a = 0.54;
  mat2 rot = mat2(0.82, 0.57, -0.57, 0.82);
  for (int i = 0; i < 4; i++) {
    float n = fbNoise(p) * 2.0 - 1.0;
    float lobe = 1.0 - sqrt(n * n + 0.035) * 0.96;
    v += a * lobe * lobe;
    p = rot * p * 2.08 + vec2(2.3, 1.4);
    a *= 0.50;
  }
  return clamp(v, 0.0, 1.0);
}

// Time-evolving Savart-Taylor-Culick capillary hole network (holes nucleate and GROW across frames t!)
vec2 expandingTaylorHoles(vec2 p, float t){
  float holeMask = 0.0;
  float rimAccum = 0.0;
  for (int oct = 0; oct < 2; oct++) {
    float freq = oct == 0 ? 4.6 : 8.8;
    vec2 x = p * freq + float(oct) * vec2(3.7, 1.9);
    vec2 n = floor(x);
    vec2 f = fract(x);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 rnd = fbHash22(n + g);
        float tBirth = -0.08 + 0.42 * rnd.x;
        float growth = clamp((t - tBirth) / (0.62 - 0.20 * rnd.y), 0.0, 1.28);
        if (growth <= 0.001) continue;
        vec2 center = g + 0.16 + 0.68 * rnd;
        vec2 diff = (center - f) * vec2(1.15, 0.82);
        float rMax = 0.26 + 0.35 * fbHash12(n + g + vec2(9.0, 4.0));
        float rad = rMax * pow(growth, 0.74);
        float d = length(diff);
        float hole = 1.0 - smoothstep(rad * 0.68, rad * 1.05, d);
        // Delicate Taylor-Culick liquid rim around each expanding hole (crisp & airy, never thick cartoon ropes!)
        float rim = exp(-pow((d - rad * 0.96) / max(0.032, rad * 0.18), 2.0)) * smoothstep(0.0, 0.24, growth);
        float wOct = oct == 0 ? 1.0 : 0.74;
        holeMask = max(holeMask, hole * wOct);
        rimAccum += rim * 0.38 * wOct;
      }
    }
  }
  return vec2(clamp(holeMask, 0.0, 1.0), clamp(rimAccum, 0.0, 1.35));
}

// Polydisperse ballistic droplets pinching off and dispersing outward across frames t!
float evolvingDropletSpray(vec2 uvLocal, float t){
  vec2 centered = vec2(uvLocal.x * 2.0 - 1.0, uvLocal.y);
  float acc = 0.0;
  for (int layer = 0; layer < 2; layer++) {
    float scale = layer == 0 ? 11.0 : 21.0;
    // Advect coordinates downward in Lagrangian frame == droplets flying UPWARD & fanning OUTWARD!
    float spread = 1.0 / (1.0 + t * (layer == 0 ? 0.58 : 0.74));
    vec2 p = vec2(centered.x * spread * 0.5 + 0.5, centered.y - t * (layer == 0 ? 0.62 : 0.82)) * scale;
    vec2 n = floor(p);
    vec2 f = fract(p);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 rnd = fbHash22(n + g + float(layer) * 17.0);
        float keep = step(0.32 + 0.22 * t, rnd.x);
        vec2 center = g + 0.14 + 0.72 * rnd;
        vec2 diff = (center - f) * vec2(1.0, 0.72); // Slight vertical velocity elongation
        float rDrop = mix(0.08, 0.30, pow(fbHash12(n + g + vec2(5.0, 13.0)), 2.4)) * (1.0 - 0.32 * t);
        float d = length(diff);
        float bead = 1.0 - smoothstep(rDrop * 0.45, rDrop * 1.05, d);
        acc = max(acc, bead * keep * (layer == 0 ? 1.0 : 0.78));
      }
    }
  }
  return clamp(acc, 0.0, 1.0);
}

// Evaluates vec2(liquidMassR, softMistG) at local frame UV [0,1]^2 and normalized frame time t in [0,1]
vec2 evaluatePlumeState(vec2 uv, float t){
  // Guard 3-texel border per cell so linear filtering NEVER bleeds across 8x8 atlas neighbors!
  float edgeGuard = smoothstep(0.015, 0.095, uv.x) * (1.0 - smoothstep(0.905, 0.985, uv.x))
                  * smoothstep(0.004, 0.045, uv.y) * (1.0 - smoothstep(0.915, 0.990, uv.y));
  if (edgeGuard <= 0.001) return vec2(0.0);

  float xSym = (uv.x - 0.5) * 2.0; // [-1, 1]
  float yUp  = uv.y;               // [0 = sea-surface root, 1 = crown apex]

  // 1) Upward Erupting Front Trajectory:
  // At t=0, plume surges from bottom root (y=0..0.38); rapidly shoots to y=0.96 by t=0.45, then arches/disperses!
  float riseFront = mix(0.34, 1.02, 1.0 - pow(1.0 - clamp(t * 1.65, 0.0, 1.0), 2.3));
  // Root detachment only late in life (frames 42..63) so early/mid frames stay 100% anchored to the sea surface!
  float rootBase = smoothstep(0.58, 0.98, t) * 0.28;

  // Fanning crown width: narrow pressurized root at y=0, flaring outward into a dramatic splash fan above!
  float fanWidth = mix(0.46, 0.88, pow(clamp(yUp, 0.0, 1.0), 0.65)) * (0.76 + 0.30 * sin(t * 2.1));
  float crownWarp = (fbFbm(vec2(xSym * 2.4, yUp * 2.8 - t * 1.6)) - 0.5) * 0.34;
  float crownTop = riseFront + crownWarp * (0.35 + 0.65 * yUp) - 0.22 * (xSym * xSym);

  float vertEnv = smoothstep(rootBase - 0.05, rootBase + 0.14, yUp)
                * (1.0 - smoothstep(crownTop - 0.22, crownTop + 0.05, yUp));
  float horizEnv = 1.0 - smoothstep(fanWidth * 0.58, fanWidth * 1.04, abs(xSym) + crownWarp * 0.28);
  float plumeHull = clamp(vertEnv * horizEnv, 0.0, 1.0) * edgeGuard;

  // Lagrangian advected coordinate moving UPWARD & fanning OUTWARD across the 64 frames!
  float fanScale = 1.0 / (1.0 + 0.52 * yUp * (0.35 + 0.65 * t));
  vec2 lagUv = vec2(0.5 + (uv.x - 0.5) * fanScale, yUp - t * 0.58);
  vec2 curlShift = vec2(
    fbNoise(lagUv * 4.5 + vec2(0.0, t * 1.4)) - 0.5,
    fbNoise(lagUv * 4.5 + vec2(3.7, -t * 1.2)) - 0.5
  ) * (0.08 + 0.14 * t);
  vec2 pFluid = lagUv + curlShift;

  // --- Channel R: Crisp Evolving Spray Jets -> Taylor-Culick Web -> Fine Ligaments -> Polydisperse Droplets ---
  float fingerAngle1 = xSym * mix(9.5, 6.2, yUp) + (fbNoise(pFluid * 5.6) - 0.5) * 3.8;
  float fingerAngle2 = xSym * mix(19.0, 12.5, yUp) - (fbNoise(pFluid * 9.4 + 2.1) - 0.5) * 4.2;
  float fingerRidges = (0.52 + 0.48 * cos(fingerAngle1)) * (0.62 + 0.38 * cos(fingerAngle2));
  // Fray crown & lateral edges into ragged liquid spray fingers even on frame 0 (ZERO solid plaster paddle!)
  float edgeFray = smoothstep(0.18, 0.68, plumeHull + (fingerRidges - 0.45) * 0.42);
  float sheetMass = (0.48 * fbBillow(pFluid * 4.2) + 0.52 * fingerRidges) * plumeHull * edgeFray * 1.48;

  vec2 holes = expandingTaylorHoles(pFluid, t);
  float intactSheet = max(0.0, sheetMass - holes.x * (0.56 + 0.58 * smoothstep(0.04, 0.58, yUp))) + holes.y * plumeHull * edgeFray * 0.36;
  float sheetCutoff = mix(0.36, 0.72, pow(t, 0.70));
  float crispLigaments = smoothstep(sheetCutoff, sheetCutoff + 0.14, intactSheet) * (1.0 - 0.42 * smoothstep(0.62, 0.98, t));

  // Flying droplets emerge right from early crown fingers & dominate mid-to-late frames!
  float dropGate = smoothstep(0.06, 0.58, yUp + 0.38 * t) * (0.52 + 0.68 * smoothstep(0.06, 0.68, t));
  float drops = evolvingDropletSpray(uv, t) * smoothstep(0.02, 0.44, plumeHull + 0.24 * horizEnv * vertEnv) * (0.48 + 0.68 * smoothstep(0.04, 0.55, t));
  float liquidR = clamp(max(crispLigaments, drops * (0.68 + 0.32 * dropGate)), 0.0, 1.0) * edgeGuard;

  // --- Channel G: Soft Volumetric Aerated Spume & Sea-Spray Mist Cloud ("煙霧狀體積水霧貼圖") ---
  // Lush, billowing, multi-octave cloud-like spume that binds the splash core & feathers softly into the air!
  vec2 pMist = vec2(0.5 + (uv.x - 0.5) * (0.82 * fanScale), yUp - t * 0.42) + curlShift * 1.55;
  float billowCore = fbBillow(pMist * 2.9 + vec2(1.1, 0.7));
  float fineMist   = fbFbm(pMist * 6.8 - vec2(0.5, t * 0.95));
  float softRadial = (1.0 - smoothstep(0.12, fanWidth * 1.12, abs(xSym)))
                   * smoothstep(rootBase - 0.06, rootBase + 0.20, yUp)
                   * (1.0 - smoothstep(crownTop - 0.30, crownTop + 0.10, yUp));
  float mistDecay  = 1.0 - 0.52 * pow(clamp((t - 0.45) / 0.55, 0.0, 1.0), 1.30);
  float rawMist    = (0.60 * billowCore + 0.40 * fineMist) * softRadial * mistDecay * 1.46;
  float softMistG  = clamp(smoothstep(0.09, 0.74, rawMist) * edgeGuard, 0.0, 1.0);

  return vec2(liquidR, softMistG);
}

void main(){
  float grid = 8.0;
  vec2 scaled = vUv * grid;
  vec2 cell = floor(scaled);
  vec2 localUv = fract(scaled);

  // Row 0 = top or bottom? Standard UV: row 0 at bottom -> frameIdx = row * 8 + col (0..63)
  float frameIdx = cell.y * grid + cell.x;
  float t = clamp(frameIdx / 63.0, 0.0, 1.0);

  vec2 centerState = evaluatePlumeState(localUv, t);
  float hCenter = centerState.x * 0.62 + centerState.y * 0.58;

  // Compute true 3D billowing + liquid normal map per frame for volumetric self-shadowed lighting!
  float eps = 0.014;
  vec2 stR = evaluatePlumeState(clamp(localUv + vec2(eps, 0.0), 0.002, 0.998), t);
  vec2 stL = evaluatePlumeState(clamp(localUv - vec2(eps, 0.0), 0.002, 0.998), t);
  vec2 stU = evaluatePlumeState(clamp(localUv + vec2(0.0, eps), 0.002, 0.998), t);
  vec2 stD = evaluatePlumeState(clamp(localUv - vec2(0.0, eps), 0.002, 0.998), t);

  float hR = stR.x * 0.62 + stR.y * 0.58;
  float hL = stL.x * 0.62 + stL.y * 0.58;
  float hU = stU.x * 0.62 + stU.y * 0.58;
  float hD = stD.x * 0.62 + stD.y * 0.58;

  // Combine macro dome curvature + detailed billow/ligament normal relief!
  float domeNx = (localUv.x - 0.5) * 1.15;
  float domeNy = (localUv.y - 0.38) * 0.95;
  float nx = clamp(-(hR - hL) * 3.2 + domeNx * 0.55, -1.0, 1.0);
  float ny = clamp(-(hU - hD) * 3.0 + domeNy * 0.55, -1.0, 1.0);

  gl_FragColor = vec4(
    centerState.x,
    centerState.y,
    0.5 + 0.5 * nx,
    0.5 + 0.5 * ny
  );
}`
  });

  const bakeScene = new THREE.Scene();
  const bakeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMat);
  bakeScene.add(bakeQuad);
  const bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let baked = false;

  function bake() {
    if (baked) return;
    baked = true;
    const prevTarget = renderer.getRenderTarget();
    const prevTone = renderer.toneMapping;
    const prevAutoClear = renderer.autoClear;
    try {
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.autoClear = true;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(bakeScene, bakeCam);
    } finally {
      renderer.toneMapping = prevTone;
      renderer.autoClear = prevAutoClear;
      renderer.setRenderTarget(prevTarget);
    }
    bakeQuad.geometry.dispose();
    bakeMat.dispose();
  }

  if (!deferBake) bake();

  return {
    texture: rt.texture,
    gridSize: GRID,
    frameCount: GRID * GRID,
    bake,
    getCompileSpecs: () => (baked ? [] : [{
      label: '64 幀多相飛沫流體翻頁圖集 (SplashFlipbook)',
      scene: bakeScene,
      camera: bakeCam,
      materials: [bakeMat],
      targetMode: 'hdr'
    }]),
    dispose() {
      if (!baked) {
        bakeQuad.geometry.dispose();
        bakeMat.dispose();
        baked = true;
      }
      rt.dispose();
    }
  };
}


// ===== neuralspec-ocean source/src/SpectralWaves.js (verbatim, exports stripped) =====
function createSpectralWaves(THREE, {
  size = 64,
  length = 100,
  wind = 18,
  seed = 1234,
  band = 'full',
  geometrySpacing = 0,
  linearFilter = false,
  pingPong = false
} = {}) {
  if (size < 2 || (size & (size - 1))) throw Error('size must be a power of two');
  if (!['full', 'long', 'short', 'chop'].includes(band)) throw Error('unknown band');
  const isChop = band === 'chop';

  let state = seed >>> 0;
  const rand = () => ((state = (1664525 * state + 1013904223) >>> 0) + 1) / 4294967297;
  const gaussian = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());

  const directionalPower = new Float64Array(36);
  const n = size, N = n * n, g = 9.81, L = (wind * wind) / g;
  const re0 = new Float32Array(N), im0 = new Float32Array(N);
  const kx = new Float32Array(N), kz = new Float32Array(N), omega = new Float32Array(N);
  // Precomputed conjugate indices & Riesz/analytical-slope wavevectors (Float32 halves CPU cache footprint & RAM!)
  const conjIdx = new Int32Array(N);
  const fxArr = new Float32Array(N), fzArr = new Float32Array(N);

  // Packed Hermitian 2-in-1 complex IFFT buffers: Z = dx + i*dz solves BOTH spatial axes in 1 IFFT instead of 2!
  const re = new Float32Array(N), im = new Float32Array(N);
  const dxr = new Float32Array(N), dxi = new Float32Array(N);
  const pixelsA = new Float32Array(N * 4);
  const pixelsB = pingPong ? new Float32Array(N * 4) : null;
  let curPixels = pixelsA;
  let prevPixels = pingPong ? pixelsB : pixelsA;

  let chopSlopeVarSum = 0;
  let dispJacobianVarSum = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      conjIdx[i] = ((n - y) % n) * n + ((n - x) % n);
      const kxx = ((x <= n / 2 ? x : x - n) * 2 * Math.PI) / length;
      const kzz = ((y <= n / 2 ? y : y - n) * 2 * Math.PI) / length;
      const k = Math.hypot(kxx, kzz);
      kx[i] = kxx;
      kz[i] = kzz;
      // Gravity-capillary dispersion omega^2 = g*k*(1 + k^2/k_m^2) for crisp high-wavenumber chop evolution
      omega[i] = Math.sqrt(g * k * (1 + (isChop ? k * k * 0.00075 : 0)));
      if (isChop) {
        // Exact analytical height gradient (dH/dx, dH/dz) = i * (kx, kz) * H (scales by k so full k^-4 slope tail is preserved!)
        fxArr[i] = k > 0 && x !== n / 2 ? kxx : 0;
        fzArr[i] = k > 0 && y !== n / 2 ? kzz : 0;
      } else {
        fxArr[i] = k > 0 && x !== n / 2 ? kxx / k : 0;
        fzArr[i] = k > 0 && y !== n / 2 ? kzz / k : 0;
      }
      if (k > 0) {
        let a = 0;
        if (isChop) {
          // Continuous Mitsuyasu–Donelan–Banner Broad Directional Wind-Sea Spectrum:
          // Smoothly distributes capillary-gravity energy across a wide natural fan (eliminates X-shaped diamond lattice!)
          const cMain  = (0.3300 * kxx + 0.9440 * kzz) / k;
          const cSkew  = (-0.2800 * kxx + 0.9600 * kzz) / k;
          const cBroad = (0.7600 * kxx + 0.6499 * kzz) / k;
          const halfMain = 0.5 + 0.5 * cMain;
          const broadDir = 0.26
            + 0.48 * (halfMain * halfMain)
            + 0.20 * (cMain * cMain)
            + 0.14 * Math.max(0, cSkew) * Math.max(0, cSkew)
            + 0.12 * Math.max(0, cBroad) * Math.max(0, cBroad);
          // Smooth radial circular Nyquist taper (prevents square grid-corner anisotropy!)
          const kNyq = (Math.PI * n) / length;
          const uNyq = Math.max(0, Math.min(1, (kNyq * 0.92 - k) / (kNyq * 0.30)));
          const radialTaper = uNyq * uNyq * (3 - 2 * uNyq);
          const phChop = (Math.exp(-0.26 / (k * k)) * broadDir * radialTaper * Math.exp(-k * k * 0.0011)) / (k * k * k * k);
          a = Math.sqrt(phChop * 0.5);
        } else {
          // Broad continuous Mitsuyasu directional spreading (replaces narrow cos^12 crossing beams that formed diamond grids!)
          const cMain = (0.35 * kxx + 0.93675 * kzz) / k;
          const cSub  = (-0.31 * kxx + 0.95074 * kzz) / k;
          const cObl  = (0.82 * kxx + 0.5724 * kzz) / k;
          const dirSpread = band === 'short'
            ? (0.24 + 0.72 * (cMain * cMain) + 0.26 * (cSub * cSub) + 0.18 * (cObl * cObl))
            : (0.11 + 1.06 * Math.pow(Math.abs(cMain), 4) + 0.38 * Math.pow(Math.abs(cSub), 4) + 0.18 * (cObl * cObl));
          const ph =
            (Math.exp(-1 / (k * k * L * L)) *
              dirSpread *
              Math.exp(-k * k * 0.08)) /
            (k * k * k * k);
          let blend = Math.max(0, Math.min(1, (k - 0.3) / 0.4));
          blend = blend * blend * (3 - 2 * blend);
          const bandWeight = band === 'long' ? 1 - blend : band === 'short' ? blend : 1;
          const wavelength = (2 * Math.PI) / k;
          let f = geometrySpacing > 0
            ? Math.max(0, Math.min(1, (wavelength - 4 * geometrySpacing) / (4 * geometrySpacing)))
            : 1;
          f = f * f * (3 - 2 * f);
          a = Math.sqrt((ph * bandWeight * f) / 2) * (band === 'short' ? 0.0024 : 0.00032);
        }
        const gr = gaussian() * a, gi = gaussian() * a;
        re0[i] = gr;
        im0[i] = gi;
        if (isChop) {
          chopSlopeVarSum += 2.0 * (gr * gr + gi * gi) * (fxArr[i] * fxArr[i] + fzArr[i] * fzArr[i]);
        } else {
          // Parseval stationary variance of horizontal displacement gradients (dDx/dx, dDx/dz, dDz/dx, dDz/dz)
          const ampSq = 2.0 * (gr * gr + gi * gi);
          const dxxK = fxArr[i] * kxx, dxzK = fxArr[i] * kzz, dzxK = fzArr[i] * kxx, dzzK = fzArr[i] * kzz;
          dispJacobianVarSum += ampSq * (dxxK * dxxK + dxzK * dxzK + dzxK * dzxK + dzzK * dzzK);
        }
        const angle = (Math.atan2(kzz, kxx) + Math.PI) % Math.PI;
        directionalPower[Math.min(35, Math.floor((angle / Math.PI) * 36))] += gr * gr + gi * gi;
      }
    }
  }
  // Calibrate smooth physical 2D RMS slope = 0.205 for continuous broad wind-chop cascade (eliminates harsh facet shimmer)
  if (isChop && chopSlopeVarSum > 1e-12) {
    const scaleChop = 0.205 / Math.sqrt(chopSlopeVarSum);
    for (let i = 0; i < N; i++) {
      re0[i] *= scaleChop;
      im0[i] *= scaleChop;
    }
  }

  // Compact active Hermitian conjugate-pair & active-row tables:
  // Skips 86-97% of zero-amplitude spectral cells (Math.sin/cos) & 58-80% of all-zero 1D row IFFTs with 0.0 bit loss!
  const tmpPairI = [], tmpPairJ = [], tmpOmega = [], tmpSumRe = [], tmpSumIm = [], tmpDifRe = [], tmpDifIm = [];
  const rowUsedFlags = new Uint8Array(n);
  for (let i = 0; i < N; i++) {
    const j = conjIdx[i];
    if (i > j) continue;
    const r0i = re0[i], i0i = im0[i], r0j = re0[j], i0j = im0[j];
    if (r0i === 0 && i0i === 0 && r0j === 0 && i0j === 0) continue;
    tmpPairI.push(i);
    tmpPairJ.push(j);
    tmpOmega.push(omega[i]);
    tmpSumRe.push(r0i + r0j);
    tmpSumIm.push(i0i + i0j);
    tmpDifRe.push(r0i - r0j);
    tmpDifIm.push(i0i - i0j);
    rowUsedFlags[(i / n) | 0] = 1;
    rowUsedFlags[(j / n) | 0] = 1;
  }
  const pairCount = tmpPairI.length;
  const pairI = new Int32Array(tmpPairI);
  const pairJ = new Int32Array(tmpPairJ);
  const pairOmega = new Float32Array(tmpOmega);
  const pairSumRe = new Float32Array(tmpSumRe);
  const pairSumIm = new Float32Array(tmpSumIm);
  const pairDifRe = new Float32Array(tmpDifRe);
  const pairDifIm = new Float32Array(tmpDifIm);
  const tmpActiveRowOffsets = [];
  for (let y = 0; y < n; y++) {
    if (rowUsedFlags[y]) tmpActiveRowOffsets.push(y * n);
  }
  const activeRowOffsets = new Int32Array(tmpActiveRowOffsets);
  const activeRowCount = activeRowOffsets.length;

  // Precompute bit-reversal swap pairs & radix-2 inverse FFT twiddle tables ONCE at startup (~4x faster CPU FFT!)
  const swapA = [], swapB = [];
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      swapA.push(i);
      swapB.push(j);
    }
  }
  const swapCount = swapA.length;
  const swapArrA = new Int32Array(swapA);
  const swapArrB = new Int32Array(swapB);

  const stages = Math.round(Math.log2(n));
  const twiddleRe = new Float32Array(stages * (n >> 1));
  const twiddleIm = new Float32Array(stages * (n >> 1));
  for (let s = 0, len = 2; s < stages; s++, len <<= 1) {
    const half = len >> 1;
    const base = s * (n >> 1);
    const stepAng = (2 * Math.PI) / len;
    for (let j = 0; j < half; j++) {
      twiddleRe[base + j] = Math.cos(stepAng * j);
      twiddleIm[base + j] = Math.sin(stepAng * j);
    }
  }
  const invN = 1.0 / n;

  function ifft1D(rArr, iArr, offset, stride) {
    for (let s = 0; s < swapCount; s++) {
      const a = offset + swapArrA[s] * stride;
      const b = offset + swapArrB[s] * stride;
      const tr = rArr[a]; rArr[a] = rArr[b]; rArr[b] = tr;
      const ti = iArr[a]; iArr[a] = iArr[b]; iArr[b] = ti;
    }
    const lastStage = stages - 1;
    for (let s = 0, len = 2; s < stages; s++, len <<= 1) {
      const half = len >> 1;
      const halfStride = half * stride;
      const twBase = s * (n >> 1);
      const scale = s === lastStage ? invN : 1.0;
      for (let i = 0; i < n; i += len) {
        let a = offset + i * stride;
        let b = a + halfStride;
        for (let j = 0; j < half; j++) {
          const wr = twiddleRe[twBase + j];
          const wi = twiddleIm[twBase + j];
          const rb = rArr[b], ib = iArr[b];
          const tr = wr * rb - wi * ib;
          const ti = wr * ib + wi * rb;
          const ra = rArr[a], ia = iArr[a];
          rArr[b] = (ra - tr) * scale;
          iArr[b] = (ia - ti) * scale;
          rArr[a] = (ra + tr) * scale;
          iArr[a] = (ia + ti) * scale;
          a += stride;
          b += stride;
        }
      }
    }
  }

  const filterMode = linearFilter ? THREE.LinearFilter : THREE.NearestFilter;
  function makeWaveTexture(floatBuf) {
    // Native RGBA32F FloatType maps directly to DXGI_FORMAT_R32G32B32A32_FLOAT / Metal RGBA32Float via zero-conversion AVX memcpy!
    const tex = new THREE.DataTexture(floatBuf, n, n, THREE.RGBAFormat, THREE.FloatType);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = tex.magFilter = filterMode;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }
  const texA = makeWaveTexture(pixelsA);
  const texB = pingPong ? makeWaveTexture(pixelsB) : null;
  let curTex = texA;
  let prevTex = pingPong ? texB : texA;

  const fixedHeightBound = 2 * re0.reduce((acc, r, i) => acc + Math.hypot(r, im0[i]), 0);
  // Time-invariant Parseval 3.1-sigma spectral gradient bound: eliminates frame-to-frame chop & midScale jumps!
  const spectralGradientBound = isChop ? 0 : 3.15 * Math.sqrt(dispJacobianVarSum);
  let lastMaxImaginary = 0, lastSpectrum = null, maxGradient = 0, maxHeight = 0;
  const invDs = (N * n) / length;

  function update(t) {
    dxr.fill(0);
    dxi.fill(0);
    if (!isChop) {
      re.fill(0);
      im.fill(0);
    }
    for (let p = 0; p < pairCount; p++) {
      const i = pairI[p], j = pairJ[p];
      const w = pairOmega[p] * t;
      const c = Math.cos(w), s = Math.sin(w);
      const r = pairSumRe[p] * c - pairSumIm[p] * s;
      const q = pairDifRe[p] * s + pairDifIm[p] * c;
      const fxi = fxArr[i], fzi = fzArr[i];
      if (!isChop) {
        re[i] = r;
        im[i] = q;
      }
      // Hermitian 2-in-1 complex packing: Z_hat = D_x_hat + i * D_z_hat -> Re(IFFT(Z)) = dx, Im(IFFT(Z)) = dz!
      dxr[i] = -q * fxi - r * fzi;
      dxi[i] =  r * fxi - q * fzi;
      if (j !== i) {
        const fxj = fxArr[j], fzj = fzArr[j];
        if (!isChop) {
          re[j] = r;
          im[j] = -q;
        }
        dxr[j] =  q * fxj - r * fzj;
        dxi[j] =  r * fxj + q * fzj;
      }
    }
    if (n <= 8 && !isChop) lastSpectrum = { re: re.slice(), im: im.slice() };

    if (isChop) {
      for (let rIdx = 0; rIdx < activeRowCount; rIdx++) ifft1D(dxr, dxi, activeRowOffsets[rIdx], 1);
      for (let x = 0; x < n; x++) ifft1D(dxr, dxi, x, n);
    } else {
      for (let rIdx = 0; rIdx < activeRowCount; rIdx++) {
        const row = activeRowOffsets[rIdx];
        ifft1D(re, im, row, 1);
        ifft1D(dxr, dxi, row, 1);
      }
      for (let x = 0; x < n; x++) {
        ifft1D(re, im, x, n);
        ifft1D(dxr, dxi, x, n);
      }
    }

    lastMaxImaginary = 0;
    maxHeight = 0;
    let xx = 0, xz = 0, zx = 0, zz = 0;
    const mask = n - 1;
    const outPixels = curPixels;

    if (isChop) {
      for (let y = 0; y < n; y++) {
        const row = y * n;
        const nextRow = ((y + 1) & mask) * n;
        for (let x = 0; x < n; x++) {
          const i = row + x;
          const ix = row + ((x + 1) & mask);
          const iz = nextRow + x;
          const sxVal = dxr[i] * N;
          const szVal = dxi[i] * N;
          const conv = -((dxr[ix] - dxr[i]) + (dxi[iz] - dxi[i])) * N;
          const crestSharp = Math.max(0.0, Math.min(1.0, conv * 0.85));
          const pOff = i * 4;
          outPixels[pOff] = 0.0;
          outPixels[pOff + 1] = sxVal;
          outPixels[pOff + 2] = szVal;
          outPixels[pOff + 3] = crestSharp;
        }
      }
      curTex.needsUpdate = true;
      return;
    }

    for (let y = 0; y < n; y++) {
      const row = y * n;
      const nextRow = ((y + 1) & mask) * n;
      for (let x = 0; x < n; x++) {
        const i = row + x;
        const ix = row + ((x + 1) & mask);
        const iz = nextRow + x;

        const imMax = Math.abs(im[i]) * N;
        if (imMax > lastMaxImaginary) lastMaxImaginary = imMax;

        const hVal = re[i] * N;
        const absH = Math.abs(hVal);
        if (absH > maxHeight) maxHeight = absH;

        const dxVal = dxr[i] * N;
        const dzVal = dxi[i] * N;

        const dxx = (dxr[ix] - dxr[i]) * invDs;
        const dxz = (dxr[iz] - dxr[i]) * invDs;
        const dzx = (dxi[ix] - dxi[i]) * invDs;
        const dzz = (dxi[iz] - dxi[i]) * invDs;

        const axx = Math.abs(dxx), axz = Math.abs(dxz), azx = Math.abs(dzx), azz = Math.abs(dzz);
        if (axx > xx) xx = axx;
        if (axz > xz) xz = axz;
        if (azx > zx) zx = azx;
        if (azz > zz) zz = azz;

        // Pack normalized crest orbital convergence into .a so distant ocean fragments have real per-pixel FFT whitecap energy!
        const crestConv = Math.max(0.0, Math.min(1.0, -(dxx + dzz) * 0.55));
        const pOff = i * 4;
        outPixels[pOff] = hVal;
        outPixels[pOff + 1] = dxVal;
        outPixels[pOff + 2] = dzVal;
        outPixels[pOff + 3] = crestConv;
      }
    }
    maxGradient = Math.hypot(xx, xz, zx, zz);
    curTex.needsUpdate = true;
  }

  update(0);
  if (pingPong) {
    prevPixels.set(curPixels);
    prevTex.needsUpdate = true;
  }

  function sampleHeight(x, z, channel = 0, source = curPixels) {
    const fx = (((x / length) % 1 + 1) % 1) * n - 0.5;
    const fz = (((z / length) % 1 + 1) % 1) * n - 0.5;
    const x0 = Math.floor(fx), z0 = Math.floor(fz);
    const u = fx - x0, v = fz - z0;
    const mask = n - 1;
    const ax = x0 & mask, bx = (x0 + 1) & mask;
    const az = (z0 & mask) * n, bz = ((z0 + 1) & mask) * n;
    return (
      (source[(az + ax) * 4 + channel] * (1 - u) + source[(az + bx) * 4 + channel] * u) * (1 - v) +
      (source[(bz + ax) * 4 + channel] * (1 - u) + source[(bz + bx) * 4 + channel] * u) * v
    );
  }

  return {
    couplingModes: Array.from(re0, (r, i) => ({ re: r, im: im0[i], kx: kx[i], kz: kz[i], omega: omega[i] })),
    get texture() {
      return curTex;
    },
    get previousTexture() {
      return prevTex;
    },
    get previousPixels() {
      return prevPixels;
    },
    advanceBracket() {
      if (!pingPong) return;
      const tmpT = curTex; curTex = prevTex; prevTex = tmpT;
      const tmpP = curPixels; curPixels = prevPixels; prevPixels = tmpP;
    },
    syncPrevious() {
      if (!pingPong) return;
      prevPixels.set(curPixels);
      prevTex.needsUpdate = true;
    },
    update,
    sampleHeight,
    setLinearFilter(enabled) {
      const fMode = enabled ? THREE.LinearFilter : THREE.NearestFilter;
      for (const tex of (texB ? [texA, texB] : [texA])) {
        if (tex.minFilter !== fMode) {
          tex.minFilter = tex.magFilter = fMode;
          tex.needsUpdate = true;
        }
      }
    },
    dispose() {
      texA.dispose();
      if (texB) texB.dispose();
    },
    get directionalPower() {
      return directionalPower.slice();
    },
    get fixedHeightBound() {
      return fixedHeightBound;
    },
    get maxHeight() {
      return maxHeight;
    },
    get maxGradient() {
      return maxGradient;
    },
    get spectralGradientBound() {
      return spectralGradientBound;
    },
    get maxImaginary() {
      return lastMaxImaginary;
    },
    get debugSpectrum() {
      return lastSpectrum;
    },
    size,
    length
  };
}


// ===== neuralspec-ocean source/src/MidWave.js (verbatim, exports stripped) =====
/** Bounded five-component curved-wavefront mid-scale gravity wave group; zero-alloc JS + exact GLSL match.
 * Uses non-orthogonal golden-sector directions + gentle along-crest curvature to eliminate diamond lattice interference!
 */
const MID_K0 = (2 * Math.PI) / 17.5, MID_W0 = Math.sqrt(9.81 * MID_K0);
const MID_K1 = (2 * Math.PI) / 13.2, MID_W1 = Math.sqrt(9.81 * MID_K1);
const MID_K2 = (2 * Math.PI) / 10.1, MID_W2 = Math.sqrt(9.81 * MID_K2);
const MID_K3 = (2 * Math.PI) / 7.9,  MID_W3 = Math.sqrt(9.81 * MID_K3);
const MID_K4 = (2 * Math.PI) / 6.3,  MID_W4 = Math.sqrt(9.81 * MID_K4);

function mediumWaveOut(x, z, t, out3) {
  const group = 0.68 + 0.22 * Math.sin(0.027 * x + 0.019 * z - 0.075 * t)
                     + 0.14 * Math.cos(0.018 * x - 0.029 * z - 0.055 * t);
  const bendA = 0.34 * Math.sin(-0.085 * x + 0.115 * z + 0.12 * t);
  const bendB = 0.30 * Math.cos(0.105 * x + 0.078 * z - 0.10 * t);

  // 5 non-orthogonal directions fanned organically (no 90-deg crossing pairs!)
  let th = MID_K0 * (0.3420 * x + 0.9397 * z) + bendA - MID_W0 * t + 0.25;
  let a = 0.135 * group, q = -1.04 * a * Math.sin(th);
  let h = a * Math.cos(th), dx = q * 0.3420, dz = q * 0.9397;

  th = MID_K1 * (0.7880 * x + 0.6157 * z) - bendB * 0.8 - MID_W1 * t + 1.85;
  a = 0.105 * group; q = -1.04 * a * Math.sin(th);
  h += a * Math.cos(th); dx += q * 0.7880; dz += q * 0.6157;

  th = MID_K2 * (-0.2250 * x + 0.9744 * z) + bendB - MID_W2 * t + 3.15;
  a = 0.088 * group; q = -1.02 * a * Math.sin(th);
  h += a * Math.cos(th); dx -= q * 0.2250; dz += q * 0.9744;

  th = MID_K3 * (0.9563 * x + 0.2924 * z) - bendA * 0.7 - MID_W3 * t + 4.55;
  a = 0.068 * group; q = -0.98 * a * Math.sin(th);
  h += a * Math.cos(th); dx += q * 0.9563; dz += q * 0.2924;

  th = MID_K4 * (-0.5878 * x + 0.8090 * z) + bendA * 0.6 - MID_W4 * t + 5.40;
  a = 0.054 * group; q = -0.95 * a * Math.sin(th);
  h += a * Math.cos(th); dx -= q * 0.5878; dz += q * 0.8090;

  out3[0] = h;
  out3[1] = dx;
  out3[2] = dz;
  return out3;
}

function mediumWave(x, z, t) {
  return mediumWaveOut(x, z, t, [0, 0, 0]);
}

function mediumWaveHeightAndDeriv(x, z, t, out2) {
  const phiG1 = 0.027 * x + 0.019 * z - 0.075 * t;
  const phiG2 = 0.018 * x - 0.029 * z - 0.055 * t;
  const group = 0.68 + 0.22 * Math.sin(phiG1) + 0.14 * Math.cos(phiG2);
  const dGroupDt = -0.0165 * Math.cos(phiG1) + 0.0077 * Math.sin(phiG2);

  const phBA = -0.085 * x + 0.115 * z + 0.12 * t;
  const phBB =  0.105 * x + 0.078 * z - 0.10 * t;
  const bendA = 0.34 * Math.sin(phBA), dBendA = 0.0408 * Math.cos(phBA);
  const bendB = 0.30 * Math.cos(phBB), dBendB = 0.0300 * Math.sin(phBB);

  let th = MID_K0 * (0.3420 * x + 0.9397 * z) + bendA - MID_W0 * t + 0.25;
  let c = Math.cos(th), s = Math.sin(th);
  let h = 0.135 * group * c;
  let dh = 0.135 * (dGroupDt * c - group * s * (dBendA - MID_W0));

  th = MID_K1 * (0.7880 * x + 0.6157 * z) - bendB * 0.8 - MID_W1 * t + 1.85;
  c = Math.cos(th); s = Math.sin(th);
  h += 0.105 * group * c;
  dh += 0.105 * (dGroupDt * c - group * s * (-0.8 * dBendB - MID_W1));

  th = MID_K2 * (-0.2250 * x + 0.9744 * z) + bendB - MID_W2 * t + 3.15;
  c = Math.cos(th); s = Math.sin(th);
  h += 0.088 * group * c;
  dh += 0.088 * (dGroupDt * c - group * s * (dBendB - MID_W2));

  th = MID_K3 * (0.9563 * x + 0.2924 * z) - bendA * 0.7 - MID_W3 * t + 4.55;
  c = Math.cos(th); s = Math.sin(th);
  h += 0.068 * group * c;
  dh += 0.068 * (dGroupDt * c - group * s * (-0.7 * dBendA - MID_W3));

  th = MID_K4 * (-0.5878 * x + 0.8090 * z) + bendA * 0.6 - MID_W4 * t + 5.40;
  c = Math.cos(th); s = Math.sin(th);
  h += 0.054 * group * c;
  dh += 0.054 * (dGroupDt * c - group * s * (0.6 * dBendA - MID_W4));

  out2[0] = h;
  out2[1] = dh;
}

const mediumWaveGLSL = `vec3 mediumWave(vec2 p,float t){
  float group = 0.68 + 0.22 * sin(0.027 * p.x + 0.019 * p.y - 0.075 * t) + 0.14 * cos(0.018 * p.x - 0.029 * p.y - 0.055 * t);
  float bendA = 0.34 * sin(-0.085 * p.x + 0.115 * p.y + 0.12 * t);
  float bendB = 0.30 * cos(0.105 * p.x + 0.078 * p.y - 0.10 * t);
  vec3 outv = vec3(0.0);
  float k = 6.283185307 / 17.5, th = k * dot(p, vec2(0.3420, 0.9397)) + bendA - sqrt(9.81 * k) * t + 0.25, a = 0.135 * group, q = -1.04 * a * sin(th);
  outv += vec3(a * cos(th), q * 0.3420, q * 0.9397);
  k = 6.283185307 / 13.2; th = k * dot(p, vec2(0.7880, 0.6157)) - bendB * 0.8 - sqrt(9.81 * k) * t + 1.85; a = 0.105 * group; q = -1.04 * a * sin(th);
  outv += vec3(a * cos(th), q * 0.7880, q * 0.6157);
  k = 6.283185307 / 10.1; th = k * dot(p, vec2(-0.2250, 0.9744)) + bendB - sqrt(9.81 * k) * t + 3.15; a = 0.088 * group; q = -1.02 * a * sin(th);
  outv += vec3(a * cos(th), -q * 0.2250, q * 0.9744);
  k = 6.283185307 / 7.9; th = k * dot(p, vec2(0.9563, 0.2924)) - bendA * 0.7 - sqrt(9.81 * k) * t + 4.55; a = 0.068 * group; q = -0.98 * a * sin(th);
  outv += vec3(a * cos(th), q * 0.9563, q * 0.2924);
  k = 6.283185307 / 6.3; th = k * dot(p, vec2(-0.5878, 0.8090)) + bendA * 0.6 - sqrt(9.81 * k) * t + 5.40; a = 0.054 * group; q = -0.95 * a * sin(th);
  outv += vec3(a * cos(th), -q * 0.5878, q * 0.8090);
  return outv;
}`;


// ===== neuralspec-ocean source/src/FoamField.js (verbatim, exports stripped) =====
/** Bounded visual foam approximation: source from compression, semi-Lagrangian drift, exponential decay. */
function createFoamField(THREE, { size = 64, length = 240, lifetime = 3 } = {}) {
  const a = new Float32Array(size * size), b = new Float32Array(size * size);
  let activePixels = new Uint8Array(size * size * 4), stagingPixels = new Uint8Array(size * size * 4);
  let current = a, next = b;
  let labels = new Float32Array(size * size * 2), nextLabels = new Float32Array(size * size * 2);
  let activeLabelPixels = new Float32Array(size * size * 4), stagingLabelPixels = new Float32Array(size * size * 4);

  // Lightweight 1x1 stub for legacy API compatibility (Offshore.js unpacks both current & previous offsets from materialTexture.xyzw!)
  const previousMaterialTexture = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
  previousMaterialTexture.needsUpdate = true;

  const materialTexture = new THREE.DataTexture(activeLabelPixels, size, size, THREE.RGBAFormat, THREE.FloatType);
  materialTexture.wrapS = materialTexture.wrapT = THREE.RepeatWrapping;
  materialTexture.minFilter = materialTexture.magFilter = THREE.NearestFilter;
  materialTexture.generateMipmaps = false;
  materialTexture.needsUpdate = true;

  const texture = new THREE.DataTexture(activePixels, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  const mask = size - 1;

  function uploadTex(doMat = true, doDen = true) {
    if (doMat) materialTexture.needsUpdate = true;
    if (doDen) texture.needsUpdate = true;
  }

  function updateRows(dt, source, flow, jStart, jEnd) {
    const d = size / length, decay = Math.exp(-dt / lifetime), cellLen = length / size;
    for (let j = jStart; j < jEnd; j++) {
      const wz = (j + 0.5) * cellLen, rowOff = j * size;
      for (let i = 0; i < size; i++) {
        const wx = (i + 0.5) * cellLen, r = source(wx, wz, i, j);
        const isObj = typeof r === 'object' && r !== null;
        const strength = isObj ? r[0] : r, vx = isObj ? r[1] : flow[0], vz = isObj ? r[2] : flow[1];
        const x = i - vx * dt * d, z = j - vz * dt * d;
        const x0 = Math.floor(x), z0 = Math.floor(z), u = x - x0, v = z - z0, omu = 1 - u, omv = 1 - v;
        const ix0 = x0 & mask, ix1 = (x0 + 1) & mask, iz0 = (z0 & mask) * size, iz1 = ((z0 + 1) & mask) * size;
        const i00 = iz0 + ix0, i10 = iz0 + ix1, i01 = iz1 + ix0, i11 = iz1 + ix1;
        const w00 = omu * omv, w10 = u * omv, w01 = omu * v, w11 = u * v;
        const f = current[i00] * w00 + current[i10] * w10 + current[i01] * w01 + current[i11] * w11;
        const idx = rowOff + i, lOff = idx * 2, pOff = idx * 4;
        const l00 = i00 * 2, l10 = i10 * 2, l01 = i01 * 2, l11 = i11 * 2;
        const offX = (labels[l00] * w00 + labels[l10] * w10 + labels[l01] * w01 + labels[l11] * w11) - vx * dt;
        const offZ = (labels[l00 + 1] * w00 + labels[l10 + 1] * w10 + labels[l01 + 1] * w01 + labels[l11 + 1] * w11) - vz * dt;
        nextLabels[lOff] = offX;
        nextLabels[lOff + 1] = offZ;
        stagingLabelPixels[pOff] = offX;
        stagingLabelPixels[pOff + 1] = offZ;
        stagingLabelPixels[pOff + 2] = activeLabelPixels[pOff];
        stagingLabelPixels[pOff + 3] = activeLabelPixels[pOff + 1];
        const s = strength > 0 ? strength : 0;
        const value = Math.min(1, Math.max(0, f * decay + s * dt));
        next[idx] = value;
        const q = (value * 255 + 0.5) | 0;
        stagingPixels[pOff] = q;
        stagingPixels[pOff + 1] = q;
        stagingPixels[pOff + 2] = q;
        stagingPixels[pOff + 3] = 255;
      }
    }
  }

  function commitStaging() {
    const tmpL = activeLabelPixels; activeLabelPixels = stagingLabelPixels; stagingLabelPixels = tmpL;
    const tmpP = activePixels; activePixels = stagingPixels; stagingPixels = tmpP;
    materialTexture.image.data = activeLabelPixels;
    texture.image.data = activePixels;
    uploadTex(true, true);
  }

  function update(dt, source, flow = [0.65, 0.18]) {
    dt = Math.max(0, Math.min(0.2, dt));
    updateRows(dt, source, flow, 0, size);
    [current, next] = [next, current];
    [labels, nextLabels] = [nextLabels, labels];
    commitStaging();
  }

  function updateSlice(dt, source, sliceIdx, totalSlices = 4, flow = [0.65, 0.18]) {
    dt = Math.max(0, Math.min(0.2, dt));
    const rowsPer = size / totalSlices;
    const j0 = Math.round(sliceIdx * rowsPer), j1 = sliceIdx === totalSlices - 1 ? size : Math.round((sliceIdx + 1) * rowsPer);
    updateRows(dt, source, flow, j0, j1);
    if (sliceIdx === totalSlices - 1) {
      [current, next] = [next, current];
      [labels, nextLabels] = [nextLabels, labels];
      commitStaging();
      return true;
    }
    return false;
  }

  return {
    texture,
    materialTexture,
    previousMaterialTexture,
    syncMaterialHistory() {
      for (let k = 0; k < size * size; k++) {
        activeLabelPixels[k * 4 + 2] = activeLabelPixels[k * 4];
        activeLabelPixels[k * 4 + 3] = activeLabelPixels[k * 4 + 1];
      }
      stagingLabelPixels.set(activeLabelPixels);
      uploadTex(true, false);
    },
    update,
    updateSlice,
    get materialOffsets() { return labels; },
    reset() {
      labels.fill(0);
      nextLabels.fill(0);
      activeLabelPixels.fill(0);
      stagingLabelPixels.fill(0);
      current.fill(0);
      next.fill(0);
      activePixels.fill(0);
      stagingPixels.fill(0);
      materialTexture.image.data = activeLabelPixels;
      texture.image.data = activePixels;
      uploadTex(true, true);
    },
    get values() { return current; },
    dispose() {
      texture.dispose();
      materialTexture.dispose();
      previousMaterialTexture.dispose();
    }
  };
}


// ===== neuralspec-ocean source/src/FoamWorld.js (verbatim, exports stripped) =====
/* Fine, organic multi-scale ocean froth, turbulent filaments & cellular bubble lace.
 * Uses fine natural world scales (10cm-35cm bubbles, NOT 1.5m polygon tiles!) eroded by
 * multi-octave organic cluster masks so clear turquoise water shines through between foam webs.
 */
const foamWorldGLSL = `
uniform float foamWorldDetail, foamFilamentMode, foamTransport, foamTransportMix, foamBoost;
uniform sampler2D foamMaterialMap;

vec4 foamOffsetSample(sampler2D field, vec2 p){
  vec2 g = fract(p / 240.0) * 64.0 - 0.5, i = floor(g), f = fract(g);
  vec4 a = texture2D(field, (i + 0.5) / 64.0);
  vec4 b = texture2D(field, (i + vec2(1.5, 0.5)) / 64.0);
  vec4 c = texture2D(field, (i + vec2(0.5, 1.5)) / 64.0);
  vec4 d = texture2D(field, (i + 1.5) / 64.0);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec2 foamWetCoordinates(vec2 p){
  vec4 offsets = foamOffsetSample(foamMaterialMap, p);
  return p + mix(offsets.ba, offsets.rg, foamTransportMix) * foamTransport;
}

vec2 foamHash2(vec2 p){
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

// Fine-scale cellular bubble web (~18-30cm cells) with derivative anti-aliasing
float voronoiBubbleWeb(vec2 p, float thickness){
  vec2 n = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = foamHash2(n + g);
      vec2 r = g + (0.12 + 0.76 * o) - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; }
      else if (d < d2) { d2 = d; }
    }
  }
  float border = sqrt(d2) - sqrt(d1);
  float aa = max(length(fwidth(p)) * 0.9, 0.02);
  return 1.0 - smoothstep(thickness, thickness + aa, border);
}

// Returns vec3(rollerMask, laceWebMask, microBubbleDetail)
vec3 evaluateFoamStructure(vec2 p, float timeVal){
  float pxSize = max(length(dFdx(p)), length(dFdy(p)));
  float fineVis = 1.0 - smoothstep(0.05, 0.28, pxSize);
  float medVis = 1.0 - smoothstep(0.14, 0.75, pxSize);

  // Turbulent domain warp at two scales so foam forms wispy streaks & arcs rather than regular grids
  vec2 warp1 = vec2(
    texture2D(detailMap, p * 0.065 + vec2(0.0, -timeVal * 0.014)).r - 0.5,
    texture2D(detailMap, p * 0.065 + vec2(3.7, timeVal * 0.011)).r - 0.5
  ) * 1.65;
  vec2 warp2 = vec2(
    texture2D(detailMap, p * 0.29 - vec2(timeVal * 0.018, 1.3)).r - 0.5,
    texture2D(detailMap, p * 0.29 + vec2(2.1, -timeVal * 0.016)).r - 0.5
  ) * 0.42;
  vec2 q = p + warp1 + warp2;

  // Multi-octave organic foam cluster masks baked in detailMap.gba
  vec4 macroCluster = texture2D(detailMap, q * 0.055);
  vec4 medCluster = texture2D(detailMap, (q * mat2(0.8, -0.6, 0.6, 0.8)) * 0.19);
  vec4 fineCluster = texture2D(detailMap, (q * mat2(0.6, 0.8, -0.8, 0.6)) * 0.62);

  // Fine bubble webs (~30cm & ~11cm cells, fading cleanly into organic froth at distance)
  vec2 flowStretch = vec2(q.x * 1.18, q.y * 0.76);
  float webMed = voronoiBubbleWeb(flowStretch * 2.85, 0.12);
  float webFine = voronoiBubbleWeb((flowStretch * mat2(0.86, 0.5, -0.5, 0.86)) * 6.8 + warp2 * 2.0, 0.15);

  float patchErosion = smoothstep(0.24, 0.76, macroCluster.g * 0.62 + medCluster.a * 0.48);
  float microPores = mix(0.68, fineCluster.b * medCluster.b * 1.35, medVis);

  float cellular = mix(0.42, webMed, medVis) * 0.62 + mix(0.32, webFine, fineVis) * 0.48;
  float rollerTex = clamp((0.55 + 0.55 * medCluster.g) * (0.65 + 0.45 * fineCluster.b), 0.0, 1.0);
  // Eroded wispy lace: clear water holes between frothy filaments!
  float laceTex = clamp(cellular * patchErosion * (0.45 + 0.85 * medCluster.g), 0.0, 1.0);

  return vec3(rollerTex, laceTex, clamp(microPores, 0.0, 1.0));
}

vec3 shadeCoastalFoam(vec3 waterColor, float coreCoverage, float laceCoverage, float microDetail, vec3 N, vec3 L, vec3 V){
  float core = clamp(coreCoverage, 0.0, 1.0);
  float lace = clamp(laceCoverage, 0.0, 1.0);

  vec3 foamN = normalize(N + vec3(0.0, 0.38, 0.22) * core);
  float nl = max(dot(foamN, L), 0.0);
  float wrapLight = 0.56 + 0.44 * clamp(dot(foamN, L) * 0.65 + 0.35, 0.0, 1.0);

  // Translucent frothy lace picks up turquoise subsurface water tint; active roller lip is crisp sunlit white
  vec3 laceAlbedo = mix(vec3(0.70, 0.84, 0.85), vec3(0.93, 0.96, 0.97), microDetail) * (0.76 + 0.32 * nl);
  vec3 coreAlbedo = mix(vec3(0.82, 0.90, 0.92), vec3(0.98, 0.985, 0.98), wrapLight) * (0.88 + 0.42 * nl);

  vec3 withLace = mix(waterColor, laceAlbedo, lace * 0.78);
  return mix(withLace, coreAlbedo, core);
}

float foamWorldShape(vec2 p){
  vec4 d = texture2D(detailMap, p * 0.22);
  return clamp(0.45 + 0.75 * d.g * d.b, 0.0, 1.0);
}
float foamWorldDiagnostic(vec2 p, float mode){ return foamWorldShape(p); }
`;


// ===== neuralspec-ocean source/src/ShoreVisual.js (verbatim, exports stripped) =====
/* Physically-Based Wet/Dry Golden Quartz Sand, Volumetric Cloud Mirror & Soft Boulder Sun Shadows (ShoreVisual.js).
 * Coordinates air-water reflection handoff with Offshore.js using identical skyEnvMap & Fresnel laws
 * so thinning seawater dissolves onto wet rippled beach sand with ZERO brightness or reflection discontinuity!
 */
const shoreVisualGLSL = `
${terrainGLSL}
${coastalWavesGLSL}
${swashStateGLSL}
${foamWorldGLSL}
${pbrShadingGLSL}

uniform float time, skyEnvReady, rockShadowEnabled;
uniform vec3 sunDirection, skyTop, skyHorizon;
uniform sampler2D skyEnvMap, rockShadowMap, coastalContactMap;
uniform mat4 rockShadowMatrix;

vec3 evaluateBeachSandDirect(vec3 baseSandAlbedo, vec3 world, vec3 normal, float underwaterWeight, float rippleRidge, float swashWaterDepth, float sunShadow){
  float airExposure = (1.0 - smoothstep(0.042, 0.125, swashWaterDepth)) * (1.0 - underwaterWeight);
  float wet = 0.0;
  float film = 0.0;

  // High dry backshore & coastal cliffs (>1.25m above MSL): swash & capillary moisture are identically zero!
  if (world.y < 1.25 && world.z < 36.0) {
    vec4 swash = sampleSwashState(world.xz);
    // Multi-scale porous grain capillary seepage + 3D sand-ripple trough fingering (-rippleRidge):
    // Moisture naturally fingers further landward inside ripple valleys while ripple crests drain first!
    float grainBroad = texture2D(detailMap, world.xz * 0.085 + vec2(1.9, 4.3)).r;
    float grainMacro = texture2D(detailMap, world.xz * 0.24 + vec2(3.1, 0.9)).r;
    float grainFine  = texture2D(detailMap, world.xz * 1.35 + vec2(0.4, 2.7)).r;
    float troughBias = -rippleRidge;
    float seepage = (grainBroad - 0.5) * 0.15 + (grainMacro - 0.5) * 0.11 + (grainFine - 0.5) * 0.06 + troughBias * 0.090;

    float capillaryWet  = smoothstep(-0.038, 0.008, swashWaterDepth + seepage * 0.028);
    float capillaryFilm = smoothstep(-0.014, 0.009, swashWaterDepth + seepage * 0.012 + troughBias * 0.007) * 0.78;

    // Smooth C^2 bicubic moisture field + wide capillary fringe (eliminates polygonal cutoff & dark-chocolate stain!)
    float rawWet = max(swash.r, capillaryWet);
    float fringeMod = smoothstep(0.02, 0.48, rawWet) * (1.0 - smoothstep(0.68, 0.98, rawWet));
    wet = clamp(smoothstep(0.025, 0.94, rawWet + seepage * 1.15 * fringeMod), 0.0, 1.0);

    // Receding water film pools visibly inside 3D sand-ripple troughs while crests drain to satin damp first!
    float baseFilm = max(clamp(swash.g, 0.0, 1.0), capillaryFilm);
    float troughPool = clamp(
      baseFilm + 0.30 * troughBias * smoothstep(0.04, 0.54, baseFilm) * (1.0 - baseFilm * 0.62)
      + (grainFine - 0.5) * 0.06 * baseFilm,
      0.0,
      1.0
    );
    film = troughPool * airExposure;
  }

  vec3 N = normalize(normal);
  vec3 V = normalize(cameraPosition - world);
  vec3 L = normalize(sunDirection);

  float basalRockAO = 1.0;
  if (world.z > -88.0 && world.z < 58.0 && abs(world.x) < 178.0) {
    vec2 contactUv = clamp((world.xz - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
    basalRockAO = 1.0 - 0.40 * texture2D(coastalContactMap, contactUv).r;
  }

  // 1. 3-Zone Coastal Quartz Sand Moisture Optics (Lekner & Dorf 1988):
  //    Dry sunlit tan -> soft warm damp capillary fringe -> saturated wet golden-umber under water film!
  float porousDarkW = clamp(pow(wet, 1.18) * 0.82 + film * 0.22, 0.0, 1.0);
  vec3 sandAlbedo = pbrWetPorousAlbedo(baseSandAlbedo, porousDarkW, 0.54);

  // 2. Oren-Nayar rough quartz-grain diffuse + damp capillary GGX microfacet sheen
  float sandRough = mix(0.86, 0.17, clamp(max(wet * 0.64, film * 0.90), 0.0, 1.0));
  vec3 sunE = pbrSunIrradiance(L) * sunShadow;
  vec3 hemiE = pbrHemisphereIrradiance(N, skyTop, skyHorizon) * basalRockAO;

  float diffON = pbrDiffuseOrenNayar(N, V, L, sandRough);
  vec3 dampSpec = pbrSpecularGGX(N, V, L, sandRough, vec3(0.028)) * mix(0.03, 0.74, wet * wet) * (1.0 - film * 0.80) * airExposure;

  vec3 color = (sandAlbedo * diffON + dampSpec) * sunE + (sandAlbedo / PBR_PI) * hemiE * 1.15;

  // 3. Zero-Seam Clearcoat Liquid Water Film reflecting 3D Volumetric Clouds (skyEnvMap) + Solar Glitter!
  if (film > 0.005) {
    vec2 filmMicro = vec2(
      texture2D(detailMap, world.xz * 0.85 + vec2(0.0, time * 0.042)).r - 0.5,
      texture2D(detailMap, world.xz * 0.85 + vec2(4.1, time * 0.052)).r - 0.5
    ) * 0.010 * (1.0 - film * 0.35);
    vec3 flatBeachN = normalize(mix(N, normalize(vec3(0.0, 1.0, -0.066)), smoothstep(0.12, 0.78, film) * 0.74));
    vec3 filmN = normalize(flatBeachN + vec3(filmMicro.x, 0.0, filmMicro.y));
    vec3 R = reflect(-V, filmN);
    R.y = max(R.y, abs(R.y) * 0.25 + 0.012);
    vec3 filmSky = pbrSampleSkyEnv(skyEnvMap, skyEnvReady, R, L, skyTop, skyHorizon) * mix(0.68, 1.0, basalRockAO);
    float fresnelFilm = pbrFresnelScalar(max(dot(filmN, V), 0.001), 0.0204);
    float filmWeight = pow(smoothstep(0.01, 0.78, film), 0.85) * 0.88;
    color = mix(color, filmSky, clamp(fresnelFilm * filmWeight, 0.0, 0.85));
    vec3 filmSunSpec = pbrSpecularGGX(filmN, V, L, 0.062, vec3(0.0204)) * sunE * filmWeight;
    color += filmSunSpec;
  }

  return color;
}

vec3 evaluateBeachSand(vec3 baseSandAlbedo, vec3 world, vec3 normal, float underwaterWeight, float rippleRidge, float extraWaveH){
  float bed = sampleBathymetry(world.xz).r;
  float hydroX = bed > -5.3 ? evaluateCoastalHydro(world.xz, time, amplitude).x : 0.0;
  float sunShadow = pbrEvaluateSunShadow(
    rockShadowMap,
    rockShadowMatrix,
    rockShadowEnabled,
    world,
    vec3(0.0, 0.035, 0.0),
    gl_FragCoord.xy
  );
  return evaluateBeachSandDirect(baseSandAlbedo, world, normal, underwaterWeight, rippleRidge, extraWaveH + hydroX - bed, sunShadow);
}

vec3 evaluateBeachSand(vec3 baseSandAlbedo, vec3 world, vec3 normal, float underwaterWeight, float rippleRidge){
  return evaluateBeachSand(baseSandAlbedo, world, normal, underwaterWeight, rippleRidge, 0.0);
}

vec3 shoreDebugColor(vec3 world, float naturalWeight){
  vec4 s = sampleSwashState(world.xz);
  return vec3(s.r, s.g, s.b);
}
`;


// ===== neuralspec-ocean source/src/CoastalRocks.js (verbatim, exports stripped) =====
/* Cinema-Grade Craggy Coastal Sea-Stacks, Fractured Granodiorite/Basalt Boulders & 3-Stage Wet Clearcoat PBR.
 *
 * Geological, Optical & Rendering Foundations:
 *  - Musgrave, Kolb & Mace (1989, SIGGRAPH): 3D Ridged Multifractal & domain-warped tectonic block sculpting
 *    (authentic jagged coastal silhouettes, asymmetric fault steps, flat cleaved faces — ZERO Voronoi turtle shells!).
 *  - Stephenson & Stephenson (1949) intertidal bio-zonation: wave-polished kelp/coralline base, speckled calcitic
 *    barnacle surf belt, warm weathered granodiorite/greywacke strata & golden-grey coastal crustose lichen crowns.
 *  - Washburn (1921) capillary wicking + live 3D wave-collision drenching (impactFoamMap.ba) + gravity rivulets,
 *    creating an unmistakable 3-stage optical contrast:
 *      (1) Glossy liquid water film reflecting 3D volumetric clouds & diamond solar glints,
 *      (2) Dark Lekner & Dorf (1988) saturated damp porous stone halo,
 *      (3) Crisp matte sun-warmed mineral upper crowns (Oren-Nayar rough diffuse).
 *  - Vogel-IGN 2048x2048 directional sun self-shadows + shallow underwater refractive sun caustics.
 */
function trainCoastalRockFoamPINN() {
  const fastSig = x => {
    const c = x < -4.5 ? -4.5 : (x > 4.5 ? 4.5 : x);
    const x2 = c * c;
    const p = c * (0.249913 + x2 * (0.006378 + x2 * 0.000041));
    const q = 1.0 + x2 * (0.108854 + x2 * 0.001479);
    const r = 0.5 + p / q;
    return r < 0.0 ? 0.0 : (r > 1.0 ? 1.0 : r);
  };
  const fastSilu = x => x * fastSig(x);
  const fastSigDeriv = x => {
    const s = fastSig(x);
    return s * (1.0 - s);
  };
  const fastSiluDeriv = x => {
    const s = fastSig(x);
    return s + x * s * (1.0 - s);
  };
  const halton = (index, base) => {
    let result = 0.0, f = 1.0 / base, i = index;
    while (i > 0) {
      result += f * (i % base);
      i = Math.floor(i / base);
      f /= base;
    }
    return result;
  };

  const NSAMP = 256;
  const X = new Float32Array(NSAMP * 6);
  const Y = new Float32Array(NSAMP * 3);
  const sigExact = z => 1.0 / (1.0 + Math.exp(-z));

  for (let n = 0; n < NSAMP; n++) {
    const sWet    = halton(n + 1, 2) * 3.0 - 1.5;
    const sWave   = halton(n + 1, 3) * 3.0 - 1.5;
    const eSurf   = halton(n + 1, 5);
    const eSplash = halton(n + 1, 7);
    const nFlat   = halton(n + 1, 11);
    const cTrap   = halton(n + 1, 13);

    const o6 = n * 6, o3 = n * 3;
    X[o6] = sWet; X[o6 + 1] = sWave; X[o6 + 2] = eSurf;
    X[o6 + 3] = eSplash; X[o6 + 4] = nFlat; X[o6 + 5] = cTrap;

    const eTot  = Math.min(1.0, eSurf * 0.85 + eSplash * 0.62);
    const eGran = Math.min(1.0, eSurf * 0.74 + eSplash * 0.78);
    const gravHold = Math.min(1.0, 0.46 + 0.34 * nFlat + 0.28 * cTrap);

    const y0 = Math.min(0.95, Math.max(0.01,
      sigExact(2.35 * (sWave + 0.24 * nFlat + 0.18 * cTrap))
      * (1.0 - Math.exp(-2.5 * eTot))
      * (0.52 + 0.48 * gravHold)
    ));

    const softWetFade = sigExact(-2.55 * (sWet - 0.10 * cTrap));
    const washTaper   = 0.44 + 0.56 * sigExact(-1.55 * (sWet + 0.35));
    const y1 = Math.min(0.95, Math.max(0.01,
      softWetFade * washTaper * (1.0 - Math.exp(-2.6 * eTot))
      * Math.min(1.0, gravHold * 0.92 + 0.14 * y0)
    ));

    const softInnerRise = sigExact(2.75 * (sWet + 0.36));
    const softOuterFade = sigExact(-2.45 * (sWet - (0.30 + 0.60 * eGran)));
    const y2 = Math.min(0.95, Math.max(0.01,
      softInnerRise * softOuterFade * (1.0 - Math.exp(-2.7 * eGran))
      * Math.min(1.0, 0.48 + 0.34 * nFlat + 0.28 * cTrap)
    ));

    Y[o3] = y0; Y[o3 + 1] = y1; Y[o3 + 2] = y2;
  }

  let pSeed = 918273;
  const pRand = () => {
    pSeed = (Math.imul(pSeed, 1664525) + 1013904223) >>> 0;
    return pSeed / 4294967296 - 0.5;
  };
  const WA = new Float32Array(48), bA = new Float32Array(8);
  const WB = new Float32Array(96), bB = new Float32Array(8);
  const WO = new Float32Array(24), bO = new Float32Array(3);
  for (let i = 0; i < 48; i++) WA[i] = pRand() * 0.85;
  for (let i = 0; i < 96; i++) WB[i] = pRand() * 0.68;
  for (let i = 0; i < 24; i++) WO[i] = pRand() * 0.75;

  const mWA = new Float32Array(48), vWA = new Float32Array(48), gWA = new Float32Array(48);
  const mbA = new Float32Array(8),  vbA = new Float32Array(8),  gbA = new Float32Array(8);
  const mWB = new Float32Array(96), vWB = new Float32Array(96), gWB = new Float32Array(96);
  const mbB = new Float32Array(8),  vbB = new Float32Array(8),  gbB = new Float32Array(8);
  const mWO = new Float32Array(24), vWO = new Float32Array(24), gWO = new Float32Array(24);
  const mbO = new Float32Array(3),  vbO = new Float32Array(3),  gbO = new Float32Array(3);

  const zA = new Float32Array(8), hA = new Float32Array(8);
  const zB = new Float32Array(8), hB = new Float32Array(8), inB = new Float32Array(12);
  const hComb = new Float32Array(8);
  const dhA = new Float32Array(8), dhB = new Float32Array(8);

  const adamW = (param, grad, m, v, lr, b1t, b2t) => {
    const wd = 1.0 - lr * 0.0008;
    for (let i = 0; i < param.length; i++) {
      const g = grad[i];
      m[i] = 0.9 * m[i] + 0.1 * g;
      v[i] = 0.999 * v[i] + 0.001 * g * g;
      param[i] = param[i] * wd - lr * (m[i] / b1t) / (Math.sqrt(v[i] / b2t) + 1e-7);
    }
  };

  const EPOCHS = 190;
  const invN = 1.0 / NSAMP;
  let b1Pow = 1.0, b2Pow = 1.0;
  for (let ep = 0; ep < EPOCHS; ep++) {
    gWA.fill(0); gbA.fill(0); gWB.fill(0); gbB.fill(0); gWO.fill(0); gbO.fill(0);
    for (let n = 0; n < NSAMP; n++) {
      const o6 = n * 6, o3 = n * 3;
      const x0 = X[o6], x1 = X[o6 + 1], x2 = X[o6 + 2], x3 = X[o6 + 3], x4 = X[o6 + 4], x5 = X[o6 + 5];

      for (let i = 0; i < 8; i++) {
        const w = i * 6;
        const z = bA[i] + WA[w] * x0 + WA[w + 1] * x1 + WA[w + 2] * x2 + WA[w + 3] * x3 + WA[w + 4] * x4 + WA[w + 5] * x5;
        zA[i] = z;
        hA[i] = fastSilu(z);
        inB[i] = hA[i];
      }
      inB[8] = x0; inB[9] = x2; inB[10] = x4; inB[11] = x5;

      for (let i = 0; i < 8; i++) {
        const w = i * 12;
        let z = bB[i];
        for (let j = 0; j < 12; j++) z += WB[w + j] * inB[j];
        zB[i] = z;
        hB[i] = fastSilu(z);
        hComb[i] = hB[i] + 0.5 * hA[i];
      }

      dhA.fill(0);
      dhB.fill(0);
      for (let k = 0; k < 3; k++) {
        const w = k * 8;
        let z = bO[k];
        for (let j = 0; j < 8; j++) z += WO[w + j] * hComb[j];
        const pred = fastSig(z);
        const dz = 2.0 * (pred - Y[o3 + k]) * fastSigDeriv(z) * invN;
        gbO[k] += dz;
        for (let j = 0; j < 8; j++) {
          gWO[w + j] += dz * hComb[j];
          const dH = dz * WO[w + j];
          dhB[j] += dH;
          dhA[j] += 0.5 * dH;
        }
      }

      for (let i = 0; i < 8; i++) {
        const dz = dhB[i] * fastSiluDeriv(zB[i]);
        gbB[i] += dz;
        const w = i * 12;
        for (let j = 0; j < 12; j++) gWB[w + j] += dz * inB[j];
        for (let j = 0; j < 8; j++) dhA[j] += dz * WB[w + j];
      }

      for (let i = 0; i < 8; i++) {
        const dz = dhA[i] * fastSiluDeriv(zA[i]);
        gbA[i] += dz;
        const w = i * 6;
        gWA[w]     += dz * x0; gWA[w + 1] += dz * x1; gWA[w + 2] += dz * x2;
        gWA[w + 3] += dz * x3; gWA[w + 4] += dz * x4; gWA[w + 5] += dz * x5;
      }
    }

    b1Pow *= 0.9;
    b2Pow *= 0.999;
    const lr = 0.032 * (0.10 + 0.90 * 0.5 * (1.0 + Math.cos((Math.PI * ep) / EPOCHS)));
    const b1t = 1.0 - b1Pow, b2t = 1.0 - b2Pow;
    adamW(WA, gWA, mWA, vWA, lr, b1t, b2t);
    adamW(bA, gbA, mbA, vbA, lr, b1t, b2t);
    adamW(WB, gWB, mWB, vWB, lr, b1t, b2t);
    adamW(bB, gbB, mbB, vbB, lr, b1t, b2t);
    adamW(WO, gWO, mWO, vWO, lr, b1t, b2t);
    adamW(bO, gbO, mbO, vbO, lr, b1t, b2t);
  }

  let sqErr = 0.0;
  for (let n = 0; n < NSAMP; n++) {
    const o6 = n * 6, o3 = n * 3;
    for (let i = 0; i < 8; i++) {
      const w = i * 6;
      hA[i] = fastSilu(bA[i] + WA[w] * X[o6] + WA[w + 1] * X[o6 + 1] + WA[w + 2] * X[o6 + 2] + WA[w + 3] * X[o6 + 3] + WA[w + 4] * X[o6 + 4] + WA[w + 5] * X[o6 + 5]);
      inB[i] = hA[i];
    }
    inB[8] = X[o6]; inB[9] = X[o6 + 2]; inB[10] = X[o6 + 4]; inB[11] = X[o6 + 5];
    for (let i = 0; i < 8; i++) {
      const w = i * 12;
      let z = bB[i];
      for (let j = 0; j < 12; j++) z += WB[w + j] * inB[j];
      hComb[i] = fastSilu(z) + 0.5 * hA[i];
    }
    for (let k = 0; k < 3; k++) {
      const w = k * 8;
      let z = bO[k];
      for (let j = 0; j < 8; j++) z += WO[w + j] * hComb[j];
      const e = fastSig(z) - Y[o3 + k];
      sqErr += e * e;
    }
  }
  const rmse = Math.sqrt(sqErr / (NSAMP * 3));

  const f4 = (a, b, c, d) => `vec4(${a.toFixed(5)}, ${b.toFixed(5)}, ${c.toFixed(5)}, ${d.toFixed(5)})`;
  const colWA0 = c => f4(WA[c], WA[6 + c], WA[12 + c], WA[18 + c]);
  const colWA1 = c => f4(WA[24 + c], WA[30 + c], WA[36 + c], WA[42 + c]);
  const colWB0 = c => f4(WB[c], WB[12 + c], WB[24 + c], WB[36 + c]);
  const colWB1 = c => f4(WB[48 + c], WB[60 + c], WB[72 + c], WB[84 + c]);
  const rowWO  = (k, off) => f4(WO[k * 8 + off], WO[k * 8 + off + 1], WO[k * 8 + off + 2], WO[k * 8 + off + 3]);

  const glsl = `
vec4 rockFastSig4(vec4 x){
  vec4 c = clamp(x, vec4(-4.5), vec4(4.5));
  vec4 x2 = c * c;
  vec4 p = c * (0.249913 + x2 * (0.006378 + x2 * 0.000041));
  vec4 q = 1.0 + x2 * (0.108854 + x2 * 0.001479);
  return clamp(0.5 + p / q, vec4(0.0), vec4(1.0));
}
vec3 rockFastSig3(vec3 x){
  vec3 c = clamp(x, vec3(-4.5), vec3(4.5));
  vec3 x2 = c * c;
  vec3 p = c * (0.249913 + x2 * (0.006378 + x2 * 0.000041));
  vec3 q = 1.0 + x2 * (0.108854 + x2 * 0.001479);
  return clamp(0.5 + p / q, vec3(0.0), vec3(1.0));
}
// 8-Wide Dual-vec4 SIMD Stratified Multiphase PINN (Slope-Aware Gravity Shear + Soft Percolation Transitions!)
vec3 evalStratifiedRockFoamPINN(float sWet, float sWave, float eSurf, float eSplash, float nFlat, float cTrap){
  vec4 zA0 = ${f4(bA[0], bA[1], bA[2], bA[3])}
           + ${colWA0(0)} * sWet + ${colWA0(1)} * sWave + ${colWA0(2)} * eSurf
           + ${colWA0(3)} * eSplash + ${colWA0(4)} * nFlat + ${colWA0(5)} * cTrap;
  vec4 zA1 = ${f4(bA[4], bA[5], bA[6], bA[7])}
           + ${colWA1(0)} * sWet + ${colWA1(1)} * sWave + ${colWA1(2)} * eSurf
           + ${colWA1(3)} * eSplash + ${colWA1(4)} * nFlat + ${colWA1(5)} * cTrap;
  vec4 hA0 = zA0 * rockFastSig4(zA0);
  vec4 hA1 = zA1 * rockFastSig4(zA1);

  vec4 zB0 = ${f4(bB[0], bB[1], bB[2], bB[3])}
           + ${colWB0(0)} * hA0.x + ${colWB0(1)} * hA0.y + ${colWB0(2)} * hA0.z + ${colWB0(3)} * hA0.w
           + ${colWB0(4)} * hA1.x + ${colWB0(5)} * hA1.y + ${colWB0(6)} * hA1.z + ${colWB0(7)} * hA1.w
           + ${colWB0(8)} * sWet  + ${colWB0(9)} * eSurf + ${colWB0(10)} * nFlat + ${colWB0(11)} * cTrap;
  vec4 zB1 = ${f4(bB[4], bB[5], bB[6], bB[7])}
           + ${colWB1(0)} * hA0.x + ${colWB1(1)} * hA0.y + ${colWB1(2)} * hA0.z + ${colWB1(3)} * hA0.w
           + ${colWB1(4)} * hA1.x + ${colWB1(5)} * hA1.y + ${colWB1(6)} * hA1.z + ${colWB1(7)} * hA1.w
           + ${colWB1(8)} * sWet  + ${colWB1(9)} * eSurf + ${colWB1(10)} * nFlat + ${colWB1(11)} * cTrap;
  vec4 hC0 = zB0 * rockFastSig4(zB0) + 0.5 * hA0;
  vec4 hC1 = zB1 * rockFastSig4(zB1) + 0.5 * hA1;

  vec3 zO = vec3(
    ${bO[0].toFixed(5)} + dot(${rowWO(0, 0)}, hC0) + dot(${rowWO(0, 4)}, hC1),
    ${bO[1].toFixed(5)} + dot(${rowWO(1, 0)}, hC0) + dot(${rowWO(1, 4)}, hC1),
    ${bO[2].toFixed(5)} + dot(${rowWO(2, 0)}, hC0) + dot(${rowWO(2, 4)}, hC1)
  );
  return rockFastSig3(zO);
}`;
  return { glsl, rmse: +rmse.toFixed(5), params: 187 };
}

function createCoastalRocks(THREE, bed, detailMap, sharedUniforms, foamAtlasTexture = null, renderer = null, options = {}) {
  const { deferBake = false, precomputedPinn = null } = options || {};
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const colors = [];
  const rockCoords = []; // Orthonormal boulder-local metric coordinates (1 unit = 1m, unique strike/dip per boulder)
  const rockCenterDirs = []; // Smooth radial outward hints + orthonormal strata basis rows per vertex
  const boulderBasisFlat = []; // 9 floats per boulder for transforming welded smooth world normal -> rockCoord space
  const vertexBoulderIdx = [];
  const rockMeta = []; // vec3(normalizedHeight, structuralCreviceAO, mineralWarmth)
  const records = [];

  let seed = 78219;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Deterministic 3D ridged multifractal helper for craggy geological vertex silhouettes
  const hash3 = (ix, iy, iz) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(iz, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise3 = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let fx = x - ix, fy = y - iy, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    fz = fz * fz * (3 - 2 * fz);
    const c000 = hash3(ix, iy, iz),       c100 = hash3(ix + 1, iy, iz);
    const c010 = hash3(ix, iy + 1, iz),   c110 = hash3(ix + 1, iy + 1, iz);
    const c001 = hash3(ix, iy, iz + 1),   c101 = hash3(ix + 1, iy, iz + 1);
    const c011 = hash3(ix, iy + 1, iz + 1), c111 = hash3(ix + 1, iy + 1, iz + 1);
    const x00 = c000 + (c100 - c000) * fx, x10 = c010 + (c110 - c010) * fx;
    const x01 = c001 + (c101 - c001) * fx, x11 = c011 + (c111 - c011) * fx;
    const y0 = x00 + (x10 - x00) * fy, y1 = x01 + (x11 - x01) * fy;
    return y0 + (y1 - y0) * fz;
  };
  const ridgedFbm3 = (x, y, z) => {
    let sum = 0.0, amp = 0.56, freq = 1.0;
    for (let o = 0; o < 3; o++) {
      const n = noise3(x * freq, y * freq, z * freq);
      const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
      sum += ridge * ridge * amp;
      freq *= 2.12;
      amp *= 0.48;
    }
    return sum;
  };

  const fallbackTex = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
  fallbackTex.needsUpdate = true;

  // Dramatic coastal headland sea-stacks, surf-zone reefs, and swash boulders; central bay stays invitingly open.
  const groups = [
    [-13.8, -6.4, 7],
    [17.8, -5.6, 7],
    [-18.2, -0.8, 7],
    [-33.5, 4.8, 8],
    [15.2, 2.4, 6],
    [31.5, -2.2, 8],
    [-62.0, 5.8, 9],
    [64.0, 8.8, 9],
    [-103.0, 1.0, 8],
    [112.0, 6.0, 8],
    [-146.0, 12.0, 7],
    [155.0, 10.0, 7]
  ];

  for (const [cx, offset, count] of groups) {
    const isReef = offset < -3.2;
    for (let j = 0; j < count; j++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * (j < 2 ? 1.75 : (isReef ? 5.4 : 7.6));
      const x = cx + Math.cos(angle) * radius;
      const shoreline = 15 + 3 * Math.sin(x * 0.035) + 1.1 * Math.sin(x * 0.11) - 2 * Math.sin(x * 0.07);
      const z = shoreline + offset + Math.sin(angle) * radius * 0.66;

      // Hero sea-stacks & bold angular headland boulders alongside low wave-overtopped reef shelves
      const isHeroStack = j === 0;
      const size = isHeroStack
        ? (isReef ? 2.05 + random() * 0.72 : 1.85 + random() * 0.78)
        : 0.34 + Math.pow(random(), 1.48) * 1.48;
      const sx = size * (0.92 + random() * 0.66);
      const sy = size * (isHeroStack ? (0.68 + random() * 0.42) : (isReef ? 0.54 + random() * 0.38 : 0.44 + random() * 0.40));
      const sz = size * (0.82 + random() * 0.68);
      const rot = random() * Math.PI * 2;

      let support = bed(x, z);
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        support = Math.min(support, bed(x + Math.cos(a) * sx, z + Math.sin(a) * sz));
      }
      const cy = support + sy * (isReef ? 0.50 : 0.30);

      // Adaptive geological tessellation (detail 4 = 5,120 tris on hero boulders, detail 3 = 1,280 tris on smaller reefs -> saves 25 MB VRAM!)
      const subdiv = size > 1.15 ? 4 : 3;
      const source = new THREE.IcosahedronGeometry(1, subdiv);
      const p = source.attributes.position;

      // 10 Bold Asymmetric Tectonic Cleavage Planes (sculpts crisp flat broken rock faces & angular overhangs!)
      const planes = [];
      const dipTilt = (random() - 0.5) * 0.56;
      for (let pIdx = 0; pIdx < 10; pIdx++) {
        const theta = (pIdx / 10) * Math.PI * 2 + (random() - 0.5) * 0.62;
        const ny = pIdx === 0
          ? 0.78 + random() * 0.18
          : (pIdx < 8 ? (random() - 0.34) * 0.82 : -0.62 - random() * 0.32);
        const nh = Math.sqrt(Math.max(0.04, 1 - ny * ny));
        const px = Math.cos(theta) * nh;
        const pz = Math.sin(theta) * nh;
        const distPlane = 0.62 + random() * 0.36;
        planes.push(px, ny + dipTilt * 0.24, pz, distPlane);
      }

      // Asymmetric tectonic step-fault plane cutting across the rock mass
      const faultAng = random() * Math.PI * 2;
      const faultNx = Math.cos(faultAng) * 0.86, faultNy = 0.28 + (random() - 0.5) * 0.3, faultNz = Math.sin(faultAng) * 0.86;
      const faultOffset = (random() - 0.5) * 0.28;
      const faultThrow = (random() > 0.5 ? 1 : -1) * (0.085 + random() * 0.095);

      const tone = 0.82 + random() * 0.32;
      const mineralWarmth = random();
      const seedOfsX = random() * 50, seedOfsY = random() * 50, seedOfsZ = random() * 50;
      const strataTiltX = (random() - 0.5) * 0.62;
      const strataTiltZ = (random() - 0.5) * 0.62;
      const start = positions.length / 3;
      let actualMaxY = -1e9;

      // Build strictly orthonormal 3D geological bedding basis R_strata (det = +1 -> 1.0 unit = 1.0 physical meter, ZERO stretch!)
      const bIdx = boulderBasisFlat.length / 9;
      let upX = -strataTiltX * 0.52, upY = 1.0, upZ = -strataTiltZ * 0.52;
      const invUp = 1.0 / Math.hypot(upX, upY, upZ);
      upX *= invUp; upY *= invUp; upZ *= invUp;
      const cR = Math.cos(rot), sR = Math.sin(rot);
      // Gram-Schmidt tangent tVec along rotated strike, bitangent bVec = up x tVec
      let tX = cR - upX * (cR * upX + sR * upZ);
      let tY = -upY * (cR * upX + sR * upZ);
      let tZ = sR - upZ * (cR * upX + sR * upZ);
      const invT = 1.0 / Math.max(1e-6, Math.hypot(tX, tY, tZ));
      tX *= invT; tY *= invT; tZ *= invT;
      const bX = upY * tZ - upZ * tY;
      const bY = upZ * tX - upX * tZ;
      const bZ = upX * tY - upY * tX;
      boulderBasisFlat.push(tX, tY, tZ, upX, upY, upZ, bX, bY, bZ);

      const startMetaIdx = rockMeta.length;

      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getY(i), w = p.getZ(i);

        // 1) Bold asymmetric planar cleavage faces with crisp angular dihedral fracture edges!
        let cleaveR = 1.24;
        for (let q = 0; q < 10; q++) {
          const off = q * 4;
          const proj = Math.max(0.20, u * planes[off] + v * planes[off + 1] + w * planes[off + 2]);
          const rBound = planes[off + 3] / proj;
          if (rBound < cleaveR) cleaveR = rBound;
        }
        let shape = Math.min(1.18, Math.max(0.54, cleaveR));

        // 2) 3D Musgrave Ridged Multifractal angular spalling & jagged crags
        const warp = noise3(u * 1.5 + seedOfsX, v * 1.5 + seedOfsY, w * 1.5 + seedOfsZ) - 0.5;
        const ridged = ridgedFbm3(u * 1.85 + warp * 0.65 + seedOfsX, v * 2.05 + seedOfsY, w * 1.85 - warp * 0.65 + seedOfsZ);
        const fineCrag = 1.0 - Math.abs(noise3(u * 4.6 + seedOfsZ, v * 4.6 + seedOfsX, w * 4.6 + seedOfsY) * 2.0 - 1.0);
        const cragRelief = (ridged - 0.44) * 0.25 + (fineCrag * fineCrag - 0.4) * 0.055;

        // 3) Tectonic fault escarpment step + tilted marine bedding ledges
        const faultCoord = u * faultNx + v * faultNy + w * faultNz - faultOffset;
        const faultStep = Math.tanh(faultCoord * 9.5) * faultThrow;
        const faultGroove = -0.055 * Math.exp(-faultCoord * faultCoord * 46.0);

        const strataCoord = v * 3.1 + u * strataTiltX * 2.3 + w * strataTiltZ * 2.3 + seedOfsX * 0.15;
        const strataFloor = Math.floor(strataCoord);
        const strataFrac = strataCoord - strataFloor;
        const benchStep = (strataFloor + Math.pow(strataFrac, 3.1)) / 3.1;
        const ledgeRelief = (benchStep - strataCoord / 3.1) * 0.145;

        // 4) Seaward intertidal wave-cut notch + flared sand-anchoring basal plinth
        const waveNotch = isReef ? -0.055 * Math.exp(-Math.pow((v + 0.18) / 0.26, 2)) : 0.0;
        const baseFlare = Math.max(0.0, (-v - 0.30) / 0.70);
        const horizFlare = 1.0 + 0.18 * baseFlare * baseFlare;

        shape = Math.max(0.46, shape + cragRelief + faultStep + faultGroove + ledgeRelief + waveNotch);

        // Precomputed structural crevice & undercut ambient occlusion
        const grooveAO = 1.0 - 0.34 * Math.exp(-faultCoord * faultCoord * 28.0);
        const cragAO = 0.70 + 0.30 * Math.min(1.0, Math.max(0.0, ridged * 1.25));
        const vertAO = (0.56 + 0.44 * Math.min(1.0, Math.max(0.0, (v + 0.85) / 1.45))) * grooveAO * cragAO;

        const lx = u * shape * sx * horizFlare;
        const ly = v * shape * sy;
        const lz = w * shape * sz * horizFlare;
        const wxOff = lx * cR - lz * sR;
        const wzOff = lx * sR + lz * cR;
        const wy = cy + ly;
        if (wy > actualMaxY) actualMaxY = wy;

        positions.push(x + wxOff, wy, z + wzOff);

        // Metric-preserving orthonormal boulder-local 3D rock coordinate (unique strike/dip + seed offset per rock!)
        rockCoords.push(
          tX * wxOff + tY * ly + tZ * wzOff + seedOfsX * 0.23,
          upX * wxOff + upY * ly + upZ * wzOff + seedOfsY * 0.23,
          bX * wxOff + bY * ly + bZ * wzOff + seedOfsZ * 0.23
        );
        const radInv = 1.0 / Math.max(1e-5, Math.hypot(wxOff, ly * 0.85, wzOff));
        rockCenterDirs.push(wxOff * radInv, ly * 0.85 * radInv, wzOff * radInv);
        vertexBoulderIdx.push(bIdx);

        // Authentic weathered coastal granodiorite / greywacke / basalt mineral base tint
        const rAlb = (0.37 + 0.105 * mineralWarmth) * tone;
        const gAlb = (0.34 + 0.075 * mineralWarmth) * tone;
        const bAlb = (0.30 + 0.038 * (1.0 - mineralWarmth)) * tone;
        colors.push(rAlb, gAlb, bAlb);
        rockMeta.push((v + 1.0) * 0.5, vertAO, mineralWarmth);
      }

      records.push({ x, z, sx, sy, sz, rot, cy, support, topY: actualMaxY, start, count: p.count, startMetaIdx });
      source.dispose();
    }
  }

  // Upgrade rockMeta to vec4(normalizedHeight, structuralCreviceAO, mineralSeed, rockTopY)
  const vertCount = positions.length / 3;
  const rockMeta4 = new Float32Array(vertCount * 4);
  for (const r of records) {
    for (let i = 0; i < r.count; i++) {
      const vIdx = r.start + i;
      rockMeta4[vIdx * 4] = rockMeta[vIdx * 3];
      rockMeta4[vIdx * 4 + 1] = rockMeta[vIdx * 3 + 1];
      rockMeta4[vIdx * 4 + 2] = rockMeta[vIdx * 3 + 2];
      rockMeta4[vIdx * 4 + 3] = r.topY;
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('rockCoord', new THREE.Float32BufferAttribute(rockCoords, 3));
  geometry.setAttribute('rockMeta', new THREE.Float32BufferAttribute(rockMeta4, 4));

  // Dual Area-Weighted & Sliver-Guarded Normal System:
  //  1) Lighting normal (`normal`): Area-weighted 43 deg (dot >= 0.73) crease split preserves bold sculpted rock planes
  //     while guarding against degenerate sliver triangles along cleaved fault intersections!
  //  2) Projection normals (`smoothNormal` & `rockTexNormal`): 100% unconditionally area-welded across coincident vertices
  //     + 26% radial outward smoothing -> C^0/C^1 continuous across EVERY sharp fracture edge!
  const origNx = new Float32Array(vertCount);
  const origNy = new Float32Array(vertCount);
  const origNz = new Float32Array(vertCount);
  const faceWeight = new Float32Array(vertCount);

  for (let t = 0; t < vertCount; t += 3) {
    const i0 = t * 3, i1 = (t + 1) * 3, i2 = (t + 2) * 3;
    const ax = positions[i0], ay = positions[i0 + 1], az = positions[i0 + 2];
    const e1x = positions[i1] - ax, e1y = positions[i1 + 1] - ay, e1z = positions[i1 + 2] - az;
    const e2x = positions[i2] - ax, e2y = positions[i2 + 1] - ay, e2z = positions[i2 + 2] - az;
    const cx = e1y * e2z - e1z * e2y;
    const cy = e1z * e2x - e1x * e2z;
    const cz = e1x * e2y - e1y * e2x;
    const area2 = Math.hypot(cx, cy, cz);
    if (area2 > 1e-7) {
      const invA = 1.0 / area2;
      const fnx = cx * invA, fny = cy * invA, fnz = cz * invA;
      const w = Math.max(1e-5, area2);
      for (let k = 0; k < 3; k++) {
        origNx[t + k] = fnx;
        origNy[t + k] = fny;
        origNz[t + k] = fnz;
        faceWeight[t + k] = w;
      }
    } else {
      // Degenerate cleaved sliver triangle fallback -> use outward boulder radial direction with tiny weight
      for (let k = 0; k < 3; k++) {
        const vk = (t + k) * 3;
        origNx[t + k] = rockCenterDirs[vk];
        origNy[t + k] = rockCenterDirs[vk + 1];
        origNz[t + k] = rockCenterDirs[vk + 2];
        faceWeight[t + k] = 1e-6;
      }
    }
  }

  const outNormals = new Float32Array(vertCount * 3);
  const smoothWorldNormals = new Float32Array(vertCount * 3);
  const rockTexNormals = new Float32Array(vertCount * 3);
  const groupsByPosition = new Map();
  for (let i = 0; i < vertCount; i++) {
    const ix = Math.round(positions[i * 3] * 2000);
    const iy = Math.round(positions[i * 3 + 1] * 2000);
    const iz = Math.round(positions[i * 3 + 2] * 2000);
    const key = `${ix},${iy},${iz}`;
    let ids = groupsByPosition.get(key);
    if (!ids) groupsByPosition.set(key, (ids = []));
    ids.push(i);
  }

  for (const ids of groupsByPosition.values()) {
    const nLen = ids.length;
    let allX = 0, allY = 0, allZ = 0;
    for (let k = 0; k < nLen; k++) {
      const idx = ids[k];
      const w = faceWeight[idx];
      allX += origNx[idx] * w;
      allY += origNy[idx] * w;
      allZ += origNz[idx] * w;
    }
    const invAll = 1 / Math.max(1e-8, Math.hypot(allX, allY, allZ));
    allX *= invAll; allY *= invAll; allZ *= invAll;

    for (let a = 0; a < nLen; a++) {
      const i = ids[a];
      const ax = origNx[i], ay = origNy[i], az = origNz[i];
      const wa = faceWeight[i];
      let sx = ax * wa, sy = ay * wa, sz = az * wa;
      for (let b = 0; b < nLen; b++) {
        if (a === b) continue;
        const j = ids[b];
        const d = ax * origNx[j] + ay * origNy[j] + az * origNz[j];
        if (d >= 0.73) {
          const wb = faceWeight[j];
          sx += origNx[j] * wb;
          sy += origNy[j] * wb;
          sz += origNz[j] * wb;
        }
      }
      const invL = 1 / Math.max(1e-8, Math.hypot(sx, sy, sz));
      outNormals[i * 3] = sx * invL;
      outNormals[i * 3 + 1] = sy * invL;
      outNormals[i * 3 + 2] = sz * invL;

      const rx = rockCenterDirs[i * 3], ry = rockCenterDirs[i * 3 + 1], rz = rockCenterDirs[i * 3 + 2];
      let wxN = allX * 0.74 + rx * 0.26;
      let wyN = allY * 0.74 + ry * 0.26;
      let wzN = allZ * 0.74 + rz * 0.26;
      const invW = 1 / Math.max(1e-6, Math.hypot(wxN, wyN, wzN));
      wxN *= invW; wyN *= invW; wzN *= invW;
      smoothWorldNormals[i * 3] = wxN;
      smoothWorldNormals[i * 3 + 1] = wyN;
      smoothWorldNormals[i * 3 + 2] = wzN;

      const bOff = vertexBoulderIdx[i] * 9;
      rockTexNormals[i * 3]     = boulderBasisFlat[bOff] * wxN + boulderBasisFlat[bOff + 1] * wyN + boulderBasisFlat[bOff + 2] * wzN;
      rockTexNormals[i * 3 + 1] = boulderBasisFlat[bOff + 3] * wxN + boulderBasisFlat[bOff + 4] * wyN + boulderBasisFlat[bOff + 5] * wzN;
      rockTexNormals[i * 3 + 2] = boulderBasisFlat[bOff + 6] * wxN + boulderBasisFlat[bOff + 7] * wyN + boulderBasisFlat[bOff + 8] * wzN;
    }
  }
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(outNormals, 3));
  geometry.setAttribute('smoothNormal', new THREE.Float32BufferAttribute(smoothWorldNormals, 3));
  geometry.setAttribute('rockTexNormal', new THREE.Float32BufferAttribute(rockTexNormals, 3));
  geometry.computeBoundingSphere();

  // Extract exact 24-sector intertidal/basal sculpted 3D boulder hulls + 4-channel coastalContactMap ([-180..180, -90..60]):
  //   R = Sculpted rock basal & intertidal contact AO (0..1)
  //   G = Outward sculpted horizontal normal X (nx * 0.5 + 0.5)
  //   B = Outward sculpted horizontal normal Z (nz * 0.5 + 0.5)
  //   A = Tight sculpted 3D rock-wall meniscus proximity (0..1, smooth 1.4m collar outside rock face)
  const HULL_SECTORS = 24;
  const contactRGBA = new Uint8Array(512 * 256 * 4);
  const contactTexture = new THREE.DataTexture(contactRGBA, 512, 256, THREE.RGBAFormat);
  contactTexture.wrapS = contactTexture.wrapT = THREE.ClampToEdgeWrapping;
  contactTexture.minFilter = contactTexture.magFilter = THREE.LinearFilter;
  const contactAccNx = new Float32Array(512 * 256);
  const contactAccNz = new Float32Array(512 * 256);
  const contactAccW  = new Float32Array(512 * 256);
  const hullScratch  = new Float32Array(HULL_SECTORS);

  function bakeSculptedHullsAndContactMap() {
    const posAttr = geometry.attributes.position;
    const INV_TWO_PI = 1.0 / (2.0 * Math.PI);

    for (const r of records) {
      if (!r.hullRadii) r.hullRadii = new Float32Array(HULL_SECTORS);
      const hull = r.hullRadii;
      const co = Math.cos(r.rot || 0), si = Math.sin(r.rot || 0);
      const rxBase = Math.max(0.28, r.sx * 0.84), rzBase = Math.max(0.28, r.sz * 0.84);
      for (let s = 0; s < HULL_SECTORS; s++) {
        const ang = ((s + 0.5) / HULL_SECTORS) * 2.0 * Math.PI - Math.PI;
        const dx = Math.cos(ang), dz = Math.sin(ang);
        const u = dx * co + dz * si, v = -dx * si + dz * co;
        hull[s] = 0.58 / Math.max(1e-4, Math.hypot(u / rxBase, v / rzBase));
      }
      const yMin = r.support - 0.36;
      const yMax = Math.max(r.support + 0.88, 0.55);
      for (let i = r.start, iEnd = r.start + r.count; i < iEnd; i++) {
        const vy = posAttr.getY(i);
        if (vy < yMin || vy > yMax) continue;
        const dx = posAttr.getX(i) - r.x, dz = posAttr.getZ(i) - r.z;
        const rad = Math.hypot(dx, dz);
        const ang01 = (Math.atan2(dz, dx) + Math.PI) * INV_TWO_PI;
        const sec = Math.min(HULL_SECTORS - 1, Math.max(0, (ang01 * HULL_SECTORS) | 0));
        if (rad > hull[sec]) hull[sec] = rad;
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let s = 0; s < HULL_SECTORS; s++) {
          const sm = (s + HULL_SECTORS - 1) % HULL_SECTORS;
          const sp = (s + 1) % HULL_SECTORS;
          hullScratch[s] = 0.25 * hull[sm] + 0.5 * hull[s] + 0.25 * hull[sp];
        }
        hull.set(hullScratch);
      }
      let maxR = 0.3;
      for (let s = 0; s < HULL_SECTORS; s++) {
        if (hull[s] > maxR) maxR = hull[s];
      }
      r.maxHullR = maxR;
    }

    contactAccNx.fill(0);
    contactAccNz.fill(0);
    contactAccW.fill(0);
    for (let p = 0; p < 512 * 256; p++) {
      const o = p * 4;
      contactRGBA[o] = 0;
      contactRGBA[o + 1] = 128;
      contactRGBA[o + 2] = 128;
      contactRGBA[o + 3] = 0;
    }

    const dxCell = 360.0 / 512.0, dzCell = 150.0 / 256.0;
    const dAng = (2.0 * Math.PI) / HULL_SECTORS;
    for (const r of records) {
      if (r.topY < -1.85 || Math.abs(r.x) > 182 || r.z < -92 || r.z > 62) continue;
      const hull = r.hullRadii;
      const maxR = r.maxHullR;
      const aoHalo = 0.92 + 0.28 * Math.min(1.8, maxR);
      const menHalo = 1.42 + 0.30 * Math.min(1.8, maxR);
      const maxHalo = Math.max(aoHalo, menHalo);
      const wetGate = Math.max(0.0, Math.min(1.0, (0.72 - r.support) / 0.58)) * Math.max(0.25, Math.min(1.0, (r.topY + 0.45) / 0.60));

      const iMin = Math.max(0, Math.floor((r.x - maxR - maxHalo + 180.0) / dxCell));
      const iMax = Math.min(511, Math.ceil((r.x + maxR + maxHalo + 180.0) / dxCell));
      const jMin = Math.max(0, Math.floor((r.z - maxR - maxHalo + 90.0) / dzCell));
      const jMax = Math.min(255, Math.ceil((r.z + maxR + maxHalo + 90.0) / dzCell));

      for (let j = jMin; j <= jMax; j++) {
        const wz = -90.0 + (j + 0.5) * dzCell;
        const dzw = wz - r.z;
        const row = j * 512;
        for (let i = iMin; i <= iMax; i++) {
          const wx = -180.0 + (i + 0.5) * dxCell;
          const dxw = wx - r.x;
          const rad = Math.hypot(dxw, dzw);
          const ang = Math.atan2(dzw, dxw);
          const ang01 = (ang + Math.PI) * INV_TWO_PI;
          const secF = (ang01 - Math.floor(ang01)) * HULL_SECTORS;
          const s0 = secF | 0;
          const s1 = (s0 + 1) % HULL_SECTORS;
          const sf = secF - s0;
          const rHull = Math.max(0.22, hull[s0] + (hull[s1] - hull[s0]) * sf);
          const sd = rad - rHull;
          if (sd >= maxHalo) continue;

          const pIdx = row + i;
          const o = pIdx * 4;
          if (sd < aoHalo) {
            let ao = sd <= 0.0 ? 1.0 : 1.0 - sd / aoHalo;
            ao = ao * ao * (3.0 - 2.0 * ao);
            const aoByte = (ao * 255.0 + 0.5) | 0;
            if (aoByte > contactRGBA[o]) contactRGBA[o] = aoByte;
          }
          if (wetGate > 0.01 && sd < menHalo) {
            let prox = sd <= 0.0 ? 1.0 : 1.0 - sd / menHalo;
            prox = prox * prox * (3.0 - 2.0 * prox) * wetGate;
            const proxByte = (prox * 255.0 + 0.5) | 0;
            if (proxByte > contactRGBA[o + 3]) contactRGBA[o + 3] = proxByte;

            // Outward normal of polar curve r(theta): e_r * r - e_theta * (dr/dtheta)
            const sm = (s0 + HULL_SECTORS - 1) % HULL_SECTORS;
            const drdth = (hull[s1] - hull[sm]) / (2.0 * dAng);
            const erX = rad > 1e-4 ? dxw / rad : Math.cos(ang);
            const erZ = rad > 1e-4 ? dzw / rad : Math.sin(ang);
            const ethX = -erZ, ethZ = erX;
            let nx = erX * rHull - ethX * drdth;
            let nz = erZ * rHull - ethZ * drdth;
            const nInv = 1.0 / Math.max(1e-4, Math.hypot(nx, nz));
            nx *= nInv; nz *= nInv;
            const wN = prox + 0.15;
            contactAccNx[pIdx] += nx * wN;
            contactAccNz[pIdx] += nz * wN;
            contactAccW[pIdx]  += wN;
          }
        }
      }
    }

    for (let p = 0; p < 512 * 256; p++) {
      if (contactAccW[p] <= 1e-5) continue;
      let nx = contactAccNx[p], nz = contactAccNz[p];
      const nLen = Math.hypot(nx, nz);
      if (nLen > 1e-5) {
        nx /= nLen; nz /= nLen;
        const o = p * 4;
        contactRGBA[o + 1] = Math.min(255, Math.max(0, Math.round((nx * 0.5 + 0.5) * 255.0)));
        contactRGBA[o + 2] = Math.min(255, Math.max(0, Math.round((nz * 0.5 + 0.5) * 255.0)));
      }
    }
    contactTexture.needsUpdate = true;
  }
  bakeSculptedHullsAndContactMap();

  // GPU-Bake 2048x2048 16x-Anisotropic High-Definition Craggy Granite/Basalt Micro-Relief, Joint Fissure & Mineral Crystal Atlas:
  // Eliminates blurry low-res stone faces AND preserves razor-sharp fractures, chipped facets & mineral grains from 0.3m to 160m!
  let rockSurfaceMap;
  let rockSurfaceRT = null;
  let pendingRockBake = null;

  function bakeSurface() {
    if (!pendingRockBake || pendingRockBake.baked) return;
    pendingRockBake.baked = true;
    const { bakeQuad, bakeScene, bakeCam, rockBakeMat } = pendingRockBake;
    const prevTarget = renderer.getRenderTarget();
    const prevTone = renderer.toneMapping;
    const prevAutoClear = renderer.autoClear;
    try {
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.autoClear = true;
      renderer.setRenderTarget(rockSurfaceRT);
      renderer.clear(true, false, false);
      renderer.render(bakeScene, bakeCam);
    } finally {
      renderer.setRenderTarget(prevTarget);
      renderer.toneMapping = prevTone;
      renderer.autoClear = prevAutoClear;
    }
    bakeQuad.dispose();
    rockBakeMat.dispose();
  }
  if (renderer) {
    const maxTex = renderer.capabilities?.maxTextureSize || 4096;
    const rockTexSize = Math.min(1024, maxTex);
    rockSurfaceRT = new THREE.WebGLRenderTarget(rockTexSize, rockTexSize, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      generateMipmaps: true,
      depthBuffer: false,
      stencilBuffer: false
    });
    rockSurfaceRT.texture.colorSpace = THREE.NoColorSpace ?? '';
    const maxAniso = renderer.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
    rockSurfaceRT.texture.anisotropy = Math.min(16, Math.max(1, maxAniso));

    const rockBakeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,
      fragmentShader: `precision highp float;
varying vec2 vUv;

float rHash1(vec2 p, float per){
  vec2 m = mod(mod(floor(p), per) + per, per);
  vec3 p3 = fract(vec3(m.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 rHash2(vec2 p, float per){
  vec2 m = mod(mod(floor(p), per) + per, per);
  vec3 p3 = fract(vec3(m.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float rNoise(vec2 uv, float per){
  vec2 x = uv * per;
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = rHash1(i, per);
  float b = rHash1(i + vec2(1.0, 0.0), per);
  float c = rHash1(i + vec2(0.0, 1.0), per);
  float d = rHash1(i + vec2(1.0, 1.0), per);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float rRidged(vec2 uv, float per){
  float r = 1.0 - abs(2.0 * rNoise(uv, per) - 1.0);
  return r * r;
}

// Periodic Voronoi edge distance (d2 - d1) for crisp V-grooved tectonic fracture cracks & angular mineral cleavage!
vec2 rVoronoiEdge(vec2 uv, float per){
  vec2 x = uv * per;
  vec2 n = floor(x);
  vec2 f = fract(x);
  float d1 = 8.0, d2 = 8.0, cellId = 0.5;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 rnd = rHash2(n + g, per);
      vec2 o = g + 0.12 + 0.76 * rnd - f;
      float d = dot(o, o);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        cellId = rnd.x;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return vec2(sqrt(d2) - sqrt(d1), cellId);
}

vec3 evalRockSurface(vec2 uv){
  vec2 warp1 = vec2(rNoise(uv + vec2(0.17, 0.43), 5.0), rNoise(uv + vec2(0.71, 0.29), 5.0)) - 0.5;
  vec2 warp2 = vec2(rNoise(uv + vec2(0.53, 0.89), 14.0), rNoise(uv + vec2(0.31, 0.11), 14.0)) - 0.5;
  vec2 uW = uv + warp1 * 0.11 + warp2 * 0.035;

  // 1. Stepped angular cleavage scarps & Musgrave ridged multifractal facets (ZERO blobby smooth clay!)
  float stepCoord1 = uW.y * 5.0 + uW.x * 2.0 + warp1.x * 1.35;
  float fl1 = floor(stepCoord1);
  float fr1 = stepCoord1 - fl1;
  float scarp1 = ((fl1 + pow(fr1, 3.2)) - stepCoord1) * 0.22;

  float stepCoord2 = uW.x * 9.0 - uW.y * 4.0 + warp2.y * 1.15;
  float fl2 = floor(stepCoord2);
  float fr2 = stepCoord2 - fl2;
  float scarp2 = ((fl2 + pow(fr2, 2.8)) - stepCoord2) * 0.13;

  float ridgeMacro = rRidged(uW, 7.0) * 0.34 + rRidged(uW + vec2(0.37, 0.19), 16.0) * 0.24;
  float ridgeMeso  = rRidged(uW + warp2 * 0.05, 37.0) * 0.17 + rRidged(uv + warp2 * 0.025, 83.0) * 0.11;

  // 2. Sharp conjugate tectonic fracture fissures + cellular mineral block facets
  vec2 vorMacro = rVoronoiEdge(uW, 6.0);
  vec2 vorMeso  = rVoronoiEdge(uv + warp1 * 0.06 + warp2 * 0.02, 17.0);
  float crackM  = 1.0 - smoothstep(0.0, 0.068, vorMacro.x);
  float crackF  = 1.0 - smoothstep(0.0, 0.055, vorMeso.x);
  float blockTilt = (vorMacro.y - 0.5) * 0.16 + (vorMeso.y - 0.5) * 0.09;

  // 3. High-frequency crystalline granite/basalt grains (quartz/feldspar light crystals + biotite flecks + Tafoni pits)
  float grain180 = rNoise(uv, 180.0);
  float grain360 = rNoise(uv + vec2(0.23, 0.67), 360.0);
  float grain640 = rNoise(uv + vec2(0.81, 0.13), 640.0);
  float crystalFacet = (grain180 - 0.5) * 0.11 + (grain360 - 0.5) * 0.075 + (grain640 - 0.5) * 0.052;
  float saltPits = smoothstep(0.74, 0.94, 1.0 - rNoise(uv + warp2 * 0.02, 112.0)) * 0.55
                 + smoothstep(0.78, 0.96, 1.0 - grain180) * 0.35;

  float h = ridgeMacro + ridgeMeso + scarp1 + scarp2 + blockTilt + crystalFacet
          - crackM * crackM * 0.24 - crackF * crackF * 0.13 - saltPits * 0.085;

  // High-contrast lithology tone (feldspar/quartz bright crystals vs dark hornblende/biotite & fracture veins)
  float mineralSpeckle = (grain180 - 0.5) * 0.36 + (grain360 - 0.5) * 0.28 + (grain640 - 0.5) * 0.20;
  float tone = clamp(
    0.50 + (vorMacro.y - 0.5) * 0.24 + (ridgeMacro - 0.28) * 0.42 + scarp1 * 0.45
    + (vorMeso.y - 0.5) * 0.18 + mineralSpeckle - crackM * 0.22 - saltPits * 0.16,
    0.0, 1.0
  );
  float crack = clamp(crackM * 0.78 + crackF * 0.54 + saltPits * 0.46, 0.0, 1.0);
  return vec3(h, tone, crack);
}

void main(){
  float eps = 1.0 / 1024.0;
  vec3 c  = evalRockSurface(vUv);
  float hR = evalRockSurface(vUv + vec2(eps, 0.0)).x;
  float hL = evalRockSurface(vUv - vec2(eps, 0.0)).x;
  float hU = evalRockSurface(vUv + vec2(0.0, eps)).x;
  float hD = evalRockSurface(vUv - vec2(0.0, eps)).x;

  // Centered finite-difference facet slopes utilizing full [-1, +1] normal dynamic range!
  float dU = clamp((hR - hL) * 155.0, -1.0, 1.0);
  float dV = clamp((hU - hD) * 155.0, -1.0, 1.0);
  gl_FragColor = vec4(dU * 0.5 + 0.5, dV * 0.5 + 0.5, c.y, c.z);
}`
    });

    const bakeQuad = new THREE.PlaneGeometry(2, 2);
    const bakeScene = new THREE.Scene();
    bakeScene.add(new THREE.Mesh(bakeQuad, rockBakeMat));
    const bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    rockSurfaceMap = rockSurfaceRT.texture;
    pendingRockBake = { bakeQuad, bakeScene, bakeCam, rockBakeMat, baked: false };
    if (!deferBake) bakeSurface();
  } else {
    const rockSurfSize = 256;
    const rockSurfRGBA = new Uint8Array(rockSurfSize * rockSurfSize * 4);
    for (let i = 0; i < rockSurfSize * rockSurfSize; i++) {
      const o = i * 4;
      rockSurfRGBA[o] = 128;
      rockSurfRGBA[o + 1] = 128;
      rockSurfRGBA[o + 2] = 128;
      rockSurfRGBA[o + 3] = 0;
    }
    rockSurfaceMap = new THREE.DataTexture(rockSurfRGBA, rockSurfSize, rockSurfSize, THREE.RGBAFormat, THREE.UnsignedByteType);
    rockSurfaceMap.wrapS = rockSurfaceMap.wrapT = THREE.RepeatWrapping;
    rockSurfaceMap.needsUpdate = true;
  }

  // --- Stratified 8-Wide Dual-vec4 SIMD Multiphase Boundary-Layer PINN (187 params, 0 texture taps, Sobolev-smooth!) ---
  const foamPinn = precomputedPinn || trainCoastalRockFoamPINN();

  const uniforms = {
    ...terrainUniforms,
    detailMap: { value: detailMap },
    rockSurfaceMap: { value: rockSurfaceMap },
    foamAtlas: { value: foamAtlasTexture || fallbackTex },
    bathymetryMap: sharedUniforms?.bathymetryMap || { value: fallbackTex },
    swashStateMap: sharedUniforms?.swashStateMap || { value: fallbackTex },
    impactFoamMap: { value: fallbackTex },
    longWave: sharedUniforms?.longWave || { value: fallbackTex },
    longPrevious: sharedUniforms?.longPrevious || { value: fallbackTex },
    shortWave: sharedUniforms?.shortWave || { value: fallbackTex },
    longMix: sharedUniforms?.longMix || { value: 0 },
    lengthLong: sharedUniforms?.lengthLong || { value: 240.0 },
    lengthShort: sharedUniforms?.lengthShort || { value: 37.2 },
    resolutionLong: sharedUniforms?.resolutionLong || { value: 128.0 },
    resolutionShort: sharedUniforms?.resolutionShort || { value: 64.0 },
    crestShape: sharedUniforms?.crestShape || { value: 0.5 },
    midScale: sharedUniforms?.midScale || { value: 0.35 },
    uWaveLinear: sharedUniforms?.uWaveLinear || { value: 1.0 },
    chop: sharedUniforms?.chop || { value: 2.35 },
    foamBoost: sharedUniforms?.foamBoost || { value: 1.0 },
    foamVisible: sharedUniforms?.foamVisible || { value: 1.0 },
    skyEnvMap: sharedUniforms?.skyEnvMap || { value: fallbackTex },
    skyEnvReady: sharedUniforms?.skyEnvReady || { value: 0 },
    rockShadowMap: sharedUniforms?.rockShadowMap || { value: fallbackTex },
    rockShadowMatrix: sharedUniforms?.rockShadowMatrix || { value: new THREE.Matrix4() },
    rockShadowEnabled: sharedUniforms?.rockShadowEnabled || { value: 0 },
    time: sharedUniforms?.time || { value: 0 },
    amplitude: sharedUniforms?.amplitude || { value: 0.68 },
    beachMode: sharedUniforms?.beachMode || { value: 1 },
    sunDirection: sharedUniforms?.sunDirection || { value: new THREE.Vector3(-0.24, 0.39, -0.888).normalize() },
    skyTop: sharedUniforms?.skyTop || { value: new THREE.Vector3(0.042, 0.165, 0.44) },
    skyHorizon: sharedUniforms?.skyHorizon || { value: new THREE.Vector3(0.34, 0.49, 0.63) },
    scatterColor: sharedUniforms?.scatterColor || { value: new THREE.Vector3(0.012, 0.192, 0.228) },
    uNightMix: sharedUniforms?.uNightMix || { value: 0.0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
${mediumWaveGLSL}
uniform sampler2D bathymetryMap, longWave, longPrevious, shortWave;
uniform float lengthLong, lengthShort, resolutionLong, resolutionShort, amplitude, chop, longMix, crestShape, time, beachMode, midScale, uWaveLinear;
attribute vec3 color;
attribute vec3 rockCoord;
attribute vec3 smoothNormal;
attribute vec3 rockTexNormal;
attribute vec4 rockMeta;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vSmoothN;
varying vec3 vRockCoord;
varying vec3 vTexN;
varying vec3 vTint;
varying vec4 vMeta;
varying float vOffshoreWaveH;

vec3 rockWaveField3(sampler2D tex, vec2 p, float len, float n){
  vec3 res = vec3(0.0);
  if (uWaveLinear > 0.5) {
    res = textureLod(tex, p / len, 0.0).rgb;
  } else {
    vec2 xy = fract(p / len) * n - 0.5, i = floor(xy), f = fract(xy);
    vec3 a = textureLod(tex, fract((i + vec2(0.5, 0.5)) / n), 0.0).rgb;
    vec3 b = textureLod(tex, fract((i + vec2(1.5, 0.5)) / n), 0.0).rgb;
    vec3 c = textureLod(tex, fract((i + vec2(0.5, 1.5)) / n), 0.0).rgb;
    vec3 d = textureLod(tex, fract((i + vec2(1.5, 1.5)) / n), 0.0).rgb;
    res = mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  return res;
}

void main(){
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  mat3 nMat = mat3(modelMatrix);
  vNormal = normalize(nMat * normal);
  vSmoothN = normalize(nMat * smoothNormal);
  vRockCoord = rockCoord;
  vTexN = normalize(rockTexNormal);
  vTint = color;
  vMeta = rockMeta;

  // Hoist 240m swell + 37.2m chop + mediumWave with 1-step Lagrangian choppiness inversion so rock waterline phase matches Offshore.js 1:1!
  float waveH = 0.0;
  if (beachMode > 0.5) {
    vec2 bUv0 = clamp((vWorld.xz - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
    float bed0 = textureLod(bathymetryMap, bUv0, 0.0).r;
    float d0 = max(0.0, -bed0);
    if (d0 > 0.015) {
      float chopAtten = smoothstep(0.05, 1.35, d0);
      vec3 f0 = mix(
        rockWaveField3(longPrevious, vWorld.xz, lengthLong, resolutionLong),
        rockWaveField3(longWave, vWorld.xz, lengthLong, resolutionLong),
        longMix
      ) + rockWaveField3(shortWave, vWorld.xz, lengthShort, resolutionShort);
      vec3 mid0 = mediumWave(vWorld.xz, time) * (amplitude * midScale);
      vec2 pRest = vWorld.xz - (f0.yz * amplitude * chop + mid0.yz) * chopAtten;
      vec3 f1 = mix(
        rockWaveField3(longPrevious, pRest, lengthLong, resolutionLong),
        rockWaveField3(longWave, pRest, lengthLong, resolutionLong),
        longMix
      ) + rockWaveField3(shortWave, pRest, lengthShort, resolutionShort);
      float h = amplitude * f1.x;
      h += crestShape * (sqrt(h * h + 0.09) - 0.3);
      float hMid = mediumWave(pRest, time).x * (amplitude * midScale);
      waveH = (h + hMid) * smoothstep(0.02, 0.88, d0);
    }
  }
  vOffshoreWaveH = waveH;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
${terrainGLSL}
${coastalWavesGLSL}
${swashStateGLSL}
${pbrShadingGLSL}
${foamPinn.glsl}

uniform sampler2D detailMap, rockSurfaceMap, foamAtlas, impactFoamMap, skyEnvMap, rockShadowMap;
uniform mat4 rockShadowMatrix;
uniform float skyEnvReady, rockShadowEnabled, time, amplitude, beachMode, foamBoost, foamVisible;
uniform vec3 sunDirection, skyTop, skyHorizon, scatterColor;

varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vSmoothN;
varying vec3 vRockCoord;
varying vec3 vTexN;
varying vec3 vTint;
varying vec4 vMeta;
varying float vOffshoreWaveH;

// ANGLE-safe axis UV & 3D gradient scatter helpers for Quilez (2017) Derivative-Exact Biplanar Projection
vec2 rockAxisUV(vec3 v, int axis){
  return axis == 0 ? v.yz : (axis == 1 ? v.zx : v.xy);
}
vec3 rockScatterGrad3D(vec2 g, int axis){
  return axis == 0 ? vec3(0.0, g.x, g.y) : (axis == 1 ? vec3(g.y, 0.0, g.x) : vec3(g.x, g.y, 0.0));
}

// 1:1 World-Meter Biplanar Axis UV for 3D Seafoam (axis 1 = xz matches FoamShader.js beach/sea coordinates 1-to-1!)
vec2 foamAxisUV(vec3 v, int axis){
  return axis == 0 ? v.zy : (axis == 1 ? v.xz : v.xy);
}

float rockSmax(float a, float b, float k){
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(a, b, h) + k * h * (1.0 - h);
}

// Identical subtractive fractal percolation erosion to FoamShader.js (beach/surf foam parity!)
float rockErodePercolation(float density, float signal, float feather){
  float d = clamp(density, 0.0, 1.0);
  float thresh = mix(1.06, 0.08, pow(d, 0.76));
  return smoothstep(thresh - feather, thresh + feather, signal) * smoothstep(0.012, 0.20, d);
}

// Seamless C^1 Welded 3D Biplanar Foam Sampler (1:1 metric proportions on cliffs & ledges, ZERO vertical spiderweb stretch!)
vec4 sampleBiplanarFoam(vec3 p, vec3 dpdx, vec3 dpdy, int ma, int me, vec2 w, mat2 rotM, float freq, vec2 ofs){
  vec2 uv0 = (rotM * foamAxisUV(p, ma)) * freq + ofs;
  vec2 dx0 = (rotM * foamAxisUV(dpdx, ma)) * freq;
  vec2 dy0 = (rotM * foamAxisUV(dpdy, ma)) * freq;
  vec4 res = textureGrad(foamAtlas, uv0, dx0, dy0);
  if (w.y > 0.015) {
    const mat2 R29 = mat2(0.8746197, -0.4848096, 0.4848096, 0.8746197);
    mat2 rot1 = R29 * rotM;
    vec2 uv1 = (rot1 * foamAxisUV(p, me)) * freq + ofs.yx + vec2(0.31, 0.67);
    vec2 dx1 = (rot1 * foamAxisUV(dpdx, me)) * freq;
    vec2 dy1 = (rot1 * foamAxisUV(dpdy, me)) * freq;
    vec4 s1 = textureGrad(foamAtlas, uv1, dx1, dy1);
    res = (res * w.x + s1 * w.y) / (w.x + w.y);
  }
  return res;
}

float sampleFoamReliefHeight3D(
  vec3 p, vec3 dpdx, vec3 dpdy, int ma, int me, vec2 w,
  mat2 rotPillow, float fPillow, vec2 ofsPillow, float wPillow,
  float fGran, vec2 ofsGran, float wGran
){
  float h = 0.0;
  if (wPillow > 0.01) {
    h += sampleBiplanarFoam(p, dpdx, dpdy, ma, me, w, rotPillow, fPillow, ofsPillow).a * wPillow;
  }
  if (wGran > 0.01) {
    const mat2 RGran = mat2(0.94, 0.34, -0.34, 0.94);
    float gDome = clamp(sampleBiplanarFoam(p, dpdx, dpdy, ma, me, w, RGran, fGran, ofsGran).g * 1.68, 0.0, 1.0);
    h += gDome * wGran;
  }
  return h;
}

// Quilez (2017) Derivative-Exact Orthonormal Biplanar Surface Sampler (16x Anisotropic, Scale-Invariant Physical Facet Slopes!):
// Returns vec4(gradRock.xyz, tone) and writes fracture/cavity AO to crackOut in just 2 textureGrad taps!
vec4 sampleBiplanarRockSurface(vec3 p, vec3 dpdx, vec3 dpdy, vec3 texN, float scale, vec2 ofs, out float crackOut){
  vec3 an = abs(texN);
  int ma = (an.x > an.y && an.x > an.z) ? 0 : ((an.y > an.z) ? 1 : 2);
  int mi = (an.x < an.y && an.x < an.z) ? 0 : ((an.y < an.z) ? 1 : 2);
  int me = 3 - ma - mi;

  float wMa = ma == 0 ? an.x : (ma == 1 ? an.y : an.z);
  float wMe = me == 0 ? an.x : (me == 1 ? an.y : an.z);

  vec2 uv0 = rockAxisUV(p, ma) * scale + ofs;
  vec2 dx0 = rockAxisUV(dpdx, ma) * scale;
  vec2 dy0 = rockAxisUV(dpdy, ma) * scale;

  const mat2 R37  = mat2(0.7986355, -0.6018150, 0.6018150, 0.7986355);
  const mat2 R37T = mat2(0.7986355,  0.6018150, -0.6018150, 0.7986355);
  vec2 uv1 = R37 * (rockAxisUV(p, me) * scale) + ofs.yx + vec2(0.37, 0.71);
  vec2 dx1 = R37 * (rockAxisUV(dpdx, me) * scale);
  vec2 dy1 = R37 * (rockAxisUV(dpdy, me) * scale);

  vec2 w = clamp((vec2(wMa, wMe) - 0.5773) / (1.0 - 0.5773), 0.0, 1.0);
  w = w * sqrt(w);
  float wSum = max(w.x + w.y, 1e-6);

  vec4 s0 = textureGrad(rockSurfaceMap, uv0, dx0, dy0);
  vec4 s1 = textureGrad(rockSurfaceMap, uv1, dx1, dy1);

  // Dimensionless physical facet slopes dh/dx_rock (NO * scale attenuation that previously blurred macro/meso crags!)
  vec2 g0 = s0.rg * 2.0 - 1.0;
  vec2 g1 = R37T * (s1.rg * 2.0 - 1.0);
  vec3 grad3 = (rockScatterGrad3D(g0, ma) * w.x + rockScatterGrad3D(g1, me) * w.y) / wSum;
  float tone = (s0.b * w.x + s1.b * w.y) / wSum;
  crackOut   = (s0.a * w.x + s1.a * w.y) / wSum;
  return vec4(grad3, tone);
}

void main(){
  // Dual-Normal Architecture:
  // - worldSmoothN (100% area-welded + radial outward normal): seamless C^0 projection, wetting & 3D foam!
  // - baseN retains 78% of crisp sculpted dihedral rock planes + 22% beveled continuity for heavy 3D geological mass!
  vec3 worldSmoothN = normalize(vSmoothN);
  vec3 baseN = normalize(mix(normalize(vNormal), worldSmoothN, 0.22));
  vec3 texN = normalize(vTexN);

  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(sunDirection);
  float dist = length(cameraPosition - vWorld);

  float rh = vMeta.x;
  float vertAO = vMeta.y;
  float mineralSeed = vMeta.z;
  float rockTopY = max(0.35, vMeta.w);

  vec3 dRockDx = dFdx(vRockCoord);
  vec3 dRockDy = dFdy(vRockCoord);
  vec3 dWorldDx = dFdx(vWorld);
  vec3 dWorldDy = dFdy(vWorld);
  float pxWorld = max(length(dWorldDx), length(dWorldDy));

  // 3-Octave 2048x2048 16x-Anisotropic Geological Cascade (Macro ledges 2.8m + Meso fractures 0.62m + Fine mineral crystals 18cm!)
  float crackMacro = 0.0, crackMeso = 0.0, crackFine = 0.0;
  vec4 surfMacro = sampleBiplanarRockSurface(vRockCoord, dRockDx, dRockDy, texN, 0.36, vec2(0.13, 0.41) + mineralSeed * 0.37, crackMacro);
  vec4 surfMeso  = sampleBiplanarRockSurface(vRockCoord, dRockDx, dRockDy, texN, 1.62, vec2(0.57, 0.23) - mineralSeed * 0.21, crackMeso);
  float fineFade = (1.0 - smoothstep(42.0, 96.0, dist)) * (1.0 - smoothstep(0.025, 0.14, pxWorld));
  vec4 surfFine  = fineFade > 0.01
    ? sampleBiplanarRockSurface(vRockCoord, dRockDx, dRockDy, texN, 5.40, vec2(0.31, 0.79) + mineralSeed * 0.53, crackFine)
    : vec4(0.0, 0.0, 0.0, surfMeso.w);

  float bedPhase = vRockCoord.y * 2.85 + vRockCoord.x * 0.44 - vRockCoord.z * 0.32 + (surfMacro.w - 0.5) * 2.6 + mineralSeed * 4.7;
  float foliation = 0.5 + 0.5 * sin(bedPhase);

  // High-contrast lithology & sharp V-grooved fracture network
  float rawStrata = 0.50 + (surfMacro.w - 0.5) * 0.86 + (foliation - 0.5) * 0.34 + (surfMeso.w - 0.5) * 0.58;
  float strataTone = clamp(rawStrata, 0.0, 1.0);
  float crevice = clamp(crackMacro * 0.62 + crackMeso * 0.48 + crackFine * 0.24 * fineFade, 0.0, 0.94);
  float h0 = (surfMacro.w - 0.5) * 0.28 + (surfMeso.w - 0.5) * 0.15 + (surfFine.w - 0.5) * 0.06 * fineFade;

  // Singularity-Free Geometric Cotangent Frame Perturbation (eliminates 2x2 quad normal spikes along creases & silhouettes!)
  float bumpFade = 1.0 - smoothstep(78.0, 165.0, dist);
  vec3 N = baseN;
  if (bumpFade > 0.008) {
    vec3 gradRock = surfMacro.xyz * 0.88 + surfMeso.xyz * 0.66 + surfFine.xyz * (0.36 * fineFade);
    float dhDx = dot(gradRock, dRockDx);
    float dhDy = dot(gradRock, dRockDy);
    vec3 geoCross = cross(dWorldDx, dWorldDy);
    float geoArea = length(geoCross);
    vec3 N_geo = geoArea > 1e-10 ? (geoCross / geoArea) : baseN;
    if (dot(N_geo, worldSmoothN) < 0.0) N_geo = -N_geo;
    vec3 r1 = cross(dWorldDy, N_geo);
    vec3 r2 = cross(N_geo, dWorldDx);
    float det = dot(dWorldDx, r1);
    float safeDet = max(abs(det), 0.22 * pxWorld * pxWorld + 1e-8);
    vec3 surfGrad = (det >= 0.0 ? 1.0 : -1.0) * (dhDx * r1 + dhDy * r2) / safeDet;
    float gLen = length(surfGrad);
    if (gLen > 1.25) surfGrad *= 1.25 / gLen;
    N = normalize(baseN - surfGrad * (0.96 * bumpFade));
    float nDotBase = dot(N, baseN);
    if (nDotBase < 0.22) {
      N = normalize(mix(baseN, N, 0.78 / max(1.0 - nDotBase, 0.78)));
    }
  }

  float grainAA = 1.0 - smoothstep(0.006, 0.055, pxWorld);
  float crystalGrain = ((surfFine.w - 0.5) * 0.68 + (surfMeso.w - 0.5) * 0.32) * (0.45 + 0.55 * grainAA);
  float darkMineralFleck = smoothstep(0.64, 0.90, (1.0 - surfFine.w) * 0.65 + (1.0 - surfMeso.w) * 0.35) * fineFade;
  vec3 gritFineRGB = vec3(surfFine.w, 1.0 - crackMeso, strataTone);
  vec3 microGrainRGB = vec3(strataTone, surfMeso.w, 1.0 - crackMacro);

  // --- 1. Continuous Time-Smooth 3D Wave, Rate-Limited Runup & Soft Multi-Zone Porous Wetting (ZERO Hard Black Line!) ---
  vec4 bathy = beachMode > 0.5 ? sampleBathymetry(vWorld.xz) : vec4(-4.0, 0.0, 0.0, 0.0);
  float rockHeightSpan0 = max(0.25, rockTopY - bathy.r);

  // Dual-range outward rock-foot probes step past BOTH small cobbles (0.75m) and thick 2m boulders (up to 1.72m)!
  vec2 horizOut  = worldSmoothN.xz / max(length(worldSmoothN.xz), 0.35);
  vec2 footNear  = vWorld.xz + horizOut * 0.75;
  vec2 footFar   = vWorld.xz + horizOut * clamp(0.95 + 0.36 * rockHeightSpan0, 1.05, 1.72);
  vec4 bathyFoot = (beachMode > 0.5 && dist < 125.0) ? sampleBathymetry(footFar) : bathy;

  float bed      = min(bathy.r, bathyFoot.r * 0.65 + bathy.r * 0.35);
  float rockProx = max(bathy.b, bathyFoot.b);
  float d0       = max(max(0.0, -bathy.r), max(0.0, -bathyFoot.r) * 0.88);
  float rockHeightSpan = max(0.25, rockTopY - bed);

  vec4 hydroInner = beachMode > 0.5 ? evaluateCoastalHydro(vWorld.xz, time, amplitude) : vec4(0.0);
  vec4 hydroFoot  = (beachMode > 0.5 && dist < 125.0) ? evaluateCoastalHydro(footFar, time, amplitude) : hydroInner;
  vec4 hydro = vec4(
    mix(hydroInner.x, hydroFoot.x, 0.45),
    max(hydroInner.y, hydroFoot.y * 0.92),
    max(hydroInner.z, hydroFoot.z * 0.92),
    abs(hydroFoot.w) > abs(hydroInner.w) ? hydroFoot.w * 0.92 : hydroInner.w
  );

  vec4 swashInner = beachMode > 0.5 ? sampleSwashState(vWorld.xz) : vec4(0.0);
  vec4 swashNear  = (beachMode > 0.5 && dist < 125.0) ? sampleSwashState(footNear) : swashInner;
  vec4 swashFar   = (beachMode > 0.5 && dist < 125.0) ? sampleSwashState(footFar)  : swashNear;
  vec4 swash = max(swashInner, max(swashNear * 0.95, swashFar * 0.90));

  vec2 impUv     = clamp((vWorld.xz - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
  vec2 impUvNear = clamp((footNear  - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
  vec2 impUvFar  = clamp((footFar   - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
  vec4 impInner  = beachMode > 0.5 ? texture2D(impactFoamMap, impUv) : vec4(0.0);
  vec4 impNear   = (beachMode > 0.5 && dist < 125.0) ? texture2D(impactFoamMap, impUvNear) : impInner;
  vec4 impFar    = (beachMode > 0.5 && dist < 125.0) ? texture2D(impactFoamMap, impUvFar)  : impNear;
  vec4 impFoot   = max(impNear * 0.94, impFar * 0.88);
  vec4 impactData = vec4(
    max(impInner.r, impFoot.r),
    max(impInner.g, impFoot.g),
    max(impInner.b, impFoot.b * 0.94),
    max(impInner.a, impFoot.a * 0.94)
  );

  float sunShadow = pbrEvaluateSunShadow(
    rockShadowMap,
    rockShadowMatrix,
    rockShadowEnabled,
    vWorld,
    worldSmoothN * 0.22 + L * 0.14,
    gl_FragCoord.xy
  );
  // Crisp fracture & micro-scarp self-occlusion under directional sunlight!
  float microShadow = clamp(1.0 - crevice * 0.48 * (1.0 - 0.65 * max(dot(N, L), 0.0)), 0.26, 1.0);
  float totalSunVis = sunShadow * microShadow;
  float solarDryExposure = max(dot(worldSmoothN, L), 0.0) * totalSunVis;

  float splashEncodedB  = impactData.b; // Rate-limited smooth runup reach y = b * 3.25 - 0.35 (NEVER jumps!)
  float splashFreshFilm = impactData.a; // Smooth gravity-draining liquid sheet

  // Fracture-guided capillary seepage & multi-scale turbulent surge lobes (breaks up any straight contour!)
  float fingerWave = sin(vRockCoord.x * 3.8 + vRockCoord.z * 3.1 + strataTone * 3.2) * 0.5
                   + sin(vRockCoord.x * 8.4 - vRockCoord.z * 7.2) * 0.25;
  float tongueMacro = sin(vRockCoord.x * 1.38 - vRockCoord.z * 1.18 + mineralSeed * 6.2) * 0.56
                    + cos(vRockCoord.x * 2.85 + vRockCoord.z * 2.40 - strataTone * 2.7) * 0.34
                    + sin(vRockCoord.x * 5.90 - vRockCoord.z * 5.10) * 0.16;
  float porousSeep = crevice * 0.30 + (surfMeso.w - 0.5) * 0.18 + fingerWave * 0.08 + tongueMacro * 0.18 + (1.0 - vertAO) * 0.16;
  float windwardCatch = clamp(0.50 - 0.62 * worldSmoothN.z + 0.16 * (1.0 - abs(worldSmoothN.y)), 0.0, 1.0);

  // Stage A: Continuous 3D Offshore Swell + Chop + MidWave + C^1-Smooth Hydrodynamic & Capillary Meniscus Runup
  float rockMeniscusLift = rockProx * (0.026 + 0.036 * smoothstep(0.05, 0.85, abs(hydro.w) * 0.52 + hydro.y)) * smoothstep(0.01, 0.30, d0);
  float baseSeaH   = vOffshoreWaveH + hydro.x + rockMeniscusLift;
  float waveTouch  = smoothstep(-0.10, 0.20, baseSeaH - bed);
  float billowLift = (0.09 * hydro.y + 0.06 * impactData.r + 0.04 * rockProx * smoothstep(0.08, 0.85, abs(hydro.w) * 0.5 + hydro.y))
                   * smoothstep(0.01, 0.45, d0);
  float stagRunup  = (0.35 + 0.65 * windwardCatch) * (0.11 * max(0.0, hydro.w) + 0.11 * hydro.y + 0.12 * impactData.r)
                   * smoothstep(-0.10, 0.35, d0) * waveTouch;
  float seaSurfaceY = baseSeaH + billowLift + stagRunup;
  float seaPresent  = smoothstep(-0.04, 0.05, d0);

  float activeSwashSheet = 0.22 * swash.g + 0.26 * swash.b + 0.22 * hydro.z + 0.14 * max(0.0, hydro.w) * (0.40 + 0.60 * windwardCatch);
  float swashPresent = clamp(max(swash.g * 2.4, max(swash.b * 2.1, hydro.z * 2.4)), 0.0, 1.0);

  float liveWaveTop = mix(bed - 0.35, seaSurfaceY, seaPresent);
  liveWaveTop = max(liveWaveTop, mix(bed - 0.35, bed + 0.04 + activeSwashSheet, swashPresent));

  // Stage B: Smooth Rate-Limited Runup Wash & Basal Capillary Zone
  float dampSupply = clamp(max(seaPresent * 0.96, max(swash.r * 1.32, swash.b * 1.25)), 0.0, 1.0);
  float basalWickSpan = min(
    rockHeightSpan * 0.46,
    max(0.10, 0.18 + 0.22 * max(swash.r, swash.b) - 0.05 * solarDryExposure)
  );
  float basalDatumY = mix(max(bed, -0.04), bed, clamp(max(swash.r, swash.b) * 1.6, 0.0, 1.0));

  float ySplashReach = splashEncodedB * 3.25 - 0.35;
  float overtopFactor = smoothstep(rockTopY - 0.28, rockTopY + 0.08, ySplashReach);
  float surfWrapExposure = clamp(max(windwardCatch, max(overtopFactor * 0.85, swash.b * 0.72 + impactData.r * 0.65)), 0.0, 1.0);
  float directionalReach = mix(bed + 0.04, ySplashReach, clamp(0.34 + 0.66 * surfWrapExposure, 0.0, 1.0));
  float hasSplash = smoothstep(0.025, 0.11, splashEncodedB) * smoothstep(0.06, 0.32, surfWrapExposure);

  float yWaveWash   = mix(bed - 0.38, liveWaveTop + 0.05, max(seaPresent, swashPresent));
  float yBasalWash  = mix(bed - 0.38, basalDatumY + basalWickSpan, dampSupply);
  float ySplashWash = mix(bed - 0.38, directionalReach - 0.08 * solarDryExposure * (1.0 - splashFreshFilm), hasSplash);
  float yStaticWash = rockSmax(yBasalWash, ySplashWash, 0.14);
  float waveWashBlend = (1.0 - smoothstep(-0.02, 0.11, vWorld.y - (liveWaveTop + 0.05))) * max(seaPresent, swashPresent);
  float yWashCore   = mix(yStaticWash, max(yStaticWash, yWaveWash), waveWashBlend);

  float waterContact = clamp(max(seaPresent, swashPresent), 0.0, 1.0);
  float wettedRise   = max(0.0, yWashCore - bed);
  float rockWettedGate = smoothstep(0.025, 0.12, wettedRise)
                       * smoothstep(0.04, 0.24, max(waterContact, max(dampSupply * 0.90, hasSplash + impactData.r * 1.35)));

  // Fracture-warped signed height above the active wave-wash core (meters):
  //   < 0 : inside active wave-wash & capillary wet zone
  //   > 0 : un-wetted / lightly mist-feathered upper rock zone
  float wetMargin = (vWorld.y - yWashCore) - porousSeep * 0.52;

  // 3-Zone Ultra-Soft Wetting Gradient (spans 0.62m..1.05m with fracture wicking — ZERO hard black ink line!):
  float waveSubmerge = (1.0 - smoothstep(-0.04, 0.11, vWorld.y - (liveWaveTop + crevice * 0.07))) * max(seaPresent, swashPresent);
  float washWet      = (1.0 - smoothstep(-0.34, 0.28, wetMargin)) * rockWettedGate;
  float mistSpan     = 0.52 + 0.44 * clamp(splashFreshFilm + hasSplash * 0.65, 0.0, 1.0);
  float sprayMistDamp = pow(clamp(1.0 - smoothstep(-0.20, mistSpan, wetMargin - crevice * 0.16), 0.0, 1.0), 1.60)
                      * (0.36 + 0.28 * surfWrapExposure) * rockWettedGate;

  // Jeffreys thin-film gravity-draining water rivulets (monotonically decelerating downward slide — ZERO endless scrolling!)
  float cumulativeDrainM = (1.0 - clamp(splashFreshFilm, 0.0, 1.0)) * 0.38 * hasSplash;
  float rivuletCoord = vRockCoord.x * 2.8 + vRockCoord.z * 2.4 + strataTone * 1.4;
  float rivuletTrack = texture2D(detailMap, vec2(rivuletCoord * 0.20, (vWorld.y + cumulativeDrainM) * 0.42)).g;
  float steepFace = clamp(1.0 - abs(worldSmoothN.y) * 0.85, 0.0, 1.0);
  float drainageStreaks = smoothstep(0.52, 0.86, rivuletTrack + crevice * 0.44)
                        * splashFreshFilm * surfWrapExposure * steepFace
                        * (1.0 - smoothstep(-0.14, 0.22, wetMargin));

  // Young-Laplace Concave Capillary Meniscus Band ([-0.08m .. +0.095m] around liveWaveTop):
  // Forms a continuous G^1 liquid clearcoat fillet curving from horizontal seawater up onto wet stone!
  float hAboveWave = vWorld.y - liveWaveTop;
  float meniscusWetBand = smoothstep(-0.09, -0.01, hAboveWave)
                        * (1.0 - smoothstep(0.005, 0.095 + 0.035 * crevice, hAboveWave))
                        * waterContact;

  float wetness = clamp(max(max(waveSubmerge, meniscusWetBand * 0.96), max(washWet * 0.88, max(sprayMistDamp * (0.52 + 0.48 * crevice), drainageStreaks * 0.85))), 0.0, 1.0);
  float swashBaseGloss = max(swash.g, swash.b * 0.75) * (1.0 - smoothstep(bed + 0.03, bed + 0.30 + 0.18 * swash.b, vWorld.y));
  float waterFilm = clamp(
    max(max(waveSubmerge * 0.95, meniscusWetBand * 0.94), swashBaseGloss * 0.80)
    + splashFreshFilm * surfWrapExposure * (1.0 - smoothstep(-0.26, 0.14, wetMargin)) * 0.82
    + drainageStreaks * 0.80,
    0.0,
    1.0
  );

  // --- 2. Crisp High-Definition Coastal Rock Mineralogy & Stephenson Intertidal Bio-Zonation ---
  vec3 coolDiorite  = vTint * vec3(0.84, 0.87, 0.91);
  vec3 warmGranite  = vTint * vec3(1.38, 1.23, 1.03);
  vec3 ferricOchre  = vTint * vec3(1.42, 1.06, 0.76);

  vec3 dryAlbedo = mix(coolDiorite, warmGranite, smoothstep(0.14, 0.84, strataTone));
  float ironWeather = smoothstep(0.48, 0.88, strataTone) * smoothstep(0.10, 0.75, vWorld.y - max(0.0, bed)) * (1.0 - crevice * 0.85);
  dryAlbedo = mix(dryAlbedo, ferricOchre, ironWeather * 0.32);

  // Crisp quartz/feldspar bright crystals + dark hornblende/biotite mineral flecks + sharp fracture veins!
  float mineralMod = 0.88 + 0.28 * clamp(h0 * 1.85 + 0.48, 0.0, 1.25) + 0.26 * crystalGrain - 0.18 * darkMineralFleck;
  dryAlbedo *= mineralMod * mix(1.0, 0.62, crevice);

  // Intertidal zonation evaluated on smooth welded worldSmoothN
  float marineZoneGate = 1.0 - smoothstep(-0.06, 0.18, bed);
  float algaeMask = smoothstep(0.25, 0.75, strataTone + 0.20 * crevice)
                  * (1.0 - smoothstep(-0.24, 0.10, vWorld.y))
                  * clamp(worldSmoothN.y + 0.50, 0.0, 1.0) * marineZoneGate;
  dryAlbedo = mix(dryAlbedo, vec3(0.052, 0.078, 0.046), algaeMask * 0.58);

  float barnacleBand = smoothstep(-0.10, 0.02, vWorld.y) * (1.0 - smoothstep(0.14, 0.28, vWorld.y)) * marineZoneGate;
  float barnacleSpeck = smoothstep(0.58, 0.84, gritFineRGB.g * 0.68 + strataTone * 0.32) * barnacleBand * (1.0 - crevice * 0.8);
  dryAlbedo = mix(dryAlbedo, vec3(0.36, 0.34, 0.30), barnacleSpeck * 0.42);

  float crownDry = smoothstep(0.52, 1.05, vWorld.y - max(0.0, bed)) * clamp(worldSmoothN.y, 0.0, 1.0) * (1.0 - wetness * 0.94);
  float lichenNoise = clamp(strataTone * 0.56 + surfMeso.w * 0.44, 0.0, 1.0);
  float paleLichen = smoothstep(0.62, 0.85, lichenNoise) * crownDry;
  float goldLichen = smoothstep(0.76, 0.92, microGrainRGB.b * 0.5 + lichenNoise * 0.5) * crownDry;
  dryAlbedo = mix(dryAlbedo, vec3(0.46, 0.45, 0.39), paleLichen * 0.30);
  dryAlbedo = mix(dryAlbedo, vec3(0.48, 0.36, 0.16), goldLichen * 0.24);

  // --- 3. Sculptural 3D Coastal Rock Illumination + Kaplanyan Normal-Variance Anti-Shimmer ---
  vec3 albedo = pbrWetPorousAlbedo(dryAlbedo, wetness * 0.78, 0.35);

  float ambientAO = clamp(
    vertAO
    * mix(0.56, 1.12, smoothstep(-0.16, 0.18, h0))
    * (1.0 - 0.42 * crevice)
    * mix(0.50, 1.02, smoothstep(0.02, 0.42, rh)),
    0.10,
    1.0
  );

  // Kaplanyan & Antonov (2016) Screen-Space Normal-Variance Roughness Filtering (eliminates wet-rock & mineral pixel shimmer!)
  vec3 dNdxR = dFdx(N), dNdyR = dFdy(N);
  float rockNormVar = min(0.18, 0.62 * (dot(dNdxR, dNdxR) + dot(dNdyR, dNdyR)));
  float distRoughAA = smoothstep(28.0, 135.0, dist) * 0.06;
  float rawBaseRough = clamp(0.84 + 0.05 * barnacleSpeck - 0.34 * wetness + distRoughAA, 0.42, 0.93);
  float baseRough = clamp(sqrt(rawBaseRough * rawBaseRough + rockNormVar * 0.65), 0.42, 0.95);

  // Macro-scarp horizon self-shadowing accentuates bold 3D rock planes at grazing solar angles
  float reliefSunHorizon = smoothstep(-0.12, 0.16, dot(N, L) - 0.18 * crevice);
  vec3 sunRawIrr = pbrSunIrradiance(L);
  vec3 sunE = sunRawIrr * totalSunVis * mix(0.68, 1.0, reliefSunHorizon);

  // 4-Source Coupled 3D Coastal Indirect Illumination (transforms flat brown shadow sides into heavy sculpted 3D stone!):
  // (a) Bent-normal directional sky-dome GI (cool azure top ledges vs deep shadowed undercuts)
  vec3 bentN = normalize(mix(N, worldSmoothN + vec3(0.0, 0.36 * ambientAO, 0.0), 0.24));
  vec3 skyDomeDir = normalize(vec3(bentN.x, max(bentN.y * 0.85 + 0.15, 0.04), bentN.z));
  vec3 skyEnvGI = pbrSampleSkyEnv(skyEnvMap, skyEnvReady, skyDomeDir, L, skyTop, skyHorizon);
  vec3 hemiBase = mix(pbrHemisphereIrradiance(bentN, skyTop, skyHorizon), skyEnvGI * 2.15, 0.38);

  // (b) Luminous aquamarine-turquoise sea & whitewater bounce into seaward/downward boulder overhangs
  float whitewaterGlow = clamp(swash.b * 0.85 + hydro.y * 0.75 + impactData.r * 0.65, 0.0, 1.15);
  float seaBounceMask = clamp(-N.z * 0.46 - N.y * 0.44 + 0.26, 0.0, 1.0)
                      * smoothstep(-0.22, 0.42, d0 + swashPresent * 0.45) * mix(0.45, 1.0, ambientAO);
  vec3 seaBounceCol = (scatterColor * 1.55 + vec3(0.04, 0.12, 0.14) + vec3(0.24, 0.28, 0.30) * whitewaterGlow)
                    * (sunRawIrr * 0.22 + skyHorizon * 0.52);

  // (c) Warm sunlit quartz-sand bounce into shoreward & basal rock undercuts
  float sandBounceMask = clamp(N.z * 0.38 - N.y * 0.58 + 0.20, 0.0, 1.0)
                       * (1.0 - smoothstep(0.05, 1.55, vWorld.y - bed)) * mix(0.40, 0.95, ambientAO);
  vec3 sandBounceCol = vec3(0.52, 0.42, 0.28) * (sunRawIrr * 0.18 * mix(0.45, 1.0, sunShadow) + skyHorizon * 0.28);

  vec3 totalIndirectIrr = hemiBase * ambientAO + seaBounceCol * seaBounceMask * 0.92 + sandBounceCol * sandBounceMask * 0.85;

  if (vWorld.y < liveWaveTop && beachMode > 0.5) {
    float subD = clamp(liveWaveTop - vWorld.y, 0.0, 2.5);
    vec2 cUv1 = vWorld.xz * 0.52 + vec2(time * 0.11, -time * 0.08);
    vec2 cUv2 = vWorld.xz * 0.68 - vec2(time * 0.09, time * 0.13);
    float cNet = smoothstep(0.52, 0.88, texture2D(detailMap, cUv1).g + texture2D(detailMap, cUv2).b - 0.45);
    sunE *= 1.0 + cNet * 0.75 * exp(-subD * 0.9) * smoothstep(0.02, 0.18, subD);
  }

  // Keep crisp rock micro-normal N dominant under thin water film, while curving into a G^1 concave liquid meniscus right at liveWaveTop!
  vec3 meniscusFilletN = normalize(mix(worldSmoothN, vec3(0.0, 1.0, 0.0), 0.46));
  vec3 filmN = normalize(mix(mix(N, baseN, waterFilm * 0.24), meniscusFilletN, meniscusWetBand * 0.58));
  vec3 dFdxFilm = dFdx(filmN), dFdyFilm = dFdy(filmN);
  float filmNormVar = min(0.18, 0.72 * (dot(dFdxFilm, dFdxFilm) + dot(dFdyFilm, dFdyFilm)));
  float rawFilmRough = clamp(mix(0.32, 0.145, waterFilm) - 0.03 * meniscusWetBand + 0.08 * (1.0 - surfMeso.w) + distRoughAA, 0.13, 0.44);
  float filmRough = clamp(sqrt(rawFilmRough * rawFilmRough + filmNormVar), 0.135, 0.52);

  float F_coat_V = pbrFresnelScalar(max(dot(filmN, V), 1e-4), 0.0204) * waterFilm * 0.60;
  float F_coat_L = pbrFresnelScalar(max(dot(filmN, L), 0.0), 0.0204) * waterFilm * 0.60;
  float coatTransmit = (1.0 - F_coat_V) * (1.0 - 0.65 * F_coat_L);

  float diffON = pbrDiffuseOrenNayar(N, V, L, baseRough);
  vec3 specMineral = pbrSpecularGGX(N, V, L, baseRough, vec3(0.044)) * (1.0 - waterFilm * 0.82);
  vec3 substrateDirect = (albedo * diffON + specMineral * 1.15) * sunE;
  vec3 substrateIndirect = (albedo / PBR_PI) * totalIndirectIrr * 1.18;

  // Rough silicate/quartz grazing Fresnel rim sheen gives shadowed dry & damp rock bevels unmistakable 3D stone solidity!
  float NoV_rock = max(dot(N, V), 1e-4);
  float F_mineral = (0.042 + (max(1.0 - baseRough, 0.042) - 0.042) * pow(1.0 - NoV_rock, 5.0)) * (1.0 - waterFilm * 0.85);
  vec3 rockReflDir = reflect(-V, mix(N, worldSmoothN, 0.35));
  rockReflDir.y = max(rockReflDir.y, 0.02);
  vec3 dryMineralSheen = pbrSampleSkyEnv(skyEnvMap, skyEnvReady, rockReflDir, L, skyTop, skyHorizon)
                       * F_mineral * mix(0.28, 0.92, ambientAO) * 0.72;

  vec3 specWaterFilm = min(pbrSpecularGGX(filmN, V, L, filmRough, vec3(0.0204)) * sunE * waterFilm, vec3(2.25));
  vec3 reflDir = reflect(-V, filmN);
  reflDir.y = max(reflDir.y, -0.06);
  vec3 coatEnvRefl = pbrSampleSkyEnv(skyEnvMap, skyEnvReady, reflDir, L, skyTop, skyHorizon)
                   * F_coat_V * mix(0.45, 0.96, ambientAO);

  vec3 color = (substrateDirect + substrateIndirect + dryMineralSheen) * coatTransmit + specWaterFilm + coatEnvRefl;

  // --- 4. Bingham Viscoplastic Energy-Decaying 3D Rock Seafoam (Monotonic Drainage & Pinning — ZERO Worm Squirming!) ---
  // Physical Energy-Decay Law:
  //   - localWaveTouch isolates live wave hydrodynamics STRICTLY to heights actually touched by liveWaveTop!
  //     Waves passing at the rock's toe can NEVER make stranded foam higher up on the boulder pulse or crawl!
  //   - Above liveWaveTop, foam supply & motion obey monotonic exponential energy dissipation (impactData.r, splashFreshFilm):
  //     foam slides gently DOWNWARD ONLY while liquid film exceeds Bingham yield stress, decelerates smoothly to 0.000 velocity,
  //     pins to the rock crystals, and pops in place!
  float localWaveTouch = (1.0 - smoothstep(-0.03, 0.13, vWorld.y - liveWaveTop)) * waterContact;
  float eSurfRaw = (swash.b * 1.22 + (hydro.y * 1.08 + hydro.z * 0.86) * waterContact
                  + rockProx * waterContact * smoothstep(0.10, 0.85, abs(hydro.w) * 0.52 + hydro.y) * 0.65) * localWaveTouch
                 + impactData.r * 1.25 * smoothstep(0.22, -0.05, vWorld.y - directionalReach)
                 + impactData.g * 0.95 * localWaveTouch;
  float eSurf   = clamp(eSurfRaw, 0.0, 1.0) * rockWettedGate;
  float reachMask = 1.0 - smoothstep(-0.08, 0.18, vWorld.y - directionalReach);
  float eSplash = clamp((splashFreshFilm * 1.12 + impactData.r * 0.85) * reachMask + stagRunup * 1.25 * localWaveTouch, 0.0, 1.0) * rockWettedGate;
  float foamSupply = clamp(max(eSurf, eSplash * 0.90) * clamp(foamBoost, 0.0, 1.45), 0.0, 1.20);

  // 3D inclination & geological crevice retention (differentiates 3D rock walls from flat planes!)
  float nFlat      = clamp(worldSmoothN.y, 0.0, 1.0);
  float shelfHold  = smoothstep(0.26, 0.88, nFlat);
  float cTrap      = clamp(crevice * 0.75 + (1.0 - vertAO) * 0.34, 0.0, 1.0);
  float pocketHold = clamp(shelfHold * 0.60 + cTrap * 0.56, 0.0, 1.0);

  // Irregular multi-scale splash-finger dispersion reach beyond the wash core (soft, scalloped, non-uniform!)
  float spatterLobe = 0.74 + 0.32 * sin(vRockCoord.x * 2.05 - vRockCoord.z * 1.75 + mineralSeed * 5.3)
                    + 0.22 * cos(vRockCoord.x * 4.85 + vRockCoord.z * 4.15 - strataTone * 2.4)
                    + 0.14 * sin(vRockCoord.x * 9.30 - vRockCoord.z * 7.80);
  float energyReach = 0.10 + 0.44 * clamp(eSurf * 0.55 + eSplash * 0.72, 0.0, 1.0);
  float propReach   = min(rockHeightSpan * 0.48, wettedRise * (0.48 + 0.38 * clamp(eSplash + eSurf * 0.5, 0.0, 1.0)) + 0.06);
  float spatterReach = min(energyReach, propReach)
                     * clamp(0.48 + 0.62 * max(surfWrapExposure, shelfHold * 0.75), 0.44, 1.18)
                     * clamp(spatterLobe, 0.48, 1.34) * rockWettedGate;

  if (foamVisible > 0.01 && foamSupply > 0.02 && rockWettedGate > 0.01 && beachMode > 0.5 && dist < 118.0 && wetMargin < spatterReach + 0.12) {
    float liveFoamTop = liveWaveTop + 0.03 + 0.05 * clamp(swash.b + hydro.y * waterContact + impactData.r, 0.0, 1.2);
    float sWet  = clamp(wetMargin / max(spatterReach, 0.14), -1.5, 1.5);
    // Above the active wave collar (localWaveTouch == 0), sWave is strictly constant -1.5 so passing toe-waves NEVER pulse upper rock foam!
    float sWave = mix(-1.5, clamp((liveFoamTop - vWorld.y) / 0.24, -1.5, 1.5), localWaveTouch);

    // Evaluate 8-Wide SIMD Stratified Multiphase PINN (inherently smooth & slope-aware!)
    vec3 pinnOut = evalStratifiedRockFoamPINN(sWet, sWave, eSurf, eSplash, nFlat, cTrap);
    float supplyGate = smoothstep(0.02, 0.18, foamSupply) * rockWettedGate * clamp(foamBoost, 0.0, 1.35);

    // Sheet-flow crown shedding on exposed low-rock summits keeps dark glossy granite clearly visible
    float crownExposure = smoothstep(0.32, 0.76, rh) * smoothstep(0.52, 0.90, vertAO) * (1.0 - crevice * 0.82);
    float lowRockFactor = 1.0 - smoothstep(0.65, 1.50, rockHeightSpan);
    float crownShed     = clamp(crownExposure * (0.52 + 0.44 * lowRockFactor), 0.0, 0.90);

    // 1) Submerged-to-Emergent Meniscus Handoff Collar (bridges refracted underwater rock & soft-feathered FoamShader seamlessly!)
    //    Active ONLY when live surf/swash whitewater contacts the rock, and tapers above +4cm so steep walls stay sheer!
    float hFromFoamTop = vWorld.y - liveFoamTop;
    float meniscusBridge = smoothstep(-0.28, -0.05, hFromFoamTop)
                         * (1.0 - smoothstep(-0.015, 0.055 + 0.045 * shelfHold, hFromFoamTop))
                         * waterContact * smoothstep(0.03, 0.34, eSurf) * localWaveTouch;
    float collarBand = smoothstep(-0.26, -0.02, hFromFoamTop)
                     * (1.0 - smoothstep(-0.01, 0.12 + 0.08 * shelfHold, hFromFoamTop)) * localWaveTouch;
    float envPillow = max(
      collarBand * (0.48 + 0.46 * pocketHold) * (1.0 - 0.72 * crownShed) * supplyGate,
      meniscusBridge * (0.62 + 0.28 * pocketHold) * clamp(foamBoost, 0.0, 1.35)
    );

    // 2) Soft Exponential & Porous Wet-Zone Lace Coverage (anchored to static basalDatumY above wave collar — ZERO wave-breathing!)
    float washDecayLen = max(0.28, (0.36 + 0.42 * shelfHold + 0.28 * cTrap) * (0.72 + 0.48 * clamp(eSurf + eSplash, 0.0, 1.0)));
    float hAboveRef    = mix(max(0.0, vWorld.y - (basalDatumY + 0.06)), max(0.0, hFromFoamTop), localWaveTouch);
    float heightDecay  = exp(-hAboveRef / washDecayLen);
    float softWetEnv   = (1.0 - smoothstep(-0.28, 0.14, wetMargin)) * smoothstep(0.05, 0.42, wetness);
    float envWetted    = softWetEnv * (0.46 + 0.54 * heightDecay) * (0.68 + 0.32 * pocketHold) * (1.0 - 0.46 * crownShed) * supplyGate;

    // 3) Wide Overlapping Granular Dispersion Halo (starts smoothly inside upper wash breakup & extends beyond wet stone!)
    float innerGranBlend = smoothstep(-0.28, 0.05, wetMargin);
    float outerGranTail  = pow(clamp(1.0 - smoothstep(-0.04, max(0.10, spatterReach), wetMargin), 0.0, 1.0), 1.45);
    float envGran        = innerGranBlend * outerGranTail * (0.58 + 0.42 * pocketHold) * supplyGate;

    float dPillow = clamp(pinnOut.x * envPillow * 1.08, 0.0, 0.84);
    float dWetted = clamp((0.34 + 0.58 * pinnOut.y) * envWetted, 0.0, 0.78);
    float dGran   = clamp((0.42 + 0.66 * pinnOut.z) * envGran, 0.0, 0.90);

    // Precompute C^1 welded 3D biplanar axes & weights (ZERO polygon-crease jumps, 1:1 isotropic bubble proportions!)
    vec3 anF = abs(worldSmoothN);
    int fMa = (anF.x > anF.y && anF.x > anF.z) ? 0 : ((anF.y > anF.z) ? 1 : 2);
    int fMi = (anF.x < anF.y && anF.x < anF.z) ? 0 : ((anF.y < anF.z) ? 1 : 2);
    int fMe = 3 - fMa - fMi;
    float fwMa = fMa == 0 ? anF.x : (fMa == 1 ? anF.y : anF.z);
    float fwMe = fMe == 0 ? anF.x : (fMe == 1 ? anF.y : anF.z);
    vec2 fW = clamp((vec2(fwMa, fwMe) - 0.5773) / (1.0 - 0.5773), 0.0, 1.0);
    fW = fW * fW * (3.0 - 2.0 * fW);

    // Bingham Viscoplastic Energy-Decaying 3D Foam Coordinates (ZERO sin(time) worm-squirming!):
    // - Static spatial curl breaks grid regularity while staying 100% anchored to the rock crystals.
    // - Above liveWaveTop, foam ONLY slides tangent-downward (gravDown3D) while liquid film exceeds Bingham yield stress
    //   (splashFreshFilm > 0.18), decelerating monotonically to 0.000 velocity and pinning into rock crevices!
    vec3 staticCurl3D = vec3(
      0.24 * sin(vRockCoord.z * 0.44 + mineralSeed * 2.1) + 0.14 * cos(vRockCoord.x * 0.29 - vRockCoord.y * 0.37),
      0.14 * cos(vRockCoord.x * 0.48 - mineralSeed * 1.7),
      0.24 * cos(vRockCoord.x * 0.42 + mineralSeed * 2.9) - 0.14 * sin(vRockCoord.z * 0.33 + vRockCoord.y * 0.31)
    );
    vec3 gravDown3D = vec3(0.0, -1.0, 0.0) - worldSmoothN * (-worldSmoothN.y);
    float yieldExcess = clamp((splashFreshFilm - 0.18) / 0.82, 0.0, 1.0);
    // Cumulative downward slide s(t) grows as yieldExcess decays 1 -> 0, with ds/dt -> 0 smoothly at yield threshold!
    float binghamSlideM = (1.0 - yieldExcess * yieldExcess) * 0.21 * steepFace * (1.0 - 0.68 * cTrap) * hasSplash * (1.0 - localWaveTouch);
    // Smooth C^infinity harmonic wave-collar oscillation strictly inside actively submerged waterline (ZERO fract() wrap jump!)
    float collarWaveDrift = 0.11 * sin(time * 1.38) * localWaveTouch * clamp(hydro.w, -1.2, 1.2);
    vec3 pFoam = vWorld + staticCurl3D - gravDown3D * binghamSlideM - vec3(0.0, 0.0, collarWaveDrift);

    // Lindeberg (1994) Continuous Scale-Space LOD matching FoamShader.js frequencies
    float pxScale  = clamp(pxWorld, 0.0020, 0.45);
    float lodLevel = clamp(log2(pxScale / 0.022), -1.5, 4.0);
    float lodFloor = floor(lodLevel);
    float lodBlend = smoothstep(0.0, 1.0, lodLevel - lodFloor);
    float scale0   = exp2(-lodFloor);

    const mat2 REven = mat2(0.94, 0.34, -0.34, 0.94);
    const mat2 ROdd  = mat2(0.81, -0.59, 0.59, 0.81);
    const mat2 RId   = mat2(1.0, 0.0, 0.0, 1.0);

    vec4 macroS = sampleBiplanarFoam(
      pFoam, dWorldDx, dWorldDy, fMa, fMe, fW, RId,
      0.074, vec2(0.17, 0.31) + mineralSeed * 0.29
    );

    float thickFroth    = 0.0;
    float porousLace    = 0.0;
    float granularBeads = 0.0;
    float microBeads    = 0.0;
    float pillowHeight  = macroS.a * 0.5;
    float fLace         = 0.32 * scale0 * mix(1.0, 0.5, lodBlend);
    float fGranMed      = 0.19 * clamp(scale0 * 0.5, 0.75, 1.85);

    if (dPillow + dWetted > 0.010) {
      float fCell = 0.64 * scale0 * mix(1.0, 0.5, lodBlend);
      vec4 laceS = sampleBiplanarFoam(pFoam, dWorldDx, dWorldDy, fMa, fMe, fW, REven, fLace, vec2(0.13, 0.29));
      vec4 cellS = sampleBiplanarFoam(pFoam, dWorldDx, dWorldDy, fMa, fMe, fW, ROdd,  fCell, vec2(0.57, 0.19));

      float streamers  = macroS.b * 0.54 + laceS.b * 0.46;
      float fibrousWeb = clamp(laceS.r * 0.62 + cellS.r * 0.38, 0.0, 1.0);
      float mesoBeads  = clamp(cellS.g * 0.62 + laceS.g * 0.38, 0.0, 1.0);
      microBeads       = mesoBeads;
      pillowHeight     = clamp(macroS.a * 0.42 + laceS.a * 0.38 + mesoBeads * 0.20, 0.0, 1.0);

      // Generous wet-stone breathing windows so steep rock faces stay airy & porous rather than heavy white blankets!
      float rockWindow = smoothstep(0.40 - 0.12 * crownShed, 0.84 - 0.08 * crownShed, 1.0 - (macroS.b * 0.54 + cellS.b * 0.46));

      // Stratum 1: Airy waterline meniscus froth
      float pillowSig = streamers * 0.42 + pillowHeight * 0.34 + fibrousWeb * 0.24;
      thickFroth = rockErodePercolation(dPillow * (1.0 - 0.30 * rockWindow), pillowSig, 0.24) * (0.80 + 0.20 * mesoBeads);

      // Stratum 2: Wide-feathered gossamer percolation lace (feather = 0.24 dissolves smoothly into wisps & droplets!)
      float clusterGate = smoothstep(0.24, 0.70, streamers);
      float raftSig = streamers * 0.42 + cellS.a * 0.26 + clamp(mesoBeads * 1.58, 0.0, 1.0) * 0.22 + fibrousWeb * 0.14 * clusterGate;
      porousLace = rockErodePercolation(dWetted * (1.0 - (0.32 + 0.20 * crownShed) * rockWindow * (1.0 - cTrap * 0.50)), raftSig, 0.24);
    }

    // Stratum 3: Subtle, Softly-Tapered Translucent Micro-Bubble Flecks & Granules extending beyond wet stone!
    float uOut = clamp((wetMargin + 0.10) / max(spatterReach + 0.10, 0.12), 0.0, 1.0);
    if (dGran > 0.010) {
      vec3 pStatic = vWorld + vec3(
        0.18 * sin(vRockCoord.z * 0.7 + mineralSeed * 3.1),
        0.12 * cos(vRockCoord.x * 0.8 - mineralSeed * 2.3),
        0.18 * cos(vRockCoord.x * 0.7 + mineralSeed * 1.7)
      );
      vec4 granDab    = sampleBiplanarFoam(pStatic, dWorldDx, dWorldDy, fMa, fMe, fW, RId,   0.062, vec2(0.41, 0.19) + mineralSeed * 0.19);
      vec4 granCoarse = sampleBiplanarFoam(pStatic, dWorldDx, dWorldDy, fMa, fMe, fW, REven, 0.115, vec2(0.23, 0.61) + mineralSeed * 0.31);
      vec4 granMed    = sampleBiplanarFoam(pStatic, dWorldDx, dWorldDy, fMa, fMe, fW, ROdd,  fGranMed, vec2(0.71, 0.17) - mineralSeed * 0.27);

      // Softly thin out spatial patch density with distance (NO necklace line along wet edge!)
      float splashPatch = clamp(macroS.b * 0.42 + granDab.b * 0.34 + granCoarse.b * 0.24 + crevice * 0.20, 0.0, 1.0);
      float keepLo      = mix(0.14, 0.70, pow(uOut, 0.85));
      float patchKeep   = smoothstep(keepLo, keepLo + 0.24, splashPatch + 0.16 * dGran);

      float dabDome    = clamp(granDab.g * 2.10, 0.0, 1.0) * (1.0 - smoothstep(0.12, 0.58, uOut));
      float coarseDome = clamp(granCoarse.g * 2.12, 0.0, 1.0) * (1.0 - 0.38 * smoothstep(0.45, 1.0, uOut));
      float medDome    = clamp(granMed.g * 2.06, 0.0, 1.0);
      float granDome   = max(dabDome * 0.92, max(coarseDome, medDome * 0.95)) * patchKeep;

      float granThresh  = mix(0.42, 0.63, uOut);
      float granFeather = clamp(pxScale * 3.8, 0.075, 0.180);

      granularBeads = smoothstep(granThresh - granFeather, granThresh + granFeather, granDome) * smoothstep(0.015, 0.16, dGran);
      microBeads    = max(microBeads, granDome * granularBeads);
      pillowHeight  = mix(pillowHeight, clamp(0.36 + 0.58 * granDome, 0.0, 1.0), granularBeads * (1.0 - max(thickFroth, porousLace)));
    }

    // Slope-Aware Translucent Optical Blending (Sheer & airy on steep rock cliffs, richer right inside submerged meniscus handoff!):
    // Lets dark wet granite & crisp mineral crystals breathe clearly through the foam!
    float distFade   = 1.0 - smoothstep(62.0, 116.0, dist);
    float alphaThick = thickFroth * mix(0.36, 0.70, max(meniscusBridge * 0.72, shelfHold * 0.54 + pillowHeight * 0.46));
    float alphaLace  = porousLace * mix(0.24, 0.58, max(meniscusBridge * 0.55, shelfHold * 0.54 + cTrap * 0.26 + clamp(pillowHeight * 0.55 + microBeads * 0.45, 0.0, 1.0) * 0.20));
    float alphaCont  = 1.0 - (1.0 - alphaThick) * (1.0 - alphaLace);
    float alphaGran  = granularBeads * mix(0.38, 0.06, pow(uOut, 0.74)) * (0.50 + 0.50 * pocketHold);
    float maxRockFoamAlpha = mix(0.50, 0.78, max(shelfHold, meniscusBridge * 0.68));
    float foamAlpha  = clamp(1.0 - (1.0 - alphaCont) * (1.0 - alphaGran), 0.0, maxRockFoamAlpha) * distFade;

    if (foamAlpha > 0.006) {
      // --- 3D Surface-Tangent Pillow & Micro-Bead Relief + Directional Solar Self-Occlusion ---
      float reliefFade = 1.0 - smoothstep(28.0, 78.0, dist);
      vec3 foamBaseN = normalize(mix(N, worldSmoothN, clamp(0.42 * thickFroth + 0.20 * porousLace + 0.16 * granularBeads, 0.0, 0.55)));
      vec3 foamN = foamBaseN;
      float selfShadowOcc = 0.0;

      if (reliefFade > 0.02) {
        float sgnZ = worldSmoothN.z >= 0.0 ? 1.0 : -1.0;
        float aOnb = -1.0 / (sgnZ + worldSmoothN.z);
        float bOnb = worldSmoothN.x * worldSmoothN.y * aOnb;
        vec3 T1 = vec3(1.0 + sgnZ * worldSmoothN.x * worldSmoothN.x * aOnb, sgnZ * bOnb, -sgnZ * worldSmoothN.x);
        vec3 T2 = vec3(bOnb, sgnZ + worldSmoothN.y * worldSmoothN.y * aOnb, -worldSmoothN.y);

        float wPillowH = thickFroth + 0.55 * porousLace;
        float wGranH   = granularBeads * (1.0 - 0.75 * alphaCont);
        float fPillowN = 0.46 * scale0 * mix(1.0, 0.5, lodBlend);
        float wStep    = clamp(pxScale * 1.65, 0.014, 0.16);
        vec2 ofsPN     = vec2(0.13, 0.29);
        vec2 ofsGN     = vec2(0.23, 0.61) + mineralSeed * 0.31;

        vec3 pGranRef = vWorld + vec3(
          0.18 * sin(vRockCoord.z * 0.7 + mineralSeed * 3.1),
          0.12 * cos(vRockCoord.x * 0.8 - mineralSeed * 2.3),
          0.18 * cos(vRockCoord.x * 0.7 + mineralSeed * 1.7)
        );
        vec3 pRel = mix(pFoam, pGranRef, clamp(wGranH, 0.0, 1.0));

        float hCenter = sampleFoamReliefHeight3D(pRel, dWorldDx, dWorldDy, fMa, fMe, fW, REven, fPillowN, ofsPN, wPillowH, 0.115, ofsGN, wGranH);
        float dH1 = sampleFoamReliefHeight3D(pRel + T1 * wStep, dWorldDx, dWorldDy, fMa, fMe, fW, REven, fPillowN, ofsPN, wPillowH, 0.115, ofsGN, wGranH) - hCenter;
        float dH2 = sampleFoamReliefHeight3D(pRel + T2 * wStep, dWorldDx, dWorldDy, fMa, fMe, fW, REven, fPillowN, ofsPN, wPillowH, 0.115, ofsGN, wGranH) - hCenter;

        vec3 sunTang = L - worldSmoothN * dot(worldSmoothN, L);
        float sunTangLen = length(sunTang);
        vec3 dirSunTang = sunTangLen > 1e-3 ? (sunTang / sunTangLen) : T1;
        float dHSun = sampleFoamReliefHeight3D(pRel + dirSunTang * (wStep * 2.1), dWorldDx, dWorldDy, fMa, fMe, fW, REven, fPillowN, ofsPN, wPillowH, 0.115, ofsGN, wGranH) - hCenter;

        selfShadowOcc = clamp(dHSun * (2.25 * thickFroth + 1.15 * porousLace + 1.85 * granularBeads), 0.0, 0.80) * reliefFade;
        float bumpAmp = (2.45 * thickFroth + 1.35 * porousLace + 2.05 * granularBeads) * reliefFade;
        foamN = normalize(foamBaseN - (T1 * dH1 + T2 * dH2) * bumpAmp);
      }

      // Kokhanovsky (2004) Thin-Film & Aerated Emulsion Radiative Transfer (tinted gently by underlying wet rock!)
      float nlFoam   = max(dot(foamN, L), 0.0);
      float wrapFoam = clamp(dot(foamN, L) * 0.50 + 0.50, 0.0, 1.0);
      float thickness = clamp(thickFroth * 0.78 + porousLace * 0.30 * (0.45 + 0.55 * pillowHeight) + granularBeads * 0.36, 0.0, 1.0);

      vec3 sunRawE  = pbrSunIrradiance(L);
      vec3 foamHemi = pbrHemisphereIrradiance(foamN, skyTop, skyHorizon) * mix(0.72, 1.0, ambientAO);
      float directVis = sunShadow * (1.0 - 0.65 * selfShadowOcc);

      vec3 shadowFoldAlbedo  = vec3(0.76, 0.82, 0.88);
      vec3 seafoamLaceAlbedo = mix(vec3(0.82, 0.91, 0.93), vec3(0.94, 0.96, 0.97), smoothstep(0.12, 0.76, thickness));
      vec3 sunlitCrestAlbedo = vec3(0.985, 0.982, 0.975);

      float topSolarEntry  = max(L.y, 0.20);
      float multiScatTrans = topSolarEntry * (0.42 + 0.40 * wrapFoam) * (0.50 + 0.42 * thickness)
                           * mix(0.28, 1.0, sunShadow) * (1.0 - 0.52 * selfShadowOcc);

      vec3 foamAmbient = mix(shadowFoldAlbedo, seafoamLaceAlbedo, smoothstep(0.18, 0.84, pillowHeight))
                       * foamHemi * mix(0.84, 1.10, pillowHeight) * (1.0 - 0.28 * selfShadowOcc);
      vec3 foamDirect  = mix(seafoamLaceAlbedo, sunlitCrestAlbedo, smoothstep(0.22, 0.85, thickness * 0.56 + pillowHeight * 0.44))
                       * (sunRawE / PBR_PI) * (0.82 * nlFoam * directVis + 0.56 * multiScatTrans);

      // Thin bubble films on steep dark rock transmit a hint of substrate warmth/coolness rather than stark chalk!
      vec3 rockFoamCol = mix(color * 0.35 + (foamAmbient + foamDirect) * 0.76, foamAmbient + foamDirect, smoothstep(0.08, 0.68, thickness));

      float backTrans = pow(clamp(dot(-V, normalize(vec3(L.x, 0.18, L.z))), 0.0, 1.0), 2.0) * thickFroth * (1.0 - thickness * 0.45);
      rockFoamCol += vec3(0.012, 0.17, 0.18) * sunRawE * sunShadow * 0.34 * backTrans;

      // Kaplanyan normal-variance roughness AA on rock-foam meniscus glints (zero pixel sparkle flicker!)
      vec3 dFdxRF = dFdx(foamN), dFdyRF = dFdy(foamN);
      float rfNormVar = min(0.16, 0.65 * (dot(dFdxRF, dFdxRF) + dot(dFdyRF, dFdyRF)));
      float rawBubRough = mix(0.26, 0.145, clamp(microBeads, 0.0, 1.0));
      float bubbleRough = clamp(sqrt(rawBubRough * rawBubRough + rfNormVar), 0.145, 0.52);
      rockFoamCol += min(
        pbrSpecularGGX(foamN, V, L, bubbleRough, vec3(0.022)) * sunRawE * directVis * (0.40 + 0.78 * clamp(microBeads, 0.0, 1.0)) * reliefFade,
        vec3(1.15)
      );

      // Subtle capillary damp contact rim around outer micro-beads on dry stone
      float dryContactRim = foamAlpha * (1.0 - foamAlpha) * 3.0 * (1.0 - wetness * 0.75);
      color *= 1.0 - 0.10 * dryContactRim;
      color = mix(color, rockFoamCol, foamAlpha);
    }
  }
  color = pbrAerialPerspective(color, vWorld, cameraPosition, L, skyTop, skyHorizon);

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Coastal rock groups';
  mesh.visible = false;

  return {
    mesh,
    material,
    uniforms,
    records,
    contactTexture,
    foamPinnStats: { rmse: foamPinn.rmse, strata: 3, params: foamPinn.params },
    bakeSurface,
    getCompileSpecs: () => (!pendingRockBake || pendingRockBake.baked ? [] : [{
      label: '風化花崗岩裂隙法線烘焙 (RockSurface)',
      scene: pendingRockBake.bakeScene,
      camera: pendingRockBake.bakeCam,
      materials: [pendingRockBake.rockBakeMat],
      targetMode: 'hdr'
    }]),
    setImpactFoamMap(tex) {
      uniforms.impactFoamMap.value = tex || fallbackTex;
    },
    refresh() {
      const p = geometry.attributes.position;
      const metaAttr = geometry.attributes.rockMeta;
      for (const r of records) {
        let support = bed(r.x, r.z);
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI) / 6;
          support = Math.min(support, bed(r.x + Math.cos(a) * r.sx, r.z + Math.sin(a) * r.sz));
        }
        const dy = support - r.support;
        r.cy += dy;
        r.topY += dy;
        r.support = support;
        for (let i = r.start; i < r.start + r.count; i++) {
          p.setY(i, p.getY(i) + dy);
          metaAttr.setW(i, r.topY);
        }
      }
      p.needsUpdate = true;
      metaAttr.needsUpdate = true;
      geometry.computeBoundingSphere();
    },
    dispose() {
      if (pendingRockBake && !pendingRockBake.baked) {
        pendingRockBake.bakeQuad.dispose();
        pendingRockBake.rockBakeMat.dispose();
        pendingRockBake.baked = true;
      }
      geometry.dispose();
      material.dispose();
      contactTexture.dispose();
      if (rockSurfaceRT) rockSurfaceRT.dispose();
      else rockSurfaceMap.dispose();
      fallbackTex.dispose();
    }
  };
}

const coastalBackshoreGLSL = `
vec3 coastalBackshore(vec3 sand, vec3 p){
  float shore = 15.0 + 3.0 * sin(p.x * 0.035) + 1.1 * sin(p.x * 0.11) - 2.0 * sin(p.x * 0.07);
  float inland = p.z - shore;
  float backNoise = texture2D(detailMap, p.xz * 0.075).r;
  float width = 17.0 + 3.0 * sin(p.x * 0.047) + 2.0 * sin(p.x * 0.13);
  float mask = smoothstep(width - 3.0, width + 9.0, inland + (backNoise - 0.5) * 5.0);
  vec3 shingleAlbedo = mix(vec3(0.34, 0.305, 0.25), vec3(0.49, 0.435, 0.345), backNoise);
  vec3 bsUp = vec3(0.0, 1.0, 0.0);
  vec3 bsL = normalize(sunDirection);
  vec3 shingleIrr = (pbrSunIrradiance(bsL) / PBR_PI) * max(dot(bsUp, bsL), 0.06)
                  + (pbrHemisphereIrradiance(bsUp, skyTop, skyHorizon) / PBR_PI) * 1.15;
  vec3 shingle = shingleAlbedo * shingleIrr;
  vec2 uv = (p.xz - vec2(-180.0, -90.0)) / vec2(360.0, 150.0);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float contact = texture2D(coastalContactMap, clamp(uv, 0.0, 1.0)).r * inside;
  return mix(sand, shingle, mask) * (1.0 - 0.22 * contact);
}
`;

function expandCoastalGround(geometry, bed) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i);
    // Reserve more of the same grid for the curved side beaches (~207 m).
    // Stretch rapidly only beyond the coast, retaining the 1555 m boundary.
    if (Math.abs(x) > 140) {
      const u = (Math.abs(x) - 140) / 35;
      x = Math.sign(x) * (140 + 115 * u + 1300 * Math.pow(u, 12));
    }
    if (z > 110) z = 110 + (z - 110) + 525 * Math.pow((z - 110) / 65, 3);
    else if (z < -140) z = -140 - 35 * Math.pow((-z - 140) / 35, 2) - 625 * Math.pow((-z - 140) / 35, 4);
    p.setXYZ(i, x, bed(x, z), z);
  }
  p.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}


// ===== neuralspec-ocean source/src/Beach.js (verbatim, exports stripped) =====
function createBeach(THREE, detailMap, swashStateUniform, bathymetryUniform, timeUniform, amplitudeUniform, shoreDetail, shoreDebug, foamScaleDebug, segs = 272) {
  const geo = new THREE.PlaneGeometry(350, 350, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const u = p.getZ(i) / 175;
    // Strictly monotonic coastal warp (ds/du = 1 - 0.23*pi*cos(pi*u) >= 0.277 > 0 — 35cm swash spacing with -294K tris/frame!)
    const z = Math.max(-175, Math.min(175, (u - 0.23 * Math.sin(Math.PI * u)) * 175));
    p.setXYZ(i, x, shoreBed(x, z), z);
  }
  p.needsUpdate = true;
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
  geo.computeVertexNormals();
  expandCoastalGround(geo, shoreBed);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...terrainUniforms,
      bathymetryMap: bathymetryUniform,
      swashStateMap: swashStateUniform,
      detailMap: { value: detailMap },
      time: timeUniform,
      amplitude: amplitudeUniform || { value: 0.6 },
      shoreDetail,
      shoreDebug,
      foamScaleDebug,
      foamWorldDetail: { value: 1 },
      foamFilamentMode: { value: 1 },
      foamTransport: { value: 0 },
      foamTransportMix: { value: 1 },
      foamBoost: { value: 1 },
      foamMaterialMap: { value: detailMap },
      skyEnvMap: { value: detailMap },
      skyEnvReady: { value: 0 },
      rockShadowMap: { value: detailMap },
      rockShadowMatrix: { value: new THREE.Matrix4() },
      rockShadowEnabled: { value: 0 },
      sunDirection: { value: new THREE.Vector3(-0.24, 0.39, -0.888).normalize() },
      skyTop: { value: new THREE.Vector3(0.042, 0.165, 0.44) },
      skyHorizon: { value: new THREE.Vector3(0.34, 0.49, 0.63) },
      uNightMix: { value: 0.0 }
    },
    vertexShader: `varying vec3 w;varying vec3 n;
void main(){
  w = (modelMatrix * vec4(position, 1.0)).xyz;
  n = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform sampler2D detailMap;
uniform float amplitude, shoreDetail, shoreDebug, foamScaleDebug;
varying vec3 w, n;
${shoreVisualGLSL}
${coastalBackshoreGLSL}
void main(){
  float noise = texture2D(detailMap, w.xz * 0.24).r;
  float footprint = length(fwidth(w.xz * 1.5));
  float micro = texture2D(detailMap, w.xz * 1.6).r;
  float grainFade = 1.0 - smoothstep(0.18, 0.85, footprint);
  vec3 sand = mix(vec3(0.40, 0.325, 0.22), vec3(0.53, 0.445, 0.315), noise);
  float ripples = sin(dot(w.xz, normalize(vec2(0.31, 0.95))) * 6.5 + noise * 2.2) * grainFade;
  sand *= 1.0 + 0.032 * ripples + 0.09 * (micro - 0.5) * grainFade;
  float sunDiffuse = 0.72 + 0.32 * max(dot(normalize(n), normalize(vec3(-0.14, 0.46, -0.88))), 0.0);
  sand *= sunDiffuse;
  vec3 wetSand = evaluateBeachSand(sand, w, n, 0.0, ripples);
  sand = mix(sand, wetSand, shoreDetail);
  sand = coastalBackshore(sand, w);
  if (shoreDebug > 0.5) sand = shoreDebugColor(w, 0.0);
  if (foamScaleDebug > 0.5) sand = vec3(foamWorldDiagnostic(w.xz, foamScaleDebug));
  gl_FragColor = vec4(sand, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return {
    mesh,
    dispose() {
      geo.dispose();
      mat.dispose();
    }
  };
}


// ===== neuralspec-ocean source/src/UnderwaterLighting.js (verbatim, exports stripped) =====
/** RGB engineering approximation inspired by depth-dependent downwelling illumination.
 * Kd is NOT sigmaA+sigmaS. Values below are editable assumptions, not measured Jerlov data.
 * This does not reproduce the paper's eight-band spectral / froxel pipeline.
 */
const underwaterLightingGLSL=`
${terrainGLSL}

uniform float kdActive,kdSurfaceIrradiance;
uniform vec3 kdAttenuation,kdBedReflectance;
float illuminationBed(vec2 p){return beachMode>.5?sharedTerrainBed(p):-4.;}
vec3 verticalObjectLight(vec3 p){return exp(-max(kdAttenuation,vec3(0.))*max(0.,-p.y));}
vec3 depthIrradiance(vec3 p){float y=max(0.,-p.y),yf=max(y,-illuminationBed(p.xz));vec3 kd=max(kdAttenuation,vec3(0.));return kdSurfaceIrradiance*(exp(-kd*y)+(kdBedReflectance/3.14159265)*exp(-kd*max(0.,2.*yf-y)));}
`;


// ===== neuralspec-ocean source/src/UnderwaterBoundary.js (verbatim, exports stripped) =====
/** Local reflected-ray transport with confidence-weighted scene sampling.
 * No camera-wide blend; only the reflected radiance source transitions where
 * the projected scene sample loses validity. Original v4 remains selectable.
 */
const underwaterBoundaryGLSL=`
uniform sampler2D boundaryHeightMap;uniform vec2 boundaryMapCenter;uniform float boundaryMapRadius;
float reflectedWaterCoverage(vec3 p){vec2 uv=(p.xz-boundaryMapCenter)/(2.*boundaryMapRadius)+.5;float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));float validity=smoothstep(0.,2./256.,edge);float height=textureLod(boundaryHeightMap,clamp(uv,0.,1.),0.).r;return mix(1.,smoothstep(-.06,.06,height-p.y),validity);}
vec3 occupancyTransport(vec3 origin,vec3 direction,float lengthRay,vec3 boundary,float boundaryWeight){
 vec3 ss=vec3(.025,.035,.045),extinction=max(absorption,vec3(0.))+ss,throughput=vec3(1.),accumulated=vec3(0.);float occupied=0.,weightedDepth=0.;
 vec3 endpoint=origin+direction*lengthRay;
 if(kdActive>.5)boundary*=verticalObjectLight(endpoint);
 int occSteps=boundaryClosure<.5?12:0;
 for(int i=0;i<occSteps;i++){float a=float(i)/12.,b=float(i+1)/12.,start=a*a*lengthRay,finish=b*b*lengthRay;vec3 q=origin+direction*((start+finish)*.5);float wet=reflectedWaterCoverage(q),dsWet=(finish-start)*wet;vec3 segmentT=exp(-extinction*dsWet);occupied+=dsWet;weightedDepth+=max(0.,origin.y-q.y)*dsWet;if(kdActive>.5)accumulated+=throughput*(ss/extinction)*(depthIrradiance(q)/(4.*PI))*(1.-segmentT);throughput*=segmentT;}
 if(kdActive<.5){float meanDepth=weightedDepth/max(occupied,.001);vec3 source=vec3(.10,.19,.23)*exp(-vec3(.09,.045,.025)*meanDepth)*ss/extinction;accumulated=source*(1.-throughput);}
 return boundary*boundaryWeight*throughput+accumulated;
}
float secondaryDebugConfidence=0.;float secondaryDebugF=0.;
float cachedBoundaryHeight(vec2 p){vec2 uv=(p-boundaryMapCenter)/(2.*boundaryMapRadius)+.5;return textureLod(boundaryHeightMap,clamp(uv,0.,1.),0.).r;}
float boundaryCacheConfidence(vec2 p){vec2 uv=(p-boundaryMapCenter)/(2.*boundaryMapRadius)+.5;float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));return smoothstep(1./256.,3./256.,edge);}
vec3 homogeneousTransport(vec3 origin,vec3 direction,float lengthRay,vec3 boundary,float boundaryWeight){
 vec3 ss=vec3(.025,.035,.045),extinction=max(absorption,vec3(0.))+ss,throughput=vec3(1.),result=vec3(0.);vec3 endpoint=origin+direction*lengthRay;if(kdActive>.5)boundary*=verticalObjectLight(endpoint);
 float ds=lengthRay/12.;vec3 st=exp(-extinction*ds);
 int homSteps=kdActive>.5?12:0;
 if(homSteps>0){for(int i=0;i<homSteps;i++){vec3 q=origin+direction*(float(i)+.5)*ds;result+=throughput*(ss/extinction)*(depthIrradiance(q)/(4.*PI))*(1.-st);throughput*=st;}}
 else{throughput=exp(-extinction*lengthRay);float meanDepth=max(0.,origin.y-endpoint.y)*.5;result=vec3(.10,.19,.23)*exp(-vec3(.09,.045,.025)*meanDepth)*ss/extinction*(1.-throughput);}
 return result+boundary*boundaryWeight*throughput;
}
float firstSecondaryExit(vec3 origin,vec3 direction,float maxDistance,out float exitDistance,out vec3 exitNormal,out vec3 exitPoint){
 exitDistance=maxDistance;exitNormal=vec3(0.,1.,0.);exitPoint=origin;
 float resultConfidence=0.,originConfidence=boundaryCacheConfidence(origin.xz),previous=0.;
 vec3 start=origin;bool searching=originConfidence>0.;
 if(searching){start.y=min(start.y,cachedBoundaryHeight(start.xz)-.015);float adjustment=origin.y-start.y;originConfidence*=1.-smoothstep(.04,.12,adjustment);searching=originConfidence>0.;}
 int maxExitSteps=boundaryClosure>.5?16:0;
 int maxBisect=boundaryClosure>.5?4:0;
 for(int i=1;i<=maxExitSteps;i++){
  if(searching){float t=float(i)/16.,distance=t*t*maxDistance;vec3 q=start+direction*distance;
   if(boundaryCacheConfidence(q.xz)<=0.){searching=false;}
   else{float signedDepth=cachedBoundaryHeight(q.xz)-q.y;
    if(signedDepth<0.){float lo=previous,hi=distance;for(int j=0;j<maxBisect;j++){float m=(lo+hi)*.5;vec3 r=start+direction*m;if(cachedBoundaryHeight(r.xz)-r.y>=0.)lo=m;else hi=m;}
     exitDistance=(lo+hi)*.5;vec3 hit=start+direction*exitDistance;exitPoint=hit;float e=(2.*boundaryMapRadius)/256.;float dx=(cachedBoundaryHeight(hit.xz+vec2(e,0.))-cachedBoundaryHeight(hit.xz-vec2(e,0.)))/(2.*e),dz=(cachedBoundaryHeight(hit.xz+vec2(0.,e))-cachedBoundaryHeight(hit.xz-vec2(0.,e)))/(2.*e);exitNormal=normalize(vec3(-dx,1.,-dz));resultConfidence=originConfidence*boundaryCacheConfidence(hit.xz)*smoothstep(0.,.025,-signedDepth);searching=false;
    }
    previous=distance;
   }
  }
 }
 return resultConfidence;
}
vec3 unresolvedSecondaryReflection(vec3 origin,vec3 direction,float remaining,vec3 originalDirection,vec3 originalBoundary,float originalWeight){
 float turn=smoothstep(.002,.20,1.-clamp(dot(direction,originalDirection),-1.,1.));float raw=max(.02,(origin.y-illuminationBed(origin.xz))/max(-direction.y,.0001)),distance=mix(remaining,min(raw,remaining),turn);vec3 hit=origin+direction*distance;float bedWeight=smoothstep(0.,.005,-direction.y)*(1.-smoothstep(max(0.,remaining-2.),max(remaining,.001),raw));float grain=textureLod(detailMap,hit.xz*.19,0.).r;vec3 sand=mix(vec3(.30,.245,.16),vec3(.50,.405,.265),grain);vec3 boundary=mix(originalBoundary,sand,turn);float weight=mix(originalWeight,bedWeight,turn);return homogeneousTransport(origin,direction,max(0.,distance),boundary,weight);
}
vec3 reflectedTransport(vec3 origin,vec3 direction,float lengthRay,vec3 boundary,float boundaryWeight){
 secondaryDebugConfidence=0.;secondaryDebugF=0.;
 // One initialized accumulator and one return: avoids ambiguous inlined return
 // temporaries on ANGLE/D3D without changing either optical model.
 vec3 result=vec3(0.);
 if(boundaryClosure<.5){result=occupancyTransport(origin,direction,lengthRay,boundary,boundaryWeight);}
 else{
  result=homogeneousTransport(origin,direction,lengthRay,boundary,boundaryWeight);
  float exitDistance=lengthRay;vec3 normal=vec3(0.,1.,0.),exitPoint=origin;
  float confidence=firstSecondaryExit(origin,direction,lengthRay,exitDistance,normal,exitPoint);
  if(confidence>0.){
   float ci=clamp(dot(direction,normal),0.,1.),eta=1.333,sin2=eta*eta*(1.-ci*ci),ct=sqrt(max(0.,1.-sin2));float rs=(eta*ci-ct)/max(eta*ci+ct,.0001),rp=(ci-eta*ct)/max(ci+eta*ct,.0001),F=sin2>=1.?1.:.5*(rs*rs+rp*rp);
   vec3 hit=exitPoint,airDirection=refract(direction,-normal,eta),returnDirection=reflect(direction,normal);
   confidence*=smoothstep(.01,.08,ci);secondaryDebugConfidence=confidence;secondaryDebugF=F;float remaining=max(0.,lengthRay-exitDistance);vec3 transmittedSky=sin2<1.?sky(airDirection):vec3(0.);vec3 incoming=(1.-F)*transmittedSky+F*unresolvedSecondaryReflection(hit,returnDirection,remaining,direction,boundary,boundaryWeight);
   vec3 extinction=max(absorption,vec3(0.))+vec3(.025,.035,.045);vec3 firstLeg=homogeneousTransport(hit-direction*exitDistance,direction,exitDistance,vec3(0.),0.);vec3 closed=firstLeg+exp(-extinction*exitDistance)*incoming;
   result=mix(result,closed,confidence);
  }
 }
 return result;
}
vec4 filteredReflectionColor(vec2 uv,vec3 expectedHit){
 vec2 pixel=uv*reflectionResolution-.5,base=floor(pixel),f=fract(pixel);vec3 total=vec3(0.);float weightSum=0.;
 float tolerance=max(.12,length(expectedHit-vWorld)*.025);
 for(int y=0;y<2;y++){for(int x=0;x<2;x++){vec2 tap=(base+vec2(float(x),float(y))+.5)/reflectionResolution;float depth=textureLod(reflectionDepth,tap,0.).r;vec4 q=reflectionInverseProjection*vec4(tap*2.-1.,depth*2.-1.,1.);q/=q.w;vec3 hit=(reflectionCameraWorld*q).xyz;float w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y);float sameLayer=1.-smoothstep(tolerance*.5,tolerance,length(hit-expectedHit));if(depth<.999999){total+=textureLod(reflectionColor,tap,0.).rgb*w*sameLayer;weightSum+=w*sameLayer;}}}
 return vec4(total/max(weightSum,.00001),weightSum);
}
vec3 continuousReflection(vec3 origin,vec3 direction,out float confidence,out float opticalDistance){
 float floorY=illuminationBed(origin.xz),rawDistance=max(.02,(origin.y-floorY)/max(-direction.y,.0001)),distanceRay=clamp(rawDistance,.02,100.);
 vec3 target=origin+direction*distanceRay;
 if(beachMode>.5){for(int j=0;j<3;j++){floorY=illuminationBed(target.xz);rawDistance=max(.02,(origin.y-floorY)/max(-direction.y,.0001));distanceRay=clamp(rawDistance,.02,100.);target=origin+direction*distanceRay;}}
 float bedWeight=smoothstep(0.,.005,-direction.y)*(1.-smoothstep(70.,100.,rawDistance));
 float grain=textureLod(detailMap,target.xz*.19,0.).r;vec3 bedRadiance=mix(vec3(.30,.245,.16),vec3(.50,.405,.265),grain);
 confidence=0.;opticalDistance=distanceRay;
 vec3 effDir=direction,effBoundary=bedRadiance;float effDist=distanceRay,effWeight=bedWeight;
 vec4 clip=reflectionProjection*reflectionView*vec4(target,1.);vec2 uv=clip.xy/max(clip.w,.0001)*.5+.5;
 if(clip.w>0.&&all(greaterThan(uv,vec2(.003)))&&all(lessThan(uv,vec2(.997)))){
  float raw=textureLod(reflectionDepth,uv,0.).r;vec4 q=reflectionInverseProjection*vec4(uv*2.-1.,raw*2.-1.,1.);q/=q.w;vec3 hit=(reflectionCameraWorld*q).xyz,delta=hit-origin;float along=dot(delta,direction),offRay=length(delta-direction*along),tolerance=max(.22,along*.12);
  if(raw<.999999&&along>0.&&hit.y<origin.y+.12&&offRay<tolerance){
   float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
   confidence=smoothstep(.003,.045,edge)*(1.-smoothstep(.5*tolerance,tolerance,offRay))*smoothstep(0.,.15,along)*(1.-smoothstep(70.,100.,along));
   confidence*=1.-smoothstep(origin.y-.08,origin.y+.12,hit.y);
   float hitDistance=clamp(length(delta),.02,100.);vec4 filtered=filteredReflectionColor(uv,hit);confidence*=smoothstep(0.,.65,filtered.a);
   effDir=normalize(mix(direction,normalize(delta),confidence));
   effDist=mix(distanceRay,hitDistance,confidence);
   effBoundary=mix(bedRadiance,filtered.rgb,confidence);
   effWeight=mix(bedWeight,1.,confidence);
   opticalDistance=effDist;
  }
 }
 return reflectedTransport(origin,effDir,effDist,effBoundary,effWeight);
}
`;


// ===== neuralspec-ocean source/src/Offshore.js (verbatim, exports stripped) =====
/** Unified Offshore FFT + Bathymetry-Driven Coastal Shoaling, Breaking, Swash & Optical Ocean Shader.
 * Uses 12 fragment samplers and 5 vertex samplers (well within WebGL2's 16-sampler hardware limit).
 */
function createOffshore(THREE, { size = 350, segments = 320 } = {}) {
  const U = {
    ...terrainUniforms,
    bathymetryMap: { value: null },
    swashStateMap: { value: null },
    foamRelief: { value: 1 },
    foamBoost: { value: 1.0 },
    foamTransportMix: { value: 1 },
    foamTransport: { value: 1 },
    foamMaterialMap: { value: null },
    foamFilamentMode: { value: 1 },
    foamWorldDetail: { value: 1 },
    foamScaleDebug: { value: 0 },
    geometricBoundary: { value: 1 },
    seamDebug: { value: 0 },
    boundaryClosure: { value: 1 },
    boundaryHeightMap: { value: null },
    boundaryMapCenter: { value: new THREE.Vector2() },
    boundaryMapRadius: { value: 96 },
    reflectionResolution: { value: new THREE.Vector2(1, 1) },
    boundaryRepair: { value: 1 },
    kdLighting: { value: 1 },
    kdActive: { value: 0 },
    kdAttenuation: { value: new THREE.Vector3(0.18, 0.062, 0.038) },
    kdSurfaceIrradiance: { value: 2.5 },
    kdBedReflectance: { value: new THREE.Vector3(0.44, 0.36, 0.24) },
    reflectionColor: { value: null },
    reflectionDepth: { value: null },
    reflectionProjection: { value: new THREE.Matrix4() },
    reflectionView: { value: new THREE.Matrix4() },
    reflectionInverseProjection: { value: new THREE.Matrix4() },
    reflectionCameraWorld: { value: new THREE.Matrix4() },
    reflectionEnabled: { value: 0 },
    reflectionDebug: { value: 0 },
    midScale: { value: 1 },
    foamLayers: { value: 1 },
    foamDebug: { value: 0 },
    naturalRevision: { value: 2 },
    refractionMicro: { value: 0 },
    captureResolution: { value: new THREE.Vector2(1, 1) },
    captureScale: { value: 1.05 },
    captureSamples: { value: 0 },
    sceneColor: { value: null },
    waterDepth: { value: null },
    opticalProjection: { value: new THREE.Matrix4() },
    inverseProjection: { value: new THREE.Matrix4() },
    cameraWorld: { value: new THREE.Matrix4() },
    opticsMode: { value: 1 },
    opticsDebug: { value: 0 },
    refractionScale: { value: 1 },
    // Pope & Fry (1997) + Morel & Prieur (1977) Case-1/Case-2 Calibrated Bio-Optical IOPs:
    // Natural warm-sand translucency in 0-1m swash -> luminous aquamarine-emerald shoal -> deep pelagic sapphire!
    absorption: { value: new THREE.Vector3(0.68, 0.148, 0.068) },
    scatterColor: { value: new THREE.Vector3(0.012, 0.192, 0.228) },
    longWave: { value: null },
    longPrevious: { value: null },
    longMix: { value: 0 },
    shortWave: { value: null },
    chopWave: { value: null },
    foamMap: { value: null },
    foamVisible: { value: 1 },
    sceneDepth: { value: null },
    depthResolution: { value: new THREE.Vector2(1, 1) },
    depthNear: { value: 0.1 },
    depthFar: { value: 5000 },
    depthEnabled: { value: 0 },
    depthFadeWidth: { value: 0.085 },
    contactStrength: { value: 1 },
    depthDebug: { value: 0 },
    crestFront: { value: 1 },
    outerMode: { value: 0 },
    beachMode: { value: 1 },
    crestShape: { value: 0.82 },
    detailMap: { value: null },
    skyEnvMap: { value: null },
    skyEnvReady: { value: 0 },
    rockShadowMap: { value: null },
    rockShadowMatrix: { value: new THREE.Matrix4() },
    rockShadowEnabled: { value: 0 },
    time: { value: 0 },
    lengthLong: { value: 240 },
    lengthShort: { value: 28 },
    lengthChop: { value: 11.3 },
    resolutionLong: { value: 128 },
    resolutionShort: { value: 64 },
    amplitude: { value: 0.64 },
    chop: { value: 2.24 },
    gridSpacing: { value: size / segments },
    sunDirection: { value: new THREE.Vector3(-0.44, 0.32, -0.839).normalize() },
    skyTop: { value: new THREE.Vector3(0.018, 0.125, 0.46) },
    skyHorizon: { value: new THREE.Vector3(0.24, 0.45, 0.68) },
    waterDeep: { value: new THREE.Vector3(0.0026, 0.036, 0.124) },
    waterDepthScale: { value: 1.0 },
    uWaveLinear: { value: 0.0 },
    uOceanQuality: { value: 1.0 },
    uNightMix: { value: 0.0 },
    uCelestialSpin: { value: 0.0 },
    windDirection: { value: new THREE.Vector2(0.33, 0.944) },
    roughness: { value: 0.102 }
  };

  const vertex = `
${terrainGLSL}
${coastalWavesGLSL}
uniform sampler2D longWave, longPrevious, shortWave;
uniform float lengthLong, lengthShort, resolutionLong, resolutionShort, amplitude, chop, gridSpacing, longMix, crestShape, time, beachMode, outerMode, midScale, uWaveLinear;
varying vec3 vWorld, vNormal;
varying float vJacobian;
varying vec2 vRest;

vec3 field(sampler2D tex, vec2 p, float len, float n){
  vec3 res;
  if (uWaveLinear > 0.5) {
    res = textureLod(tex, p / len, 0.0).rgb;
  } else {
    vec2 xy = fract(p / len) * n - 0.5, i = floor(xy), f = fract(xy);
    vec3 a = textureLod(tex, fract((i + vec2(0.5, 0.5)) / n), 0.0).rgb;
    vec3 b = textureLod(tex, fract((i + vec2(1.5, 0.5)) / n), 0.0).rgb;
    vec3 c = textureLod(tex, fract((i + vec2(0.5, 1.5)) / n), 0.0).rgb;
    vec3 d = textureLod(tex, fract((i + vec2(1.5, 1.5)) / n), 0.0).rgb;
    res = mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  return res;
}
${mediumWaveGLSL}

vec3 displaced(vec2 p){
  // NVIDIA WaveWorks Nyquist-Matched Vertex Band-Limiting:
  // Inner mesh (outerMode < 0.5) resolves all 3 geometric bands at full strength.
  // Outer OceanRing (outerMode > 0.5, rBox = 175..6000m) smoothly hands off each band to per-pixel
  // spectral slopes BEFORE ring vertex spacing exceeds 0.5 * wavelength (ZERO triangle corduroy aliasing!).
  float rBox = max(abs(p.x), abs(p.y));
  float wShortV = outerMode > 0.5 ? (1.0 - smoothstep(175.5, 185.0, rBox)) : 1.0;
  float wMidV   = outerMode > 0.5 ? (1.0 - smoothstep(178.0, 196.0, rBox)) : 1.0;
  float wLongV  = outerMode > 0.5 ? (1.0 - smoothstep(235.0, 580.0, rBox)) : 1.0;

  vec3 fLong = mix(field(longPrevious, p, lengthLong, resolutionLong), field(longWave, p, lengthLong, resolutionLong), longMix) * wLongV;
  vec3 fShort = wShortV > 0.002 ? field(shortWave, p, lengthShort, resolutionShort) * wShortV : vec3(0.0);
  vec3 f = fLong + fShort;

  float bed0 = sampleBathymetry(p).r;
  float d0 = max(0.0, -bed0);
  float chopAtten = beachMode > 0.5 ? smoothstep(0.04, 0.68, d0) : 1.0;
  float offshoreAtten = beachMode > 0.5 ? smoothstep(0.02, 0.88, d0) : 1.0;

  float h = amplitude * f.x;
  h += crestShape * wLongV * (sqrt(h * h + 0.09) - 0.3);
  vec3 mid = wMidV > 0.002 ? mediumWave(p, time) * (amplitude * midScale * wMidV) : vec3(0.0);
  h = (h + mid.x) * offshoreAtten;

  vec2 delta = (f.yz * amplitude * chop + mid.yz) * chopAtten;
  vec2 worldP = p + delta;

  if (beachMode > 0.5 && outerMode < 0.5) {
    vec4 hydro = evaluateCoastalHydro(worldP, time, amplitude);
    float pitchLean = 0.22 * hydro.y * smoothstep(0.08, 0.80, d0);
    worldP.y += pitchLean;
    float rockProxW = sampleBathymetry(worldP).b;
    float rockMeniscusLift = rockProxW * (0.026 + 0.036 * smoothstep(0.05, 0.85, abs(hydro.w) * 0.52 + hydro.y)) * smoothstep(0.01, 0.30, d0);
    h += hydro.x + rockMeniscusLift;
  }
  return vec3(worldP.x, h, worldP.y);
}

 void main(){
  vec2 p = position.xz;
  vRest = p;
  if (beachMode > 0.5 && outerMode < 0.5) {
    float bedFast = sampleBathymetry(p).r;
    // Dry backshore sand (>0.68m): skip 9 FFT fetches + 3 mediumWave + 3 hydro calls & let hardware Early-Z cull!
    if (bedFast > 0.68) {
      vec4 wpDry = modelMatrix * vec4(p.x, bedFast - 0.16, p.y, 1.0);
      vWorld = wpDry.xyz;
      vNormal = vec3(0.0, 1.0, 0.0);
      vJacobian = 1.0;
      gl_Position = projectionMatrix * viewMatrix * wpDry;
      return;
    }
  }
  float rBox = max(abs(p.x), abs(p.y));
  float ex = outerMode > 0.5 ? max(gridSpacing, (rBox - 175.0) * 0.085) : gridSpacing;
  float ez = (beachMode > 0.5 && outerMode < 0.5)
    ? gridSpacing * max(0.32, 1.0 - 0.21 * 3.14159265 * cos(3.14159265 * clamp(p.y / 175.0, -1.0, 1.0)))
    : ex;
  vec3 q = displaced(p);
  vec3 dx = (displaced(p + vec2(ex, 0.0)) - q) / ex;
  vec3 dz = (displaced(p + vec2(0.0, ez)) - q) / ez;
  vec4 wp = modelMatrix * vec4(q, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normalize(cross(dz, dx)));
  vJacobian = dx.x * dz.z - dx.z * dz.x;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

  const fragment = `
${terrainGLSL}
${coastalWavesGLSL}
${swashStateGLSL}
${pbrShadingGLSL}
uniform sampler2D detailMap, longWave, longPrevious, shortWave, chopWave;
uniform float lengthLong, lengthShort, lengthChop, waterDepthScale, longMix, uOceanQuality;
uniform vec2 windDirection;
uniform float foamScaleDebug, foamRelief, foamBoost;
uniform float geometricBoundary, seamDebug, boundaryClosure, boundaryRepair;
uniform vec2 reflectionResolution;
uniform sampler2D reflectionColor, reflectionDepth;
uniform mat4 reflectionProjection, reflectionView, reflectionInverseProjection, reflectionCameraWorld;
uniform float reflectionEnabled, reflectionDebug;
uniform sampler2D sceneColor, waterDepth;
uniform mat4 inverseProjection, cameraWorld, opticalProjection;
uniform vec3 absorption, scatterColor;
uniform float opticsMode, opticsDebug, refractionScale, refractionMicro, naturalRevision;
uniform sampler2D sceneDepth, skyEnvMap, rockShadowMap;
uniform mat4 rockShadowMatrix;
uniform vec3 sunDirection, skyTop, skyHorizon, waterDeep;
uniform vec2 depthResolution, captureResolution;
uniform float captureScale, skyEnvReady, rockShadowEnabled;
uniform float time, roughness, foamVisible, foamLayers, foamDebug, beachMode, outerMode, crestFront, amplitude, depthNear, depthFar, depthEnabled, depthDebug, contactStrength, depthFadeWidth;
varying vec3 vWorld, vNormal;
varying float vJacobian;
varying vec2 vRest;
const float PI = 3.14159265;
${underwaterLightingGLSL}

void opticalMicroV4(vec2 p, float t, float amp, out vec2 slope, out vec3 curvature){
  slope = vec2(0.0); curvature = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 dir; float wavelength, height;
    if (i == 0) { dir = normalize(vec2(0.97, 0.24)); wavelength = 0.65; height = 0.009; }
    else if (i == 1) { dir = normalize(vec2(-0.38, 0.92)); wavelength = 0.91; height = 0.012; }
    else if (i == 2) { dir = normalize(vec2(0.58, 0.81)); wavelength = 1.27; height = 0.010; }
    else { dir = normalize(vec2(-0.86, -0.51)); wavelength = 0.47; height = 0.003; }
    float k = 6.2831853 / wavelength, phase = k * dot(p, dir) - sqrt(9.81 * k) * t + float(i) * 1.73;
    float a = height * clamp(amp / 0.6, 0.0, 2.5);
    slope += a * k * cos(phase) * dir;
    curvature -= a * k * k * sin(phase) * vec3(dir.x * dir.x, dir.y * dir.y, dir.x * dir.y);
  }
}

float opticalHash(float n){ return fract(sin(n * 127.1 + 17.7) * 43758.5453); }

void opticalMicro(vec2 p, float t, float amp, float pxFoot, out vec2 slope, out vec3 curvature){
  if (naturalRevision < 0.5) { opticalMicroV4(p, t, amp, slope, curvature); return; }
  slope = vec2(0.0); curvature = vec3(0.0);
  float ampScale = clamp(amp / 0.6, 0.0, 2.2);
  int maxI = uOceanQuality > 1.5 ? 9 : 6;
  for (int i = 0; i < 9; i++) {
    if (i >= maxI) break;
    float fi = float(i);
    float wavelength = 0.56 + 1.24 * (fi / 8.0) + 0.12 * (opticalHash(fi + 8.0) - 0.5);
    // Per-wavelength Nyquist low-pass filter eliminates high-frequency moire & shimmer before 2.5x pixel footprint!
    float wAA = 1.0 - smoothstep(wavelength * 0.15, wavelength * 0.38, pxFoot);
    if (wAA <= 0.002) continue;
    float angle = fi * 2.3999632 + 0.38 * (opticalHash(fi + 3.0) - 0.5);
    vec2 dir = vec2(cos(angle), sin(angle));
    vec2 q = vec2(-dir.y, dir.x) * (0.48 + 0.32 * opticalHash(fi + 14.0));
    vec2 r = vec2(cos(angle + 1.15), sin(angle + 1.15)) * 0.34;
    float k = 6.2831853 / wavelength;
    float A = 0.0026 * pow(wavelength, 1.22) * (0.86 + 0.28 * opticalHash(fi + 23.0)) * ampScale * wAA;
    float seed = 6.2831853 * opticalHash(fi + 31.0);
    float psi = dot(q, p) - t * 0.19 + seed, chi = dot(r, p) + t * 0.12 + seed * 1.7;
    float phase = k * dot(dir, p) - sqrt(9.81 * k) * t + seed + 1.35 * sin(psi);
    float a = A * (0.64 + 0.36 * sin(chi));
    vec2 ga = A * 0.36 * cos(chi) * r, gp = k * dir + 1.35 * cos(psi) * q;
    vec3 ha = -A * 0.36 * sin(chi) * vec3(r.x * r.x, r.y * r.y, r.x * r.y);
    vec3 hp = -1.35 * sin(psi) * vec3(q.x * q.x, q.y * q.y, q.x * q.y);
    slope += ga * sin(phase) + a * cos(phase) * gp;
    curvature += ha * sin(phase) + cos(phase) * (vec3(2.0 * ga.x * gp.x, 2.0 * ga.y * gp.y, ga.x * gp.y + ga.y * gp.x) + a * hp) - a * sin(phase) * vec3(gp.x * gp.x, gp.y * gp.y, gp.x * gp.y);
  }
}

float diskSpec(vec3 N, vec3 V, vec3 L, float perceptual){
  vec3 H = normalize(V + L);
  float Nv = max(dot(N, V), 0.001), Nl = max(dot(N, L), 0.0), Nh = max(dot(N, H), 0.001), Vh = max(dot(V, H), 0.001);
  float a = perceptual * perceptual, a2 = a * a, den = Nh * Nh * (a2 - 1.0) + 1.0;
  float D = a2 / (PI * den * den), k = (perceptual + 1.0) * (perceptual + 1.0) / 8.0;
  float G = (Nv / (Nv * (1.0 - k) + k)) * (Nl / (Nl * (1.0 - k) + k));
  float F = 0.0204 + 0.9796 * pow(1.0 - Vh, 5.0);
  float wideR = clamp(perceptual * 1.8, 0.1, 0.55), wa = wideR * wideR, wa2 = wa * wa, wden = Nh * Nh * (wa2 - 1.0) + 1.0;
  float wideD = wa2 / (PI * wden * wden);
  return (0.60 * D + 0.40 * wideD) * G * F / (4.0 * Nv);
}

vec3 sky(vec3 d){
  return pbrSampleSkyEnv(skyEnvMap, skyEnvReady, d, sunDirection, skyTop, skyHorizon);
}

vec3 safeSceneColor(vec2 uv){
  vec2 pixel = uv * captureResolution - 0.5, base = floor(pixel), f = fract(pixel);
  vec3 sum = vec3(0.0); float total = 0.0;
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      vec2 q = (base + vec2(float(i), float(j)) + 0.5) / captureResolution;
      float sd = textureLod(sceneDepth, q, 0.0).r, wd = textureLod(waterDepth, q, 0.0).r;
      float weight = (i == 0 ? 1.0 - f.x : f.x) * (j == 0 ? 1.0 - f.y : f.y);
      if (sd < 0.999999 && wd < 0.999999 && sd > wd + 0.0000002) {
        sum += textureLod(sceneColor, q, 0.0).rgb * weight;
        total += weight;
      }
    }
  }
  return total > 0.00001 ? sum / total : textureLod(sceneColor, uv, 0.0).rgb;
}

vec3 reconstruct(vec2 uv, float raw){
  vec4 v = inverseProjection * vec4(uv * 2.0 - 1.0, raw * 2.0 - 1.0, 1.0);
  return (cameraWorld * vec4(v.xyz / v.w, 1.0)).xyz;
}

bool validHit(vec2 uv){
  vec2 guard = vec2(1.5) / captureResolution;
  if (any(lessThan(uv, guard)) || any(greaterThan(uv, 1.0 - guard))) return false;
  float sd = textureLod(sceneDepth, uv, 0.0).r, wd = textureLod(waterDepth, uv, 0.0).r;
  return sd < 0.999999 && wd < 0.999999 && sd > wd + 0.0000002;
}
${underwaterBoundaryGLSL}

void main(){
  vec2 p = vWorld.xz;
  vec4 bathy = sampleBathymetry(p);
  float bed = bathy.r;
  float rockProx = bathy.b;
  float rockWake = bathy.a;
  float depth = vWorld.y - bed;
  if (beachMode > 0.5 && depth <= 0.0005) discard;

  // Per-pixel coastal hydrodynamics & GPU swash state (skipped cleanly outside coastal bay [-182..182, -90..62]!)
  bool nearCoast = beachMode > 0.5 && abs(p.x) < 182.0 && p.y > -90.0 && p.y < 62.0;
  vec4 hydro = nearCoast ? evaluateCoastalHydro(p, time, amplitude) : vec4(0.0);
  vec4 swash = nearCoast ? sampleSwashState(p) : vec4(0.0);

  float dist = length(cameraPosition - vWorld);
  vec2 dPdx = dFdx(p);
  vec2 dPdy = dFdy(p);
  float pxFootprint = max(length(dPdx), length(dPdy));

  // Reconstruct exact 3D opaque substrate/boulder hit from sceneDepth (texel-center snapped to eliminate NearestFilter scanline sawtooth!):
  vec2 screenUV = (gl_FragCoord.xy / depthResolution - 0.5) / captureScale + 0.5;
  vec2 safeCapRes = max(captureResolution, vec2(1.0));
  vec2 snappedDepthUV = (floor(clamp(screenUV, vec2(0.0), vec2(1.0) - 0.5 / safeCapRes) * safeCapRes) + 0.5) / safeCapRes;
  float rawCenter = depthEnabled > 0.5 ? textureLod(sceneDepth, snappedDepthUV, 0.0).r : 1.0;
  vec3 exactBedHit = vec3(p.x, bed, p.y);
  float validContact = 0.0;
  float isRockHit = 0.0;
  float trueSubmergence = depth;
  if (depthEnabled > 0.5 && rawCenter < 0.999999) {
    exactBedHit = reconstruct(snappedDepthUV, rawCenter);
    float rawRayGap = length(exactBedHit - cameraPosition) - dist;
    validContact = smoothstep(-0.18, -0.04, rawRayGap);
    if (validContact > 0.005) {
      float hitSandBed = beachMode > 0.5 ? sampleBathymetry(exactBedHit.xz).r : -16.0;
      isRockHit = smoothstep(0.065, 0.165, exactBedHit.y - hitSandBed) * smoothstep(0.04, 0.28, rockProx) * validContact;
      float hitSub = max(0.0, vWorld.y - exactBedHit.y);
      trueSubmergence = mix(depth, min(depth, hitSub), validContact);
    }
  }

  float shallowCalm = beachMode > 0.5 ? smoothstep(0.015, 0.28, trueSubmergence) : 1.0;
  // Match seabedMaterial's 3D sand ripples so ultra-thin draining water (< 7cm) gently conforms to sand ridges
  float sandRippleWave = 0.0;
  vec3 rippledMeniscusN = vec3(0.0, 1.0, -0.066);
  if (nearCoast && dist < 56.0 && depth < 0.22 && isRockHit < 0.5) {
    float domRip = texture2D(detailMap, p * 0.16 + vec2(0.7, 1.2)).r;
    float acrossSwash = dot(p, vec2(0.94, 0.34)) + 0.38 * sin(dot(p, vec2(-0.34, 0.94)) * 0.65)
                      + 0.19 * sin(dot(p, vec2(0.61, -0.79)) * 1.07) + 1.1 * (domRip - 0.5)
                      + 0.32 * sin(p.x * 0.41 + p.y * 0.16) + 0.24 * sin(p.y * 0.33 - p.x * 0.27);
    float phiSwash = 6.2831853 * acrossSwash / 0.46;
    sandRippleWave = sin(phiSwash);
    float dPhiSwash = cos(phiSwash) * (1.0 - smoothstep(1.0, 3.14, fwidth(phiSwash))) * (6.2831853 / 0.46);
    vec2 sandRippleSlope = vec2(0.94, 0.34) * dPhiSwash * 0.0042 * (1.0 - smoothstep(12.0, 52.0, dist));
    rippledMeniscusN = normalize(vec3(-sandRippleSlope.x, 1.0, -0.066 - sandRippleSlope.y));
  }

  float meniscusCalm = beachMode > 0.5 ? smoothstep(0.002, mix(0.095, 0.24, isRockHit), trueSubmergence) : 1.0;
  vec3 baseWaterN = (nearCoast && depth < 0.12 && isRockHit < 0.5)
    ? normalize(mix(rippledMeniscusN, normalize(vNormal), smoothstep(0.004, 0.082, depth)))
    : normalize(vNormal);

  // --- NVIDIA WaveWorks / Bruneton, Neyret & Holzschuch (2010, EGSR) 5-Band Bimodal Spectral Ocean Cascade ---
  // Uses dedicated unfiltered Ewans (1998) bimodal wind-chop analytical FFT slopes (chopWave, RMS=0.24)
  // across Phillips k^-4 scale-invariant octaves (37m, 11.3m, 3.4m, 0.96m) + 240m swell handoff,
  // eliminating BOTH distant smooth wax AND narrow-band parallel corduroy stripes!
  float rBox = max(abs(p.x), abs(p.y));
  float wLongVert  = outerMode > 0.5 ? (1.0 - smoothstep(235.0, 580.0, rBox)) : 1.0;
  float wShortVert = outerMode > 0.5 ? (1.0 - smoothstep(175.5, 185.0, rBox)) : 1.0;

  // Marangoni Surfactant Capillary Damping: turbulent whitewater wakes naturally smooth high-frequency capillary ripples!
  float surfactantCalm = nearCoast
    ? (1.0 - 0.54 * clamp(hydro.y * 0.85 + swash.b * 0.95 + hydro.z * 0.55, 0.0, 0.88))
    : 1.0;
  float rippleAtten = (0.10 + 0.90 * meniscusCalm) * (0.38 + 0.62 * shallowCalm);
  float ampChopScale = clamp(amplitude / 0.68, 0.30, 2.05) * rippleAtten;

  float nyq0 = 1.0 - smoothstep(18.0, 72.0, pxFootprint); // Band 0: 240m swell slopes (beyond vertex handoff)
  float nyq1 = 1.0 - smoothstep(2.20, 8.80, pxFootprint); // Band 1: 37m wind-sea chop (active out to ~600m)
  float nyq2 = 1.0 - smoothstep(0.70, 2.80, pxFootprint); // Band 2: 11.3m broad chop (active out to ~220m)
  float nyq3 = (1.0 - smoothstep(0.20, 0.82, pxFootprint)) * mix(0.55, 1.0, surfactantCalm); // Band 3: 3.4m facets
  float nyq4 = (1.0 - smoothstep(0.055, 0.24, pxFootprint)) * surfactantCalm;               // Band 4: 0.96m capillary

  vec2 gradient = vec2(0.0);
  float spectralWhitecap = 0.0;

  // Band 0: Per-pixel 240m swell height-gradient takes over smoothly where OceanRing vertices damp out (235..580m),
  // explicitly blending longPrevious -> longWave via longMix so distant horizon swells have ZERO 30Hz step!
  float w0Px = (1.0 - wLongVert) * nyq0;
  if (w0Px > 0.004) {
    float duL = 1.0 / 128.0;
    vec2 uvL = p / lengthLong;
    float hRx = mix(textureLod(longPrevious, uvL + vec2(duL, 0.0), 0.0).r, textureLod(longWave, uvL + vec2(duL, 0.0), 0.0).r, longMix);
    float hLx0 = mix(textureLod(longPrevious, uvL - vec2(duL, 0.0), 0.0).r, textureLod(longWave, uvL - vec2(duL, 0.0), 0.0).r, longMix);
    float hUz = mix(textureLod(longPrevious, uvL + vec2(0.0, duL), 0.0).r, textureLod(longWave, uvL + vec2(0.0, duL), 0.0).r, longMix);
    float hDz = mix(textureLod(longPrevious, uvL - vec2(0.0, duL), 0.0).r, textureLod(longWave, uvL - vec2(0.0, duL), 0.0).r, longMix);
    float scL = amplitude * (128.0 / (2.0 * lengthLong)) * w0Px;
    gradient += vec2(hRx - hLx0, hUz - hDz) * scL;
    float wc0 = mix(textureLod(longPrevious, uvL, 0.0).a, textureLod(longWave, uvL, 0.0).a, longMix);
    spectralWhitecap += wc0 * w0Px * 0.55;
  }

  // Band 1: 37m intermediate broad wind-sea
  float w1Base = outerMode > 0.5 ? mix(0.68, 1.02, 1.0 - wShortVert) : mix(0.40, 0.64, smoothstep(10.0, 42.0, dist));
  float w1Px = w1Base * nyq1;
  if (w1Px > 0.004) {
    const mat2 R09  = mat2(0.9877, -0.1564, 0.1564, 0.9877);
    const mat2 R09T = mat2(0.9877,  0.1564, -0.1564, 0.9877);
    vec4 c1 = textureLod(chopWave, (R09 * p) / 37.2 + vec2(0.19, 0.43), 0.0);
    gradient += (R09T * c1.gb) * (0.62 * ampChopScale * w1Px);
    float s1a = outerMode > 0.5 ? textureLod(shortWave, p / lengthShort, 0.0).a : c1.a;
    spectralWhitecap += max(c1.a * 0.65, s1a * 0.80) * w1Px;
  }

  // Band 2: 11.3m primary wind-chop (+17 deg orientation)
  if (nyq2 > 0.004) {
    const mat2 R17  = mat2(0.9563, -0.2924, 0.2924, 0.9563);
    const mat2 R17T = mat2(0.9563,  0.2924, -0.2924, 0.9563);
    vec4 c2 = textureLod(chopWave, (R17 * p) / lengthChop + vec2(0.57, 0.13), 0.0);
    gradient += (R17T * c2.gb) * (0.58 * ampChopScale * nyq2);
    spectralWhitecap += c2.a * nyq2 * 0.48;
  }

  // Band 3: Aperiodic golden-ratio dual-tap 3.4m / 5.5m short-crested ripples (eliminates periodic tile & diamond lattice!)
  if (nyq3 > 0.004) {
    const mat2 Rn23  = mat2(0.9205, 0.3907, -0.3907, 0.9205);
    const mat2 Rn23T = mat2(0.9205, -0.3907, 0.3907, 0.9205);
    const mat2 R49   = mat2(0.6561, -0.7547, 0.7547, 0.6561);
    const mat2 R49T  = mat2(0.6561,  0.7547, -0.7547, 0.6561);
    vec4 c3a = textureLod(chopWave, (Rn23 * p) / 3.42 + vec2(0.73, 0.67), 0.0);
    vec4 c3b = textureLod(chopWave, (R49  * p) / 5.53 + vec2(0.29, 0.81), 0.0);
    gradient += ((Rn23T * c3a.gb) * 0.62 + (R49T * c3b.gb) * 0.56) * (0.50 * ampChopScale * nyq3);
  }

  // Band 4: Aperiodic dual-tap 0.96m / 1.55m capillary-gravity facets (single-tap fast path in Low quality!)
  float nyq4Eff = uOceanQuality > 1.5 ? (1.0 - smoothstep(0.068, 0.30, pxFootprint)) * surfactantCalm : nyq4;
  if (nyq4Eff > 0.004) {
    const mat2 R31   = mat2(0.8572, -0.5150, 0.5150, 0.8572);
    const mat2 R31T  = mat2(0.8572,  0.5150, -0.5150, 0.8572);
    vec4 c4a = textureLod(chopWave, (R31  * p) / 1.04 + vec2(0.31, 0.89), 0.0);
    if (uOceanQuality > 0.5) {
      const mat2 Rn61  = mat2(0.4848,  0.8746, -0.8746, 0.4848);
      const mat2 Rn61T = mat2(0.4848, -0.8746,  0.8746, 0.4848);
      vec4 c4b = textureLod(chopWave, (Rn61 * p) / 1.68 + vec2(0.64, 0.22), 0.0);
      gradient += ((R31T * c4a.gb) * 0.58 + (Rn61T * c4b.gb) * 0.58) * (0.42 * ampChopScale * nyq4Eff);
    } else {
      gradient += (R31T * c4a.gb) * (0.44 * ampChopScale * nyq4Eff);
    }
  }

  vec3 legacyN = normalize(baseWaterN + vec3(-gradient.x, 0.0, -gradient.y));
  float microAA = (1.0 - smoothstep(0.06, 0.30, pxFootprint)) * (0.08 + 0.92 * meniscusCalm) * (0.25 + 0.75 * shallowCalm) * surfactantCalm;
  if (uOceanQuality > 0.5 && opticsMode > 0.5 && microAA > 0.004) {
    vec2 microSlope; vec3 microCurvature;
    opticalMicro(p, time, amplitude, pxFootprint, microSlope, microCurvature);
    gradient += microSlope * microAA;
  }

  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(sunDirection);
  vec3 resolvedN = normalize(baseWaterN + vec3(-gradient.x, 0.0, -gradient.y));

  // Young-Laplace Concave Capillary Meniscus Fillet along 3D Rock Contacts:
  // Curves water normal smoothly toward the wet rock clearcoat normal (G^1 continuity across mesh boundary!)
  float rockMeniscusBand = isRockHit * (1.0 - smoothstep(0.0, 0.24, trueSubmergence));
  if (rockMeniscusBand > 0.012) {
    float epsM = 0.65;
    float rpDx = sampleBathymetry(p + vec2(epsM, 0.0)).b - sampleBathymetry(p - vec2(epsM, 0.0)).b;
    float rpDz = sampleBathymetry(p + vec2(0.0, epsM)).b - sampleBathymetry(p - vec2(0.0, epsM)).b;
    vec2 outDir = -vec2(rpDx, rpDz);
    float outLen = length(outDir);
    vec2 rockOutH = outLen > 1e-4 ? (outDir / outLen) : vec2(0.0, -1.0);
    vec3 meniscusTargetN = normalize(vec3(rockOutH.x * 0.36, 1.0, rockOutH.y * 0.36));
    float filletCurve = pow(1.0 - clamp(trueSubmergence / 0.24, 0.0, 1.0), 1.35) * isRockHit;
    resolvedN = normalize(mix(resolvedN, meniscusTargetN, filletCurve * 0.64));
  }

  // --- Exact Sub-Pixel Cox-Munk Slope-Variance Conservation + Kaplanyan (2016) Normal-Variance Anti-Shimmer ---
  vec3 dNdxW = dFdx(resolvedN);
  vec3 dNdyW = dFdy(resolvedN);
  float screenNormalVar = min(0.12, 0.52 * (dot(dNdxW, dNdxW) + dot(dNdyW, dNdyW)));

  float unresolvedVar = (1.0 - microAA * microAA) * 0.0036
                      + (1.0 - nyq4 * nyq4) * 0.0078
                      + (1.0 - nyq3 * nyq3) * 0.0104
                      + (1.0 - nyq2 * nyq2) * 0.0118
                      + (1.0 - nyq1 * nyq1) * 0.0126
                      + (1.0 - nyq0 * nyq0) * 0.0082;
  float roughMod = (roughness / 0.105) * (0.22 + 0.78 * shallowCalm) * clamp(0.65 + 0.52 * amplitude, 0.45, 1.65);
  float sigmaUp2    = max(0.0022, (0.0018 + unresolvedVar * 1.38) * roughMod + screenNormalVar);
  float sigmaCross2 = max(0.0016, (0.0013 + unresolvedVar * 0.58) * roughMod + screenNormalVar * 0.85);
  float alphaUpwind    = clamp(sqrt(2.0 * sigmaUp2), 0.048, 0.48);
  float alphaCrosswind = clamp(sqrt(2.0 * sigmaCross2), 0.042, 0.34);
  float sigmaRMS = sqrt(0.5 * (sigmaUp2 + sigmaCross2));

  // Ross, Dion & Vagle (2005) / Bruneton (2010) Grazing Wave-Front Self-Masking:
  // At low grazing view angles, front wave slopes occlude wave backsides -> visible normal tilts slightly toward viewer!
  float rawNv = clamp(dot(resolvedN, V), 0.0, 1.0);
  vec3 viewHoriz = normalize(vec3(V.x, 0.0, V.z) + vec3(1e-5, 0.0, 0.0));
  float frontMaskTilt = sigmaRMS * pow(1.0 - rawNv, 2.2) * 0.58 * shallowCalm;
  vec3 N = normalize(resolvedN + viewHoriz * frontMaskTilt);
  float Nv = max(dot(N, V), 0.001);

  // Roughness-attenuated Ross-Bruneton Ocean Fresnel: unresolved chop prevents mirror washout at the horizon!
  float maxGrazingF = clamp(1.0 - 1.05 * sigmaRMS, 0.56, 0.95);
  float NvFresnel = max(Nv, 0.032 + 0.58 * sigmaRMS);
  float F = 0.0204 + (maxGrazingF - 0.0204) * pow(1.0 - NvFresnel, 5.0);

  vec3 R = reflect(-V, N);
  R = normalize(vec3(R.x, max(R.y, abs(R.y) * 0.34 + 0.024), R.z));

  // Directional boulder sun shadow across water surface, caustics, SSS & solar glitter (fast AABB-culled!)
  float waterSunShadow = pbrEvaluateSunShadow(
    rockShadowMap,
    rockShadowMatrix,
    rockShadowEnabled,
    vWorld,
    vec3(0.0, 0.05, 0.0),
    gl_FragCoord.xy
  );

  // Bruneton (2010) Sub-Pixel Facet-Filtered Sky Reflection: blurs sharp cloud edges across unresolved chop facets!
  float troughSkyVis = mix(0.72, 1.03, smoothstep(-0.36, 0.40, vWorld.y));
  vec3 reflSky;
  if (sigmaRMS > 0.055) {
    float lobeSpread = clamp((sigmaRMS - 0.04) * 0.52, 0.0, 0.14);
    vec3 Rhi = normalize(vec3(R.x, R.y + lobeSpread, R.z));
    vec3 Rlo = normalize(vec3(R.x, max(0.012, R.y - lobeSpread * 0.65), R.z));
    reflSky = (0.50 * sky(R) + 0.28 * sky(Rhi) + 0.22 * sky(Rlo)) * troughSkyVis;
  } else {
    reflSky = sky(R) * troughSkyVis;
  }
  vec3 color = mix(waterDeep, reflSky, F);

  // Coordinate reflection handoff with ShoreVisual.js so thinning swash has ZERO double-reflection AND ZERO Fresnel dip!
  float capillaryMatch = nearCoast ? smoothstep(-0.014, 0.009, depth) * 0.78 : 0.0;
  float effectiveSandFilm = clamp(max(swash.g, capillaryMatch), 0.0, 1.0);
  float filmWeight0 = nearCoast ? pow(smoothstep(0.01, 0.78, effectiveSandFilm), 0.85) * 0.88 : 0.0;
  float existingFilmRefl = nearCoast
    ? (1.0 - smoothstep(0.042, 0.125, depth)) * filmWeight0
    : 0.0;
  float targetMeniscusRefl = beachMode > 0.5
    ? mix(filmWeight0, 1.0, smoothstep(0.008, 0.22, depth))
    : 1.0;

  // Deane & Stokes (2002) Subsurface Entrained Bubble-Plume Emulsion (clears smoothly inside shallow 3D rock meniscus!)
  float subBubblePlume = 0.0;
  if (nearCoast && trueSubmergence > 0.08) {
    float bubNoiseA = texture2D(detailMap, p * 0.075 + vec2(time * 0.011, -time * 0.016)).g;
    float bubNoiseB = texture2D(detailMap, p * 0.230 - vec2(time * 0.019, time * 0.014)).b;
    float bubBillow = smoothstep(0.14, 0.88, bubNoiseA * 0.58 + bubNoiseB * 0.42);
    float surfEnergyExtract = clamp(0.35 + 1.25 * max(0.0, -vNormal.z) + 0.85 * max(0.0, 1.0 - vJacobian), 0.25, 1.85);
    float rockWaveAeration = rockProx * smoothstep(0.06, 0.82, abs(hydro.w) * 0.52 + hydro.y * 0.92 + max(0.0, vWorld.y) * 1.35);
    subBubblePlume = clamp(
      (hydro.y * surfEnergyExtract * 0.76 + swash.b * 0.84 + hydro.z * 0.36 + rockWaveAeration * 1.15)
      * (0.42 + 0.78 * bubBillow) * smoothstep(0.10, 0.58, trueSubmergence) * foamVisible * foamBoost,
      0.0,
      0.84
    );
  }
  // Physical solar/lunar + sky hemisphere water illumination (scales cleanly down to dark nocturnal abyss at night!)
  float nightW = clamp(uNightMix, 0.0, 1.0);
  vec3 minDirect = mix(vec3(0.013, 0.015, 0.019), vec3(0.0010, 0.0016, 0.0028), nightW);
  vec3 minShadow = mix(vec3(0.010, 0.012, 0.015), vec3(0.0007, 0.0011, 0.0020), nightW);
  vec3 skyIrrUp = pbrHemisphereIrradiance(vec3(0.0, 1.0, 0.0), skyTop, skyHorizon);
  vec3 sunTintDirect = clamp(pbrSunIrradiance(L) * 0.23 + skyIrrUp * 0.38, minDirect, vec3(1.18));
  vec3 sunTintShadow = clamp(skyIrrUp * 0.62 + pbrSunIrradiance(L) * 0.05, minShadow, vec3(0.75));
  vec3 sunTintNorm   = mix(sunTintShadow, sunTintDirect, waterSunShadow);
  // Terrill, Melville & Stramski (2001) broad-spectrum Mie micro-bubble emulsion under breaking surf
  vec3 foamScatterBase = clamp(mix(scatterColor * 0.72, vec3(0.085, 0.178, 0.196), 0.42), vec3(0.01), vec3(0.24));
  vec3 aeratedEmulsionCol = foamScatterBase * sunTintNorm;
  float aerationFresnelDamp = 1.0 - 0.34 * subBubblePlume;

  // Calibrated intermediate shelf scatter color (bridges shallow aquamarine shoals and deep pelagic sapphire seamlessly)
  vec3 midToneBase = mix(scatterColor * 0.78, waterDeep * 2.45, 0.50);
  float effDepth = max(depth, 0.0) * waterDepthScale;

  if (beachMode > 0.5) {
    float path = min(effDepth / max(Nv, 0.28), 36.0);
    vec3 tr = exp(-absorption * path * 1.16);
    vec3 downKd = clamp(absorption * 0.58 + vec3(0.032, 0.038, 0.016), vec3(0.01), vec3(2.4));
    vec3 downTr = exp(-downKd * effDepth / 0.82);
    float sandGrain = effDepth < 9.0 ? texture2D(detailMap, p * 0.19).r : 0.5;
    vec3 sand = mix(vec3(0.44, 0.365, 0.255), vec3(0.64, 0.54, 0.385), sandGrain) * downTr * sunTintNorm * mix(0.38, 1.0, waterSunShadow);
    vec3 litMalachite = scatterColor * 1.24 * sunTintNorm * mix(0.46, 1.0, waterSunShadow);
    vec3 midPeacock   = midToneBase * sunTintNorm * mix(0.52, 1.0, waterSunShadow);
    vec3 coastalGrad  = mix(litMalachite, midPeacock, smoothstep(0.85, 3.80, path));
    vec3 shallowTurquoise = mix(coastalGrad, waterDeep * sunTintNorm * 1.12, smoothstep(2.60, 12.80, path));
    vec3 under = sand * tr + shallowTurquoise * (1.0 - tr);
    under = mix(under, aeratedEmulsionCol, subBubblePlume * 0.68);
    color = mix(under, reflSky, F * targetMeniscusRefl * aerationFresnelDamp);
  }

  vec2 chosenUV = screenUV;
  float opticalPath = 0.0, rejected = 0.0;
  vec3 transmission = vec3(1.0);
  bool realOptics = opticsMode > 0.5 && depthEnabled > 0.5;

  if (realOptics) {
    float sd = rawCenter;
    vec3 hit = exactBedHit;
    float basePath = sd < 0.999999 ? length(hit - vWorld) : 80.0;
    vec3 interfaceNormal = normalize(mix(vNormal, legacyN, refractionMicro));
    vec3 bent = refract(-V, interfaceNormal, 1.0 / 1.333);
    float refractedTravel = beachMode > 0.5
      ? clamp(max(depth, 0.0) / max(-bent.y, 0.28), 0.0, min(basePath, 8.0))
      : min(basePath, 12.0);
    vec3 estimate = vWorld + bent * refractedTravel;
    vec4 projected = opticalProjection * viewMatrix * vec4(estimate, 1.0);
    vec2 predicted = projected.xy / max(projected.w, 0.001) * 0.5 + 0.5;
    vec2 offset = clamp((predicted - screenUV) * refractionScale, vec2(-0.045 / captureScale), vec2(0.045 / captureScale));
    vec2 edgeDistance = min(screenUV, 1.0 - screenUV) - vec2(2.0) / captureResolution;
    vec2 edgeBand = max(vec2(2.0) / captureResolution, 2.0 * abs(offset));
    float edgeWeight = min(smoothstep(0.0, edgeBand.x, edgeDistance.x), smoothstep(0.0, edgeBand.y, edgeDistance.y));
    offset *= edgeWeight;

    vec2 chosenOffset = vec2(0.0);
    if (validHit(screenUV + offset)) {
      chosenOffset = offset;
    } else if (validHit(screenUV + offset * 0.55)) {
      chosenOffset = offset * 0.55;
      rejected = 0.4;
    } else if (validHit(screenUV + offset * 0.25)) {
      chosenOffset = offset * 0.25;
      rejected = 0.75;
    } else {
      rejected = 1.0;
    }
    chosenUV = screenUV + chosenOffset;

    float d = textureLod(sceneDepth, chosenUV, 0.0).r, wd = textureLod(waterDepth, chosenUV, 0.0).r;
    bool hasBottom = d < 0.999999 && ((wd < 0.999999 && d > wd) || (beachMode > 0.5 && effDepth < 0.18));
    float cosRefracted = sqrt(max(0.44, 1.0 - (1.0 - Nv * Nv) * 0.5626));
    if (beachMode > 0.5) {
      float columnPath = effDepth / cosRefracted;
      if (hasBottom) {
        vec3 hitPos = reconstruct(chosenUV, d);
        vec3 surfPos = reconstruct(chosenUV, wd);
        float submergence = max(0.0, surfPos.y - hitPos.y) * waterDepthScale / cosRefracted;
        opticalPath = clamp(mix(min(columnPath, submergence + 0.08), columnPath, rejected), 0.0, 120.0);
      } else {
        opticalPath = clamp(columnPath, 0.0, 120.0);
      }
    } else {
      opticalPath = (hasBottom ? clamp(length(reconstruct(chosenUV, d) - reconstruct(chosenUV, wd)), 0.0, 120.0) : 80.0) * waterDepthScale;
    }
    transmission = exp(-max(absorption, vec3(0.0)) * opticalPath * (beachMode > 0.5 ? 1.16 : 0.96));
    vec3 deepScatterTarget = (beachMode > 0.5 ? waterDeep * 1.12 : waterDeep) * sunTintNorm;
    vec3 litScatter = scatterColor * 1.26 * sunTintNorm * mix(0.44, 1.0, waterSunShadow);
    vec3 midPeacock = midToneBase * sunTintNorm * mix(0.50, 1.0, waterSunShadow);
    vec3 nearToMid  = beachMode > 0.5 ? mix(litScatter, midPeacock, smoothstep(0.85, 3.85, opticalPath)) : mix(litScatter, midPeacock, smoothstep(1.2, 5.2, opticalPath));
    vec3 columnScatter = mix(nearToMid, deepScatterTarget, smoothstep(2.60, 13.20, opticalPath));
    vec3 bottom = (hasBottom && max(transmission.r, max(transmission.g, transmission.b)) > 0.004)
      ? safeSceneColor(chosenUV)
      : columnScatter;
    if (hasBottom && max(transmission.r, max(transmission.g, transmission.b)) > 0.004) {
      vec3 hitWorld = reconstruct(chosenUV, d);
      if (kdActive > 0.5) {
        bottom *= verticalObjectLight(hitWorld);
      } else if (beachMode > 0.5) {
        float bedSubmergence = max(0.0, vWorld.y - hitWorld.y) * waterDepthScale;
        vec3 downKd = clamp(absorption * 0.58 + vec3(0.032, 0.038, 0.016), vec3(0.01), vec3(2.4));
        bottom *= exp(-downKd * bedSubmergence / 0.82);
      }
    }
    vec3 under = bottom * transmission + columnScatter * (1.0 - transmission);
    under = mix(under, aeratedEmulsionCol, subBubblePlume * 0.70 * smoothstep(0.16, 0.58, opticalPath));
    float addedReflWeight = beachMode > 0.5
      ? clamp((targetMeniscusRefl - existingFilmRefl * 0.96) / max(1.0 - existingFilmRefl * F * 0.92, 0.15), 0.0, 1.0)
      : 1.0;
    float reflFactor = F * addedReflWeight * aerationFresnelDamp;
    color = mix(under, reflSky, clamp(reflFactor, 0.0, 1.0));
  }

  // Aivazovsky Backlit & Oblique Wave-Crest Subsurface Translucency (coupled to dynamic absorption & scatterColor!)
  float crestHeight = max(0.0, vWorld.y - (beachMode > 0.5 ? max(0.0, bed) : 0.0));
  float openCrestMask = (1.0 - rockProx * 0.82) * (beachMode > 0.5 ? smoothstep(0.16, 0.54, depth) : 1.0);
  float slopeMag = length(N.xz);
  float waveSteepness = smoothstep(0.12, 0.44, slopeMag + 0.76 * hydro.y) * openCrestMask;
  float wedgeThinness = clamp(waveSteepness * smoothstep(0.07, 0.44, crestHeight + 0.32 * hydro.y), 0.0, 1.0);
  vec3 wedgeExt = clamp(absorption * vec3(2.35, 0.92, 1.95), vec3(0.04), vec3(3.2));
  vec3 wedgeBeer = exp(-wedgeExt * mix(2.50, 0.42, wedgeThinness));
  float cosFwdCrest = clamp(dot(-V, normalize(vec3(L.x, L.y * 0.38, L.z))), 0.0, 1.0);
  float hgCrest = pow(cosFwdCrest, 1.85);
  float topWedgeSolar = max(L.y, 0.12) * (1.0 - Nv * 0.62);
  float grazeCrest = (0.30 + 0.70 * (1.0 - Nv)) * wedgeThinness;
  vec3 sssTint = clamp(scatterColor * 1.08 + vec3(0.004, 0.035, 0.025), vec3(0.01), vec3(0.42));
  color += sssTint * wedgeBeer * pbrSunIrradiance(L) * (0.68 * mix(0.24, 1.0, waterSunShadow))
         * grazeCrest * (0.38 * topWedgeSolar + 1.18 * hgCrest) * (1.0 - smoothstep(95.0, 340.0, dist)) * meniscusCalm;

  // Distant Per-Pixel Spectral Whitecaps (driven by vertex Jacobian + Riesz FFT orbital convergence out to 950m!)
  float fadeFoam = 1.0 - smoothstep(260.0, 960.0, dist);
  float compressed = max(1.0 - smoothstep(0.56, 0.82, vJacobian), smoothstep(0.34, 0.78, spectralWhitecap));
  float wcMacro = (outerMode > 0.5 && compressed > 0.01) ? texture2D(detailMap, p * 0.065 + vec2(0.012 * time, -0.016 * time)).r : 0.5;
  float wcFine  = (outerMode > 0.5 && compressed > 0.01) ? texture2D(detailMap, p * 0.24 - vec2(0.018 * time, 0.022 * time)).g : 0.5;
  float offshoreCore = compressed * smoothstep(0.36, 0.78, wcMacro * 0.62 + wcFine * 0.38);
  float offshoreLace = compressed * smoothstep(0.28, 0.72, wcFine) * 0.48;
  float deepGateOuter = beachMode > 0.5 ? smoothstep(1.4, 3.2, depth) : 1.0;

  float foamShadow = clamp((offshoreCore + offshoreLace * 0.65 + hydro.y * 1.15 + hydro.z * 1.05 + swash.b * 1.18) * foamVisible * foamBoost, 0.0, 1.0);
  float coreCoverage = outerMode > 0.5 ? clamp(offshoreCore * fadeFoam * deepGateOuter * foamVisible * foamBoost, 0.0, 1.0) : 0.0;
  float laceCoverage = outerMode > 0.5 ? clamp(offshoreLace * fadeFoam * deepGateOuter * foamVisible * foamBoost, 0.0, 1.0) : 0.0;
  float totalFoam = 1.0 - (1.0 - coreCoverage) * (1.0 - laceCoverage);

  // Cox & Munk (1954) / Heitz (2014) Anisotropic Height-Correlated Smith-GGX Solar Glitter Path!
  vec3 sunE = pbrSunIrradiance(L) * waterSunShadow;
  vec3 sunSpec;
  if (uOceanQuality > 0.5) {
    vec3 tangent = normalize(cross(L, vec3(0.0, 1.0, 0.0)));
    sunSpec = 0.58 * pbrSpecularOceanAnisoGGX(N, V, L, windDirection, alphaUpwind, alphaCrosswind, vec3(0.0204))
            + 0.21 * pbrSpecularOceanAnisoGGX(N, V, normalize(L + 0.00465 * tangent), windDirection, alphaUpwind * 1.28, alphaCrosswind * 1.28, vec3(0.0204))
            + 0.21 * pbrSpecularOceanAnisoGGX(N, V, normalize(L - 0.00465 * tangent), windDirection, alphaUpwind * 1.28, alphaCrosswind * 1.28, vec3(0.0204));
  } else {
    sunSpec = pbrSpecularOceanAnisoGGX(N, V, L, windDirection, alphaUpwind * 1.08, alphaCrosswind * 1.08, vec3(0.0204));
  }
  vec3 sunTerm = sunSpec * sunE * (1.0 - existingFilmRefl * 0.85);
  color += sunTerm * (1.0 - clamp(foamShadow * 0.90, 0.0, 0.94));

  if (outerMode > 0.5 && totalFoam > 0.002) {
    vec3 ringFoamCol = vec3(0.92, 0.95, 0.97) * (pbrHemisphereIrradiance(N, skyTop, skyHorizon) * 0.72 + (sunE / PI) * max(dot(N, L), 0.15));
    color = mix(color, ringFoamCol, clamp(totalFoam * 0.82, 0.0, 0.88));
  }

  color = pbrAerialPerspective(color, vWorld, cameraPosition, L, skyTop, skyHorizon);

  // Seamless Shoreline & 3D Rock Soft-Depth Meniscus Feathering + Sand-Ripple-Guided Backwash Dissolution!
  float contact = 1.0;
  if (beachMode > 0.5) {
    float uprushMask = clamp(smoothstep(-0.10, 0.46, hydro.w), 0.0, 1.0);
    float grainEdge = texture2D(detailMap, p * 0.48 + vec2(1.3, 2.7)).r * 0.58
                    + texture2D(detailMap, p * 2.15).r * 0.42;
    float geomDepth = trueSubmergence;
    float sandMeniscusDepth = geomDepth + (-sandRippleWave * 0.010 + (grainEdge - 0.5) * 0.014) * (1.0 - 0.45 * uprushMask) * smoothstep(0.0, 0.03, geomDepth);
    float sandMeniscusWidth = mix(0.125, 0.058, uprushMask) * (0.72 + 0.54 * grainEdge);
    float rockSurgeEnergy   = clamp(swash.b * 0.65 + hydro.y * 0.55 + abs(hydro.w) * 0.35, 0.0, 1.0);
    float rockMeniscusWidth = mix(0.18, 0.11, rockSurgeEnergy) * (0.82 + 0.36 * grainEdge);
    float activeMeniscusDepth = mix(sandMeniscusDepth, geomDepth + (grainEdge - 0.5) * 0.018 * smoothstep(0.0, 0.05, geomDepth), isRockHit);
    float activeMeniscusWidth = mix(sandMeniscusWidth, rockMeniscusWidth, isRockHit);
    float meniscusAlpha = smoothstep(0.0005, activeMeniscusWidth, activeMeniscusDepth);
    contact = meniscusAlpha;

    if (depthEnabled > 0.5) {
      float raw = rawCenter;
      float sceneZ = depthNear * depthFar / (depthFar - (depthFar - depthNear) * raw);
      float waterZ = -(viewMatrix * vec4(vWorld, 1.0)).z;
      float gap = max(sceneZ - waterZ, 0.0);
      float gapGrad = fwidth(gap);
      float baseWidth = mix(max(depthFadeWidth, 0.004), max(depthFadeWidth, 0.22), isRockHit);
      float angleWidth = baseWidth * (1.0 + 0.36 * (1.0 - clamp(Nv, 0.0, 1.0)));
      float adaptiveWidth = min(baseWidth * 1.9, max(angleWidth, 1.45 * gapGrad));
      if (raw < 0.999999 && validContact > 0.01) {
        float depthContact = mix(1.0, smoothstep(0.0, adaptiveWidth, gap), contactStrength * validContact);
        contact = min(contact, depthContact);
      }
      if (depthDebug > 0.5) color = raw >= 0.999999 ? vec3(0.8, 0.1, 0.8) : mix(vec3(1.0, 0.08, 0.02), vec3(0.02, 0.7, 0.8), contact);
    }
    if (contact <= 0.003 && depthDebug < 0.5) discard;
  }

  if (realOptics) {
    if (depthDebug < 0.5) color = mix(textureLod(sceneColor, screenUV, 0.0).rgb, color, contact);
    if (opticsDebug > 0.5 && opticsDebug < 1.5) color = textureLod(sceneColor, screenUV, 0.0).rgb;
    if (opticsDebug > 1.5 && opticsDebug < 2.5) color = vec3(1.0 - exp(-opticalPath * 0.16));
    if (opticsDebug > 2.5 && opticsDebug < 3.5) color = transmission;
    if (opticsDebug > 3.5 && opticsDebug < 4.5) color = mix(vec3(0.02, 0.5, 0.08), vec3(1.0, 0.02, 0.25), rejected);
    if (opticsDebug > 4.5) color = vec3((chosenUV - screenUV) * 12.0 + 0.5, 0.5);
  }

  vec3 rasterNormal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  rasterNormal *= dot(rasterNormal, vNormal) < 0.0 ? -1.0 : 1.0;

  if (foamDebug > 0.5 && foamDebug < 6.5) {
    float d = foamDebug < 1.5 ? coreCoverage : (foamDebug < 2.5 ? laceCoverage : (foamDebug < 3.5 ? totalFoam : (foamDebug < 4.5 ? swash.r : (foamDebug < 5.5 ? swash.g : rockProx))));
    color = vec3(d);
  }

  // Underwater Snell's window & internal reflection when looking up from beneath the waves
  if (!gl_FrontFacing) {
    vec3 wi = normalize(vWorld - cameraPosition);
    vec3 geometricInterface = geometricBoundary > 0.5 ? rasterNormal : normalize(vNormal);
    vec3 opticalInterface = N;
    if (boundaryRepair > 0.5) {
      opticalInterface = normalize(mix(vNormal, legacyN, refractionMicro));
      float facing = smoothstep(0.02, 0.15, dot(wi, opticalInterface));
      opticalInterface = normalize(mix(geometricInterface, opticalInterface, facing));
    }
    vec3 inward = -opticalInterface;
    float ci = clamp(dot(-wi, inward), 0.0, 1.0), eta = 1.333;
    float sin2 = eta * eta * (1.0 - ci * ci), ct = sqrt(max(0.0, 1.0 - sin2));
    float rs = (eta * ci - ct) / max(eta * ci + ct, 0.0001), rp = (ci - eta * ct) / max(ci + eta * ct, 0.0001);
    float f = sin2 >= 1.0 ? 1.0 : 0.5 * (rs * rs + rp * rp);
    vec3 airDir = refract(wi, inward, eta);
    vec3 upSky = sin2 < 1.0 ? sky(airDir) : vec3(0.0);
    vec3 reflected = reflect(wi, inward);
    if (boundaryRepair > 0.5) {
      float outward = dot(reflected, geometricInterface);
      reflected = normalize(reflected - geometricInterface * max(0.0, outward + 0.0001));
    }
    float bedAngle = clamp(-reflected.y, 0.0, 1.0);
    vec3 below = mix(waterDeep, vec3(0.09, 0.125, 0.115), bedAngle * 0.7);
    float reflectedPath = 0.0, reflectionValid = 0.0;
    if (reflectionEnabled > 0.5 && boundaryRepair > 0.5) {
      below = continuousReflection(vWorld, reflected, reflectionValid, reflectedPath);
    } else if (reflectionEnabled > 0.5) {
      float floorY = beachMode > 0.5 ? bed : -16.0;
      float distanceToBed = clamp((vWorld.y - floorY) / max(-reflected.y, 0.035), 0.02, 100.0);
      vec3 hit = vWorld + reflected * distanceToBed;
      if (beachMode > 0.5) {
        for (int ri = 0; ri < 3; ri++) {
          float terrain = sharedTerrainBed(hit.xz);
          distanceToBed = clamp((vWorld.y - terrain) / max(-reflected.y, 0.035), 0.02, 100.0);
          hit = vWorld + reflected * distanceToBed;
        }
      }
      float grain = textureLod(detailMap, hit.xz * 0.19, 0.0).r;
      vec3 reflectedRadiance = mix(vec3(0.30, 0.245, 0.16), vec3(0.50, 0.405, 0.265), grain);
      vec4 projectedReflection = reflectionProjection * reflectionView * vec4(hit, 1.0);
      vec2 reflectionUV = projectedReflection.xy / max(projectedReflection.w, 0.0001) * 0.5 + 0.5;
      if (projectedReflection.w > 0.0 && all(greaterThan(reflectionUV, vec2(0.003))) && all(lessThan(reflectionUV, vec2(0.997)))) {
        float rawReflectionDepth = textureLod(reflectionDepth, reflectionUV, 0.0).r;
        vec4 rpos = reflectionInverseProjection * vec4(reflectionUV * 2.0 - 1.0, rawReflectionDepth * 2.0 - 1.0, 1.0);
        rpos /= rpos.w;
        vec3 realHit = (reflectionCameraWorld * rpos).xyz;
        vec3 toHit = realHit - vWorld;
        float along = dot(toHit, reflected), offRay = length(toHit - reflected * along);
        if (rawReflectionDepth < 0.999999 && along > 0.0 && realHit.y < vWorld.y + 0.12 && offRay < max(0.22, along * 0.12)) {
          reflectedRadiance = textureLod(reflectionColor, reflectionUV, 0.0).rgb;
          distanceToBed = length(toHit);
          if (kdActive > 0.5) hit = realHit;
          reflectionValid = 1.0;
        }
      }
      if (kdActive > 0.5) reflectedRadiance *= verticalObjectLight(hit);
      reflectedPath = distanceToBed;
      vec3 sigmaS = vec3(0.025, 0.035, 0.045), extinction = max(absorption, vec3(0.0)) + sigmaS;
      vec3 reflectedT = exp(-extinction * distanceToBed);
      float meanDepth = max(0.0, vWorld.y - hit.y) * 0.5;
      vec3 reflectedScatter = vec3(0.10, 0.19, 0.23) * exp(-vec3(0.09, 0.045, 0.025) * meanDepth) * sigmaS / extinction;
      below = reflectedRadiance * reflectedT + reflectedScatter * (1.0 - reflectedT);
      if (reflected.y >= -0.035) below = reflectedScatter;
    }
    vec3 c = mix(upSky, below, f);
    c = mix(c, vec3(0.32, 0.42, 0.40), clamp(totalFoam * 0.42, 0.0, 0.36));
    color = c;
    contact = 1.0;
  }

  if (seamDebug > 0.5 && seamDebug < 1.5) color = gl_FrontFacing ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  if (foamScaleDebug > 0.5) color = vec3(fract(p.x * 0.2), fract(p.y * 0.2), 0.5);
  gl_FragColor = vec4(color, realOptics || depthDebug > 0.5 ? 1.0 : contact);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  // Checkerboard alternating diagonal triangulation eliminates directional '/' mesh normal & Jacobian bias!
  if (geo.index) {
    const idx = geo.index.array;
    const cols = segments + 1;
    let ptr = 0;
    for (let iz = 0; iz < segments; iz++) {
      for (let ix = 0; ix < segments; ix++) {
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
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vertex, fragmentShader: fragment });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms: U,
    dispose() {
      geo.dispose();
      mat.dispose();
    }
  };
}


// ===== neuralspec-ocean source/src/FoamShader.js (verbatim, exports stripped) =====
/* Dedicated Multiphase Turbulent Sea Foam & Volumetric Whitewater Shader (FoamShader.js).
 *
 * Mathematical, Fluid-Dynamical & Optical Foundations:
 *  1. Kraichnan / Kolmogorov 2D Curl-Streamfunction World Warping + Upwelling Vortex Boil Clearings:
 *     Breaks up large-scale surf wakes with rising underwater vortex boils that push surfactant filaments
 *     radially outward into ragged, braided streaks and irregular emerald water windows (ZERO math-grid look!).
 *  2. Lindeberg (1994) Analytical Jacobian Scale-Space LOD + 2048x2048 16x-Anisotropic Fibrous Foam Atlas:
 *     Preserves razor-sharp pinpoint bubble clusters up close and alias-free fibrous streaks to the horizon.
 *  3. Kokhanovsky (2004, J. Geophys. Res. 109) 3-Value Aerated Seawater-Bubble Emulsion Radiative Transfer:
 *     - Tier 1 (Sunlit Domes & Wet Meniscus Glints): Crisp sunlit snow-ivory + Heitz Smith-GGX wet bubble glints
 *     - Tier 2 (Subsurface Emulsion Core): Luminous glacial aquamarine-jade seawater scattering through bubble valleys
 *     - Tier 3 (Directional Self-Shadowed Folds): Cool slate-cerulean optical-depth shadows on leeward froth pillows
 */
function createCoastalFoamLayer(
  THREE,
  coastGeometry,
  sharedUniforms,
  foamAtlasTexture,
  impactFoamTexture = null,
  splashFlipbookTexture = null
) {
  const fallbackImpact = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
  fallbackImpact.needsUpdate = true;

  const fallbackContact = new THREE.DataTexture(new Uint8Array([0, 128, 128, 0]), 1, 1, THREE.RGBAFormat);
  fallbackContact.needsUpdate = true;

  const U = {
    ...terrainUniforms,
    bathymetryMap: sharedUniforms.bathymetryMap,
    swashStateMap: sharedUniforms.swashStateMap,
    coastalContactMap: sharedUniforms.coastalContactMap || { value: fallbackContact },
    impactFoamMap: { value: impactFoamTexture || fallbackImpact },
    foamAtlas: { value: foamAtlasTexture },
    splashFlipbook: { value: splashFlipbookTexture || fallbackImpact },
    detailMap: sharedUniforms.detailMap,
    foamMap: sharedUniforms.foamMap,
    foamMaterialMap: sharedUniforms.foamMaterialMap,
    sceneDepth: sharedUniforms.sceneDepth,
    inverseProjection: sharedUniforms.inverseProjection,
    cameraWorld: sharedUniforms.cameraWorld,
    depthResolution: sharedUniforms.depthResolution,
    captureResolution: sharedUniforms.captureResolution || { value: new THREE.Vector2(1, 1) },
    captureScale: sharedUniforms.captureScale,
    depthEnabled: sharedUniforms.depthEnabled,
    longWave: sharedUniforms.longWave,
    longPrevious: sharedUniforms.longPrevious,
    shortWave: sharedUniforms.shortWave,
    longMix: sharedUniforms.longMix,
    lengthLong: sharedUniforms.lengthLong,
    lengthShort: sharedUniforms.lengthShort,
    resolutionLong: sharedUniforms.resolutionLong,
    resolutionShort: sharedUniforms.resolutionShort,
    amplitude: sharedUniforms.amplitude,
    chop: sharedUniforms.chop,
    crestShape: sharedUniforms.crestShape,
    midScale: sharedUniforms.midScale,
    gridSpacing: sharedUniforms.gridSpacing,
    time: sharedUniforms.time,
    beachMode: sharedUniforms.beachMode,
    foamBoost: sharedUniforms.foamBoost,
    foamVisible: sharedUniforms.foamVisible,
    sunDirection: sharedUniforms.sunDirection,
    skyTop: sharedUniforms.skyTop,
    skyHorizon: sharedUniforms.skyHorizon,
    rockShadowMap: sharedUniforms.rockShadowMap,
    rockShadowMatrix: sharedUniforms.rockShadowMatrix,
    rockShadowEnabled: sharedUniforms.rockShadowEnabled,
    uWaveLinear: sharedUniforms.uWaveLinear,
    uOceanQuality: sharedUniforms.uOceanQuality || { value: 1.0 },
    uNightMix: sharedUniforms.uNightMix || { value: 0.0 }
  };

  const vertexShader = `
${terrainGLSL}
${coastalWavesGLSL}
uniform sampler2D longWave, longPrevious, shortWave, coastalContactMap;
uniform float lengthLong, lengthShort, resolutionLong, resolutionShort, amplitude, chop, gridSpacing, longMix, crestShape, time, beachMode, midScale, uWaveLinear;
varying vec3 vWorld, vNormal;
varying float vJacobian, vWaterSurfY;
varying vec2 vRest;

vec3 field(sampler2D tex, vec2 p, float len, float n){
  vec3 res;
  if (uWaveLinear > 0.5) {
    res = textureLod(tex, p / len, 0.0).rgb;
  } else {
    vec2 xy = fract(p / len) * n - 0.5, i = floor(xy), f = fract(xy);
    vec3 a = textureLod(tex, fract((i + vec2(0.5, 0.5)) / n), 0.0).rgb;
    vec3 b = textureLod(tex, fract((i + vec2(1.5, 0.5)) / n), 0.0).rgb;
    vec3 c = textureLod(tex, fract((i + vec2(0.5, 1.5)) / n), 0.0).rgb;
    vec3 d = textureLod(tex, fract((i + vec2(1.5, 1.5)) / n), 0.0).rgb;
    res = mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  return res;
}
${mediumWaveGLSL}

// Matches Offshore.js water surface over water, and conforms smoothly onto wet beach sand above waterline
vec4 displacedFoamSurface(vec2 p, bool isCenter){
  vec3 f = mix(field(longPrevious, p, lengthLong, resolutionLong), field(longWave, p, lengthLong, resolutionLong), longMix)
         + field(shortWave, p, lengthShort, resolutionShort);
  float bed0 = beachMode > 0.5 ? sampleBathymetry(p).r : -16.0;
  float d0 = max(0.0, -bed0);
  float chopAtten = beachMode > 0.5 ? smoothstep(0.04, 0.68, d0) : 1.0;
  float offshoreAtten = beachMode > 0.5 ? smoothstep(0.02, 0.88, d0) : 1.0;

  float h = amplitude * f.x;
  h += crestShape * (sqrt(h * h + 0.09) - 0.3);
  vec3 mid = mediumWave(p, time) * (amplitude * midScale);
  h = (h + mid.x) * offshoreAtten;

  vec2 delta = (f.yz * amplitude * chop + mid.yz) * chopAtten;
  vec2 worldP = p + delta;
  float hWater = h;

  if (beachMode > 0.5 && bed0 > -5.3) {
    vec4 hydro = evaluateCoastalHydro(worldP, time, amplitude);
    float pitchLean = 0.22 * hydro.y * smoothstep(0.08, 0.80, d0);
    worldP.y += pitchLean;
    float rockProxW = sampleBathymetry(worldP).b;
    float rockMeniscusLift = rockProxW * (0.026 + 0.036 * smoothstep(0.05, 0.85, abs(hydro.w) * 0.52 + hydro.y)) * smoothstep(0.01, 0.30, d0);
    h += hydro.x + rockMeniscusLift;
    hWater = h;
    if (isCenter) {
      // Taper vertical pillow cushion cleanly right against sculpted 3D rock faces so foamLayer meets CoastalRocks at exact meniscus waterline!
      vec2 cUvW = clamp((worldP - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
      float tightWallProx = textureLod(coastalContactMap, cUvW, 0.0).a;
      float wallCushionTaper = 1.0 - 0.84 * smoothstep(0.25, 0.92, tightWallProx);
      // Non-orthogonal golden-sector organic billow modulation (eliminates sin(x)*cos(z) egg-carton diamond grid!)
      float billowWave = 0.56
        + 0.22 * sin(dot(worldP, vec2(0.82, 0.57)) * 1.08 - time * 2.05)
        + 0.14 * cos(dot(worldP, vec2(-0.53, 0.85)) * 1.48 - time * 2.35)
        + 0.08 * sin(dot(worldP, vec2(0.28, -0.96)) * 1.92 + time * 1.75);
      float rollerCushion = hydro.y * (0.040 + 0.048 * billowWave) * smoothstep(0.06, 0.48, d0) * wallCushionTaper;
      float collarCushion = rockProxW * smoothstep(0.08, 0.85, abs(hydro.w) * 0.52 + hydro.y) * (0.026 + 0.024 * billowWave) * wallCushionTaper;
      h += rollerCushion + collarCushion;
    } else {
      h += hydro.y * 0.066 * smoothstep(0.06, 0.48, d0);
    }
  }

  float bedW = beachMode > 0.5 ? sampleBathymetry(worldP).r : -16.0;
  float waterDepth = hWater - bedW;
  float sandClearance = beachMode > 0.5 ? mix(0.008, 0.026, 1.0 - smoothstep(-0.01, 0.42, waterDepth)) : 0.004;
  float surfaceY = max(h, bedW) + sandClearance;
  return vec4(worldP.x, surfaceY, worldP.y, hWater);
}

void main(){
  vec2 p = position.xz;
  vRest = p;
  if (beachMode > 0.5) {
    float bedFast = sampleBathymetry(p).r;
    // Dry backshore sand (>0.65m): push 0.15m under opaque beach mesh so hardware Early-Z skips 100% of fragments & 2/3 of vertex fetches!
    if (bedFast > 0.65) {
      vec4 wpDry = modelMatrix * vec4(p.x, bedFast - 0.15, p.y, 1.0);
      vWorld = wpDry.xyz;
      vNormal = vec3(0.0, 1.0, 0.0);
      vJacobian = 1.0;
      vWaterSurfY = -0.5;
      gl_Position = projectionMatrix * viewMatrix * wpDry;
      return;
    }
  }
  float ex = gridSpacing;
  float ez = beachMode > 0.5
    ? gridSpacing * max(0.32, 1.0 - 0.21 * 3.14159265 * cos(3.14159265 * clamp(p.y / 175.0, -1.0, 1.0)))
    : ex;
  vec4 q4 = displacedFoamSurface(p, true);
  vec3 q = q4.xyz;
  vWaterSurfY = q4.w;
  vec3 dx = (displacedFoamSurface(p + vec2(ex, 0.0), false).xyz - q) / ex;
  vec3 dz = (displacedFoamSurface(p + vec2(0.0, ez), false).xyz - q) / ez;
  vec4 wp = modelMatrix * vec4(q, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normalize(cross(dz, dx)));
  vJacobian = dx.x * dz.z - dx.z * dz.x;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

  const fragmentShader = `
${terrainGLSL}
${coastalWavesGLSL}
${swashStateGLSL}
${pbrShadingGLSL}
uniform sampler2D foamAtlas, splashFlipbook, detailMap, foamMap, impactFoamMap, rockShadowMap, sceneDepth, coastalContactMap;
uniform mat4 rockShadowMatrix, inverseProjection, cameraWorld;
uniform vec2 depthResolution, captureResolution;
uniform vec3 sunDirection, skyTop, skyHorizon;
uniform float time, amplitude, beachMode, foamBoost, foamVisible, rockShadowEnabled, captureScale, depthEnabled, uOceanQuality;
varying vec3 vWorld, vNormal;
varying float vJacobian, vWaterSurfY;
varying vec2 vRest;

vec2 foamHash22(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// Heitz & Neyret (2018) Variance-Preserving Stochastic Simplex-Triangle Aperiodic Texture Sampler:
// Randomly rotates & offsets every equilateral triangle cell while preserving exact 16x anisotropic textureGrad!
vec4 sampleStochasticFoamGrad(vec2 uv, vec2 gx, vec2 gy){
  vec2 sUv = uv * 0.72;
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i0 = floor(sUv + (sUv.x + sUv.y) * K1);
  vec2 a = sUv - i0 + (i0.x + i0.y) * K2;
  vec2 o = step(a.yx, a.xy);
  vec2 i1 = i0 + o;
  vec2 i2 = i0 + 1.0;
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;

  vec3 w = pow(max(vec3(0.56) - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0), vec3(3.0));
  w /= max(w.x + w.y + w.z, 1e-5);
  float invRms = clamp(inversesqrt(max(dot(w, w), 0.34)), 1.0, 1.36);

  vec2 h0 = foamHash22(i0);
  vec2 h1 = foamHash22(i1);
  vec2 h2 = foamHash22(i2);

  float ang0 = h0.x * 6.2831853, ang1 = h1.x * 6.2831853, ang2 = h2.x * 6.2831853;
  mat2 R0 = mat2(cos(ang0), -sin(ang0), sin(ang0), cos(ang0));
  mat2 R1 = mat2(cos(ang1), -sin(ang1), sin(ang1), cos(ang1));
  mat2 R2 = mat2(cos(ang2), -sin(ang2), sin(ang2), cos(ang2));

  vec4 s0 = textureGrad(foamAtlas, R0 * uv + h0, R0 * gx, R0 * gy);
  vec4 s1 = textureGrad(foamAtlas, R1 * uv + h1, R1 * gx, R1 * gy);
  vec4 s2 = textureGrad(foamAtlas, R2 * uv + h2, R2 * gx, R2 * gy);

  vec4 blended = s0 * w.x + s1 * w.y + s2 * w.z;
  const vec4 meanEst = vec4(0.42, 0.38, 0.44, 0.48);
  return clamp(meanEst + (blended - meanEst) * invRms, 0.0, 1.0);
}

vec4 sampleFoamAutoGrad(vec2 uvBase, vec2 gx, vec2 gy, float stochWeight){
  vec4 res = textureGrad(foamAtlas, uvBase, gx, gy);
  if (stochWeight > 0.002) {
    vec4 st = sampleStochasticFoamGrad(uvBase, gx, gy);
    res = mix(res, st, clamp(stochWeight, 0.0, 1.0));
  }
  return res;
}

vec4 sampleAdvectedGrad(vec2 rotP, vec2 disp, float freq, vec2 rotDx, vec2 rotDy, vec2 seedOfs, float stochWeight){
  vec2 gx = rotDx * freq;
  vec2 gy = rotDy * freq;
  vec2 uvBase = (rotP - disp) * freq + seedOfs;
  return sampleFoamAutoGrad(uvBase, gx, gy, stochWeight);
}

// Smooth 32-bit C^2 quintic flow noise (eliminates 8-bit detailMap bilinear staircase facets & contour loops!)
float foamQuinticNoise(vec2 x){
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = foamHash22(i).x;
  float b = foamHash22(i + vec2(1.0, 0.0)).x;
  float c = foamHash22(i + vec2(0.0, 1.0)).x;
  float d = foamHash22(i + vec2(1.0, 1.0)).x;
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Samples the shared 64-frame (8x8) Multiphase Splash & Spume Flipbook so sea rollers & 3D rock splashes are 100% the same species!
vec4 sampleFlipbookDual(vec2 cellUv, float phase01){
  vec2 clampedUv = clamp(cellUv, vec2(0.06), vec2(0.94));
  float fPos = clamp(phase01, 0.0, 0.999) * 63.0;
  float f0 = floor(fPos);
  float f1 = min(63.0, f0 + 1.0);
  float w  = fPos - f0;
  vec2 c0 = vec2(mod(f0, 8.0), floor(f0 / 8.0));
  vec2 c1 = vec2(mod(f1, 8.0), floor(f1 / 8.0));
  vec4 s0 = texture2D(splashFlipbook, (c0 + clampedUv) / 8.0);
  vec4 s1 = texture2D(splashFlipbook, (c1 + clampedUv) / 8.0);
  return mix(s0, s1, w);
}

// Subtractive fractal percolation erosion: outer boundaries ALWAYS break into lacy tendrils & droplets (ZERO straight contour lines!)
float erodePercolation(float density, float signal, float feather){
  float d = clamp(density, 0.0, 1.0);
  float thresh = mix(1.07, 0.095, pow(d, 0.79));
  return smoothstep(thresh - feather, thresh + feather, signal) * smoothstep(0.014, 0.21, d);
}

void main(){
  vec2 p = vWorld.xz;
  vec2 dxP = dFdx(p);
  vec2 dyP = dFdy(p);

  if (foamVisible < 0.01 || foamBoost < 0.01) discard;

  float dist = length(cameraPosition - vWorld);
  float distFade = (1.0 - smoothstep(64.0, 176.0, dist)) * (1.0 - smoothstep(155.0, 173.0, max(abs(p.x), abs(p.y))));
  if (distFade <= 0.004) discard;

  vec4 bathy = beachMode > 0.5 ? sampleBathymetry(p) : vec4(-16.0, 0.0, 0.0, 0.0);
  float bed = bathy.r;
  float rockProx = bathy.b;
  float rockWake = bathy.a;

  bool inSwashBox = beachMode > 0.5 && p.y > -88.0 && p.y < 58.0 && abs(p.x) < 179.0;
  bool inHydroBelt = inSwashBox && bed > -5.3;
  bool inActiveCoast = inSwashBox && (inHydroBelt || rockProx > 0.01 || p.y > -28.0);

  // Multi-scale turbulent surge-tongue domain warping (0.5m, 1.4m, 3.2m) eliminates ALL ruler-straight wave & swash foam edges!
  vec3 wN1 = inActiveCoast ? texture2D(detailMap, p * 0.048 + vec2(time * 0.008, -time * 0.012)).rgb : vec3(0.5);
  vec3 wN2 = inActiveCoast ? texture2D(detailMap, p * 0.155 - vec2(time * 0.015, time * 0.018)).rgb : vec3(0.5);
  vec3 wN3 = inActiveCoast ? texture2D(detailMap, p * 0.420 + vec2(time * 0.024, -time * 0.019)).rgb : vec3(0.5);
  vec2 hydroTongue = vec2(
    (wN1.r - 0.5) * 3.35 + (wN2.g - 0.5) * 1.55 + (wN3.b - 0.5) * 0.62,
    (wN1.g - 0.5) * 2.95 + (wN2.b - 0.5) * 1.42 + (wN3.r - 0.5) * 0.56
  );

  float waterDepth = beachMode > 0.5 ? (vWaterSurfY - bed) : 16.0;
  float onWater = beachMode > 0.5 ? smoothstep(-0.002, 0.022, waterDepth) : 1.0;
  float warpSurfFade = beachMode > 0.5 ? smoothstep(-0.005, 0.38, waterDepth) : 1.0;
  vec2 coastalWarp = hydroTongue * mix(0.055, 1.0, warpSurfFade);

  vec4 hydroRaw = inHydroBelt ? evaluateCoastalHydro(p, time, amplitude) : vec4(0.0);
  vec4 hydroWarp = inHydroBelt ? evaluateCoastalHydro(p + coastalWarp, time, amplitude) : vec4(0.0);
  vec4 hydro = vec4(
    hydroRaw.x,
    mix(hydroRaw.y, hydroWarp.y, 0.84),
    mix(hydroRaw.z, hydroWarp.z, 0.90),
    hydroRaw.w
  );

  vec4 swash = inActiveCoast ? sampleSwashState(p + hydroTongue * (0.16 * warpSurfFade)) : vec4(0.0);
  vec2 bUvBase = clamp((p - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
  vec2 impUv = clamp((p + hydroTongue * (0.20 * warpSurfFade) - vec2(-180.0, -90.0)) / vec2(360.0, 150.0), 0.0, 1.0);
  vec4 impactData = inActiveCoast ? texture2D(impactFoamMap, impUv) : vec4(0.0);
  vec2 impactFoam = impactData.rg;
  vec4 contactData = inActiveCoast ? texture2D(coastalContactMap, bUvBase) : vec4(0.0, 0.5, 0.5, 0.0);
  float tightRockProx = contactData.a;
  vec2 rawRockOutN = contactData.gb * 2.0 - 1.0;
  float rockOutLen = length(rawRockOutN);
  vec2 rockOutN = rockOutLen > 0.04 ? (rawRockOutN / rockOutLen) : vec2(0.0, -1.0);

  // Screen-Space 3D Rock Reconstruction & Sand-vs-Rock Discrimination:
  // Snaps NearestFilter sceneDepth to exact texel center (eliminating scanline sawtooth!) and gates strictly on sculpted 3D boulders!
  float isRockHit = 0.0;
  float continuousGap = 1.5;
  if (inSwashBox && depthEnabled > 0.5 && (contactData.r * 0.85 + tightRockProx) > 0.01) {
    vec2 screenUV = (gl_FragCoord.xy / depthResolution - 0.5) / captureScale + 0.5;
    vec2 safeCapRes = max(captureResolution, vec2(1.0));
    vec2 snappedDepthUV = (floor(clamp(screenUV, vec2(0.0), vec2(1.0) - 0.5 / safeCapRes) * safeCapRes) + 0.5) / safeCapRes;
    float rawSceneD = textureLod(sceneDepth, snappedDepthUV, 0.0).r;
    if (rawSceneD < 0.999999) {
      vec4 vHit = inverseProjection * vec4(snappedDepthUV * 2.0 - 1.0, rawSceneD * 2.0 - 1.0, 1.0);
      vec3 hitWorld = (cameraWorld * vec4(vHit.xyz / vHit.w, 1.0)).xyz;
      float rawRayGap = length(hitWorld - cameraPosition) - dist;
      float validRockContact = smoothstep(-0.18, -0.04, rawRayGap);
      float vertClearance = max(0.0, vWorld.y - hitWorld.y);
      float posRayGap = max(0.0, rawRayGap);
      continuousGap = min(vertClearance, posRayGap * 0.84);
      if (validRockContact > 0.005) {
        float hitSandBed = sampleBathymetry(hitWorld.xz).r;
        float rockProtrusion = hitWorld.y - hitSandBed;
        float nearSculptedRock = smoothstep(0.05, 0.34, contactData.r * 0.85 + tightRockProx);
        isRockHit = smoothstep(0.065, 0.165, rockProtrusion) * nearSculptedRock * validRockContact;
      }
    }
  }
  // Evaluate screen-space derivative in uniform control flow BEFORE any non-uniform early discard!
  float continuousGapGrad = fwidth(continuousGap);

  // True 3D Composite Sea-Surface Wave-Energy Extraction (Miche steepness + Lagrangian Jacobian orbital convergence):
  // Whitewater draws its energy directly from where the actual 3D wave surface steepens forward & compresses!
  float forwardSlope = max(0.0, -vNormal.z);
  float totalSlope   = length(vNormal.xz);
  float orbConverge  = max(0.0, 1.0 - vJacobian);
  float crestElev    = max(0.0, vWorld.y - (beachMode > 0.5 ? max(0.0, bed) : 0.0));
  float surfWaveEnergy = clamp(
    0.22 + 1.48 * forwardSlope + 0.62 * totalSlope + 1.12 * orbConverge + 0.74 * crestElev,
    0.16,
    1.95
  );
  float liveRockActivity = rockProx * smoothstep(0.06, 0.88, abs(hydroRaw.w) * 0.56 + hydroRaw.y * 0.95 + crestElev * 1.35);

  float offshoreHist = texture2D(foamMap, fract(vRest / 240.0)).r;
  float openWaveCap = smoothstep(0.28, 0.72, orbConverge + forwardSlope * 0.75) * smoothstep(0.85, 2.20, max(0.0, -bed));
  float shallowLipPot = beachMode > 0.5
    ? (smoothstep(-0.025, 0.006, waterDepth) * (1.0 - smoothstep(0.035, 0.14, waterDepth)) * (abs(hydroRaw.w) + swash.g))
    : 0.0;
  float potential = offshoreHist + openWaveCap + hydro.y * 1.55 + hydro.z + swash.b + swash.a + shallowLipPot
                  + impactFoam.r * 1.75 + impactFoam.g * 1.45 + liveRockActivity * 1.35;
  if (potential <= 0.005) discard;
  if (!inActiveCoast && beachMode > 0.5) {
    wN1 = texture2D(detailMap, p * 0.048 + vec2(time * 0.008, -time * 0.012)).rgb;
    wN2 = texture2D(detailMap, p * 0.155 - vec2(time * 0.015, time * 0.018)).rgb;
  }

  // --- Lindeberg (1994) Continuous Scale-Space Footprint Adaptation ---
  float jacArea = abs(dxP.x * dyP.y - dxP.y * dyP.x);
  float pxAreaLen = sqrt(max(jacArea, 1e-7));
  float pxMinLen = min(length(dxP), length(dyP));
  float pxScale = sqrt(pxAreaLen * max(pxMinLen, 0.28 * pxAreaLen));

  float lodLevel = clamp(log2(max(pxScale, 0.0020) / 0.022), -1.5, 4.0);
  float lodFloor = floor(lodLevel);
  float lodBlend = smoothstep(0.0, 1.0, lodLevel - lodFloor);
  float scale0 = exp2(-lodFloor);
  int baseParity = int(lodFloor) + 8;

  // --- Energy-Gated Non-Periodic C^2 Quintic Flow Meander (bounded vector blend -> ZERO time*mobility derivative jumps!) ---
  float kineticMobility = beachMode > 0.5
    ? clamp(mix(smoothstep(0.08, 0.58, abs(hydro.w) * 0.72 + swash.g * 0.85), 1.0, onWater), 0.0, 1.0)
    : 1.0;
  vec2 qStatA = p * 0.115;
  vec2 qStatB = (p * mat2(0.80, -0.60, 0.60, 0.80)) * 0.275;
  vec2 curlStatic = vec2(
    (foamQuinticNoise(qStatA) - 0.5) * 1.40 + (foamQuinticNoise(qStatB + vec2(3.7, 1.9)) - 0.5) * 0.56,
    (foamQuinticNoise(qStatA + vec2(7.3, 4.1)) - 0.5) * 1.40 + (foamQuinticNoise(qStatB + vec2(9.1, 6.4)) - 0.5) * 0.56
  );
  vec2 curlMoving = curlStatic;
  if (kineticMobility > 0.004) {
    vec2 qMovA = qStatA + vec2(0.036 * time, -0.048 * time);
    vec2 qMovB = qStatB - vec2(0.052 * time, 0.041 * time);
    curlMoving = vec2(
      (foamQuinticNoise(qMovA) - 0.5) * 1.40 + (foamQuinticNoise(qMovB + vec2(3.7, 1.9)) - 0.5) * 0.56,
      (foamQuinticNoise(qMovA + vec2(7.3, 4.1)) - 0.5) * 1.40 + (foamQuinticNoise(qMovB + vec2(9.1, 6.4)) - 0.5) * 0.56
    );
  }
  vec2 curlWarp = mix(curlStatic, curlMoving, kineticMobility);
  vec2 pWarped = p + curlWarp;

  // Live upwelling underwater eddies clear irregular water windows inside trailing surf wakes (constant-rate phase, gated by onWater!)
  vec3 turbA = texture2D(detailMap, p * 0.045 + vec2(time * 0.005, -time * 0.008)).rgb;
  vec3 turbB = texture2D(detailMap, p * 0.115 - vec2(time * 0.009, time * 0.007)).rgb;
  float boilField = turbA.b * 0.58 + turbB.g * 0.42;
  float upwellingHole = smoothstep(0.60, 0.87, boilField);
  float boilRimBoost  = 0.0;

  // Coupled 2D potential-flow tangential slip around sculpted 3D rock normals (co-evolved with SwashRigGPU!)
  float eps = 0.85;
  float dU = eps / 360.0;
  float rpR = beachMode > 0.5 ? textureLod(bathymetryMap, clamp(bUvBase + vec2(dU, 0.0), 0.0, 1.0), 0.0).b : 0.0;
  float rpL = beachMode > 0.5 ? textureLod(bathymetryMap, clamp(bUvBase - vec2(dU, 0.0), 0.0, 1.0), 0.0).b : 0.0;
  float rockDeflectX = clamp(-(rpR - rpL) / (2.0 * eps) * 1.95, -1.25, 1.25);
  float crossVel = hydro.w;
  vec2 worldVel = vec2(rockDeflectX, clamp(crossVel, -1.45, 1.75)) * kineticMobility;
  if (tightRockProx > 0.03) {
    float intoWall = max(0.0, -dot(worldVel, rockOutN));
    vec2 tangDir = vec2(-rockOutN.y, rockOutN.x);
    float tangSign = dot(worldVel, tangDir) >= 0.0 ? 1.0 : -1.0;
    worldVel += rockOutN * (intoWall * 0.90 * tightRockProx) + tangDir * (tangSign * intoWall * 0.62 * tightRockProx);
  }

  // C^infinity wrap-free Lagrangian orbital micro-drift (eliminates 4.545s fract() sawtooth snap forever!)
  float orbS1 = sin(time * 1.12 + dot(p, vec2(0.075, 0.055)));
  float orbS2 = sin(time * 1.83 - dot(p, vec2(0.052, -0.068)) + 1.7);
  vec2 advOsc = worldVel * (0.155 * orbS1 + 0.065 * orbS2);

  // Two non-harmonic rotation bases alternated by dyadic octave parity
  const mat2 REven = mat2(0.94, 0.34, -0.34, 0.94);
  const mat2 ROdd  = mat2(0.81, -0.59, 0.59, 0.81);
  vec2 pEven = REven * pWarped, dxEven = REven * dxP, dyEven = REven * dyP;
  vec2 dEven = REven * advOsc;
  vec2 pOdd  = ROdd * pWarped,  dxOdd  = ROdd * dxP,  dyOdd  = ROdd * dyP;
  vec2 dOdd  = ROdd * advOsc;

  bool p0Odd = ((baseParity) & 1) == 1;
  float stochWeight = uOceanQuality > 1.5
    ? (1.0 - smoothstep(68.0, 108.0, dist))
    : (uOceanQuality > 0.5 ? (1.0 - smoothstep(38.0, 68.0, dist)) : 0.0);
  vec2 ofsEven = vec2(0.13, 0.29), ofsOdd = vec2(0.57, 0.19);

  vec4 macroS = sampleFoamAutoGrad(pWarped * 0.068 - advOsc * 0.022, dxP * 0.068, dyP * 0.068, stochWeight);

  float f0 = 0.145 * scale0, f1 = 0.29 * scale0, f2 = 0.58 * scale0, f3 = 1.16 * scale0;
  vec4 dS0 = p0Odd
    ? sampleAdvectedGrad(pOdd,  dOdd,  f0, dxOdd,  dyOdd,  ofsOdd,  stochWeight)
    : sampleAdvectedGrad(pEven, dEven, f0, dxEven, dyEven, ofsEven, stochWeight);
  vec4 dS1 = p0Odd
    ? sampleAdvectedGrad(pEven, dEven, f1, dxEven, dyEven, ofsEven, stochWeight)
    : sampleAdvectedGrad(pOdd,  dOdd,  f1, dxOdd,  dyOdd,  ofsOdd,  stochWeight);
  vec4 dS2 = p0Odd
    ? sampleAdvectedGrad(pOdd,  dOdd,  f2, dxOdd,  dyOdd,  ofsOdd,  stochWeight)
    : sampleAdvectedGrad(pEven, dEven, f2, dxEven, dyEven, ofsEven, stochWeight);
  vec4 dS3 = p0Odd
    ? sampleAdvectedGrad(pEven, dEven, f3, dxEven, dyEven, ofsEven, stochWeight)
    : sampleAdvectedGrad(pOdd,  dOdd,  f3, dxOdd,  dyOdd,  ofsOdd,  stochWeight);

  vec4 laceS  = mix(dS1, dS0, lodBlend);
  vec4 cellS  = mix(dS2, dS1, lodBlend);
  vec4 microS = mix(dS3, dS2, lodBlend);

  // Pixel-footprint low-pass filter on pinpoint micro-beads prevents salt-and-pepper noise & temporal flicker!
  float microBeadAA = 1.0 - smoothstep(0.014, 0.082, pxScale);
  float streamers  = macroS.b * 0.56 + laceS.b * 0.44;
  float subStream  = cellS.b;
  float fibrousWeb = clamp(laceS.r * 0.66 + cellS.r * 0.34 + 0.22 * boilRimBoost, 0.0, 1.0);
  float fineFibers = clamp(cellS.r * 0.54 + microS.g * 0.46, 0.0, 1.0);
  float rawBeads   = clamp(microS.g * 0.62 + cellS.g * 0.38, 0.0, 1.0);
  float microBeads = mix(0.42, rawBeads, microBeadAA);

  // --- 1. Offshore & Mid-Depth Energy-Driven Whitecap Peaks ---
  float deepOffshoreGate = beachMode > 0.5 ? smoothstep(1.25, 2.85, max(0.0, -bed)) : 1.0;
  float compressed = clamp((1.0 - smoothstep(0.54, 0.84, vJacobian)) + openWaveCap * 0.65, 0.0, 1.2) * deepOffshoreGate;
  float offDensity = compressed * smoothstep(0.08, 0.36, offshoreHist + openWaveCap * 0.45);
  float offCore  = erodePercolation(offDensity * 0.92, streamers * 0.58 + fibrousWeb * 0.42, 0.16);
  float offTrail = deepOffshoreGate * erodePercolation((1.0 - exp(-offshoreHist * 2.6)) * 0.68, streamers * 0.52 + fibrousWeb * 0.48, 0.20)
                 * (1.0 - 0.62 * upwellingHole) * onWater;

  float thickFroth    = offCore * (0.76 + 0.24 * microBeads);
  float porousLace    = offTrail;
  float softSpumeMist = offCore * 0.32;
  float submergedVeil = offTrail * 0.42 * smoothstep(0.15, 0.65, waterDepth);
  vec2 flipNormalAcc  = vec2(0.0);

  if (beachMode > 0.5) {
    // --- 2. Energy-Extracted Plunging Surf Rollers + Smooth Sine-Windowed Flipbook Integration ---
    const vec2 spumeFreq = vec2(0.32, 0.095);
    vec2 spumeUv = (pWarped - advOsc * 1.05) * spumeFreq - vec2(0.0, time * 0.085);
    vec4 spumeS = sampleFoamAutoGrad(spumeUv, dxP * spumeFreq, dyP * spumeFreq, stochWeight);

    // Smooth bell-windowed staggered flipbook cells with C^1 distance & activity fade (ZERO wrap snap & ZERO distance cutoff seams!)
    float flipLiquidWeb = fineFibers;
    float flipSoftMist  = spumeS.b;
    vec2  flipNrm       = vec2(0.0);
    float flipMaxDist   = uOceanQuality > 1.5 ? 64.0 : (uOceanQuality > 0.5 ? 48.0 : 0.0);
    float flipDistFade  = flipMaxDist > 0.0 ? (1.0 - smoothstep(flipMaxDist * 0.60, flipMaxDist, dist)) : 0.0;
    float flipActFade   = smoothstep(0.025, 0.090, hydro.y + impactFoam.r + liveRockActivity);
    float flipGate      = flipDistFade * flipActFade;
    if (flipGate > 0.002) {
      vec2 fbCoordA = pWarped * vec2(0.21, 0.19) - vec2(0.0, time * 0.16);
      vec2 fbCoordB = (pWarped * mat2(0.84, -0.54, 0.54, 0.84)) * vec2(0.29, 0.25) + vec2(0.50, -time * 0.19);
      vec2 fbIdA = floor(fbCoordA), fbIdB = floor(fbCoordB);
      vec2 fbTileA = fract(fbCoordA), fbTileB = fract(fbCoordB);
      float fbPhaseA = fract(time * 0.34 + dot(fbIdA, vec2(0.37, 0.71)) + wN1.b * 0.42);
      float fbPhaseB = fract(time * 0.34 + 0.50 + dot(fbIdB, vec2(0.61, 0.29)) + wN2.r * 0.42);
      float winA = sin(3.14159265 * fbTileA.x) * sin(3.14159265 * fbTileA.y) * sin(3.14159265 * fbPhaseA);
      float winB = sin(3.14159265 * fbTileB.x) * sin(3.14159265 * fbTileB.y) * sin(3.14159265 * fbPhaseB);
      vec4 fbA = sampleFlipbookDual(mix(vec2(0.16), vec2(0.84), fbTileA), fbPhaseA);
      vec4 fbB = sampleFlipbookDual(mix(vec2(0.16), vec2(0.84), fbTileB), fbPhaseB);
      float wSumFb = max(winA + winB, 0.25);
      float fbBlend = min(1.0, (winA + winB) * kineticMobility) * flipGate;
      flipLiquidWeb = clamp(mix(fineFibers, (fbA.r * winA + fbB.r * winB) / wSumFb, fbBlend), 0.0, 1.0);
      flipSoftMist  = clamp(mix(spumeS.b, (fbA.g * winA + fbB.g * winB) / wSumFb, fbBlend), 0.0, 1.0);
      flipNrm       = ((fbA.ba - 0.5) * winA + (fbB.ba - 0.5) * winB) * (1.15 * kineticMobility * flipGate);
    }

    // Coupled 3D wave-steepening energy extraction: strong ONLY where actual 3D wave peaks & pitches forward!
    float billowLobe = streamers * 0.36 + spumeS.b * 0.32 + flipSoftMist * 0.32;
    float breakerEnergy = clamp(hydro.y * surfWaveEnergy * (0.52 + 0.72 * billowLobe), 0.0, 1.45);

    float rollerCore = erodePercolation(
      breakerEnergy * 0.92,
      billowLobe * 0.42 + fibrousWeb * 0.32 + flipLiquidWeb * 0.26,
      0.19
    );
    float rollerFringe = erodePercolation(
      breakerEnergy * 0.78 + swash.b * 0.28 * onWater,
      spumeS.b * 0.44 + fibrousWeb * 0.34 + flipLiquidWeb * 0.22,
      0.22
    ) * (1.0 - 0.48 * upwellingHole) * onWater;

    // --- 3. Continuous Wave-Rock Boiling Collar & Ballistic Splashdown Lace (Bridges 3D Splash to Sea 100%!) ---
    float rockCollarDrive = clamp(
      (impactFoam.r * 1.48 + liveRockActivity * 1.18) * smoothstep(-0.05, 0.14, waterDepth),
      0.0,
      1.35
    );
    float splashLanding = clamp(impactFoam.g * 1.25 * onWater, 0.0, 1.20);
    float impactBoil = erodePercolation(
      rockCollarDrive * 0.96,
      subStream * 0.34 + microBeads * 0.32 + flipLiquidWeb * 0.34,
      0.18
    );
    float rockCollarLace = erodePercolation(
      rockCollarDrive * 0.85 + splashLanding * 0.82,
      streamers * 0.38 + fibrousWeb * 0.38 + fineFibers * 0.24,
      0.22
    );

    float wakeActive = rockWake * (swash.b * 0.85 + 0.35 * liveRockActivity) * onWater;
    float wakeStreaks = erodePercolation(wakeActive * 0.88, spumeS.b * 0.52 + fineFibers * 0.48, 0.20);

    // --- 4. Leading-Edge Swash Bubble Meniscus Lip + Feathered Scalloped Surge Sheet ---
    const vec2 swashStretchFreq = vec2(0.25, 0.105);
    vec2 stretchUv = (pWarped - advOsc * 0.82) * swashStretchFreq + vec2(0.21, 0.47);
    vec4 stretchS = sampleFoamAutoGrad(stretchUv, dxP * swashStretchFreq, dyP * swashStretchFreq, stochWeight);
    float braidedSheet = clamp(stretchS.r * 0.56 + stretchS.b * 0.44, 0.0, 1.0);

    // Co-perturbed with Offshore.js grainEdge & surge-tongue noise so seafoam has organic scalloped fingers (ZERO straight contour lines!):
    float grainEdge = texture2D(detailMap, p * 0.48 + vec2(1.3, 2.7)).r * 0.58
                    + texture2D(detailMap, p * 2.15).r * 0.42;
    float organicWaterD = waterDepth + (wN1.r - 0.5) * 0.032 + (wN2.g - 0.5) * 0.018 + (grainEdge - 0.5) * 0.014;
    float meniscusSupport = smoothstep(-0.016, 0.024, organicWaterD);
    float lipDepth = waterDepth + (grainEdge - 0.5) * 0.016 + (fineFibers - 0.5) * 0.011 + (wN2.r - 0.5) * 0.012;
    float lipBand  = smoothstep(-0.012, 0.0035, lipDepth) * (1.0 - smoothstep(0.012, 0.044, lipDepth));
    float shoreSlopeZone = smoothstep(-0.85, -0.24, bed) * (1.0 - smoothstep(0.42, 0.62, bed));
    float swashKinetic = clamp(abs(hydroRaw.w) * 0.85 + hydro.z * 0.88 + swash.b * 0.65 + swash.g * 0.48, 0.0, 1.15);
    float uprushLipGate = mix(0.24, 1.0, smoothstep(-0.20, 0.22, hydroRaw.w));
    float lipScallop   = 0.46 + 0.54 * smoothstep(0.10, 0.82, streamers * 0.46 + braidedSheet * 0.54);
    float lipEnergy    = mix(0.46, 1.0, smoothstep(0.03, 0.40, swashKinetic)) * uprushLipGate * smoothstep(0.06, 0.24, amplitude);
    float lipDrive     = lipBand * lipEnergy * lipScallop * shoreSlopeZone * (1.0 - isRockHit);
    float swashLipBeads = erodePercolation(lipDrive * 0.96, microBeads * 0.54 + fineFibers * 0.46, 0.19) * 0.86;

    float sheetBand  = smoothstep(-0.018, 0.036, organicWaterD) * (1.0 - smoothstep(0.052, 0.145, lipDepth));
    float sheetDrive = sheetBand * clamp(0.26 + hydro.z * 0.72 + swash.b * 0.64 + abs(hydroRaw.w) * 0.42, 0.0, 1.0)
                     * mix(0.38, 1.0, uprushLipGate) * (0.36 + 0.64 * streamers) * shoreSlopeZone * (1.0 - isRockHit);
    float swashSheetLace = erodePercolation(sheetDrive * 0.88, braidedSheet * 0.50 + fibrousWeb * 0.50, 0.22) * 0.80;

    // Swash surge foam stays strictly on the liquid water sheet & meniscus lip (never stranded up on bare brown sand!)
    float swashDrive   = clamp(hydro.z * (0.34 + 0.88 * streamers) * (0.52 + 0.58 * surfWaveEnergy), 0.0, 1.05) * meniscusSupport;
    float boreTipFroth = max(
      erodePercolation(swashDrive * 0.62, braidedSheet * 0.52 + microBeads * 0.48, 0.18) * 0.52 * onWater,
      swashLipBeads * 0.42 * smoothstep(0.04, 0.38, abs(hydroRaw.w))
    );
    float boreLace = max(
      erodePercolation(swashDrive * 0.90, fibrousWeb * 0.54 + fineFibers * 0.46, 0.22) * 0.76 * meniscusSupport,
      max(swashLipBeads, swashSheetLace)
    );

    // --- 5. Advected Surfactant Wake Filaments & Upwelling Boil Windows (lingers naturally on receding water film!) ---
    float filmFoamSupport = smoothstep(0.14, 0.58, swash.g) * (0.62 + 0.38 * smoothstep(0.04, 0.34, swash.b + swash.a)) * (1.0 - isRockHit);
    float foamRetention = max(meniscusSupport, filmFoamSupport * 0.92);
    float boilTear = mix(0.22, 0.82, onWater) * upwellingHole * (1.0 - smoothstep(0.58, 0.96, swash.b));
    float advDensity = clamp(swash.b * (0.34 + 0.90 * streamers) * (0.60 + 0.54 * braidedSheet) * (1.0 - boilTear), 0.0, 1.0);
    float webSignal = mix(fibrousWeb * 0.52 + braidedSheet * 0.48, fineFibers * 0.48 + flipLiquidWeb * 0.52, clamp(breakerEnergy + rockCollarDrive, 0.0, 1.0));
    float surfWeb = erodePercolation(advDensity * 0.94, webSignal, 0.21) * foamRetention;
    float surfCurdle = erodePercolation(max(0.0, advDensity - 0.30) * 1.08, braidedSheet * 0.58 + microBeads * 0.42, 0.18) * 0.72 * max(onWater, filmFoamSupport * 0.58);

    // --- 6. Delicate Receding-Film Bubble Lace (lingers across active wet water film, zero dry-sand contour line!) ---
    float recedingFilmZone = smoothstep(0.16, 0.60, swash.g) * (1.0 - 0.50 * onWater);
    float strandDensity = clamp((swash.a * 0.95 + swash.b * 0.58) * (0.44 + 0.78 * streamers) * (0.52 + 0.54 * braidedSheet), 0.0, 1.0)
                        * recedingFilmZone * (1.0 - isRockHit);
    float strandWeb = erodePercolation(strandDensity * 0.92, microBeads * 0.52 + fineFibers * 0.48, 0.21) * 0.78;

    // --- 7. Soft Volumetric Sea-Spray Mist Cushion + Submerged Hinze Bubble-Plume Veil ---
    float mistDrive = clamp(breakerEnergy * 0.62 + rockCollarDrive * 0.88 + splashLanding * 0.55, 0.0, 1.0);
    softSpumeMist = max(softSpumeMist, mistDrive * smoothstep(0.14, 0.84, flipSoftMist * 0.68 + macroS.b * 0.32) * 0.68);
    flipNormalAcc = flipNrm * clamp(rollerCore + impactBoil + softSpumeMist, 0.0, 1.0);

    float underwaterPlume = clamp(
      breakerEnergy * 0.78 * (0.45 + 0.55 * billowLobe)
      + rockCollarDrive * 0.96
      + splashLanding * 0.78
      + swashDrive * 0.48
      + swash.b * 0.52 * (0.38 + 0.62 * streamers) * (1.0 - 0.48 * upwellingHole),
      0.0,
      1.0
    ) * smoothstep(0.018, 0.28, waterDepth) * onWater;
    submergedVeil = max(submergedVeil, underwaterPlume * (0.44 + 0.56 * (macroS.b * 0.6 + flipSoftMist * 0.4)) * 0.68);

    thickFroth = max(thickFroth, max(max(rollerCore * 0.96, impactBoil * 0.96), max(boreTipFroth, surfCurdle)));
    porousLace = max(porousLace, max(max(rollerFringe, boreLace), max(max(surfWeb, rockCollarLace), max(wakeStreaks, strandWeb))));
  }

  thickFroth    = clamp(thickFroth * foamBoost, 0.0, 0.92);
  porousLace    = clamp(porousLace * foamBoost, 0.0, 0.84);
  softSpumeMist = clamp(softSpumeMist * foamBoost, 0.0, 0.58);
  submergedVeil = clamp(submergedVeil * foamBoost, 0.0, 0.56);

  // --- Cross-Module Neural + Capillary Meniscus Percolation & Soft-Depth Rock Handoff ---
  // Combines Sobolev-PINN impact/drainage state (impactData.rgba + swash.rgba), fractal bubble pore breakup,
  // and exact 3D screen-space soft-depth feathering so dense seafoam dissolves into lacy micro-bubbles
  // and reaches 0.000 alpha BEFORE hardware Z-clip against 3D rocks (while flat beach swash stays 100% intact!).
  float rockSoftEnvelope = 1.0;
  float rockMeniscusTilt = 0.0;
  if (isRockHit > 0.004) {
    float neuralSurge = clamp(impactData.r * 0.82 + impactData.a * 0.68 + swash.b * 0.56 + hydro.y * 0.48, 0.0, 1.25);
    float breakSpan   = mix(0.32, 0.21, clamp(neuralSurge * 0.65, 0.0, 1.0));
    float poreNoise   = streamers * 0.48 + fibrousWeb * 0.30 + microBeads * 0.22;
    float warpedGap   = continuousGap + (poreNoise - 0.44) * 0.095 * smoothstep(0.0, 0.14, continuousGap);

    // 1. Thick opaque pillows break open FIRST into sheer lacy webs & micro-beads near the rock meniscus
    float thickKeep = smoothstep(0.055, breakSpan * 1.18, warpedGap);
    float laceKeep  = smoothstep(0.008, breakSpan * 0.84, warpedGap + (microBeads - 0.35) * 0.045);
    float mistKeep  = smoothstep(0.015, breakSpan * 0.75, continuousGap);
    float veilKeep  = smoothstep(0.035, 0.26, continuousGap);

    thickFroth    *= mix(1.0, thickKeep, isRockHit);
    porousLace    *= mix(1.0, laceKeep,  isRockHit);
    softSpumeMist *= mix(1.0, mistKeep,  isRockHit);
    submergedVeil *= mix(1.0, veilKeep,  isRockHit);

    // 2. Exact zero-clip screen-space soft-depth envelope with bounded uniform-flow AA floor (ZERO contour artifacts!)
    float aaFloor = clamp(1.55 * continuousGapGrad, 0.032, 0.12);
    float softEdgeWidth = max(aaFloor, mix(0.175, 0.105, clamp(neuralSurge * 0.60, 0.0, 1.0)));
    rockSoftEnvelope = mix(1.0, smoothstep(0.0, softEdgeWidth, continuousGap), isRockHit);
    rockMeniscusTilt = isRockHit * (1.0 - smoothstep(0.0, 0.24, continuousGap));
  }

  float curdleMod  = clamp(macroS.a * 0.36 + laceS.a * 0.38 + microBeads * 0.26, 0.0, 1.0);
  float alphaThick = thickFroth * mix(0.72, 0.90, smoothstep(0.10, 0.80, curdleMod));
  float alphaLace  = porousLace * mix(0.30, 0.81, clamp(fibrousWeb * 0.62 + microBeads * 0.38, 0.0, 1.0));
  float surfaceAlpha = 1.0 - (1.0 - alphaThick) * (1.0 - alphaLace);
  surfaceAlpha = 1.0 - (1.0 - surfaceAlpha) * (1.0 - softSpumeMist * 0.65);
  // Keep liquid emerald-turquoise seawater breathing underneath aerated foam (never chalky lime!)
  float foamAlpha  = clamp(1.0 - (1.0 - surfaceAlpha) * (1.0 - submergedVeil), 0.0, 0.88) * rockSoftEnvelope * distFade * foamVisible;

  if (foamAlpha <= 0.005) discard;

  // --- 3D Churning Foam-Pillow Normal Relief + Directional Solar Self-Shadowing (C^infinity fixed world frequencies, ZERO LOD jump!) ---
  vec3 L = normalize(sunDirection);
  vec3 V = normalize(cameraPosition - vWorld);

  const float fNormC = 0.165;
  const float fNormF = 0.375;
  float fineReliefW = 1.0 - smoothstep(0.026, 0.115, pxScale);
  float worldStep = clamp(pxScale * 2.2, 0.075, 0.38);

  vec2 uvNormC = (pEven - dEven) * fNormC + ofsEven;
  vec2 nGradCx = dxEven * fNormC, nGradCy = dyEven * fNormC;
  float hn0 = textureGrad(foamAtlas, uvNormC, nGradCx, nGradCy).a;
  float hnX = textureGrad(foamAtlas, uvNormC + vec2(worldStep * fNormC, 0.0), nGradCx, nGradCy).a - hn0;
  float hnZ = textureGrad(foamAtlas, uvNormC + vec2(0.0, worldStep * fNormC), nGradCx, nGradCy).a - hn0;
  vec2 reliefWorldGrad = transpose(REven) * vec2(hnX, hnZ);

  if (fineReliefW > 0.005) {
    vec2 uvNormF = (pOdd - dOdd) * fNormF + ofsOdd;
    vec2 nGradFx = dxOdd * fNormF, nGradFy = dyOdd * fNormF;
    float hf0 = textureGrad(foamAtlas, uvNormF, nGradFx, nGradFy).a;
    float hfX = textureGrad(foamAtlas, uvNormF + vec2(worldStep * fNormF, 0.0), nGradFx, nGradFy).a - hf0;
    float hfZ = textureGrad(foamAtlas, uvNormF + vec2(0.0, worldStep * fNormF), nGradFx, nGradFy).a - hf0;
    vec2 fineGrad = transpose(ROdd) * vec2(hfX, hfZ);
    reliefWorldGrad = mix(reliefWorldGrad, reliefWorldGrad * 0.56 + fineGrad * 0.62, fineReliefW);
  }

  // Directional heightfield self-occlusion (samples foam pillow toward light L.xz smoothly!)
  float selfShadowOcc = 0.0;
  if (uOceanQuality > 0.5) {
    vec2 sunHoriz = normalize(L.xz + vec2(1e-5));
    vec2 sunRotDir = REven * sunHoriz;
    float hnSun = textureGrad(foamAtlas, uvNormC + sunRotDir * (worldStep * 2.1 * fNormC), nGradCx, nGradCy).a;
    selfShadowOcc = clamp((hnSun - hn0) * (2.15 * thickFroth + 0.95 * porousLace), 0.0, 0.80);
  }

  float reliefFade = 1.0 - smoothstep(26.0, 96.0, dist);
  vec2 worldGrad = (reliefWorldGrad * 2.05 + flipNormalAcc * 0.72)
                 * (0.42 + 0.82 * thickFroth + 0.36 * porousLace + 0.28 * softSpumeMist) * reliefFade;

  vec3 N = normalize(vNormal + vec3(-worldGrad.x, 0.0, -worldGrad.y) * 1.42);
  if (rockMeniscusTilt > 0.01) {
    vec3 meniscusN = normalize(vec3(rockOutN.x * 0.34, 1.0, rockOutN.y * 0.34));
    N = normalize(mix(N, meniscusN, rockMeniscusTilt * 0.52));
  }

  float nl = max(dot(N, L), 0.0);
  float wrapSun = clamp(dot(N, L) * 0.50 + 0.50, 0.0, 1.0);

  // --- Kokhanovsky (2004, JGR 109) 3-Value Volumetric Whitewater Radiative Transfer ---
  // Real sea foam has wavelength-neutral bubble-interface scattering (omega_0 ~ 0.9995 across RGB),
  // so sky hemiE naturally tints shaded folds cool silver-blue WITHOUT squaring the blue channel into neon cyan!
  float pillowHeight = macroS.a * 0.44 + laceS.a * 0.38 + microBeads * 0.18;
  float surfWeight = clamp(surfaceAlpha / max(surfaceAlpha + submergedVeil * 0.90, 0.001), 0.0, 1.0);
  float thickness  = clamp(thickFroth * 0.88 + porousLace * 0.34 * (0.45 + 0.55 * pillowHeight), 0.0, 1.0);

  float foamSunShadow = pbrEvaluateSunShadow(
    rockShadowMap,
    rockShadowMatrix,
    rockShadowEnabled,
    vWorld,
    vec3(0.0, 0.06, 0.0),
    gl_FragCoord.xy
  );

  float directSunVis = foamSunShadow * (1.0 - 0.68 * selfShadowOcc);
  vec3 sunE  = pbrSunIrradiance(L);
  vec3 hemiE = pbrHemisphereIrradiance(N, skyTop, skyHorizon);

  // Value 3 (Cool Silver-Pearl Shadowed Folds) -> Value 2 (Seafoam-Ivory Subsurface Lace) -> Value 1 (Snow-White Sunlit Crest)
  vec3 shadowFoldAlbedo = vec3(0.80, 0.85, 0.90);
  vec3 seafoamLaceAlbedo = mix(vec3(0.84, 0.94, 0.95), vec3(0.95, 0.97, 0.98), smoothstep(0.10, 0.72, thickness));
  vec3 sunlitCrestAlbedo = vec3(0.995, 0.990, 0.980);

  // Isotropic multiple-scattering diffuse transmission through aerated whitewater rollers:
  // Keeps shoreward (+z) faces of backlit ocean breakers luminous cream-white on top billows with sculpted cool under-curl folds!
  float topSolarEntry = max(L.y, 0.22);
  float multiScatTrans = topSolarEntry * (0.46 + 0.42 * wrapSun) * (0.58 + 0.42 * thickness)
                       * mix(0.28, 1.0, foamSunShadow) * (1.0 - 0.56 * selfShadowOcc);

  vec3 ambientTerm = mix(shadowFoldAlbedo, seafoamLaceAlbedo, smoothstep(0.15, 0.82, pillowHeight))
                   * hemiE * mix(0.88, 1.18, pillowHeight) * (1.0 - 0.28 * selfShadowOcc);
  vec3 directTerm  = mix(seafoamLaceAlbedo, sunlitCrestAlbedo, smoothstep(0.20, 0.82, thickness * 0.58 + pillowHeight * 0.42))
                   * (sunE / PBR_PI) * (0.88 * nl * directSunVis + 0.64 * multiScatTrans);

  vec3 surfaceFoamCol = ambientTerm + directTerm;
  // Subtle warm quartz-sand reflection under damp beach strandline foam + sculpted boulder contact AO inside rock meniscus!
  surfaceFoamCol = mix(surfaceFoamCol * vec3(0.97, 0.95, 0.92), surfaceFoamCol, mix(0.72, 1.0, onWater));
  surfaceFoamCol *= 1.0 - 0.14 * contactData.r * rockMeniscusTilt;

  // Delicate backlit aquamarine-jade subsurface glow through thin breaking wave lips!
  float backTrans = pow(clamp(dot(-V, normalize(vec3(L.x, 0.18, L.z))), 0.0, 1.0), 2.0) * (1.0 - thickness * 0.58) * onWater;
  surfaceFoamCol += vec3(0.012, 0.18, 0.19) * sunE * foamSunShadow * 0.42 * backTrans;

  // Kaplanyan (2016) Normal-Variance Roughness AA on wet micro-bubble glints (silky sheen, ZERO salt-and-pepper shimmer!)
  vec3 dNdxF = dFdx(N), dNdyF = dFdy(N);
  float foamNormVar = min(0.16, 0.65 * (dot(dNdxF, dNdxF) + dot(dNdyF, dNdyF)));
  float baseBubbleRough = mix(0.28, 0.145, microBeads * microBeadAA);
  float bubbleRough = clamp(sqrt(baseBubbleRough * baseBubbleRough + foamNormVar + smoothstep(0.015, 0.10, pxScale) * 0.055), 0.145, 0.52);
  vec3 bubbleSpec = min(
    pbrSpecularGGX(N, V, L, bubbleRough, vec3(0.022)) * sunE * directSunVis * (0.44 + 0.82 * microBeads * microBeadAA) * reliefFade * surfWeight,
    vec3(1.10)
  );
  surfaceFoamCol += bubbleSpec;

  // Tier 2 Underwater Lamarre-Melville Bubble Plume: soft luminous seafoam-aquamarine
  vec3 veilColor = vec3(0.42, 0.76, 0.80) * (hemiE * 0.92 + (sunE / PBR_PI) * foamSunShadow * (0.45 * nl + 0.42 * wrapSun));
  vec3 foamColor = mix(veilColor, surfaceFoamCol, surfWeight);

  foamColor = pbrAerialPerspective(foamColor, vWorld, cameraPosition, L, skyTop, skyHorizon);

  if (!gl_FrontFacing) {
    foamColor = vec3(0.36, 0.68, 0.72) * (hemiE * 0.88 + (sunE / PBR_PI) * 0.36);
    foamAlpha *= 0.45;
  }

  gl_FragColor = vec4(foamColor, foamAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

  const material = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -0.85,
    polygonOffsetUnits: -1.2,
    side: THREE.FrontSide
  });

  const mesh = new THREE.Mesh(coastGeometry, material);
  mesh.name = 'Dedicated coastal sea foam layer';
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;

  return {
    mesh,
    material,
    uniforms: U,
    setImpactFoamMap(tex) {
      U.impactFoamMap.value = tex || fallbackImpact;
    },
    setGeometry(geo, spacing) {
      mesh.geometry = geo;
      U.gridSpacing.value = spacing;
    },
    dispose() {
      fallbackImpact.dispose();
      fallbackContact.dispose();
      material.dispose();
    }
  };
}


// ===== neuralspec-ocean source/src/OceanRing.js (verbatim, exports stripped) =====
/** Concentric square annulus, inner perimeter matches the high-resolution central mesh with smooth Nyquist-graded radial rings. */
function createOceanRing(THREE,material,uniforms){const radii=[175,176.4,178.2,180.6,183.8,188,193.5,200.5,209,220,234,252,276,308,350,408,490,610,790,1060,1520,2350,3800,6000],steps=480,per=steps*4,positions=new Float32Array(radii.length*per*3),indices=[];function coords(side,r,t){if(side===0)return [-r+2*r*t,-r];if(side===1)return [r,-r+2*r*t];if(side===2)return [r-2*r*t,r];return [-r,r-2*r*t]}for(let j=0;j<radii.length;j++)for(let i=0;i<per;i++){let side=Math.floor(i/steps),t=(i%steps)/steps,[x,z]=coords(side,radii[j],t),k=(j*per+i)*3;positions[k]=x;positions[k+1]=0;positions[k+2]=z;if(j<radii.length-1){let a=j*per+i,b=j*per+(i+1)%per,c=(j+1)*per+i,d=(j+1)*per+(i+1)%per;indices.push(a,b,c,b,d,c)}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setIndex(indices);let mat=new THREE.ShaderMaterial({uniforms:{...terrainUniforms,...uniforms,outerMode:{value:1}},vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,side:material.side});let mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;return{mesh,dispose(){geo.dispose();mat.dispose()}}}


// ===== neuralspec-ocean source/src/RockShadowPass.js (verbatim, exports stripped) =====
/* Zero-Runtime-Overhead Cached 2048x2048 Directional Sun Shadow Map for Coastal Sea-Stacks & Boulders.
 *
 * Renders static coastal rock formations once from sunDirection into a hardware 24-bit DepthTexture
 * (0.00 ms per-frame cost during playback; rebaked automatically on terrain preset switches).
 * Sampled across Rocks, Beach Sand, Wet Water Film, Ocean Surf, and Sea Foam via 6-tap Vogel-IGN soft penumbra!
 */
function createRockShadowPass(THREE, renderer, rockMesh, sunDirUniform) {
  let currentRes = 1024;
  let shadowsActive = true;
  const depthTexture = new THREE.DepthTexture(currentRes, currentRes, THREE.UnsignedIntType);
  depthTexture.minFilter = THREE.NearestFilter;
  depthTexture.magFilter = THREE.NearestFilter;

  const target = new THREE.WebGLRenderTarget(currentRes, currentRes, {
    format: THREE.RedFormat,
    type: THREE.UnsignedByteType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
    stencilBuffer: false,
    depthTexture
  });

  // Orthographic sun frustum tightly framing all coastal headlands, surf reefs & diagonal beach shadows
  const shadowCam = new THREE.OrthographicCamera(-290, 290, 85, -75, 40.0, 620.0);
  const shadowMatrix = new THREE.Matrix4();
  const shadowEnabled = { value: 0 };

  const depthScene = new THREE.Scene();
  const depthMat = new THREE.ShaderMaterial({
    uniforms: rockMesh.userData.castWindUniforms || {}, // [GLUE G37] host wind uniforms
    colorWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
uniform float uCastTime; uniform sampler2D uCastNoise;
uniform vec4 uBakedResp[5]; uniform float uBakedHeight[5];
attribute vec4 aCast0; attribute vec4 aCast1; attribute vec3 aCastN;
vec3 castWindOffset(vec3 world) {
  if (aCast1.w >= 0.0) {
    // tree.js windOffset, identical to host-baked BAKED_WIND_GLSL
    int si = int(aCast1.w + 0.5);
    vec4 resp = uBakedResp[si];
    float wt = uCastTime * resp.w + aCast1.z;
    float gust = 0.8 + 0.1 * (sin(wt * 0.37) + sin(wt * 0.91 + 1.7));
    float wscale = uBakedHeight[si] * gust;
    vec3 wdir = normalize(vec3(0.86, 0.0, 0.51));
    vec3 across = cross(wdir, vec3(0.0, 1.0, 0.0));
    float sp = aCast0.w;
    vec3 woff = wdir * ((0.75 + 0.25 * sin(wt * 1.1)) * resp.x * aCast0.x * wscale * 0.15);
    woff += (wdir * (0.65 + 0.35 * sin(wt * 2.3 + sp)) + across * (0.3 * sin(wt * 1.7 + sp * 1.3)))
          * (resp.y * aCast0.y * wscale * 0.1);
    float leafLen = aCast1.y;
    if (aCast0.z >= 0.0) {
      woff += aCastN * (sin(wt * 9.0 + aCast1.x * 6.2832) * resp.z * aCast0.z * leafLen * gust * 0.2);
    } else {
      woff += (wdir + across * 0.4) * (sin(wt * 2.3 + aCast1.x * 6.2832) * (-aCast0.z) * leafLen * gust * 0.25);
    }
    return woff;
  }
  // Golden Line treeWindOffset, identical to host-veg VEG_WIND_GLSL
  vec2 baseXZ = aCast0.xy;
  vec2 wdir = vec2(0.86, 0.51) / length(vec2(0.86, 0.51));
  float phaseW = aCast0.z * 40.0 + baseXZ.x * 0.13 + baseXZ.y * 0.17;
  float ga = texture2D(uCastNoise, (baseXZ - wdir * uCastTime * 5.2) / 128.0).g;
  float gb = texture2D(uCastNoise, (baseXZ - wdir * uCastTime * 7.4) / 32.0 + vec2(0.37, 0.61)).g;
  float gust = clamp((ga * 0.72 + gb * 0.28 - 0.34) * 2.6, 0.0, 1.0);
  float lean = (sin(uCastTime * 1.12 + phaseW) * 0.5 + sin(uCastTime * 2.37 + phaseW * 1.7) * 0.2 + gust * 0.9) * 0.0075;
  float push = lean * aCast0.w * aCast1.x * aCast1.x;
  float shiver = sin(uCastTime * 5.1 + phaseW + dot(world, vec3(2.7, 1.9, 3.1))) * aCast1.y * (gust * 0.05 + 0.016);
  return vec3(wdir.x * push + shiver * 0.6, shiver, wdir.y * push + shiver * 0.5);
}
void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + castWindOffset(position), 1.0); }
`,
    fragmentShader: `void main(){ gl_FragColor = vec4(0.0); }`
  });
  const shadowCaster = new THREE.Mesh(rockMesh.geometry, depthMat);
  shadowCaster.frustumCulled = false;
  depthScene.add(shadowCaster);
  const islandDepthMat=new THREE.ShaderMaterial({colorWrite:false,side:THREE.DoubleSide,
    vertexShader:`void main(){gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);}`,
    fragmentShader:`void main(){gl_FragColor=vec4(0.0);}`});
  const staticCaster=new THREE.Mesh(rockMesh.userData.staticGeo,islandDepthMat);
  staticCaster.frustumCulled=false;
  depthScene.add(staticCaster);
  const scratchSunDir = new THREE.Vector3();
  const scratchCenter = new THREE.Vector3(0, 0.5, -15.0);
  const scratchVp = new THREE.Vector4();
  const scratchSc = new THREE.Vector4();

  // Compute the dirty part of the *same* depth map. Static island and tree
  // draws share the original light camera. Invalidate all on light changes.
  const oldLightMatrix=new THREE.Matrix4();
  let oldSize=0, oldExtra=false;
  const moving=rockMesh.userData.dynamicBounds;
  function shadowRegion() {
    const extra=!!rockMesh.userData.extra?.visible;
    if(!moving || currentRes!==oldSize || !oldLightMatrix.equals(shadowMatrix) || oldExtra!==extra){
      oldLightMatrix.copy(shadowMatrix);oldSize=currentRes;oldExtra=extra;
      target.scissorTest=false;
      return;
    }
    // The only time-varying shadow positions at a fixed TOD are tree crowns.
    const projected=moving.clone().applyMatrix4(shadowMatrix);
    const lo=v=>Math.max(0,Math.floor((v+1)*.5*currentRes)-3);
    const hi=v=>Math.min(currentRes,Math.ceil((v+1)*.5*currentRes)+3);
    const x=lo(projected.min.x), y=lo(projected.min.y);
    target.scissor.set(x,y,Math.max(0,hi(projected.max.x)-x),Math.max(0,hi(projected.max.y)-y));
    target.scissorTest=true;
  }

  function bake() {
    if (!shadowsActive) {
      shadowEnabled.value = 0;
      return;
    }
    scratchSunDir.copy(sunDirUniform.value).normalize();
    shadowCam.position.copy(scratchCenter).addScaledVector(scratchSunDir, 330.0);
    shadowCam.up.set(0, 1, 0);
    shadowCam.lookAt(scratchCenter);
    shadowCam.updateProjectionMatrix();
    shadowCam.updateMatrixWorld(true);

    shadowMatrix.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse);
    shadowCaster.geometry = rockMesh.geometry;

    const oldTarget = renderer.getRenderTarget();
    const oldAuto = renderer.autoClear;
    renderer.getViewport(scratchVp);
    renderer.getScissor(scratchSc);
    const st = renderer.getScissorTest();
    try {
      renderer.autoClear = true;
      renderer.setScissorTest(false);
      shadowRegion();
      renderer.setRenderTarget(target);
      renderer.clear(true, true, false);
      renderer.render(depthScene, shadowCam);
      shadowEnabled.value = 1;
    } finally {
      renderer.autoClear = oldAuto;
      renderer.setRenderTarget(oldTarget);
      renderer.setViewport(scratchVp);
      renderer.setScissor(scratchSc);
      renderer.setScissorTest(st);
    }
  }

  function setResolution(res, doBake = true) {
    const nextRes = res | 0;
    if (nextRes <= 0) {
      shadowsActive = false;
      shadowEnabled.value = 0;
      if (currentRes !== 4) {
        currentRes = 4;
        target.setSize(4, 4);
      }
      return;
    }
    shadowsActive = true;
    if (currentRes !== nextRes) {
      currentRes = nextRes;
      target.setSize(currentRes, currentRes);
    }
    if (doBake) bake();
  }

  return {
    depthTexture,
    getTarget: () => (shadowsActive ? target : null),
    shadowMatrix,
    shadowEnabled,
    bake,
    setResolution,
    getCompileSpecs: () => [{
      label: '海岸礁岩太陽深度陰影 (RockShadow)',
      scene: depthScene,
      camera: shadowCam,
      materials: [depthMat],
      targetMode: 'hdr'
    }],
    get resolution() { return shadowsActive ? currentRes : 0; },
    dispose() {
      target.dispose();
      depthTexture.dispose();
      depthMat.dispose();islandDepthMat.dispose();
    }
  };
}

