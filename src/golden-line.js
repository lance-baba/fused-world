
// [GLUE] The NSO three-bundle declares Uint16/Uint32BufferAttribute as
// top-level classes but omits them from its trimmed THREE namespace;
// Golden Line geometry code accesses them via THREE.* — re-attach them.
Object.assign(THREE, { Uint16BufferAttribute, Uint32BufferAttribute });
{ // ===== Golden Line original modules (block-scoped, see glue note) =====

// ===== golden-line core/rng.js (verbatim, imports/exports stripped) =====
// Deterministic hashing and random streams. The worker and the main thread must agree exactly.

function hash32(a, b = 0, c = 0) {
  let h = 0x9e3779b9 ^ Math.imul(a | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= Math.imul(b | 0, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  h ^= Math.imul(c | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 16), 0x165667b1);
  return (h ^ (h >>> 15)) >>> 0;
}

/** Uniform [0,1) from integer coordinates. */
const hashFloat = (a, b = 0, c = 0) => hash32(a, b, c) / 4294967296;

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Rng {
  constructor(seed) { this.next = mulberry32(seed); }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  sign() { return this.next() < 0.5 ? -1 : 1; }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
}


// ===== golden-line core/math.js (verbatim, imports/exports stripped) =====
// Small math helpers shared by the main thread and the chunk workers.
const PI = Math.PI;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const saturate = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => saturate((v - a) / (b - a));
/** GLSL-style smoothstep. Also works with edge0 > edge1 (falling edge). */
const smoothstep = (e0, e1, v) => {
  const t = saturate((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const smootherstep = (e0, e1, v) => {
  const t = saturate((v - e0) / (e1 - e0));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** 1 inside [a, b], easing to 0 over `fade` metres outside. */
const bandEnvelope = (v, a, b, fade) => smoothstep(a - fade, a, v) * (1 - smoothstep(b, b + fade, v));
const deg = (d) => (d * Math.PI) / 180;
/** sRGB byte hex to linear RGB triple (vertex colours are interpreted as linear). */
const lin = (hex) => {
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => v / 255);
  return c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
};
const mix3 = (out, a, b, t) => {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
};


// ===== golden-line world/config.js (verbatim, imports/exports stripped) =====
// World-wide constants shared by every system.


const SEED = 1927;
const CHUNK_LEN = 200;            // metres of line per streamed chunk
const ORIGIN_STEP = 1024;         // floating origin snaps by this; every world-space pattern must tile in a divisor of it
const START_Z = 1675;             // where the opening shot begins: the lake is already in view
const LAYOUT_BEGIN_Z = -2000;

// The first view is composed like a film set: standing wheat from the cinders out on the near side; on the
// sun side a strip of wheat, a lane with a broken line of poplars whose long shadows rake back across the
// field, a green crop and a hedge. Lateral figures are metres from the line (+ is the sun side).
const OPENING_STRETCH = { z0: 1545, z1: 2110, near: -78, lane: 25, green: 38, hedge: 60.5, far: 64 };

// One sun drives sky, light, shadows, haze, water glitter and the baked terrain horizon shadows.
// Azimuth is measured from +Z (direction of travel) toward +X. Only elevation changes over time.
const SUN_AZIMUTH = deg(38);
const SUN_DIR_XZ = [Math.sin(SUN_AZIMUTH), Math.cos(SUN_AZIMUTH)];

// Track geometry (metres). Y(z) is the height of the rail head.
const GAUGE = 1.435;
const RAIL_HEAD_W = 0.07;
const RAIL_CENTRE = GAUGE / 2 + RAIL_HEAD_W / 2;
const SLEEPER_TOP = -0.17;        // relative to rail head
const BALLAST_TOP = -0.22;
const FORMATION = -0.78;          // terrain level under the ballast prism

// Tunnel bore cross-section (relative to rail head).
const TUNNEL_HALF_W = 5.0;
const TUNNEL_SPRING = 3.0;        // wall height before the semicircular arch starts
const TUNNEL_CROWN = TUNNEL_SPRING + TUNNEL_HALF_W;
const TUNNEL_COVER = 11.0;        // natural ground must be this far above the rail at the portal
const PORTAL_HALF_W = 9.0;        // stone facade half-width; terrain quads inside it at the portal are omitted

// Lateral reach of the terrain on each side of the line.
const TERRAIN_HALF_W = 2600;

// Ground data window used by grass/wheat: lateral offsets -128..128 m around the line.
const GROUND_HALF_D = 128;
const GROUND_COLS = 257;          // 1 m spacing laterally
const GROUND_ROW_STEP = 2;        // metres along the line
const GROUND_ROWS = CHUNK_LEN / GROUND_ROW_STEP + 1;

const TREE = { SPRUCE: 0, PINE: 1, OAK: 2, POPLAR: 3, BUSH: 4 };
const TREE_TYPES = 5;
const TREE_STRIDE = 8;            // x, y, z (chunk-local), scale, yaw, tint, seed, horizonTan
const TREE_CELL = 50;

// Spacing of the quarter-mile posts (also read by the trackside camera, which keeps clear of them).
const MILE_QUARTER = 402.34;
// Telegraph poles along the line. The trackside camera frames one, so it needs the same figure.
const POLE_SPACING = 46;


// ===== golden-line render/noise-textures.js (verbatim, imports/exports stripped) =====
// Tileable noise baked once at start-up. Sampling a mipmapped texture is far cheaper and cleaner
// than evaluating fractal noise per pixel. About 0.2 s on the CPU, done once.
//
// World-space users MUST pick tile sizes that divide 1024 m, so the floating origin never shifts a pattern.



const SIZE = 512;

function lattice(period, seed) {
  const rand = mulberry32(seed);
  const v = new Float32Array(period * period);
  for (let i = 0; i < v.length; i++) v[i] = rand();
  return v;
}

function periodicValue(table, period, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const x0 = ((xi % period) + period) % period, y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = table[y0 * period + x0], b = table[y0 * period + x1];
  const c = table[y1 * period + x0], d = table[y1 * period + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Fractal sum over one tile; `base` is the number of cells across the tile at the first octave. */
function fbmField(base, octaves, gain, seed) {
  const tables = [];
  for (let o = 0; o < octaves; o++) tables.push(lattice(base << o, seed + o * 101));
  const out = new Float32Array(SIZE * SIZE);
  let min = 1e9, max = -1e9;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let sum = 0, amp = 1, norm = 0;
      for (let o = 0; o < octaves; o++) {
        const period = base << o;
        sum += amp * periodicValue(tables[o], period, (x / SIZE) * period, (y / SIZE) * period);
        norm += amp; amp *= gain;
      }
      const v = sum / norm;
      out[y * SIZE + x] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - min) / (max - min);
  return out;
}

/** Tileable cellular noise: distance to the nearest jittered point, 0 at the point. */
function cellField(cells, seed) {
  const rand = mulberry32(seed);
  const pts = new Float32Array(cells * cells * 2);
  for (let i = 0; i < pts.length; i++) pts[i] = rand();
  const out = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const px = (x / SIZE) * cells, py = (y / SIZE) * cells;
      const ix = Math.floor(px), iy = Math.floor(py);
      let best = 9;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = (ix + dx + cells) % cells, cy = (iy + dy + cells) % cells;
          const k = (cy * cells + cx) * 2;
          const ex = ix + dx + pts[k] - px, ey = iy + dy + pts[k + 1] - py;
          const dist = ex * ex + ey * ey;
          if (dist < best) best = dist;
        }
      }
      out[y * SIZE + x] = Math.min(1, Math.sqrt(best));
    }
  }
  return out;
}

function makeTexture(channels) {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let c = 0; c < 4; c++) for (let i = 0; i < SIZE * SIZE; i++) data[i * 4 + c] = Math.round(channels[c][i] * 255);
  const tex = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * noise:  R broad fbm (5 octaves from 4 cells), G medium fbm (from 16 cells),
 *         B fine grain (from 64 cells),         A cellular distance (24 cells)
 * normal: RG = slope of the medium field, B = slope-friendly height of the fine field, A = fine fbm
 */
function createNoiseTextures() {
  const broad = fbmField(4, 6, 0.55, 11);
  const medium = fbmField(16, 5, 0.55, 23);
  const fine = fbmField(64, 3, 0.62, 37);
  const cells = cellField(24, 51);

  const sx = new Float32Array(SIZE * SIZE), sy = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      const dx = medium[y * SIZE + ((x + 2) % SIZE)] - medium[y * SIZE + ((x + SIZE - 2) % SIZE)];
      const dy = medium[((y + 2) % SIZE) * SIZE + x] - medium[((y + SIZE - 2) % SIZE) * SIZE + x];
      sx[i] = Math.max(0, Math.min(1, 0.5 + dx * 2.6));
      sy[i] = Math.max(0, Math.min(1, 0.5 + dy * 2.6));
    }
  }
  const fine2 = fbmField(128, 2, 0.6, 71);
  return {
    noise: makeTexture([broad, medium, fine, cells]),
    normal: makeTexture([sx, sy, fine, fine2]),
  };
}


// ===== golden-line render/timeofday.js (verbatim, imports/exports stripped) =====
// Time of day as one continuous track: golden hour → sunset → dusk → blue hour.
// Every value that depends on the hour is keyed here so sun, sky, haze and lamps always agree.



const COLOR_KEYS = [
  'sunColor', 'skyZenith', 'skyMid', 'skyHorizonSun', 'skyHorizonAway', 'skyGlow',
  'fogSun', 'fogAway', 'hemiSky', 'hemiGround', 'cloudLit', 'cloudShade',
];

// t, then numbers, then sRGB colours. `groundFill` scales how much sky light reaches the ground and the
// crop (they shade themselves): low while the sun is up, so that sunlit and shaded ground stand well apart.
const KEYS = [
  {
    t: 0.0, sunElevation: 11.0, sunIntensity: 5.4, hemiIntensity: 1.0, groundFill: 0.64, fogDensity: 0.00019, valleyDensity: 0.0017,
    exposure: 0.98, lamps: 0.0, cloudAmount: 0.46, glow: 1.0, stars: 0,
    sunColor: 0xffc683, skyZenith: 0x537aa9, skyMid: 0xa8b2bb, skyHorizonSun: 0xf6cd98, skyHorizonAway: 0xe3cbac, skyGlow: 0xffbd72,
    fogSun: 0xe9bd8c, fogAway: 0xc3b1a6, hemiSky: 0xb3bbd2, hemiGround: 0x97744a, cloudLit: 0xffe0b6, cloudShade: 0x93929f,
  },
  {
    t: 0.24, sunElevation: 6.2, sunIntensity: 5.0, hemiIntensity: 0.92, groundFill: 0.68, fogDensity: 0.00021, valleyDensity: 0.0021,
    exposure: 1.02, lamps: 0.0, cloudAmount: 0.48, glow: 1.15, stars: 0,
    sunColor: 0xffac5e, skyZenith: 0x48699c, skyMid: 0x949db2, skyHorizonSun: 0xffbd78, skyHorizonAway: 0xc4aca8, skyGlow: 0xffa653,
    fogSun: 0xea9f68, fogAway: 0xa19dac, hemiSky: 0x93a8d2, hemiGround: 0x7f5b3c, cloudLit: 0xffc08a, cloudShade: 0x7f7890,
  },
  {
    t: 0.46, sunElevation: 1.8, sunIntensity: 2.9, hemiIntensity: 1.12, groundFill: 0.84, fogDensity: 0.00022, valleyDensity: 0.0022,
    exposure: 1.12, lamps: 0.3, cloudAmount: 0.5, glow: 1.25, stars: 0,
    sunColor: 0xff7a34, skyZenith: 0x3d5880, skyMid: 0x8a8b92, skyHorizonSun: 0xff8c44, skyHorizonAway: 0x93809e, skyGlow: 0xff7a30,
    fogSun: 0xd57a52, fogAway: 0x7a7494, hemiSky: 0x978cb4, hemiGround: 0x77492f, cloudLit: 0xff8d58, cloudShade: 0x584f73,
  },
  {
    t: 0.6, sunElevation: -1.2, sunIntensity: 0.62, hemiIntensity: 0.9, groundFill: 1.0, fogDensity: 0.00022, valleyDensity: 0.002,
    exposure: 1.24, lamps: 0.78, cloudAmount: 0.5, glow: 0.9, stars: 0.08,
    sunColor: 0xff6a46, skyZenith: 0x233763, skyMid: 0x51598a, skyHorizonSun: 0xe8784e, skyHorizonAway: 0x5d628c, skyGlow: 0xf2663a,
    fogSun: 0x9c6366, fogAway: 0x51587c, hemiSky: 0x6674ae, hemiGround: 0x332a33, cloudLit: 0xe97a6a, cloudShade: 0x353a5c,
  },
  {
    t: 0.78, sunElevation: -4.2, sunIntensity: 0.3, hemiIntensity: 0.84, groundFill: 1.0, fogDensity: 0.0002, valleyDensity: 0.0017,
    exposure: 1.38, lamps: 1.0, cloudAmount: 0.46, glow: 0.55, stars: 0.4,
    sunColor: 0x8a8fd0, skyZenith: 0x142348, skyMid: 0x2e3d6c, skyHorizonSun: 0x9c6270, skyHorizonAway: 0x34426c, skyGlow: 0xb05a58,
    fogSun: 0x584a66, fogAway: 0x2f3b61, hemiSky: 0x4d609c, hemiGround: 0x1d1c28, cloudLit: 0x84607a, cloudShade: 0x222b4a,
  },
  {
    t: 1.0, sunElevation: -7.5, sunIntensity: 0.26, hemiIntensity: 0.76, groundFill: 1.0, fogDensity: 0.00018, valleyDensity: 0.0014,
    exposure: 1.5, lamps: 1.0, cloudAmount: 0.42, glow: 0.28, stars: 0.85,
    sunColor: 0x7c8cc8, skyZenith: 0x0b1634, skyMid: 0x1c2a54, skyHorizonSun: 0x574a6c, skyHorizonAway: 0x212e55, skyGlow: 0x5c4668,
    fogSun: 0x35344f, fogAway: 0x1f2a4a, hemiSky: 0x394c86, hemiGround: 0x141520, cloudLit: 0x453e60, cloudShade: 0x161d38,
  },
];

const NUMBER_KEYS = Object.keys(KEYS[0]).filter((k) => k !== 't' && !COLOR_KEYS.includes(k));

// Seconds spent crossing each stretch of the day (golden hour lingers).
const PACE = [
  { to: 0.46, seconds: 235 },
  { to: 0.78, seconds: 165 },
  { to: 1.0, seconds: 110 },
];
const HOLD_SECONDS = 70;

function createTimeOfDay({ start = 0.04, speed = 1 } = {}) {
  const linear = KEYS.map((k) => {
    const out = { ...k };
    for (const name of COLOR_KEYS) out[name] = new THREE.Color(k[name]); // THREE.Color stores linear RGB
    return out;
  });
  const state = { t: start, held: 0, params: {} };
  for (const name of COLOR_KEYS) state.params[name] = new THREE.Color();

  function evaluate(t) {
    const v = clamp(t, 0, 1);
    let i = 0;
    while (i < linear.length - 2 && v > linear[i + 1].t) i++;
    const a = linear[i], b = linear[i + 1];
    const f = smoothstep(0, 1, (v - a.t) / (b.t - a.t));
    const mixF = lerp((v - a.t) / (b.t - a.t), f, 0.35);
    for (const name of NUMBER_KEYS) state.params[name] = lerp(a[name], b[name], mixF);
    for (const name of COLOR_KEYS) state.params[name].copy(a[name]).lerp(b[name], mixF);
    state.params.t = v;
  }
  evaluate(start);

  return {
    params: state.params,
    get t() { return state.t; },
    set(t) { state.t = clamp(t, 0, 1); state.held = 0; evaluate(state.t); },
    speed,
    update(dt) {
      const step = dt * this.speed;
      if (state.t >= 1) { state.held += step; return; }
      const leg = PACE.find((p) => state.t < p.to) || PACE[PACE.length - 1];
      const from = PACE[PACE.indexOf(leg) - 1]?.to ?? 0;
      state.t = Math.min(1, state.t + (step * (leg.to - from)) / leg.seconds);
      evaluate(state.t);
    },
    /** Once night has held for a while the next tunnel (or tunnel cut) rolls the clock back to gold. */
    get wantsNewDay() { return state.t >= 1 && state.held > HOLD_SECONDS; },
    newDay() { state.t = 0.02; state.held = 0; evaluate(state.t); },
  };
}


// ===== golden-line vegetation/atlas.js (verbatim, imports/exports stripped) =====
// Shared helpers for the procedural alpha atlases: coverage-preserving mipmaps with colour dilation.
// Plain box-filtered alpha makes alpha-tested foliage thin out and vanish with distance, so every
// level is re-scaled per cell until it keeps the same share of opaque texels as the full-size art.


/** cells: [{x,y,w,h}] in level-0 texels. Returns a three DataTexture with a hand-built mip chain. */
function makeCoverageTexture(rgba, width, height, cells, { levels = 7, cutoff = 0.5, anisotropy = 4, colorSpace = THREE.NoColorSpace, wrap = false } = {}) {
  const chain = [{ data: rgba, width, height }];
  // Level 0 coverage per cell is the target every smaller level tries to keep.
  const cut = cutoff * 255;
  const target = cells.map((c) => {
    let n = 0;
    for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) if (rgba[(y * width + x) * 4 + 3] > cut) n++;
    return n / (c.w * c.h);
  });
  // Colour is averaged weighted by alpha so transparent texels never darken the edges.
  let prev = { data: rgba, width, height };
  for (let l = 1; l < levels; l++) {
    const w = Math.max(1, prev.width >> 1), h = Math.max(1, prev.height >> 1);
    const out = new Uint8Array(w * h * 4);
    const src = prev.data, sw = prev.width;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0, a = 0, wsum = 0, pr = 0, pg = 0, pb = 0;
        for (let k = 0; k < 4; k++) {
          const sx = Math.min(prev.width - 1, x * 2 + (k & 1)), sy = Math.min(prev.height - 1, y * 2 + (k >> 1));
          const o = (sy * sw + sx) * 4;
          const al = src[o + 3];
          r += src[o] * al; g += src[o + 1] * al; b += src[o + 2] * al; wsum += al; a += al;
          pr += src[o]; pg += src[o + 1]; pb += src[o + 2];
        }
        const o = (y * w + x) * 4;
        if (wsum > 0) { out[o] = r / wsum; out[o + 1] = g / wsum; out[o + 2] = b / wsum; }
        else { out[o] = pr / 4; out[o + 1] = pg / 4; out[o + 2] = pb / 4; }
        out[o + 3] = a / 4;
      }
    }
    const level = { data: out, width: w, height: h };
    chain.push(level);
    prev = level;
  }
  // Dilate colour into fully transparent texels from the next coarser level.
  for (let l = chain.length - 2; l >= 0; l--) {
    const lv = chain[l], co = chain[l + 1];
    const d = lv.data;
    for (let y = 0; y < lv.height; y++) {
      for (let x = 0; x < lv.width; x++) {
        const o = (y * lv.width + x) * 4;
        if (d[o + 3] > 8) continue;
        const cx = Math.min(co.width - 1, x >> 1), cy = Math.min(co.height - 1, y >> 1);
        const p = (cy * co.width + cx) * 4;
        d[o] = co.data[p]; d[o + 1] = co.data[p + 1]; d[o + 2] = co.data[p + 2];
      }
    }
  }
  // Rescale alpha per cell so coverage survives.
  for (let l = 1; l < chain.length; l++) {
    const lv = chain[l];
    for (let ci = 0; ci < cells.length; ci++) {
      const c = cells[ci];
      const x0 = c.x >> l, y0 = c.y >> l, x1 = Math.max(x0 + 1, (c.x + c.w) >> l), y1 = Math.max(y0 + 1, (c.y + c.h) >> l);
      const alphas = [];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) alphas.push(lv.data[(y * lv.width + x) * 4 + 3]);
      if (!alphas.length || target[ci] <= 0) continue;
      alphas.sort((a, b) => b - a);
      const keep = Math.min(alphas.length - 1, Math.max(0, Math.round(target[ci] * alphas.length) - 1));
      const threshold = Math.max(1, alphas[keep]);
      const scale = Math.min(3.2, Math.max(1, (cut + 1) / threshold));
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const o = (y * lv.width + x) * 4 + 3;
          lv.data[o] = Math.min(255, lv.data[o] * scale);
        }
      }
    }
  }
  const tex = new THREE.DataTexture(chain[0].data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mipmaps = chain;
  tex.generateMipmaps = false;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  tex.colorSpace = colorSpace;
  tex.wrapS = tex.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function canvasOf(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return { canvas, ctx };
}

/** Encodes the data channels as a CSS colour: r = luminance, g and b are free data channels. */
const enc = (r, g = 0, b = 0, a = 1) =>
  `rgba(${Math.max(0, Math.min(255, r * 255)) | 0},${Math.max(0, Math.min(255, g * 255)) | 0},${Math.max(0, Math.min(255, b * 255)) | 0},${a})`;

function readRGBA(ctx, width, height) {
  const img = ctx.getImageData(0, 0, width, height);
  return new Uint8Array(img.data.buffer.slice(0));
}


// ===== golden-line vegetation/textures.js (verbatim, imports/exports stripped) =====
// Every vegetation texture is painted in code at load.
// Foliage atlas channels: R = leaf luminance, G = yellowness (mixes the two instance colours), B = twig mask.
// Grass atlas channels:   R = luminance, G = head/petal mask, B = flower-centre mask.




const CELL = 512;
const FOLIAGE_GRID = 4;
const LEAF = {
  OAK_A: 0, OAK_B: 1, BEECH: 2, SPRUCE_A: 3,
  SPRUCE_B: 4, PINE_A: 5, PINE_B: 6, POPLAR: 7,
  BIRCH: 8, BUSH_A: 9, BUSH_B: 10, BRACKEN: 11,
  SPRUCE_TOP: 12, DENSE: 13, BARK: 14,
};

/** UV rectangle [u0, v0, u1, v1] of a foliage cell, inset to stop bleeding. v grows downward (image rows). */
function leafRect(cell) {
  const pad = 5 / (CELL * FOLIAGE_GRID);
  const cx = cell % FOLIAGE_GRID, cy = Math.floor(cell / FOLIAGE_GRID);
  return [cx / FOLIAGE_GRID + pad, cy / FOLIAGE_GRID + pad, (cx + 1) / FOLIAGE_GRID - pad, (cy + 1) / FOLIAGE_GRID - pad];
}

// ------------------------------------------------------------------ leaf shapes
function leafPath(ctx, len, wid, shape, rand) {
  // Leaf grows along +x from the petiole at the origin.
  const N = shape === 'oak' ? 16 : shape === 'tiny' ? 6 : 10;
  const pts = [];
  const phase = rand() * 6.28;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    let w;
    if (shape === 'oak') w = Math.sin(Math.PI * Math.pow(s, 0.72)) * (0.78 + 0.34 * Math.abs(Math.sin(s * Math.PI * 4.1 + phase * 0.15)));
    else if (shape === 'delta') w = Math.pow(s < 0.32 ? s / 0.32 : (1 - s) / 0.68, 0.72) * (1 + 0.06 * Math.sin(s * 34));
    else if (shape === 'birch') w = Math.pow(s < 0.36 ? s / 0.36 : (1 - s) / 0.64, 0.8) * (1 + 0.09 * Math.sin(s * 40));
    else w = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(s, 0.82))), 0.8);
    pts.push([s * len, w * wid * 0.5]);
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], -pts[i][1]);
  ctx.closePath();
}

function drawLeaf(ctx, rand, x, y, angle, len, wid, shape, lum, yellow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, -wid * 0.5, len * 0.25, wid * 0.5);
  grad.addColorStop(0, enc(lum * 1.14, yellow));
  grad.addColorStop(0.48, enc(lum * 1.02, yellow));
  grad.addColorStop(0.52, enc(lum * 0.82, yellow * 0.8));
  grad.addColorStop(1, enc(lum * 0.72, yellow * 0.8));
  ctx.fillStyle = grad;
  leafPath(ctx, len, wid, shape, rand);
  ctx.fill();
  if (len > 20) {
    ctx.strokeStyle = enc(lum * 1.3, Math.min(1, yellow + 0.2), 0, 0.75);
    ctx.lineWidth = Math.max(1, len * 0.028);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.86, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function twig(ctx, pts, w0, w1, lum = 0.45) {
  ctx.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const t = i / (pts.length - 1);
    ctx.strokeStyle = enc(lum, 0.2, 1);
    ctx.lineWidth = w0 + (w1 - w0) * t;
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    ctx.stroke();
  }
}

function bezierPts(p0, p1, p2, n = 8) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return out;
}

/** A clump of broad leaves made of several overlapping sub-masses with ragged edges. */
function broadClump(ctx, rand, { shape, leaf, aspect, count, blobs, spread, blobR, yellowBias = 0.35, squash = 1, twigs = true }) {
  const S = CELL, cx = S * 0.5, cy = S * 0.5;
  const masses = [{ x: cx, y: cy, r: blobR * 1.35 * S }];
  const a0 = rand() * 6.28;
  for (let i = 0; i < blobs; i++) {
    const a = a0 + (i / blobs) * 6.283 + (rand() - 0.5) * 0.9;
    const d = spread * S * (0.7 + 0.5 * rand());
    masses.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * squash, r: blobR * S * (0.65 + 0.55 * rand()) });
  }
  if (twigs) {
    for (let i = 1; i < masses.length; i++) {
      const m = masses[i];
      twig(ctx, bezierPts([cx + (rand() - 0.5) * 30, S * 0.8], [cx, cy], [m.x, m.y]), 7, 2, 0.4);
    }
  }
  const total = masses.reduce((s, m) => s + m.r * m.r, 0);
  const leaves = [];
  for (const m of masses) {
    const n = Math.round((count * m.r * m.r) / total);
    const tone = 0.86 + rand() * 0.28;
    const mYellow = yellowBias + (rand() - 0.5) * 0.35;
    for (let k = 0; k < n; k++) {
      const a = rand() * 6.283, q = Math.pow(rand(), 0.55);
      const x = m.x + Math.cos(a) * q * m.r, y = m.y + Math.sin(a) * q * m.r * squash;
      const depth = rand();
      leaves.push({
        x, y, a: a + (rand() - 0.5) * 1.7 + 0.35 * Math.sin(a), depth,
        lum: (0.3 + 0.58 * Math.pow(depth, 1.15)) * tone + (rand() - 0.5) * 0.14,
        yellow: Math.max(0, Math.min(1, mYellow + (rand() - 0.5) * 0.5 + depth * 0.18 - 0.08)),
      });
    }
  }
  leaves.sort((p, q) => p.depth - q.depth);
  for (const l of leaves) {
    const len = leaf * S * (0.74 + rand() * 0.5);
    // Keep the whole leaf inside the cell so no card ever shows a straight cut edge.
    const tx = l.x + Math.cos(l.a) * len, ty = l.y + Math.sin(l.a) * len;
    if (tx < 10 || tx > S - 10 || ty < 10 || ty > S - 10 || l.x < 10 || l.x > S - 10 || l.y < 10 || l.y > S - 10) continue;
    drawLeaf(ctx, rand, l.x, l.y, l.a, len, len * aspect * (0.85 + rand() * 0.3), shape, l.lum, l.yellow);
  }
}

function needle(ctx, x, y, a, len, w, lum, yellow) {
  ctx.strokeStyle = enc(lum, yellow);
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
  ctx.stroke();
}

/** A flat spruce branch seen from above: stem along +x, side shoots swept forward, dense short needles. */
function spruceSpray(ctx, rand, variant) {
  const S = CELL;
  const bend = (rand() - 0.5) * 0.05;
  const stemY = (u) => S * (0.5 + bend * Math.sin(u * Math.PI));
  ctx.lineCap = 'round';
  const shoots = [];
  for (let u = 0.03; u < 0.9; u += variant ? 0.052 : 0.044) {
    for (const side of [-1, 1]) {
      const uu = u + (rand() - 0.5) * 0.03;
      if (rand() < 0.07) continue;
      const len = S * (0.4 * Math.pow(1 - uu, 0.75) + 0.05) * (0.72 + rand() * 0.45);
      const ang = side * (0.72 + rand() * 0.36 - uu * 0.12);
      shoots.push({ u: uu, ang, len, layer: rand() });
    }
  }
  shoots.sort((a, b) => a.layer - b.layer);
  twig(ctx, [[S * 0.01, stemY(0)], [S * 0.5, stemY(0.5)], [S * 0.93, stemY(0.93)]], 11, 3, 0.4);
  const needles = (pts, tone, tipLight) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const dir = Math.atan2(y1 - y0, x1 - x0);
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.round(segLen / 4.2));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        const frac = (i + t) / (pts.length - 1);
        const tip = Math.max(0, (frac - 0.62) / 0.38) * tipLight;
        for (const side of [-1, 1]) {
          const na = dir + side * (0.5 + rand() * 0.75);
          const nl = S * (0.022 + rand() * 0.018) * (1 - frac * 0.3);
          if (x + Math.cos(na) * nl < 4 || x + Math.cos(na) * nl > S - 4 || y + Math.sin(na) * nl < 4 || y + Math.sin(na) * nl > S - 4) continue;
          needle(ctx, x, y, na, nl, 3.1, tone * (0.72 + rand() * 0.55) + tip * 0.22, 0.2 + tip * 0.7 + rand() * 0.15);
        }
      }
    }
  };
  for (const s of shoots) {
    const x = S * s.u, y = stemY(s.u);
    const ex = Math.min(S * 0.975, x + Math.cos(s.ang) * s.len), ey = Math.max(S * 0.03, Math.min(S * 0.97, y + Math.sin(s.ang) * s.len));
    const mid = [(x + ex) / 2 + s.len * 0.1, (y + ey) / 2];
    const pts = bezierPts([x, y], mid, [ex, ey], 7);
    twig(ctx, pts, 3.4, 1.4, 0.34);
    needles(pts, 0.34 + s.layer * 0.34, 0.9);
    // Secondary twiglets make the outline jagged.
    for (let k = 2; k < pts.length - 1; k += 2) {
      const [px, py] = pts[k];
      const a = s.ang + (rand() < 0.5 ? -0.8 : 0.8);
      const l2 = s.len * 0.28 * (0.6 + rand() * 0.6);
      const e2 = [Math.min(S * 0.97, px + Math.cos(a) * l2), Math.max(S * 0.03, Math.min(S * 0.97, py + Math.sin(a) * l2))];
      const p2 = [[px, py], [(px + e2[0]) / 2 + 3, (py + e2[1]) / 2], e2];
      needles(p2, 0.38 + s.layer * 0.34, 1);
    }
  }
  needles([[S * 0.05, stemY(0.05)], [S * 0.5, stemY(0.5)], [S * 0.97, stemY(0.97)]], 0.62, 0.8);
}

/** Upright conical mass used for the leader at a spruce's tip and the shaded core. */
function spruceTop(ctx, rand) {
  const S = CELL, cx = S * 0.5;
  twig(ctx, [[cx, S * 0.99], [cx, S * 0.04]], 12, 2, 0.35);
  for (let i = 0; i < 74; i++) {
    const v = Math.pow(i / 74, 0.92);
    const y = S * (0.97 - v * 0.9);
    const half = S * (0.44 * (1 - v) + 0.035) * (0.65 + rand() * 0.5);
    const side = i % 2 ? 1 : -1;
    const end = [cx + side * half, y + half * (0.22 + rand() * 0.3)];
    const pts = bezierPts([cx, y], [cx + side * half * 0.55, y - half * 0.08], end, 7);
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
      const dir = Math.atan2(y1 - y0, x1 - x0);
      for (let s = 0; s < 4; s++) {
        const t = s / 4;
        const x = x0 + (x1 - x0) * t, yy = y0 + (y1 - y0) * t;
        for (const sd of [-1, 1]) {
          const na = dir + sd * (0.6 + rand() * 0.8);
          const nl = S * (0.018 + rand() * 0.018);
          const tip = k / pts.length;
          needle(ctx, x, yy, na, nl, 3.0, 0.3 + rand() * 0.34 + tip * 0.24, 0.2 + tip * 0.4);
        }
      }
    }
  }
}

/** Scots pine: several upturned shoots, each ending in a brush of long paired needles. */
function pineTuft(ctx, rand, variant) {
  const S = CELL;
  const root = [S * 0.5, S * 0.86];
  const n = variant ? 11 : 9;
  const shoots = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 3.5 + (rand() - 0.5) * 0.35;
    const len = S * (0.16 + rand() * 0.2);
    const end = [root[0] + Math.cos(a) * len * 1.22, root[1] - S * 0.12 + Math.sin(a) * len * 0.95];
    shoots.push({ end, a, layer: rand() });
  }
  shoots.push({ end: [S * 0.5, S * 0.48], a: -Math.PI / 2, layer: 0.9 });
  shoots.push({ end: [S * 0.38, S * 0.62], a: -2.2, layer: 0.2 });
  shoots.push({ end: [S * 0.64, S * 0.6], a: -0.9, layer: 0.4 });
  shoots.sort((p, q) => p.layer - q.layer);
  ctx.lineCap = 'round';
  for (const s of shoots) {
    const mid = [(root[0] + s.end[0]) / 2, (root[1] + s.end[1]) / 2 + S * 0.05];
    const pts = bezierPts(root, mid, s.end, 8);
    twig(ctx, pts, 8, 3.5, 0.42);
    const tone = 0.34 + s.layer * 0.36;
    for (let k = 0; k < 150; k++) {
      const t = 0.5 + Math.pow(rand(), 0.7) * 0.5;
      const i = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
      const f = t * (pts.length - 1) - i;
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
      const a = s.a + (rand() - 0.5) * (t > 0.92 ? 3.4 : 2.5);
      const l = S * (0.085 + rand() * 0.085);
      const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
      if (ex < 6 || ex > S - 6 || ey < 6 || ey > S - 6) continue;
      const lum = tone * (0.7 + rand() * 0.6) + (t - 0.5) * 0.25;
      needle(ctx, x, y, a, l, 2.5, lum, 0.25 + rand() * 0.3 + (t - 0.7) * 0.5);
    }
  }
}

function birchStrands(ctx, rand) {
  const S = CELL;
  const strands = [];
  for (let i = 0; i < 17; i++) {
    const x = S * (0.14 + 0.72 * ((i + rand()) / 17));
    const y = S * (0.04 + rand() * 0.26 + Math.abs(x / S - 0.5) * 0.18);
    strands.push({ x, y, len: S * (0.38 + rand() * 0.34), sway: (rand() - 0.5) * 0.24, layer: rand() });
  }
  strands.sort((a, b) => a.layer - b.layer);
  twig(ctx, bezierPts([S * 0.5, S * 0.02], [S * 0.34, S * 0.06], [S * 0.14, S * 0.25]), 5, 2, 0.35);
  twig(ctx, bezierPts([S * 0.5, S * 0.02], [S * 0.66, S * 0.06], [S * 0.86, S * 0.25]), 5, 2, 0.35);
  for (const s of strands) {
    const end = [s.x + s.sway * S, Math.min(S * 0.93, s.y + s.len)];
    const pts = bezierPts([s.x, s.y], [s.x + (s.x - S * 0.5) * 0.18, s.y + s.len * 0.4], end, 12);
    twig(ctx, pts, 2.4, 1, 0.34);
    for (let i = 1; i < pts.length; i++) {
      for (let k = 0; k < 3; k++) {
        const [x, y] = pts[i];
        const side = (i + k) % 2 ? 1 : -1;
        const a = Math.PI / 2 + side * (0.35 + rand() * 1.0);
        const len = S * (0.04 + rand() * 0.024);
        const lx = x + (rand() - 0.5) * 14, ly = y + (rand() - 0.5) * 20;
        if (lx < 16 || lx > S - 16 || ly > S - 40 || ly < 10) continue;
        drawLeaf(ctx, rand, lx, ly, a, len, len * 0.74, 'birch', 0.42 + s.layer * 0.34 + rand() * 0.22, 0.3 + rand() * 0.6);
      }
    }
  }
}

function bracken(ctx, rand) {
  const S = CELL;
  const root = [S * 0.5, S * 0.95];
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const a = ((i + 0.5) / fronds - 0.5) * 2.5 + (rand() - 0.5) * 0.25;
    const len = S * (0.48 + rand() * 0.3);
    const mid = [root[0] + Math.sin(a) * len * 0.45, root[1] - Math.cos(a) * len * 0.85];
    const end = [root[0] + Math.sin(a) * len * 0.75, root[1] - Math.cos(a) * len * 0.72];
    const pts = bezierPts(root, mid, end, 14);
    twig(ctx, pts, 4, 1, 0.5);
    const tone = 0.4 + rand() * 0.45;
    const yel = rand();
    for (let k = 2; k < pts.length; k++) {
      const t = k / pts.length;
      const [x, y] = pts[k];
      const dir = Math.atan2(y - pts[k - 1][1], x - pts[k - 1][0]);
      const l = S * 0.13 * Math.sin(Math.PI * Math.min(0.98, t * 0.92 + 0.06)) * (0.8 + rand() * 0.35);
      for (const side of [-1, 1]) {
        const la = dir + side * (0.95 + rand() * 0.2);
        const ex = x + Math.cos(la) * l, ey = y + Math.sin(la) * l;
        if (ex < 8 || ex > S - 8 || ey < 8 || ey > S - 8) continue;
        drawLeaf(ctx, rand, x, y, la, l, l * 0.3, 'oak', tone * (0.85 + rand() * 0.3), yel);
      }
    }
  }
}

function barkSwatch(ctx, rand) {
  const S = CELL;
  ctx.fillStyle = enc(0.52);
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const x = rand() * S, y = rand() * S;
    ctx.strokeStyle = enc(0.25 + rand() * 0.65, 0, 0, 0.75);
    ctx.lineWidth = 2 + rand() * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 18, y + 20 + rand() * 90);
    ctx.stroke();
  }
}

function createFoliageAtlas() {
  const size = CELL * FOLIAGE_GRID;
  const { ctx } = canvasOf(size, size);
  const paint = [
    (r) => broadClump(ctx, r, { shape: 'oak', leaf: 0.118, aspect: 0.62, count: 235, blobs: 6, spread: 0.24, blobR: 0.15, yellowBias: 0.32 }),
    (r) => broadClump(ctx, r, { shape: 'oak', leaf: 0.112, aspect: 0.6, count: 175, blobs: 7, spread: 0.27, blobR: 0.12, yellowBias: 0.46 }),
    (r) => broadClump(ctx, r, { shape: 'oval', leaf: 0.092, aspect: 0.64, count: 290, blobs: 7, spread: 0.24, blobR: 0.14, yellowBias: 0.4 }),
    (r) => spruceSpray(ctx, r, 0),
    (r) => spruceSpray(ctx, r, 1),
    (r) => pineTuft(ctx, r, 0),
    (r) => pineTuft(ctx, r, 1),
    (r) => broadClump(ctx, r, { shape: 'delta', leaf: 0.074, aspect: 0.82, count: 330, blobs: 6, spread: 0.23, blobR: 0.14, yellowBias: 0.45, squash: 1.2 }),
    (r) => birchStrands(ctx, r),
    (r) => broadClump(ctx, r, { shape: 'oval', leaf: 0.066, aspect: 0.62, count: 470, blobs: 8, spread: 0.25, blobR: 0.13, yellowBias: 0.34 }),
    (r) => broadClump(ctx, r, { shape: 'delta', leaf: 0.062, aspect: 0.7, count: 390, blobs: 8, spread: 0.27, blobR: 0.12, yellowBias: 0.55 }),
    (r) => bracken(ctx, r),
    (r) => spruceTop(ctx, r),
    (r) => broadClump(ctx, r, { shape: 'oval', leaf: 0.075, aspect: 0.7, count: 520, blobs: 7, spread: 0.23, blobR: 0.17, yellowBias: 0.38, twigs: false }),
    (r) => barkSwatch(ctx, r),
  ];
  const cells = [];
  paint.forEach((fn, i) => {
    const x = (i % FOLIAGE_GRID) * CELL, y = Math.floor(i / FOLIAGE_GRID) * CELL;
    cells.push({ x, y, w: CELL, h: CELL });
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, CELL, CELL);
    ctx.clip();
    ctx.translate(x, y);
    fn(mulberry32(1000 + i * 77));
    ctx.restore();
  });
  const rgba = readRGBA(ctx, size, size);
  return makeCoverageTexture(rgba, size, size, cells, { levels: 7, cutoff: 0.45, anisotropy: 4 });
}

// ------------------------------------------------------------------ bark (opaque, tiles vertically)
function periodicNoise(seed, px, py) {
  const rand = mulberry32(seed);
  const t = new Float32Array(px * py);
  for (let i = 0; i < t.length; i++) t[i] = rand();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py;
    const x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = t[y0 * px + x0], b = t[y0 * px + x1], c = t[y1 * px + x0], d = t[y1 * px + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/** Four bark strips side by side: oak, pine plates, birch, spruce scales. R = luminance, G = dark marks. */
function createBarkTexture() {
  const W = 1024, H = 1024, SW = 256;
  const data = new Uint8Array(W * H * 4);
  const n1 = periodicNoise(5, 16, 16), n2 = periodicNoise(9, 32, 64), n3 = periodicNoise(13, 64, 256);
  const n4 = periodicNoise(21, 8, 32), n5 = periodicNoise(23, 12, 24);
  const rand = mulberry32(41);
  // Voronoi plates for pine and spruce bark.
  const plates = (cols, rows, seed) => {
    const r = mulberry32(seed);
    const pts = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pts.push([r(), r(), r()]);
    return (u, v) => {
      const x = u * cols, y = v * rows;
      const ix = Math.floor(x), iy = Math.floor(y);
      let f1 = 9, f2 = 9, id = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = (ix + dx + cols * 4) % cols, cy = (iy + dy + rows * 4) % rows;
          const p = pts[cy * cols + cx];
          const ex = ix + dx + p[0] - x, ey = (iy + dy + p[1] - y) * 0.7;
          const d = Math.hypot(ex, ey);
          if (d < f1) { f2 = f1; f1 = d; id = p[2]; } else if (d < f2) f2 = d;
        }
      }
      return [f2 - f1, id];
    };
  };
  const pine = plates(8, 9, 3), spruce = plates(10, 40, 7);
  // Birch lenticels.
  const marks = [];
  for (let i = 0; i < 240; i++) marks.push({ x: rand() * SW, y: rand() * H, w: 6 + rand() * 34, h: 1.5 + rand() * 4 });
  const patches = [];
  for (let i = 0; i < 13; i++) patches.push({ x: rand() * SW, y: rand() * H, w: 16 + rand() * 46, h: 18 + rand() * 60 });
  const wrapDist = (a, b, p) => { let d = Math.abs(a - b) % p; return d > p / 2 ? p - d : d; };
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const strip = (x / SW) | 0;
      const lx = x % SW, u = lx / SW;
      let lum = 0.6, mark = 0;
      if (strip === 0) {
        // Oak: long interlacing ridges split by deep furrows.
        const warp = (n1(u * 16, v * 16) - 0.5) * 2.6 + (n4(u * 8, v * 32) - 0.5) * 0.9;
        const ridge = Math.abs(n2(u * 11 + warp, v * 9) - 0.5) * 2;
        const crack = Math.abs(n3(u * 30 + warp * 1.7, v * 34) - 0.5) * 2;
        lum = 0.24 + Math.pow(Math.min(1, ridge * 2.1), 0.7) * 0.46 + crack * 0.2 + (n3(u * 64, v * 200) - 0.5) * 0.24;
      } else if (strip === 1) {
        // Scots pine: tall flaking plates with soft fissures and thin peeling scales.
        const [edge, id] = pine(u + (n1(u * 16, v * 16) - 0.5) * 0.16, v + (n4(u * 8, v * 32) - 0.5) * 0.05);
        const fissure = Math.min(1, edge * 2.4);
        const flake = (n2(u * 22, v * 52) - 0.5) * 0.34 + (n3(u * 52, v * 150) - 0.5) * 0.24;
        lum = 0.36 + fissure * (0.3 + id * 0.24) + flake;
      } else if (strip === 2) {
        lum = 0.86 + (n2(u * 32, v * 64) - 0.5) * 0.16 + (n4(u * 8, v * 32) - 0.5) * 0.18;
        for (const m of marks) {
          if (Math.abs(y - m.y) > m.h) continue;
          if (wrapDist(lx, m.x, SW) < m.w * 0.5 * (1 - Math.abs(y - m.y) / m.h)) { mark = 0.75; lum *= 0.45; break; }
        }
        for (const p of patches) {
          const dx = wrapDist(lx, p.x, SW) / p.w, dy = wrapDist(y, p.y, H) / p.h;
          if (dx * dx + dy * dy < 0.25 + n5(u * 12, v * 24) * 0.7) { mark = 1; lum = 0.16 + n3(u * 64, v * 256) * 0.2; break; }
        }
      } else {
        const [edge, id] = spruce(u, v);
        lum = 0.3 + Math.min(1, edge * 3) * (0.35 + id * 0.35) + (n3(u * 64, v * 256) - 0.5) * 0.24;
      }
      const o = (y * W + x) * 4;
      data[o] = Math.max(0, Math.min(255, lum * 255));
      data[o + 1] = mark * 255;
      data[o + 2] = 0;
      data[o + 3] = 255;
    }
  }
  const tex = makeCoverageTexture(data, W, H, [{ x: 0, y: 0, w: W, h: H }], { levels: 8, anisotropy: 4 });
  tex.wrapT = RepeatWrapping;
  return tex;
}


// ===== golden-line vegetation/palette.js (verbatim, imports/exports stripped) =====
// Instance colours (linear albedo), two per palette: A for the darker leaves, B for the lighter, yellower ones.
// Palettes 0..2 are blended by the tree's tint; palette 3 is the autumn accent, taken with probability `autumn`.
const PALETTES = [
  { // spruceA
    pairs: [[0.011, 0.026, 0.017], [0.034, 0.061, 0.031], [0.016, 0.032, 0.015], [0.052, 0.076, 0.029], [0.025, 0.038, 0.012], [0.071, 0.085, 0.027], [0.044, 0.032, 0.012], [0.11, 0.076, 0.026]],
    autumn: 0.02, bark: [0.07, 0.052, 0.038],
  },
  { // spruceB
    pairs: [[0.013, 0.029, 0.021], [0.042, 0.069, 0.043], [0.019, 0.036, 0.018], [0.056, 0.084, 0.033], [0.028, 0.043, 0.012], [0.082, 0.096, 0.028], [0.05, 0.036, 0.012], [0.125, 0.085, 0.025]],
    autumn: 0.025, bark: [0.07, 0.052, 0.038],
  },
  { // pineA
    pairs: [[0.019, 0.038, 0.029], [0.056, 0.083, 0.046], [0.027, 0.047, 0.025], [0.081, 0.102, 0.041], [0.036, 0.052, 0.019], [0.11, 0.118, 0.037], [0.065, 0.052, 0.018], [0.15, 0.115, 0.036]],
    autumn: 0.03, bark: [0.3, 0.115, 0.034],
  },
  { // pineB
    pairs: [[0.021, 0.041, 0.027], [0.064, 0.091, 0.044], [0.03, 0.05, 0.022], [0.09, 0.11, 0.039], [0.042, 0.058, 0.018], [0.125, 0.128, 0.036], [0.07, 0.055, 0.018], [0.16, 0.12, 0.036]],
    autumn: 0.03, bark: [0.23, 0.1, 0.036],
  },
  { // oak
    pairs: [[0.028, 0.05, 0.008], [0.092, 0.128, 0.018], [0.052, 0.067, 0.008], [0.165, 0.172, 0.022], [0.09, 0.078, 0.009], [0.27, 0.2, 0.025], [0.14, 0.055, 0.007], [0.37, 0.16, 0.018]],
    autumn: 0.09, bark: [0.09, 0.07, 0.048],
  },
  { // beech
    pairs: [[0.02, 0.046, 0.01], [0.068, 0.116, 0.02], [0.044, 0.07, 0.01], [0.135, 0.178, 0.025], [0.1, 0.092, 0.01], [0.29, 0.228, 0.025], [0.22, 0.115, 0.009], [0.52, 0.28, 0.02]],
    autumn: 0.07, bark: [0.1, 0.08, 0.058],
  },
  { // poplar
    pairs: [[0.033, 0.057, 0.012], [0.105, 0.14, 0.025], [0.062, 0.074, 0.01], [0.185, 0.185, 0.025], [0.115, 0.098, 0.012], [0.33, 0.245, 0.025], [0.26, 0.17, 0.009], [0.56, 0.38, 0.02]],
    autumn: 0.13, bark: [0.095, 0.075, 0.052],
  },
  { // birch
    pairs: [[0.07, 0.092, 0.012], [0.195, 0.215, 0.03], [0.145, 0.132, 0.012], [0.39, 0.315, 0.025], [0.25, 0.172, 0.009], [0.57, 0.4, 0.02], [0.31, 0.185, 0.006], [0.69, 0.45, 0.015]],
    autumn: 0.45, bark: [0.16, 0.145, 0.12],
  },
  { // bush
    pairs: [[0.022, 0.039, 0.008], [0.082, 0.11, 0.02], [0.046, 0.057, 0.008], [0.14, 0.145, 0.022], [0.082, 0.07, 0.01], [0.235, 0.172, 0.025], [0.095, 0.03, 0.007], [0.235, 0.083, 0.014]],
    autumn: 0.08, bark: [0.055, 0.04, 0.027],
  },
  { // bracken
    pairs: [[0.075, 0.048, 0.012], [0.2, 0.13, 0.025], [0.12, 0.05, 0.008], [0.31, 0.13, 0.018], [0.042, 0.056, 0.01], [0.125, 0.135, 0.022], [0.175, 0.075, 0.008], [0.42, 0.2, 0.02]],
    autumn: 0.3, bark: [0.06, 0.042, 0.027],
  },
];

/** Prototype choice per TREE species: [first prototype, share that takes the second]. */
const SPECIES_PROTOS = [
  [0, 0.5],   // spruce
  [2, 0.3],   // Scots pine
  [4, 0.45],  // oak / beech
  [6, 0.42],  // poplar / birch
  [8, 0.22],  // bush / bracken
];


// ===== golden-line vegetation/treegen.js (verbatim, imports/exports stripped) =====
// Grows the tree prototypes. Each prototype is described once as tubes (trunk and limbs) and foliage
// cards, then emitted as three meshes: near (separate bark and leaf geometry), mid (one merged mesh with
// fewer, larger cards) and a light caster used only by the closest shadow cascade.




const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

class Geo {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.data = []; this.col = []; this.idx = []; this.n = 0; }
  vert(p, n, u, v, d, c) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.data.push(d[0], d[1], d[2], d[3]);
    this.col.push(c[0], c[1], c[2]);
    return this.n++;
  }
  tri(a, b, c) { this.idx.push(a, b, c); }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aData', new THREE.Float32BufferAttribute(this.data, 4));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
  get triangles() { return this.idx.length / 3; }
}

// ------------------------------------------------------------------ emitters
const _t = V(), _a = V(), _b = V(), _n = V();

/** Swept tube along a polyline. `bark` = {strip, color(y)->[r,g,b], atlas:bool, ao(y)} */
function emitTube(geo, tube, sides, bark, atlas) {
  const { pts, radii } = tube;
  let frame = null;
  let length = 0;
  const rings = [];
  const rect = leafRect(LEAF.BARK);
  // One wrap around the trunk uses a 256 px strip, so one 1024 px repeat along it spans four circumferences.
  const vSpan = Math.max(0.9, Math.PI * 2 * (radii[0] * 0.8) * 4);
  for (let i = 0; i < pts.length; i++) {
    _t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    if (!frame) {
      frame = V(1, 0, 0);
      if (Math.abs(_t.x) > 0.9) frame.set(0, 0, 1);
    }
    frame.addScaledVector(_t, -frame.dot(_t)).normalize();
    const side = V().crossVectors(_t, frame).normalize();
    if (i > 0) length += pts[i].distanceTo(pts[i - 1]);
    const ring = [];
    const col = bark.color(pts[i].y, tube);
    const ao = bark.ao ? bark.ao(pts[i].y, tube) : 1;
    for (let k = 0; k <= sides; k++) {
      const ang = (k / sides) * Math.PI * 2;
      const dir = V().addScaledVector(frame, Math.cos(ang)).addScaledVector(side, Math.sin(ang));
      const p = V().copy(pts[i]).addScaledVector(dir, radii[i]);
      let u, v;
      if (atlas) {
        u = rect[0] + (rect[2] - rect[0]) * (k / sides) * 0.5;
        v = rect[1] + (rect[3] - rect[1]) * Math.min(1, (length / 14));
      } else {
        u = (tube.strip ?? bark.strip) * 0.25 + (k / sides) * 0.25;
        v = length / vSpan;
      }
      ring.push(geo.vert(p, dir, u, v, [ao, 0, 0, 1], col));
    }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k], d = rings[i + 1][k + 1];
      geo.tri(a, b, c);
      geo.tri(b, d, c);
    }
  }
}

/** Soft canopy normal: points out of the whole crown and out of its own clump, never along the card. */
function crownNormal(p, crown, clumpC, faceN, out = V()) {
  _a.set((p.x - crown.c.x) / crown.r.x, (p.y - crown.c.y) / crown.r.y, (p.z - crown.c.z) / crown.r.z).normalize();
  out.copy(_a).multiplyScalar(crown.outer ?? 0.62);
  if (clumpC) { _b.copy(p).sub(clumpC).normalize(); out.addScaledVector(_b, 0.5); }
  _n.copy(faceN);
  if (_n.dot(out) < 0) _n.negate();
  out.addScaledVector(_n, 0.22);
  out.y += 0.12;
  return out.normalize();
}

function crownShade(p, crown, clumpC) {
  const rn = Math.hypot((p.x - crown.c.x) / crown.r.x, (p.y - crown.c.y) / crown.r.y, (p.z - crown.c.z) / crown.r.z);
  const radial = smooth(0.22, 1.02, rn);
  const height = smooth(crown.c.y - crown.r.y, crown.c.y + crown.r.y * 0.6, p.y);
  let ao = (0.2 + 0.8 * radial) * (0.55 + 0.45 * height);
  if (clumpC) {
    _b.copy(p).sub(clumpC).normalize();
    ao *= 0.74 + 0.26 * (_b.y * 0.5 + 0.5);
  }
  return [Math.min(1, ao * 1.12), smooth(0.55, 1.0, rn)];
}

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A cupped quad (four triangles around a raised centre) or a flat one. `card` = {c, r, u, w, h, cell, cup, clump} */
function emitCard(geo, card, crown, scale = 1, flat = false) {
  const { c, r, u, cell } = card;
  const w = card.w * scale, h = card.h * scale;
  const rect = leafRect(cell);
  const faceN = V().crossVectors(r, u).normalize();
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const ids = [];
  const col = card.col;
  const add = (cx, cy, lift) => {
    const p = V().copy(c).addScaledVector(r, cx * w * 0.5).addScaledVector(u, cy * h * 0.5).addScaledVector(faceN, lift);
    const n = crownNormal(p, crown, card.clump, faceN);
    const [ao, outer] = crownShade(p, crown, card.clump);
    const tu = rect[0] + (rect[2] - rect[0]) * (cx * 0.5 + 0.5);
    const tv = rect[1] + (rect[3] - rect[1]) * (0.5 - cy * 0.5);
    return geo.vert(p, n, tu, tv, [ao * (card.ao ?? 1), card.flutter ?? (0.55 + 0.45 * Math.abs(cx * cy)), outer, 0], col);
  };
  for (const [cx, cy] of corners) ids.push(add(cx, cy, 0));
  const cup = flat ? 0 : (card.cup ?? 0.17) * Math.min(w, h);
  if (cup === 0) {
    geo.tri(ids[0], ids[1], ids[2]);
    geo.tri(ids[0], ids[2], ids[3]);
  } else {
    const mid = add(0, 0, cup);
    for (let i = 0; i < 4; i++) geo.tri(ids[i], ids[(i + 1) % 4], mid);
  }
}

/** A conifer branch spray: a drooping roof-shaped strip that runs from the trunk outwards. */
function emitSpray(geo, s, crown, segments, widthScale = 1) {
  const rect = leafRect(s.cell);
  const side = V().crossVectors(UP, s.dir).normalize();
  const rows = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = V().copy(s.base).addScaledVector(s.dir, s.len * t);
    // Branches sag, then lift again at the growing tip.
    p.y += s.len * (-s.droop * Math.sin(t * Math.PI * 0.62) + s.lift * t * t * t);
    const row = [];
    for (let j = -1; j <= 1; j++) {
      const q = V().copy(p).addScaledVector(side, j * s.width * 0.5 * widthScale);
      q.y -= Math.abs(j) * s.width * s.roof * widthScale;
      const outward = V(q.x, 0, q.z).normalize();
      const n = V().copy(outward).multiplyScalar(0.75).addScaledVector(UP, 0.62).addScaledVector(side, j * 0.5).normalize();
      const rn = Math.hypot((q.x) / crown.r.x, (q.z) / crown.r.z);
      const taper = 1 - Math.max(0, Math.min(1, (q.y - crown.c.y + crown.r.y) / (crown.r.y * 2)));
      const radial = smooth(0.05, 0.85, rn / Math.max(0.18, taper));
      const height = smooth(0, crown.r.y * 1.4, q.y);
      const ao = (0.24 + 0.76 * (0.35 * radial + 0.65 * t)) * (0.6 + 0.4 * height) * (j === 0 ? 0.86 : 1);
      const tu = rect[0] + (rect[2] - rect[0]) * t;
      const tv = rect[1] + (rect[3] - rect[1]) * (0.5 + j * 0.5);
      row.push(geo.vert(q, n, tu, tv, [ao, t * 0.7, smooth(0.5, 1, t), 0], s.col));
    }
    rows.push(row);
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < 2; j++) {
      const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j], d = rows[i + 1][j + 1];
      geo.tri(a, c, b);
      geo.tri(b, c, d);
    }
  }
}

// ------------------------------------------------------------------ shadow casters
// Casters are opaque ragged polygons instead of alpha cards: no texture reads in the shadow passes and
// early depth rejection works, while their toothed outlines still throw a leafy, dappled shade.
function emitFan(geo, centre, ring, col, flutter) {
  const d = [1, flutter, 0, 0];
  const mid = geo.vert(centre, UP, 0, 0, d, col);
  const ids = ring.map((p) => geo.vert(p, UP, 0, 0, d, col));
  for (let i = 0; i < ids.length; i++) geo.tri(mid, ids[i], ids[(i + 1) % ids.length]);
}

function casterLeaf(geo, card, points, scale, rand) {
  const { c, r, u } = card;
  const ring = [];
  const turn = rand() * 6.283;
  for (let i = 0; i < points; i++) {
    const a = turn + (i / points) * Math.PI * 2;
    const q = (i % 2 ? 0.42 + rand() * 0.16 : 0.84 + rand() * 0.26) * scale;
    ring.push(V().copy(c).addScaledVector(r, Math.cos(a) * q * card.w * 0.5).addScaledVector(u, Math.sin(a) * q * card.h * 0.5));
  }
  emitFan(geo, c.clone(), ring, card.col, 0.6);
}

/** A narrow upright core card becomes a toothed cone. */
function casterCone(geo, card, rand) {
  const at = (x, y) => V().copy(card.c).addScaledVector(card.r, x * card.w * 0.5).addScaledVector(card.u, y * card.h * 0.5);
  const ring = [at(0, 1)];
  for (const side of [-1, 1]) {
    const steps = [0.45, -0.1, -0.62, -0.95];
    const half = steps.map((y, i) => {
      const w = (1 - (y + 1) / 2) * 0.82 + 0.06;
      return [at(side * w * (0.8 + rand() * 0.3), y), at(side * w * 0.45, y - 0.16)];
    }).flat();
    ring.push(...(side < 0 ? half : half.reverse()));
  }
  emitFan(geo, at(0, -0.35), ring, card.col, 0.1);
}

function casterSpray(geo, s, teeth, widthScale) {
  const side = V().crossVectors(UP, s.dir).normalize();
  const at = (t, w) => {
    const p = V().copy(s.base).addScaledVector(s.dir, s.len * t).addScaledVector(side, w * s.width * 0.5 * widthScale);
    p.y += s.len * (-s.droop * Math.sin(t * Math.PI * 0.62) + s.lift * t * t * t) - Math.abs(w) * s.width * s.roof * widthScale;
    return p;
  };
  const outline = teeth > 2
    ? [[0.2, 0.82], [0.34, 0.34], [0.52, 0.84], [0.66, 0.28], [0.8, 0.56]]
    : [[0.4, 0.84]];
  const ring = [at(0, 0)];
  for (const [t, w] of outline) ring.push(at(t, w));
  ring.push(at(1.02, 0));
  for (let i = outline.length - 1; i >= 0; i--) ring.push(at(outline[i][0], -outline[i][1]));
  emitFan(geo, at(0.46, 0), ring, s.col, 0.5);
}

/** Outline of the whole tree as the sun sees it, for the far cascade: widest reach in each height band. */
function silhouette(geos, height) {
  const bands = 11;
  const reach = new Float32Array(bands);
  for (const geo of geos) {
    for (let i = 0; i < geo.pos.length; i += 3) {
      const y = geo.pos[i + 1];
      const b = Math.max(0, Math.min(bands - 1, Math.floor((y / height) * bands)));
      reach[b] = Math.max(reach[b], Math.abs(geo.pos[i]));
    }
  }
  const position = [], index = [];
  for (let b = 0; b <= bands; b++) {
    const y = (b / bands) * height;
    const w = b === bands ? 0.05 : (reach[b] * 0.8 + (b > 0 ? reach[b - 1] : reach[b]) * 0.1) * (b % 2 ? 1 : 0.84);
    position.push(-w, y, 0, w, y, 0);
    if (b < bands) {
      const a = b * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  return g;
}

// ------------------------------------------------------------------ growth helpers
class Grower {
  constructor(seed) {
    this.rand = mulberry32(seed);
    this.tubes = [];       // {pts, radii, level, strip}
    this.cards = [];       // near cards
    this.midCards = [];
    this.sprays = [];
    this.midSprays = [];
  }
  range(a, b) { return a + (b - a) * this.rand(); }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  unit(out = V()) {
    const z = this.range(-1, 1), a = this.range(0, Math.PI * 2), r = Math.sqrt(1 - z * z);
    return out.set(r * Math.cos(a), z, r * Math.sin(a));
  }
  /** [hue jitter, brightness jitter, hand-over order between detail levels] */
  jitterColor() { return [this.range(-1, 1), this.range(-1, 1), this.rand()]; }

  /** A bending limb from `start` heading `dir`, curving toward `pull`. */
  limb(start, dir, length, r0, r1, { segments = 4, pull = UP, strength = 0.18, wander = 0.14, level = 1, strip } = {}) {
    const pts = [start.clone()];
    const radii = [r0];
    const d = dir.clone().normalize();
    const p = start.clone();
    for (let i = 1; i <= segments; i++) {
      d.addScaledVector(pull, strength).addScaledVector(this.unit(), wander).normalize();
      p.addScaledVector(d, length / segments);
      pts.push(p.clone());
      radii.push(r0 + (r1 - r0) * (i / segments));
    }
    const tube = { pts, radii, level, strip };
    this.tubes.push(tube);
    return tube;
  }

  pointOn(tube, t, out = V()) {
    const f = t * (tube.pts.length - 1);
    const i = Math.min(tube.pts.length - 2, Math.floor(f));
    return out.copy(tube.pts[i]).lerp(tube.pts[i + 1], f - i);
  }
  radiusOn(tube, t) {
    const f = t * (tube.radii.length - 1);
    const i = Math.min(tube.radii.length - 2, Math.floor(f));
    return tube.radii[i] + (tube.radii[i + 1] - tube.radii[i]) * (f - i);
  }

  /** Fill a leafy mass with randomly turned cards that roughly face outward. */
  clump(centre, radius, { count, size, cells, crown, flat = 1, upBias = 0, hang = false, upright = false, aspect = 1, midCount = 3, midSize = 1.55, midCells }) {
    const col = this.jitterColor();
    const outCrown = V().copy(centre).sub(crown.c);
    outCrown.x /= crown.r.x; outCrown.y /= crown.r.y; outCrown.z /= crown.r.z;
    outCrown.normalize();
    const place = (list, n, s, cellList, spreadScale) => {
      for (let i = 0; i < n; i++) {
        const dir = this.unit();
        // Favour the side of the clump that faces out of the crown: that is what is seen and lit.
        if (dir.dot(outCrown) < -0.25 && this.rand() < 0.6) dir.negate();
        const q = (0.32 + 0.68 * Math.sqrt(this.rand())) * spreadScale;
        const c = V(dir.x * radius * q, dir.y * radius * q * flat, dir.z * radius * q).add(centre);
        const face = V().copy(dir).multiplyScalar(0.9).addScaledVector(outCrown, 0.55).addScaledVector(this.unit(), 0.75);
        face.y += upBias;
        face.normalize();
        let up, right;
        if (hang || upright) {
          const tilt = upright ? 0.32 : 0.12;
          up = V(this.range(-tilt, tilt), 1, this.range(-tilt, tilt)).normalize();
          face.y *= 0.25; face.normalize();
          right = V().crossVectors(up, face).normalize();
        } else {
          const ref = upBias > 0.5 ? V().copy(dir).addScaledVector(UP, 0.8) : this.unit().addScaledVector(UP, 0.7);
          right = V().crossVectors(ref.normalize(), face);
          if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
          right.normalize();
          up = V().crossVectors(face, right).normalize();
        }
        const sz = size * s * this.range(0.82, 1.2);
        const jc = [col[0] + this.range(-0.35, 0.35), col[1] + this.range(-0.35, 0.35), this.rand()];
        list.push({ c, r: right, u: up, w: sz, h: sz * aspect, cell: this.pick(cellList), clump: centre, col: jc, flutter: undefined });
      }
    };
    place(this.cards, count, 1, cells, 1);
    place(this.midCards, midCount, midSize, midCells || cells, 0.55);
  }
}

// ------------------------------------------------------------------ species
const BARK = { OAK: 0, PINE: 1, BIRCH: 2, SPRUCE: 3 };
const solid = (r, g, b) => () => [r, g, b];

function growOak(seed, variant) {
  const g = new Grower(seed);
  const broad = variant === 0;
  const crown = { c: V(0, broad ? 7.3 : 8.3, 0), r: broad ? V(6.1, 4.9, 5.9) : V(4.6, 6.1, 4.6) };
  const forkY = broad ? 2.5 : 2.9;
  const lean = V(g.range(-0.12, 0.12), 0, g.range(-0.12, 0.12));
  const trunk = g.limb(V(0, 0, 0), V(lean.x, 1, lean.z), forkY, broad ? 0.45 : 0.37, broad ? 0.34 : 0.3, { segments: 4, strength: 0.4, wander: 0.05, level: 0 });
  trunk.radii[0] *= 1.55; trunk.radii[1] *= 1.06;
  const top = trunk.pts[trunk.pts.length - 1];
  const limbs = broad ? 7 : 6;
  const centres = [];
  const clampInside = (p) => {
    const d = V((p.x - crown.c.x) / crown.r.x, (p.y - crown.c.y) / crown.r.y, (p.z - crown.c.z) / crown.r.z);
    const l = d.length();
    if (l > 0.86) { d.multiplyScalar(0.86 / l); p.set(crown.c.x + d.x * crown.r.x, crown.c.y + d.y * crown.r.y, crown.c.z + d.z * crown.r.z); }
    return p;
  };
  const a0 = g.range(0, 6.28);
  for (let i = 0; i < limbs; i++) {
    const az = a0 + i * 2.39996 + g.range(-0.3, 0.3);
    const el = broad ? g.range(0.14, 0.95) : g.range(0.45, 1.15);
    const dir = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const start = g.pointOn(trunk, g.range(0.78, 1));
    const len = broad ? g.range(3.6, 5.4) : g.range(3.0, 4.6);
    const limb = g.limb(start, dir, len, 0.2, 0.07, { segments: 4, strength: 0.16, wander: 0.2, level: 1 });
    centres.push(clampInside(limb.pts[limb.pts.length - 1].clone()));
    for (let k = 0; k < 3; k++) {
      const t = 0.42 + k * 0.24 + g.range(-0.08, 0.08);
      const from = g.pointOn(limb, Math.min(1, t));
      const d2 = V().copy(dir).addScaledVector(g.unit(), 0.8).addScaledVector(UP, 0.35).normalize();
      const sub = g.limb(from, d2, g.range(1.4, 2.4), g.radiusOn(limb, Math.min(1, t)) * 0.66, 0.025, { segments: 3, strength: 0.18, wander: 0.22, level: 2 });
      centres.push(clampInside(sub.pts[sub.pts.length - 1].clone()));
    }
  }
  const leader = g.limb(top, V(g.range(-0.2, 0.2), 1, g.range(-0.2, 0.2)), broad ? 5.2 : 7.6, 0.25, 0.05, { segments: 5, strength: 0.25, wander: 0.14, level: 1 });
  centres.push(clampInside(leader.pts[5].clone()), clampInside(leader.pts[3].clone().add(V(g.range(-1.5, 1.5), 0.4, g.range(-1.5, 1.5)))));
  // A shell of masses over the whole crown, reaching low, so it reads as one body with a few deep gaps.
  const fill = broad ? 19 : 23;
  for (let i = 0; i < fill; i++) {
    const y = 0.96 - ((i + 0.5) / fill) * 1.7;
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const az = i * 2.39996 + a0;
    const q = g.range(0.66, 0.86);
    centres.push(V(crown.c.x + Math.cos(az) * rr * crown.r.x * q, crown.c.y + y * crown.r.y * q, crown.c.z + Math.sin(az) * rr * crown.r.z * q));
  }
  const kept = [];
  for (const c of centres) {
    if (kept.some((k) => k.distanceTo(c) < 1.0)) continue;
    kept.push(c);
    const r = g.range(1.08, 1.6) * (broad ? 1.03 : 0.95);
    g.clump(c, r, {
      count: Math.round(14 * (r / 1.25)), size: broad ? 1.16 : 1.06, crown,
      cells: broad ? [LEAF.OAK_A, LEAF.OAK_A, LEAF.OAK_B] : [LEAF.BEECH, LEAF.BEECH, LEAF.OAK_B],
      midCount: 5, midSize: 1.46, midCells: broad ? [LEAF.OAK_A, LEAF.DENSE, LEAF.OAK_B] : [LEAF.BEECH, LEAF.DENSE],
    });
  }
  // Shaded heart of the crown, so the sky only shows through at the ragged edge.
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996;
    const centre = V(crown.c.x + Math.cos(a) * crown.r.x * 0.28, crown.c.y + ((i / 8) - 0.5) * crown.r.y * 0.9, crown.c.z + Math.sin(a) * crown.r.z * 0.28);
    const right = V(Math.cos(a + 1.3), g.range(-0.3, 0.3), Math.sin(a + 1.3)).normalize();
    const up = V(g.range(-0.3, 0.3), 1, g.range(-0.3, 0.3)).normalize();
    right.addScaledVector(up, -right.dot(up)).normalize();
    const card = { c: centre, r: right, u: up, w: crown.r.x * 0.62, h: crown.r.y * 0.58, cell: LEAF.DENSE, clump: centre, col: g.jitterColor(), cup: 0.2, ao: 0.62, flutter: 0.3 };
    g.cards.push(card);
    g.midCards.push({ ...card, w: card.w * 1.12, h: card.h * 1.12 });
  }
  return { g, crown, bark: { strip: BARK.OAK, color: solid(0.105, 0.088, 0.066), ao: (y) => (y > forkY + 1.2 ? 0.4 : 0.85) } };
}

function growSpruce(seed, variant) {
  const g = new Grower(seed);
  const H = variant ? 18.5 : 16.5;
  const reach = variant ? 2.55 : 3.25;
  const y0 = variant ? 2.1 : 1.25;
  const crown = { c: V(0, H * 0.5, 0), r: V(reach, H * 0.5, reach) };
  g.limb(V(0, 0, 0), UP, H - 0.4, variant ? 0.27 : 0.32, 0.025, { segments: 7, strength: 0.4, wander: 0.012, level: 0 }).radii[0] *= 1.35;
  const cells = [LEAF.SPRUCE_A, LEAF.SPRUCE_B];
  let y = y0;
  let index = 0;
  while (y < H - 1.05) {
    const f = (y - y0) / (H - y0);
    const n = f > 0.82 ? 4 : 5;
    const a0 = g.range(0, 6.28);
    for (let i = 0; i < n; i++) {
      if (variant && g.rand() < 0.16 && f < 0.7) continue;
      const az = a0 + (i / n) * 6.283 + g.range(-0.35, 0.35);
      const len = (reach * Math.pow(1 - f, 0.8) + 0.46) * g.range(0.72, 1.16);
      const pitch = -0.2 + f * 0.72 + g.range(-0.14, 0.14);
      const dir = V(Math.cos(az) * Math.cos(pitch), Math.sin(pitch), Math.sin(az) * Math.cos(pitch));
      const base = V(Math.cos(az) * 0.08, y + g.range(-0.2, 0.2), Math.sin(az) * 0.08);
      const col = g.jitterColor();
      const spray = {
        base, dir, len, width: len * g.range(0.62, 0.86) + 0.16, droop: g.range(0.1, 0.26) * (1 - f * 0.6),
        lift: g.range(0.04, 0.2), roof: g.range(0.14, 0.27), cell: g.pick(cells), col,
      };
      g.sprays.push(spray);
      if (index % 2 === 0) g.midSprays.push(spray);
      // A short hanging curtain fills the gap between whorls when seen from the side.
      if (len > 0.9) {
        const mid = V().copy(base).addScaledVector(dir, len * 0.55);
        mid.y -= len * 0.16 + 0.12;
        const right = V(dir.x, dir.y * 0.4, dir.z).normalize();
        g.cards.push({ c: mid, r: right, u: UP.clone(), w: len * 0.82, h: len * 0.4 + 0.2, cell: g.pick(cells), clump: V(0, mid.y, 0), col, cup: 0, ao: 0.72 });
      }
      index++;
    }
    y += g.range(0.4, 0.56) * (1 - f * 0.28);
  }
  const core = (list, h0, h1, w, count, ao) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI + g.range(-0.15, 0.15);
      list.push({
        c: V(0, (h0 + h1) / 2, 0), r: V(Math.cos(a), 0, Math.sin(a)), u: UP.clone(), w, h: h1 - h0,
        cell: LEAF.SPRUCE_TOP, clump: V(0, (h0 + h1) / 2, 0), col: g.jitterColor(), cup: 0, ao, flutter: 0.15,
      });
    }
  };
  core(g.cards, H - 3.1, H + 0.25, 1.75, 3, 1);
  core(g.cards, y0 + 0.4, H - 1.8, reach * 1.15, 3, 0.45);
  core(g.midCards, H - 3.6, H + 0.3, 2.1, 2, 1);
  core(g.midCards, y0 - 0.2, H - 1.2, reach * 1.65, 3, 0.62);
  return { g, crown, conifer: true, bark: { strip: BARK.SPRUCE, color: solid(0.12, 0.085, 0.062), ao: () => 0.6 } };
}

function growPine(seed, variant) {
  const g = new Grower(seed);
  const H = variant ? 13.5 : 16.2;
  const base = variant ? 4.6 : 8.6;
  const crown = { c: V(0, (base + H) * 0.5 + 0.7, 0), r: V(variant ? 3.4 : 4.1, (H - base) * 0.66, variant ? 3.4 : 4.1), outer: 0.42 };
  const trunk = g.limb(V(0, 0, 0), V(g.range(-0.07, 0.07), 1, g.range(-0.07, 0.07)), H - 0.9, variant ? 0.25 : 0.31, 0.07, { segments: 8, strength: 0.22, wander: 0.045, level: 0 });
  trunk.radii[0] *= 1.4;
  for (let i = 0; i < 5; i++) {
    const t = g.range(0.3, base / H);
    const az = g.range(0, 6.28);
    g.limb(g.pointOn(trunk, t), V(Math.cos(az), g.range(-0.15, 0.25), Math.sin(az)), g.range(0.35, 1.1), 0.045, 0.012, { segments: 2, strength: 0.02, wander: 0.25, level: 2 });
  }
  const clumpAt = (c, s) => {
    const r = g.range(1.0, 1.38) * s;
    g.clump(c, r, {
      count: Math.round(22 * s), size: 1.02 * Math.min(1.1, s + 0.1), crown, flat: 0.46, upBias: 0.85,
      cells: [LEAF.PINE_A, LEAF.PINE_B], midCount: 8, midSize: 1.3,
    });
  };
  const limbs = variant ? 12 : 10;
  const a0 = g.range(0, 6.28);
  for (let i = 0; i < limbs; i++) {
    const f = (i + g.range(0.1, 0.9)) / limbs;
    const y = base + f * (H - base - 1.8);
    const t = Math.min(0.97, y / (H - 0.9));
    const az = a0 + i * 2.39996 + g.range(-0.4, 0.4);
    const el = g.range(-0.02, 0.5) + f * 0.35;
    const len = (variant ? 2.7 : 3.4) * (1 - 0.55 * f * f) * g.range(0.7, 1.2);
    const limb = g.limb(g.pointOn(trunk, t), V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), len, 0.11, 0.03, { segments: 4, strength: 0.13, wander: 0.26, level: 1 });
    clumpAt(limb.pts[4].clone().add(V(0, 0.22, 0)), 1);
    if (g.rand() < 0.75) clumpAt(g.pointOn(limb, 0.6).add(V(g.range(-0.5, 0.5), 0.42, g.range(-0.5, 0.5))), 0.78);
  }
  const tip = trunk.pts[trunk.pts.length - 1];
  clumpAt(tip.clone().add(V(0, 0.55, 0)), 1.08);
  clumpAt(tip.clone().add(V(g.range(-1.1, 1.1), -0.35, g.range(-1.1, 1.1))), 0.85);
  clumpAt(tip.clone().add(V(g.range(-1.2, 1.2), -0.8, g.range(-1.2, 1.2))), 0.8);
  // Scots pine: grey plated butt, warm orange-red flaking bark above.
  const color = (y) => {
    const k = smooth(H * 0.22, H * 0.56, y);
    return [0.11 + 0.3 * k, 0.082 + 0.065 * k, 0.064 - 0.024 * k];
  };
  return { g, crown, bark: { strip: BARK.PINE, color, ao: (y) => (y > base + 1.5 ? 0.62 : 1) } };
}

function growPoplar(seed) {
  const g = new Grower(seed);
  const H = 19.5;
  const crown = { c: V(0, H * 0.54, 0), r: V(1.75, H * 0.48, 1.75), outer: 0.8 };
  const trunk = g.limb(V(0, 0, 0), UP, H - 1.8, 0.33, 0.04, { segments: 7, strength: 0.4, wander: 0.02, level: 0 });
  trunk.radii[0] *= 1.45;
  // Lombardy poplar: a dense flame, widest a third of the way up, drawn to a soft point.
  const profile = (y) => {
    const t = Math.max(0, Math.min(1, (y - 0.9) / (H - 0.7)));
    return 1.72 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.68))), 0.55);
  };
  for (let i = 0; i < 18; i++) {
    const t = g.range(0.1, 0.78);
    const az = g.range(0, 6.28);
    g.limb(g.pointOn(trunk, t), V(Math.cos(az) * 0.36, 1, Math.sin(az) * 0.36), g.range(2.2, 4.2), 0.085, 0.018, { segments: 3, strength: 0.3, wander: 0.07, level: 2 });
  }
  const n = 74;
  for (let i = 0; i < n; i++) {
    const f = (i + g.range(0.1, 0.9)) / n;
    const y = 1.7 + f * (H - 2.4);
    const az = i * 2.39996 + g.range(-0.5, 0.5);
    const R = profile(y);
    const off = R * g.range(0.3, 0.7);
    const c = V(Math.cos(az) * off, y, Math.sin(az) * off);
    const r = Math.max(0.36, Math.min(0.78, R * 0.5)) * g.range(0.85, 1.15);
    g.clump(c, r, { count: 8, size: 0.7, aspect: 1.45, upright: true, crown, flat: 1.5, cells: [LEAF.POPLAR, LEAF.POPLAR, LEAF.BEECH], midCount: 3, midSize: 1.55, midCells: [LEAF.POPLAR, LEAF.DENSE] });
  }
  g.clump(V(0, H - 0.35, 0), 0.4, { count: 8, size: 0.55, aspect: 1.7, upright: true, crown, flat: 2.2, cells: [LEAF.POPLAR], midCount: 3, midSize: 1.4 });
  return { g, crown, bark: { strip: BARK.OAK, color: solid(0.15, 0.12, 0.085), ao: () => 0.55 } };
}

function growBirch(seed) {
  const g = new Grower(seed);
  const H = 14.2;
  const crown = { c: V(0, 9.4, 0), r: V(3.35, 4.9, 3.35) };
  // A birch rarely stands straight: the stem leans, kinks and thins quickly, and often has a lesser fellow.
  const heel = g.range(0, 6.28);
  const trunk = g.limb(V(0, 0, 0), V(Math.cos(heel) * 0.34, 1, Math.sin(heel) * 0.34), H - 1.6, 0.19, 0.018, { segments: 9, strength: 0.13, wander: 0.17, level: 0 });
  trunk.radii[0] *= 1.45;
  trunk.radii[1] *= 1.1;
  const second = g.limb(V(0, 0.2, 0), V(-Math.cos(heel) * 0.34, 1, -Math.sin(heel) * 0.34), H * 0.62, 0.12, 0.018, { segments: 6, strength: 0.2, wander: 0.14, level: 1 });
  const hang = (c, r, count) => g.clump(c, r, {
    count, size: 0.82, aspect: 1.45, crown, flat: 1.15, hang: true, cells: [LEAF.BIRCH, LEAF.BIRCH, LEAF.BIRCH, LEAF.BUSH_B], midCount: 4, midSize: 1.38,
  });
  const a0 = g.range(0, 6.28);
  for (let i = 0; i < 20; i++) {
    const f = (i + g.range(0.1, 0.9)) / 20;
    const t = 0.34 + f * 0.62;
    const az = a0 + i * 2.39996 + g.range(-0.4, 0.4);
    const el = g.range(0.4, 0.95);
    const len = (2.9 - 1.5 * f) * g.range(0.75, 1.2);
    const limb = g.limb(g.pointOn(trunk, t), V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), len, 0.06, 0.012, { segments: 4, pull: V(0, -1, 0), strength: 0.17, wander: 0.2, level: 2 });
    hang(limb.pts[4].clone().add(V(0, -0.35, 0)), g.range(0.7, 0.98), 10);
    if (f < 0.75) hang(g.pointOn(limb, 0.55).add(V(g.range(-0.4, 0.4), -0.2, g.range(-0.4, 0.4))), g.range(0.55, 0.8), 6);
  }
  hang(trunk.pts[9].clone().add(V(0, 0.55, 0)), 0.85, 12);
  hang(trunk.pts[8].clone().add(V(0.5, 0.1, -0.3)), 0.75, 9);
  hang(second.pts[6].clone().add(V(0, 0.2, 0)), 0.8, 11);
  hang(second.pts[4].clone().add(V(g.range(-0.5, 0.5), 0.1, g.range(-0.5, 0.5))), 0.7, 8);
  // Leaf sprays hang round the upper stem, so it is only glimpsed through the crown.
  for (let i = 0; i < 9; i++) {
    const at = g.pointOn(trunk, 0.48 + (i / 9) * 0.5);
    const turn = i * 2.39996;
    hang(at.add(V(Math.cos(turn) * g.range(0.25, 0.75), g.range(-0.3, 0.2), Math.sin(turn) * g.range(0.25, 0.75))), g.range(0.55, 0.82), 7);
  }
  // Silver-grey bark broken by dark rough patches; black and furrowed at the butt, brown toward the top.
  const color = (y, tube) => {
    if (tube.level >= 2) return [0.075, 0.05, 0.036];
    if (y < 1.5) return [0.075, 0.062, 0.048];
    const patch = Math.sin(y * 3.9 + tube.radii[0] * 40) + Math.sin(y * 1.65 + 1.3);
    if (patch > 0.85) return [0.1, 0.086, 0.07];
    const high = smooth(H * 0.5, H * 0.82, y);
    const k = 1 - 0.14 * Math.max(0, Math.sin(y * 7.3));
    return [(0.25 - 0.16 * high) * k, (0.23 - 0.16 * high) * k, (0.19 - 0.14 * high) * k];
  };
  // shaded like every other trunk under its own crown, deeper the higher it goes
  return { g, crown, bark: { strip: BARK.BIRCH, color, ao: (y) => (y > H * 0.34 ? 0.46 : 0.72) } };
}

function growBush(seed, variant) {
  const g = new Grower(seed);
  const low = variant === 1;
  const R = low ? 1.85 : 1.65, H = low ? 1.75 : 2.7;
  const crown = { c: V(0, H * 0.42, 0), r: V(R, H * 0.62, R) };
  for (let i = 0; i < 6; i++) {
    const az = g.range(0, 6.28);
    g.limb(V(Math.cos(az) * 0.2, 0, Math.sin(az) * 0.2), V(Math.cos(az) * 0.55, 1, Math.sin(az) * 0.55), H * g.range(0.55, 0.85), 0.06, 0.012, { segments: 3, strength: 0.1, wander: 0.22, level: 1 });
  }
  const n = low ? 15 : 17;
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const az = i * 2.39996 + g.range(-0.4, 0.4);
    const rr = Math.sqrt(f) * R * g.range(0.62, 0.86);
    const y = Math.max(0.38, H * (0.88 - 0.62 * f) * g.range(0.82, 1.12));
    const c = V(Math.cos(az) * rr, y, Math.sin(az) * rr);
    g.clump(c, g.range(0.5, 0.78), {
      count: 13, size: low ? 0.72 : 0.64, crown, flat: 0.85,
      cells: low ? [LEAF.BRACKEN, LEAF.BRACKEN, LEAF.BUSH_B] : [LEAF.BUSH_A, LEAF.BUSH_A, LEAF.BUSH_B],
      midCount: 2, midSize: 1.85,
    });
  }
  return { g, crown, bark: { strip: BARK.OAK, color: solid(0.09, 0.065, 0.04), ao: () => 0.45 } };
}

/** Prototype order: two per species, in TREE enum order. */
const PROTOS = [
  { name: 'spruceA', grow: () => growSpruce(311, 0) },
  { name: 'spruceB', grow: () => growSpruce(927, 1) },
  { name: 'pineA', grow: () => growPine(451, 0) },
  { name: 'pineB', grow: () => growPine(188, 1) },
  { name: 'oak', grow: () => growOak(73, 0) },
  { name: 'beech', grow: () => growOak(1204, 1) },
  { name: 'poplar', grow: () => growPoplar(52) },
  { name: 'birch', grow: () => growBirch(634) },
  { name: 'bush', grow: () => growBush(815, 0) },
  { name: 'bracken', grow: () => growBush(266, 1) },
];

const SIDES = (level, radius) => (level === 0 ? 10 : level === 1 ? 6 : radius > 0.05 ? 4 : 3);

function buildPrototype(proto) {
  const { g, crown, bark, conifer } = proto.grow();
  // Near: bark and foliage as separate meshes.
  const wood = new Geo(), leaf = new Geo();
  for (const tube of g.tubes) emitTube(wood, tube, SIDES(tube.level, tube.radii[0]), bark, false);
  for (const card of g.cards) emitCard(leaf, card, crown);
  for (const spray of g.sprays) emitSpray(leaf, spray, crown, 3);

  // Mid: one mesh; bark comes from the opaque swatch cell of the foliage atlas.
  const mid = new Geo();
  for (const tube of g.tubes) {
    if (tube.level > 1) continue;
    const thin = tube.level === 0 ? tube : { pts: [tube.pts[0], tube.pts[tube.pts.length >> 1], tube.pts[tube.pts.length - 1]], radii: [tube.radii[0], tube.radii[tube.radii.length >> 1], tube.radii[tube.radii.length - 1]], level: 1 };
    if (conifer && tube.level > 0) continue;
    emitTube(mid, thin, tube.level === 0 ? 5 : 3, bark, true);
  }
  for (const card of g.midCards) emitCard(mid, card, crown, 1, true);
  for (const spray of g.midSprays) emitSpray(mid, spray, crown, 1, 1.45);

  // Casters: finely toothed for the nearest cascade, coarser for the second and third, a silhouette for the last.
  const rand = mulberry32(99);
  const caster = new Geo(), casterFar = new Geo();
  for (const tube of g.tubes) {
    if (tube.level > 1) continue;
    emitTube(caster, tube, tube.level === 0 ? 5 : 3, bark, true);
    if (tube.level === 0) emitTube(casterFar, { pts: [tube.pts[0], tube.pts[tube.pts.length - 1]], radii: [tube.radii[0] * 0.8, tube.radii[tube.radii.length - 1]], level: 0 }, 3, bark, true);
  }
  for (let i = 0; i < g.cards.length; i += 2) {
    const card = g.cards[i];
    if (card.cell === LEAF.SPRUCE_TOP) casterCone(caster, card, rand);
    else casterLeaf(caster, card, 8, 1.08, rand);
  }
  for (const spray of g.sprays) casterSpray(caster, spray, 5, 1.0);
  for (let i = 0; i < g.midCards.length; i++) {
    const card = g.midCards[i];
    if (card.cell === LEAF.SPRUCE_TOP) casterCone(casterFar, card, rand);
    else if (i % 2 === 0) casterLeaf(casterFar, card, 6, 1.2, rand);
  }
  for (const spray of g.midSprays) casterSpray(casterFar, spray, 1, 1.3);

  // Third cascade (60-220 m, texels of 15 cm and more): a few broad leaf masses are all it can resolve.
  const casterCoarse = new Geo();
  const stem = g.tubes[0];
  // (only the foot of the stem: with the sun eight degrees up a whole bare trunk threw a hair-thin line
  // sixty metres long, which bent over every roll of the ground and read as tracks drawn on the field)
  const foot = stem.pts[0].clone().lerp(stem.pts[stem.pts.length - 1], 0.14);
  emitTube(casterCoarse, { pts: [stem.pts[0], foot], radii: [stem.radii[0] * 0.8, stem.radii[0] * 0.5], level: 0 }, 3, bark, true);
  for (let i = 0, k = 0; i < g.midCards.length; i++) {
    const card = g.midCards[i];
    if (card.cell === LEAF.SPRUCE_TOP) casterCone(casterCoarse, card, rand);
    else if (k++ % 4 === 0) casterLeaf(casterCoarse, card, 6, 1.6, rand);
  }
  for (let i = 0; i < g.midSprays.length; i += 2) casterSpray(casterCoarse, g.midSprays[i], 1, 1.8);

  const geometries = {
    wood: wood.build(), leaf: leaf.build(), mid: mid.build(),
    caster: caster.build(), casterFar: casterFar.build(), casterCoarse: casterCoarse.build(),
  };
  // Bounds for culling and for framing the impostor capture.
  let height = 0, radius = 0;
  for (const geo of [leaf, wood]) {
    for (let i = 0; i < geo.pos.length; i += 3) {
      height = Math.max(height, geo.pos[i + 1]);
      radius = Math.max(radius, Math.hypot(geo.pos[i], geo.pos[i + 2]));
    }
  }
  geometries.silhouette = silhouette([leaf, wood], height);
  return {
    name: proto.name, geometries, height, radius,
    triangles: { near: wood.triangles + leaf.triangles, mid: mid.triangles, caster: caster.triangles, casterFar: casterFar.triangles },
  };
}


// ===== golden-line vegetation/grass-textures.js (verbatim, imports/exports stripped) =====
// The grass atlas, painted in code. R = luminance, G = head/petal mask, B = flower-centre mask.



const GRASS_TEX_SIZE = 1024;

/** [u0, v0, u1, v1] with v increasing downwards (image rows). */
const rect = (x, y, w, h, pad = 3) => [(x + pad) / GRASS_TEX_SIZE, (y + pad) / GRASS_TEX_SIZE, (x + w - pad) / GRASS_TEX_SIZE, (y + h - pad) / GRASS_TEX_SIZE];
const GRASS_CELLS = {
  ear: [0, 1, 2, 3].map((i) => rect(i * 128, 0, 128, 512)),
  seed: [0, 1, 2, 3].map((i) => rect(512 + i * 128, 0, 128, 256)),
  flower: [0, 1, 2, 3].map((i) => rect(512 + i * 128, 256, 128, 128, 4)),
  solid: rect(512 + 16, 400, 96, 96, 8),
  plume: rect(640, 384, 128, 128, 3),
  wheatCard: rect(0, 512, 1024, 256, 2),
  grassCard: rect(0, 768, 1024, 256, 2),
};
const BOXES = [
  ...[0, 1, 2, 3].map((i) => ({ x: i * 128, y: 0, w: 128, h: 512 })),
  ...[0, 1, 2, 3].map((i) => ({ x: 512 + i * 128, y: 0, w: 128, h: 256 })),
  ...[0, 1, 2, 3].map((i) => ({ x: 512 + i * 128, y: 256, w: 128, h: 128 })),
  { x: 512, y: 384, w: 128, h: 128 }, { x: 640, y: 384, w: 128, h: 128 }, { x: 768, y: 384, w: 256, h: 128 },
  { x: 0, y: 512, w: 1024, h: 256 }, { x: 0, y: 768, w: 1024, h: 256 },
];

function line(ctx, x0, y0, x1, y1, w, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
function curve(ctx, x0, y0, cx, cy, x1, y1, w, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}
function spikelet(ctx, x, y, angle, len, wid, lum, head = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(-wid / 2, 0, wid / 2, 0);
  grad.addColorStop(0, enc(lum * 0.62, head));
  grad.addColorStop(0.45, enc(Math.min(1, lum * 1.12), head));
  grad.addColorStop(1, enc(lum * 0.74, head));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wid * 0.72, -len * 0.42, 0, -len);
  ctx.quadraticCurveTo(-wid * 0.72, -len * 0.42, 0, 0);
  ctx.fill();
  ctx.restore();
}

/** A bearded wheat ear: two ranks of plump spikelets and long fine awns reaching upward. */
function wheatEar(ctx, rand, variant) {
  ctx.lineCap = 'round';
  const cx = 64;
  const awn = variant === 2 ? 0.45 : variant === 3 ? 0.78 : 1;
  const bodyTop = 215 + (variant % 2) * 22;
  line(ctx, cx, 512, cx, 480, 7, enc(0.55, 0.35));
  const n = variant % 2 ? 11 : 13;
  const step = (488 - bodyTop) / n;
  const bow = (rand() - 0.5) * 12;
  // Awns first so the grain sits over them.
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const y = 480 - i * step;
    const side = i % 2 ? 1 : -1;
    const x = cx + side * 11 + bow * Math.sin(t * 3.14);
    for (let k = 0; k < 2; k++) {
      const len = (150 + rand() * 120) * awn;
      const ex = x + side * (6 + rand() * 34) * (1 - t * 0.5) + (k - 0.5) * 12;
      const ey = Math.max(6, y - 42 - len);
      curve(ctx, x + side * 8, y - 36, x + side * (22 + rand() * 12), y - 42 - len * 0.45, Math.max(6, Math.min(122, ex)), ey, 2.1, enc(0.66 + rand() * 0.3, 0.8));
    }
  }
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const y = 484 - i * step;
    const side = i % 2 ? 1 : -1;
    const x = cx + side * 8 + bow * Math.sin(t * 3.14);
    const size = (0.72 + 0.42 * Math.sin(Math.PI * (0.12 + t * 0.78))) * (0.92 + rand() * 0.16);
    spikelet(ctx, x - side * 3, y + 2, side * 0.1, 50 * size, 25 * size, 0.42 + rand() * 0.18);
    spikelet(ctx, x + side * 6, y, side * (0.36 + rand() * 0.14), 52 * size, 27 * size, 0.66 + rand() * 0.3);
  }
  spikelet(ctx, cx + bow * 0.2, bodyTop + 26, 0, 46, 20, 0.8);
}

function seedHead(ctx, rand, kind) {
  ctx.lineCap = 'round';
  const cx = 64;
  line(ctx, cx, 256, cx, 200, 4.5, enc(0.55, 0.2));
  if (kind === 0) {
    // Foxtail: a dense soft spike.
    for (let i = 0; i < 520; i++) {
      const t = rand();
      const y = 204 - t * 178;
      const half = 17 * Math.sin(Math.PI * Math.min(0.97, t * 0.9 + 0.06));
      const x = cx + (rand() - 0.5) * half * 1.5;
      const a = -Math.PI / 2 + (rand() - 0.5) * 1.5;
      line(ctx, x, y, x + Math.cos(a) * 11, y + Math.sin(a) * 11, 2.4, enc(0.45 + rand() * 0.55, 1));
    }
  } else if (kind === 1) {
    // Open panicle: fine branches carrying small seeds.
    line(ctx, cx, 200, cx + 3, 34, 3, enc(0.5, 0.4));
    for (let i = 0; i < 17; i++) {
      const y = 196 - i * 9.6;
      const side = i % 2 ? 1 : -1;
      const len = 52 * (1 - i / 22) * (0.7 + rand() * 0.5);
      const ex = cx + side * len, ey = y - 22 - rand() * 24;
      curve(ctx, cx, y, cx + side * len * 0.4, y - 28, ex, ey, 1.8, enc(0.6, 0.6));
      for (let k = 0; k < 8; k++) {
        const t = 0.35 + (k / 8) * 0.65;
        spikelet(ctx, cx + (ex - cx) * t + (rand() - 0.5) * 8, y + (ey - y) * t - Math.sin(t * 3.1) * 8, (rand() - 0.5) * 1.6, 11 + rand() * 5, 5.5, 0.6 + rand() * 0.4);
      }
    }
  } else if (kind === 2) {
    line(ctx, cx, 200, cx - 2, 22, 3, enc(0.52, 0.4));
    for (let i = 0; i < 19; i++) {
      const y = 204 - i * 9.4;
      const side = i % 2 ? 1 : -1;
      spikelet(ctx, cx - 1, y, side * (0.34 + rand() * 0.2), 30 - i * 0.5, 9.5, 0.55 + rand() * 0.45);
      line(ctx, cx + side * 9, y - 20, cx + side * 15, y - 40, 1.4, enc(0.75, 0.8));
    }
  } else {
    // Reed or pampas plume drooping to one side.
    line(ctx, cx, 200, cx, 90, 3.4, enc(0.5, 0.3));
    for (let i = 0; i < 90; i++) {
      const t = rand();
      const y = 176 - t * 130;
      const len = 26 + rand() * 40 * (1 - t * 0.5);
      const ex = cx + 10 + rand() * 40 * (0.3 + t), ey = y + (rand() - 0.62) * len;
      curve(ctx, cx + (rand() - 0.5) * 5, y, cx + 20, y - len * 0.5, Math.min(122, ex), ey, 1.7, enc(0.5 + rand() * 0.5, 1));
      spikelet(ctx, Math.min(120, ex), ey, 1.9 + rand(), 9, 3.5, 0.6 + rand() * 0.4);
    }
  }
}

function petal(ctx, a, len, wid, lum, from = 0) {
  ctx.save();
  ctx.translate(64, 64);
  ctx.rotate(a);
  const grad = ctx.createLinearGradient(from, 0, len, 0);
  grad.addColorStop(0, enc(lum * 0.7, 1));
  grad.addColorStop(0.5, enc(lum, 1));
  grad.addColorStop(1, enc(Math.min(1, lum * 1.08), 1));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(from, 0);
  ctx.bezierCurveTo(len * 0.35, -wid, len * 1.02, -wid * 0.72, len, 0);
  ctx.bezierCurveTo(len * 1.02, wid * 0.72, len * 0.35, wid, from, 0);
  ctx.fill();
  ctx.restore();
}
function disc(ctx, x, y, r, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  ctx.fill();
}

function flower(ctx, rand, kind) {
  if (kind === 0) {
    for (let i = 0; i < 19; i++) petal(ctx, (i / 19) * 6.283 + rand() * 0.15, 50 + rand() * 9, 8.5, 0.8 + rand() * 0.2, 9);
    disc(ctx, 64, 64, 16, enc(0.7, 0, 1));
    for (let i = 0; i < 40; i++) disc(ctx, 64 + (rand() - 0.5) * 24, 64 + (rand() - 0.5) * 24, 2.2, enc(0.55 + rand() * 0.45, 0, 1));
  } else if (kind === 1) {
    for (let i = 0; i < 5; i++) petal(ctx, (i / 5) * 6.283, 56, 31, 0.76 + rand() * 0.24);
    disc(ctx, 64, 64, 11, enc(0.55, 0, 1));
  } else if (kind === 2) {
    for (let i = 0; i < 4; i++) petal(ctx, (i / 4) * 6.283 + (i % 2) * 0.15, 55 - (i % 2) * 6, 46, 0.66 + (i % 2) * 0.3);
    disc(ctx, 64, 64, 13, enc(0.12, 0.2, 0));
    for (let i = 0; i < 24; i++) {
      const a = rand() * 6.283;
      disc(ctx, 64 + Math.cos(a) * 17, 64 + Math.sin(a) * 17, 2.4, enc(0.1, 0.2, 0));
    }
  } else {
    // Knapweed / scabious: a fuzzy head of thin florets.
    for (let i = 0; i < 150; i++) {
      const a = rand() * 6.283, r = 20 + rand() * 36;
      line(ctx, 64 + Math.cos(a) * 8, 64 + Math.sin(a) * 8, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 3, enc(0.55 + rand() * 0.45, 1));
    }
    disc(ctx, 64, 64, 15, enc(0.62, 1, 0));
  }
}

/** A strip of standing wheat seen from the side, used by the far ring. Ears carry G = 1. */
function wheatCard(ctx, rand) {
  ctx.lineCap = 'round';
  const stalks = [];
  for (let i = 0; i < 230; i++) {
    const x = 14 + rand() * 996;
    const edge = Math.min(1, Math.min(x, 1024 - x) / 110);
    stalks.push({ x, h: (118 + rand() * 118) * (0.62 + 0.38 * edge), lean: (rand() - 0.5) * 34, depth: rand() });
  }
  stalks.sort((a, b) => a.depth - b.depth);
  for (const s of stalks) {
    const lum = 0.36 + s.depth * 0.5;
    const tx = s.x + s.lean, ty = 256 - s.h;
    curve(ctx, s.x, 258, s.x + s.lean * 0.15, 256 - s.h * 0.55, tx, ty, 3.4, enc(lum * 0.9, 0));
    if (rand() < 0.55) curve(ctx, s.x, 256 - s.h * 0.25, s.x + (rand() - 0.5) * 50, 256 - s.h * 0.5, s.x + (rand() - 0.5) * 78, 256 - s.h * 0.36, 3.2, enc(lum * 0.7, 0));
    // Nodding ear.
    const dir = s.lean >= 0 ? 1 : -1;
    const droop = 0.35 + rand() * 1.5;
    let px = tx, py = ty;
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + dir * droop * (k / 6);
      px += Math.cos(a) * 5.2;
      py += Math.sin(a) * 5.2;
      spikelet(ctx, px, py + 5, a + Math.PI / 2 + (k % 2 ? 0.45 : -0.45), 13, 7.5, Math.min(1, lum + 0.16 + rand() * 0.2));
      line(ctx, px, py, px + Math.cos(a + (rand() - 0.5) * 0.9) * 17, py + Math.sin(a + (rand() - 0.5) * 0.9) * 17, 1.3, enc(Math.min(1, lum + 0.24), 0.75));
    }
  }
  // A dense dim skirt so the foot of the crop is closed.
  for (let i = 0; i < 520; i++) {
    const x = 6 + rand() * 1012, h = 24 + rand() * 82 * Math.min(1, Math.min(x, 1024 - x) / 90);
    line(ctx, x, 258, x + (rand() - 0.5) * 26, 256 - h, 3.6, enc(0.18 + rand() * 0.3, 0));
  }
}

function grassCard(ctx, rand) {
  ctx.lineCap = 'round';
  const blades = [];
  for (let i = 0; i < 640; i++) {
    const clump = Math.floor(rand() * 11);
    const x = 50 + clump * 92 + (rand() - 0.5) * 110;
    const edge = Math.min(1, Math.max(0.15, Math.min(x, 1024 - x) / 100));
    blades.push({ x: Math.max(4, Math.min(1020, x)), h: (46 + Math.pow(rand(), 1.4) * 165 * (0.55 + 0.45 * Math.sin(clump * 2.3) ** 2)) * edge, lean: (rand() - 0.5) * 100, depth: rand() });
  }
  blades.sort((a, b) => a.depth - b.depth);
  for (const b of blades) {
    const tx = Math.max(3, Math.min(1021, b.x + b.lean)), ty = 256 - b.h;
    curve(ctx, b.x, 258, b.x + b.lean * 0.18, 256 - b.h * 0.72, tx, ty, 2.2 + b.depth * 2.2, enc(0.3 + b.depth * 0.55 + rand() * 0.12, 0));
    if (rand() < 0.07) {
      for (let k = 0; k < 10; k++) spikelet(ctx, tx + (rand() - 0.5) * 7, ty - k * 3 + 12, (rand() - 0.5) * 1.5, 9, 4, 0.7 + rand() * 0.3);
    }
  }
}

function createGrassAtlas() {
  const { ctx } = canvasOf(GRASS_TEX_SIZE, GRASS_TEX_SIZE);
  const into = (x, y, w, h, seed, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x, y);
    fn(mulberry32(seed));
    ctx.restore();
  };
  for (let i = 0; i < 4; i++) into(i * 128, 0, 128, 512, 500 + i, (r) => wheatEar(ctx, r, i));
  for (let i = 0; i < 4; i++) into(512 + i * 128, 0, 128, 256, 600 + i, (r) => seedHead(ctx, r, i));
  for (let i = 0; i < 4; i++) into(512 + i * 128, 256, 128, 128, 700 + i, (r) => flower(ctx, r, i));
  into(512, 384, 128, 128, 1, () => { ctx.fillStyle = enc(0.8, 0, 0); ctx.fillRect(0, 0, 128, 128); });
  into(0, 512, 1024, 256, 811, (r) => wheatCard(ctx, r));
  into(0, 768, 1024, 256, 913, (r) => grassCard(ctx, r));
  const rgba = readRGBA(ctx, GRASS_TEX_SIZE, GRASS_TEX_SIZE);
  return makeCoverageTexture(rgba, GRASS_TEX_SIZE, GRASS_TEX_SIZE, BOXES, { levels: 7, cutoff: 0.4, anisotropy: 4 });
}


// ===== golden-line vegetation/grass-geometry.js (verbatim, imports/exports stripped) =====
// Clump meshes for the three grass rings. x and z are metres around the clump centre; y is in units of
// the instance height. Ribbons carry their tangent, and are turned toward the camera in the vertex shader.
//   aBlade = [half width (signed, metres), height fraction, part, random]
//   part: 0 stem or leaf, 1 ear or seed head, 2 flower head (aTan.xy = corner offset), 3 far card




class Clump {
  constructor() { this.pos = []; this.tan = []; this.blade = []; this.uv = []; this.idx = []; this.n = 0; }
  vert(p, t, w, h, part, rnd, u, v) {
    this.pos.push(p[0], p[1], p[2]);
    this.tan.push(t[0], t[1], t[2]);
    this.blade.push(w, h, part, rnd);
    this.uv.push(u, v);
    return this.n++;
  }
  /** Ribbon along `pts` with half widths `widths`; a zero width at the tip closes it to a point. */
  ribbon(pts, widths, part, rnd, uvRect, vFrom = 1, vTo = 0) {
    const solid = uvRect === GRASS_CELLS.solid;
    const rows = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const f = i / (pts.length - 1);
      const v = solid ? (uvRect[1] + uvRect[3]) / 2 : uvRect[1] + (uvRect[3] - uvRect[1]) * (vFrom + (vTo - vFrom) * f);
      const u0 = solid ? (uvRect[0] + uvRect[2]) / 2 : uvRect[0];
      const u1 = solid ? u0 : uvRect[2];
      const h = Math.max(0, pts[i][1]);
      if (widths[i] === 0 && i === pts.length - 1) rows.push([this.vert(pts[i], t, 0, h, part, rnd, (u0 + u1) / 2, v)]);
      else rows.push([this.vert(pts[i], t, -widths[i], h, part, rnd, u0, v), this.vert(pts[i], t, widths[i], h, part, rnd, u1, v)]);
    }
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i], b = rows[i + 1];
      if (b.length === 1) this.idx.push(a[0], a[1], b[0]);
      else this.idx.push(a[0], a[1], b[0], a[1], b[1], b[0]);
    }
  }
  /** A small card that turns toward the camera and tips up toward the sky (flower heads). */
  head(centre, radius, rnd, uvRect) {
    const ids = [];
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const u = uvRect[0] + (uvRect[2] - uvRect[0]) * (cx * 0.5 + 0.5);
      const v = uvRect[1] + (uvRect[3] - uvRect[1]) * (cy * 0.5 + 0.5);
      ids.push(this.vert(centre, [cx * radius, cy * radius, 0], 0, centre[1], 2, rnd, u, v));
    }
    this.idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aTan', new THREE.Float32BufferAttribute(this.tan, 3));
    g.setAttribute('aBlade', new THREE.Float32BufferAttribute(this.blade, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
}

const range = (r, a, b) => a + (b - a) * r();
const inDisc = (r, radius, i, n) => {
  const a = i * 2.39996 + r() * 0.9, q = radius * Math.sqrt((i + range(r, 0.1, 0.9)) / n);
  return [Math.cos(a) * q, Math.sin(a) * q];
};
function curvePts(base, height, dir, lean, segments, power = 2) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    pts.push([base[0] + dir[0] * lean * Math.pow(t, power), height * (t - 0.12 * lean * t * t), base[1] + dir[1] * lean * Math.pow(t, power)]);
  }
  return pts;
}
/** The nodding axis of an ear: starts along the stalk and curls over toward `dir`. */
function earAxis(tip, dir, length, droop, segments, start) {
  const pts = [tip.slice()];
  let p = tip.slice();
  for (let i = 1; i <= segments; i++) {
    const a = start + droop * (i / segments);
    const step = length / segments;
    p = [p[0] + dir[0] * Math.sin(a) * step, p[1] + Math.cos(a) * step * 1.08, p[2] + dir[1] * Math.sin(a) * step];
    pts.push(p);
  }
  return pts;
}

function wheatStalks(r, count, radius) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const base = inDisc(r, radius, i, count);
    const a = range(r, 0, 6.283);
    const dir = [Math.cos(a), Math.sin(a)];
    const height = range(r, 0.68, 0.98) * (r() < 0.12 ? 1.12 : 1);
    const lean = range(r, 0.02, 0.16);
    // most ears stand or nod; only a few hang right over
    out.push({ base, dir, height, lean, droop: 0.15 + 1.75 * r() ** 1.7, variant: Math.floor(range(r, 0, 3.999)), rnd: r(), earLen: range(r, 0.19, 0.26) });
  }
  return out;
}

/** The awns: fine pale bristles rising past the ear. As stem ribbons they never fall below a pixel, so the
 *  low sun picks them out as a bright whiskered fringe along the top of the crop. */
function awns(clump, r, axis, s, count, width) {
  for (let i = 0; i < count; i++) {
    const from = axis[Math.max(0, axis.length - 2 - (i % 2))];
    const tip = axis[axis.length - 1];
    const a = range(r, 0, 6.283), spread = range(r, 0.025, 0.06), reach = range(r, 0.07, 0.13);
    const end = [tip[0] + Math.cos(a) * spread, tip[1] + reach, tip[2] + Math.sin(a) * spread];
    clump.ribbon([from, end], [width, 0], 0, s.rnd, GRASS_CELLS.solid);
  }
}

function wheatNear(seed = 11) {
  const r = mulberry32(seed);
  const stems = new Clump(), ears = new Clump();
  for (const s of wheatStalks(r, 12, 0.2)) {
    const pts = curvePts(s.base, s.height, s.dir, s.lean, 3);
    stems.ribbon(pts, [0.0032, 0.0028, 0.0024, 0.0019], 0, s.rnd, GRASS_CELLS.solid);
    // Dry flag leaves hang from the stalk.
    if (r() < 0.8) {
      const t = range(r, 0.22, 0.62);
      const from = [s.base[0] + s.dir[0] * s.lean * t * t, s.height * t, s.base[1] + s.dir[1] * s.lean * t * t];
      const a = range(r, 0, 6.283), reach = range(r, 0.09, 0.22);
      const mid = [from[0] + Math.cos(a) * reach * 0.55, from[1] + range(r, 0.04, 0.13), from[2] + Math.sin(a) * reach * 0.55];
      const end = [from[0] + Math.cos(a) * reach, from[1] + range(r, -0.1, 0.05), from[2] + Math.sin(a) * reach];
      stems.ribbon([from, mid, end], [0.0052, 0.004, 0], 0, r(), GRASS_CELLS.solid);
    }
    // Withered lower leaves close the dark foot of the crop.
    {
      const a = range(r, 0, 6.283), reach = range(r, 0.05, 0.16);
      const from = [s.base[0] + range(r, -0.05, 0.05), 0, s.base[1] + range(r, -0.05, 0.05)];
      stems.ribbon([from, [from[0] + Math.cos(a) * reach * 0.5, range(r, 0.14, 0.3), from[2] + Math.sin(a) * reach * 0.5], [from[0] + Math.cos(a) * reach, range(r, 0.1, 0.34), from[2] + Math.sin(a) * reach]], [0.009, 0.007, 0], 0, r(), GRASS_CELLS.solid);
    }
    const start = Math.atan(s.lean * 2 / Math.max(0.3, s.height));
    const axis = earAxis(pts[3], s.dir, s.earLen, s.droop, 3, start);
    ears.ribbon(axis, [0.027, 0.032, 0.033, 0.03], 1, s.rnd, GRASS_CELLS.ear[s.variant], 1, 0);
    awns(stems, r, axis, s, 3, 0.0011);
  }
  return { stems: stems.build(), heads: ears.build() };
}

function wheatMid(seed = 23) {
  const r = mulberry32(seed);
  const c = new Clump();
  for (const s of wheatStalks(r, 9, 0.36)) {
    const pts = curvePts(s.base, s.height, s.dir, s.lean, 2);
    c.ribbon(pts, [0.0055, 0.0045, 0.0038], 0, s.rnd, GRASS_CELLS.solid);
    const axis = earAxis(pts[2], s.dir, s.earLen * 1.08, s.droop, 2, 0.1);
    c.ribbon(axis, [0.035, 0.043, 0.039], 1, s.rnd, GRASS_CELLS.ear[s.variant], 1, 0);
    awns(c, r, axis, s, 2, 0.0014);
    if (r() < 0.5) {
      const a = range(r, 0, 6.283);
      const from = [s.base[0], s.height * 0.35, s.base[1]];
      c.ribbon([from, [from[0] + Math.cos(a) * 0.1, from[1] + 0.12, from[2] + Math.sin(a) * 0.1], [from[0] + Math.cos(a) * 0.2, from[1] + 0.08, from[2] + Math.sin(a) * 0.2]], [0.008, 0.006, 0], 0, r(), GRASS_CELLS.solid);
    }
  }
  return c.build();
}

function cards(seed, cell, { count, radius, width, height, span }) {
  const r = mulberry32(seed);
  const c = new Clump();
  for (let i = 0; i < count; i++) {
    const [x, z] = inDisc(r, radius, i, count);
    const h = height * range(r, 0.86, 1.14);
    const u0 = range(r, 0, 1 - span);
    const du = cell[2] - cell[0];
    const sub = [cell[0] + du * u0, cell[1], cell[0] + du * (u0 + span), cell[3]];
    c.ribbon([[x, -0.04, z], [x, h, z]], [width / 2, width / 2], 3, r(), sub, 1, 0);
  }
  return c.build();
}
const wheatFar = () => cards(31, GRASS_CELLS.wheatCard, { count: 4, radius: 0.72, width: 1.05, height: 1.04, span: 0.27 });
const grassFar = () => cards(37, GRASS_CELLS.grassCard, { count: 5, radius: 0.76, width: 0.92, height: 1.02, span: 0.22 });

function blades(c, r, count, radius, segments, width, uvRect) {
  for (let i = 0; i < count; i++) {
    const base = inDisc(r, radius, i, count);
    const out = Math.atan2(base[1], base[0]) + range(r, -1.2, 1.2);
    const dir = [Math.cos(out), Math.sin(out)];
    const height = 0.26 + Math.pow(r(), 0.9) * 0.74;
    const lean = range(r, 0.05, 0.42) * (1.2 - height * 0.4);
    const pts = curvePts(base, height, dir, lean, segments, 2.2);
    const w = width * range(r, 0.7, 1.3);
    const widths = pts.map((_, k) => (k === segments ? 0 : w * (1 - 0.45 * (k / segments))));
    c.ribbon(pts, widths, 0, r(), uvRect);
  }
}
function seedStems(c, r, count, radius, headWidth, headLength, stemWidth) {
  for (let i = 0; i < count; i++) {
    const base = inDisc(r, radius, i, count);
    const a = range(r, 0, 6.283);
    const dir = [Math.cos(a), Math.sin(a)];
    const height = range(r, 0.72, 1.12);
    const lean = range(r, 0.04, 0.24);
    const pts = curvePts(base, height, dir, lean, 2, 2);
    const rnd = r();
    c.ribbon(pts, [stemWidth, stemWidth * 0.85, stemWidth * 0.7], 0, rnd, GRASS_CELLS.solid);
    const kind = Math.floor(range(r, 0, 3.999)) % 3;
    const axis = earAxis(pts[2], dir, headLength * range(r, 0.8, 1.2), range(r, 0.15, 1.1), 2, 0.15);
    c.ribbon(axis, [headWidth * 0.9, headWidth, headWidth * 0.9], 1, rnd, GRASS_CELLS.seed[kind], 1, 0);
  }
}

function grassNear(seed = 41) {
  const r = mulberry32(seed);
  const stems = new Clump(), heads = new Clump();
  blades(stems, r, 30, 0.2, 3, 0.0055, GRASS_CELLS.solid);
  seedStems(heads, r, 4, 0.15, 0.03, 0.17, 0.0022);
  return { stems: stems.build(), heads: heads.build() };
}

function grassMid(seed = 47) {
  const r = mulberry32(seed);
  const c = new Clump();
  blades(c, r, 17, 0.38, 2, 0.0105, GRASS_CELLS.solid);
  seedStems(c, r, 3, 0.3, 0.045, 0.2, 0.0042);
  return c.build();
}

function flowers(seed, { count, radius, head, leaves }) {
  const r = mulberry32(seed);
  const c = new Clump();
  for (let i = 0; i < count; i++) {
    const base = inDisc(r, radius, i, count);
    const a = range(r, 0, 6.283);
    const dir = [Math.cos(a), Math.sin(a)];
    const height = range(r, 0.55, 1.0);
    const pts = curvePts(base, height, dir, range(r, 0.02, 0.14), 2);
    const rnd = r();
    c.ribbon(pts, [0.0032, 0.0028, 0.0022], 0, rnd, GRASS_CELLS.solid);
    c.head(pts[2], head * range(r, 0.72, 1.25), rnd, GRASS_CELLS.flower[0]);
  }
  blades(c, r, leaves, radius, 2, 0.008, GRASS_CELLS.solid);
  return c.build();
}

/** A stand of reeds, in metres: arching blades, feathery plumes and a few brown cat's-tails. */
function reedClump(seed = 67) {
  const r = mulberry32(seed);
  const c = new Clump();
  for (let i = 0; i < 22; i++) {
    const base = inDisc(r, 0.5, i, 22);
    const a = range(r, 0, 6.283);
    const dir = [Math.cos(a), Math.sin(a)];
    const height = range(r, 0.75, 1.65);
    const lean = range(r, 0.06, 0.55);
    const pts = curvePts(base, height, dir, lean, 3, 2.4);
    const w = range(r, 0.007, 0.013);
    c.ribbon(pts, [w, w * 0.9, w * 0.62, 0], 0, r(), GRASS_CELLS.solid);
  }
  for (let i = 0; i < 7; i++) {
    const base = inDisc(r, 0.42, i, 7);
    const a = range(r, 0, 6.283);
    const dir = [Math.cos(a), Math.sin(a)];
    const height = range(r, 1.35, 1.9);
    const lean = range(r, 0.04, 0.2);
    const pts = curvePts(base, height, dir, lean, 2);
    const cattail = i > 4;
    const rnd = cattail ? range(r, 0.82, 0.98) : range(r, 0.05, 0.68);
    c.ribbon(pts, [0.0055, 0.0045, 0.0035], 0, rnd * 0.7, GRASS_CELLS.solid);
    const axis = earAxis(pts[2], dir, cattail ? 0.24 : 0.36, cattail ? 0.1 : range(r, 0.4, 1.3), 2, 0.08);
    const half = cattail ? 0.032 : 0.07;
    c.ribbon(axis, [half, half * 1.05, half], 1, rnd, GRASS_CELLS.seed[cattail ? 0 : 3], 1, 0);
  }
  return c.build();
}


Object.assign(globalThis, { createNoiseTextures, createTimeOfDay, buildPrototype, PROTOS, PALETTES, SPECIES_PROTOS, SUN_AZIMUTH, createFoliageAtlas, createBarkTexture, createGrassAtlas, grassNear, grassMid, grassFar, flowers, mulberry32, deg });
}
