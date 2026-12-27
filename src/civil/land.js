// Metres from the old ferry. +Z north. Rendering, flood masks, survey
// previews and collision interpolate the same triangulated height field.
import { clamp, rng } from '../view/mesh.js'
const { abs, min, max, sin, cos, hypot, floor, round } = Math
export const edge = 756 * Math.sqrt(10),
  R = 8192,
  at = (x, y, z) => [x, R + y, -z],
  up = [0, 1, 0]
export function smooth(v) {
  v = clamp(v)
  return v * v * (3 - 2 * v)
}
export const river = (z) => (z > 84 ? 0 : 22 * sin((z - 84) / 59) * smooth((84 - z) / 78))
export const waterway = (x) => 54 + sin(x / 42) * 13
export const bowl = (x, z) => hypot((x + 286) / 123, (z - 48) / 101)
export const arch = (x, z) => z + 17 * (1 - (x / 116) ** 2)
export const sites = [
  { x: 0, z: 144, title: '北峡 · 下坝址', type: 'dam' },
  { x: 0, z: 210, title: '上峡 · 窄坝址', type: 'dam' },
  { x: -130, z: waterway(-130), title: '西洼 · 古河道', type: 'cut' },
]
export const start = { x: -66, z: -120 }
export const quarry = [
  { x: -186, z: 125, title: '玄武岩矿' },
  { x: 203, z: 85, title: '石灰岩矿' },
]
export const towns = [
  { x: 115, z: -52, title: '桥西港' },
  { x: 370, z: -424, title: '潮汐港' },
  { x: -440, z: 337, title: '雪线驿' },
]
export const wreck = { x: 375, z: 375, title: '母舰断脊' }
export const oldRoad = (x, z) => Math.abs(x) < 84 && Math.abs(z - 253) < 3.5
export const bridge = (z) => abs(z + 96) < 4.2
export const buildings = []
for (const [i, t] of towns.entries()) {
  const r = rng(35 + i)
  for (let u = -3; u <= 3; u++)
    for (let v = -3; v <= 3; v++) {
      if (!v || (!u && abs(v) < 3) || r() < 0.13) continue
      const x = t.x + u * 16,
        z = t.z + v * 18
      if (bridge(z - 6) || abs(z + 96) < 9) continue
      buildings.push({ x, z, h: 4 + floor(r() * 3) * 3.2, w: 4 + r() * 1.6, d: 4.35, roof: r(), town: i })
    }
}
function height(x, z) {
  const c = abs(x - river(z)),
    a = abs(x)
  const n =
    sin(x * 0.041 + cos(z * 0.062)) * cos(z * 0.035) +
    0.45 * sin(x * 0.084 + z * 0.116) +
    0.26 * cos(x * 0.179 - z * 0.074) +
    0.13 * sin(x * 0.33 + z * 0.4)
  const hills =
    sin(x * 0.014 + z * 0.008) * 22 + cos(z * 0.022 - x * 0.016) * 18 + sin(x * 0.048 + z * 0.038) * 8
  let y = 5 + smooth((a - 95) / 300) * (76 + hills + n * 10) + smooth((z - 321) / 303) * (141 + hills + n * 21)
  y += smooth((a - 411) / 242) * (116 + 2 * hills + n * 26)
  y +=
    smooth((z - 80) / 60) * smooth((330 - z) / 83) * smooth((a - 56 + 18 * sin(z * 0.04)) / 47) * (68 + 22 * n)
  y += smooth((z - 233) / 125) * (47 + 9 * n)
  y += cliff(x, z)
  const d = bowl(x, z)
  y += (1 + 5 * d * d - y) * smooth((1.25 - d) / 0.34)
  if (x < 0)
    y += (6 - y) * smooth((46 - abs(z - waterway(x))) / 32) * smooth((-x - 15) / 50) * smooth((260 + x) / 70)
  for (let i = 0; i < towns.length; i++) {
    const t = towns[i],
      m = max(abs(x - t.x), abs(z - t.z))
    const shelf = (i === 2 ? 102 : i === 1 ? 17 : 6) + max(0, x - t.x) * 0.34
    y += (shelf - y) * smooth((110 - m) / 48)
  }
  y += n * 0.6 * smooth((abs(x - 113) - 56) / 50)
  const channel =
    25 + 7 * sin(z / 32) + smooth((98 - abs(z)) / 46) * (6 * sin(z * 0.092) - 6) + 24 * smooth((z - 232) / 83)
  y += (-7 + 0.5 * n - y) * smooth((channel + 15 - c) / 19) * (1 - smooth((z - 318) / 154))
  y += (-17 + 2 * n - y) * smooth((-z - 439 + sin(x * 0.018) * 22) / 96)
  const lip = hypot((x - start.x) / (x > start.x ? 1.04 : 1.32), z - start.z)
  y += (68 + 0.18 * n - y) * smooth((10 - lip) / 5.5)
  if (z > 280) {
    // A low saddle above the gates opens a sight line to the ice field.
    const cap = 56 + z * 0.031 + smooth((a - 260) / 320) * 64 + 7 * n + 12 * sin(0.018 * x + 0.008 * z)
    y += (min(y, cap) - y) * smooth((z - 280) / 120) * smooth((z + 256 - a) / 245)
  }
  if (z > 75 && z < 274) y -= max(0, y - 19) * smooth((z - 75) / 77) * smooth((274 - z) / 90) * 0.31
  if (z > 0 && z < 180 && x < 0)
    y +=
      smooth((abs(z - waterway(x)) - 18) / 24) *
      smooth((z - 1) / 50) *
      smooth((180 - z) / 126) *
      smooth((-x - 49) / 38) *
      smooth((204 + x) / 90) *
      (43 + n * 4)
  if (x > 22 && x < 132 && z > -42 && z < 99) {
    const mix = smooth((x - 22) / 28) * smooth((132 - x) / 36) * smooth((z + 42) / 51) * smooth((99 - z) / 30)
    y += mix * (0.5 * sin(x * 0.06) + 0.064 * x) * smooth((61 - x) / 14)
  }
  if (z > 264)
    y += (min(y, 68 + (z - 264) * 0.115 + n * 4) - y) * smooth((z - 264) / 105) * smooth((280 - a) / 187)
  if (z > 340) y -= smooth((z - 340) / 380) * smooth((420 - a) / 240) * 102
  // Preserve the navigable upstream channel behind both dams.
  if (z > 275 && z < 520 && a < 106) y = max(y, -7)
  if (x > 225 && z > 230) y -= smooth((x - 225) / 165) * smooth((z - 230) / 135) * max(0, y - 91) * 0.91
  if (x > 100 && x < 240 && z > 30 && z < 154) {
    const t = smooth((x - 100) / 38) * smooth((240 - x) / 24) * smooth((z - 30) / 36) * smooth((154 - z) / 47)
    y += (18 + (x - 131) * 0.29 - y) * t
  }
  // A folded, glaciated shoulder above the east rail. The height
  // field remains shared by navigation, the renderer and placement.
  if (x > 110 && x < 620 && z > 112 && z < 375 && y > 46) {
    const weight =
      smooth((x - 110) / 100) *
      smooth((620 - x) / 130) *
      smooth((z - 112) / 54) *
      smooth((375 - z) / 62) *
      smooth((y - 46) / 18)
    const fault = x + 0.62 * z + 19 * sin(z * 0.035) + 8 * n
    const fold =
      12 * smooth((fault - 272) / 22) + 21 * smooth((fault - 420) / 18) + 14 * smooth((fault - 501) / 34)
    const ridge = 47 + 0.036 * x + fold + 9 * sin(z * 0.029 + x * 0.022) + 2.6 * n
    y += (ridge - y) * weight * 0.88
  }
  if (z > 274 && z < 703 && a < 203 && y > 14) {
    const fjord =
      smooth((z - 274) / 100) * smooth((703 - z) / 192) * smooth((202 - a) / 129) * smooth((y - 14) / 14)
    y -= fjord * max(0, y - 16 - abs(n) * 1.6)
  }
  return y
}
function cliff(x, z) {
  const d = hypot((x + 126) / 97, (z + 176) / 121)
  return 49 * smooth((1.05 - d) / 0.55) + 9 * smooth((1.6 - d) / 0.85)
}
export const cuts = [-768, -384, 0, 384, 768]
export function grid(a, b) {
  const out = [a]
  for (let x = a; x < b; ) {
    x += x < -384 || x >= 384 ? 24 : x < -192 || x >= 192 ? 12 : 6
    out.push(x)
  }
  return out
}
// Keep the original engineering grid inside the old valley. Every 48 m
// boundary sample is shared with the coarser outer terrain.
export const trips = [
  { x: -1512, z: 504, title: '赤杉谷' },
  { x: 1600, z: 312, title: '星陨湖' },
  { x: -224, z: 1630, title: '霜脊冰川' },
  { x: 570, z: -1540, title: '潮岚列岛' },
]
export const rim = 2592
function outerHeight(x, z) {
  const ridge = abs(sin(x * 0.007 + cos(z * 0.004) * 1.4) + 0.43 * sin(x * 0.026 - z * 0.008))
  const seam = sin(x * 0.026 + z * 0.021) * cos(z * 0.036) + 0.45 * sin(z * 0.048 - x * 0.037)
  const bowl = hypot(x - 1600, z - 312),
    rad = hypot(x + 1500, z - 504)
  let y = 91 + 48 * ridge + 12 * seam + 59 * cos(z * 0.005 + x * 0.0011)
  // Sloping ice field and glacial trough.
  if (z > 860)
    y +=
      smooth((z - 860) / 560) *
      (123 + 62 * ridge + 23 * seam - 183 * smooth((435 - abs(x + 224 + sin(z * 0.007) * 187)) / 345))
  if (rad < 765) y += (-87 + 42 * sin(x * 0.007) - 63 * cos(z * 0.004)) * smooth((765 - rad) / 460)
  if (bowl < 764)
    y +=
      (-39 +
        15 * seam +
        smooth((bowl - 214 + seam * 26 + 32 * sin(x * 0.019)) / 235) * (224 + 32 * seam) +
        smooth((97 - hypot(x - 1540, z - 316)) / 88) * (93 + 29 * ridge) -
        y) *
      smooth((764 - bowl) / 270)
  if (z < -860) {
    const island = sin(z * 0.008 + 0.6 * sin(x * 0.009)) + cos(x * 0.006 + z * 0.006) + 0.25 * seam
    y += (-37 + 67 * island + 26 * ridge - y) * smooth((-z - 860) / 196)
  }
  if (z > 860) y = min(y, 86 + z * 0.048 + seam * 9 + ridge * 11 + smooth((abs(x) - z * 0.64) / 440) * 68)
  if (z > 1150 && abs(x + 224) < 590) {
    const f = smooth((590 - abs(x + 224)) / 205) * smooth((z - 1150) / 470)
    y += f * (165 + 16 * seam + 42 * ridge + 136 * smooth((abs(x + 224) - 100) / 230) - y)
  }
  if (rad < 532) y += (53 + seam * 8 + 22 * ridge + abs(x + 1490) * 0.24 - y) * smooth((532 - rad) / 192)
  // The glacier descends in spurs and gullies rather than a continuous
  // wall. Keep the old low-water contour and the 768 m seam.
  if (z > 845 && z < 2030 && abs(x) < 1050 && y > 42) {
    const fold = x + 54 * sin(z * 0.012) + 38 * seam
    const valley =
      smooth((z - 845) / 220) * smooth((2030 - z) / 417) * smooth((1050 - abs(x)) / 360) * smooth((y - 42) / 52)
    const spur = abs(sin(fold * 0.014 + z * 0.0026))
    const ridge = 26 * spur + 12 * seam + 13 * sin(x * 0.029 - z * 0.021) - 11
    const saddle = smooth((1400 - z) / 207) * smooth((750 - abs(x - 92)) / 470)
    y += valley * (ridge - 83 * saddle - (0.33 + 0.18 * spur) * max(0, y - 213))
  }
  const d = max(abs(x), abs(z))
  if (d < 1056) {
    const f = smooth((d - 768) / 288)
    y = y * f + (1 - f) * height(clamp(x, -768, 768), clamp(z, -768, 768))
  }
  return y
}
const span = (2 * rim) / 24 + 1,
  outer = new Float32Array(span ** 2)
const index = (x, z) => (x + rim) / 24 + ((z + rim) / 24) * span
for (let z = -rim; z <= rim; z += 24)
  for (let x = -rim; x <= rim; x += 24) if (max(abs(x), abs(z)) >= 768) outer[index(x, z)] = outerHeight(x, z)
// Both LODs meet at the same point on every rim-sector edge.
for (let a = -rim; a <= rim; a += 24)
  for (let s of [-768, 768]) {
    if (a % 48 !== 0) {
      outer[index(a, s)] = (outer[index(a - 24, s)] + outer[index(a + 24, s)]) * 0.5
      outer[index(s, a)] = (outer[index(s, a - 24)] + outer[index(s, a + 24)]) * 0.5
    }
  }
function sampleEdge(x, z) {
  if (abs(x) === 768) {
    const a = floor(z / 48) * 48,
      t = (z - a) / 48
    return outer[index(x, a)] * (1 - t) + outer[index(x, a + 48)] * t
  }
  if (abs(z) === 768) {
    const a = floor(x / 48) * 48,
      t = (x - a) / 48
    return outer[index(a, z)] * (1 - t) + outer[index(a + 48, z)] * t
  }
  return height(x, z)
}
const axis = grid(-768, 768),
  side = axis.length
const coord = (v) => Math.round((v + 768) / 6)
const data = new Float32Array(257 * 257)
for (const z of axis) for (const x of axis) data[coord(x) + coord(z) * 257] = sampleEdge(x, z)
export function vertex(x, z, dig = 0) {
  let y = data[coord(x) + coord(z) * 257]
  if (dig && x <= 0 && x >= -240) y -= dig * 10 * smooth((19 - abs(z - waterway(x))) / 10)
  return y
}
const size = (x) => (x < -384 || x >= 384 ? 24 : x < -192 || x >= 192 ? 12 : 6)
export function land(x, z, dig = 0) {
  x = clamp(x, -rim, rim - 0.001)
  z = clamp(z, -rim, rim - 0.001)
  if (x < -768 || x >= 768 || z < -768 || z >= 768) {
    const a = floor(x / 24) * 24,
      b = floor(z / 24) * 24,
      i = index(a, b)
    const u = (x - a) / 24,
      v = (z - b) / 24
    const A = outer[i],
      B = outer[i + 1],
      C = outer[i + span],
      D = outer[i + span + 1]
    return u + v <= 1 ? A + (B - A) * u + (C - A) * v : D + (C - D) * (1 - u) + (B - D) * (1 - v)
  }
  const dx = size(x),
    dz = size(z),
    a = floor(x / dx) * dx,
    b = floor(z / dz) * dz,
    u = (x - a) / dx,
    v = (z - b) / dz
  const A = vertex(a, b, dig),
    B = vertex(a + dx, b, dig),
    C = vertex(a, b + dz, dig),
    D = vertex(a + dx, b + dz, dig)
  return u + v <= 1 ? A + (B - A) * u + (C - A) * v : D + (C - D) * (1 - u) + (B - D) * (1 - v)
}
export const pad = { x: -110, z: -170, y: land(-110, -170) + 2.2, title: '星槎船坞' }
export const district = (x, z) => clamp(floor(x / 384) + 2, 0, 3) + 4 * clamp(floor(z / 384) + 2, 0, 3)
export function blocked(x, z) {
  return buildings.some((a) => abs(x - a.x) < a.w + 0.23 && abs(z - a.z) < a.d + 0.23)
}
export class Stream {
  constructor(dev, limit) {
    this.dev = dev
    this.limit = limit
    this.pool = new Map()
  }
  load(id, create) {
    const m = this.pool.get(id)
    if (m !== undefined) {
      this.pool.delete(id)
      this.pool.set(id, m)
      return m
    }
    const mesh = create()
    if (mesh.v.length) this.dev.set(id, mesh)
    this.pool.set(id, mesh.v.length)
    while (this.pool.size > this.limit) {
      const first = this.pool.keys().next().value
      if (this.pool.get(first)) this.dev.drop(first)
      this.pool.delete(first)
    }
    return mesh.v.length
  }
}

// One polygon definition for both the walking surface and the retaining walls.
export const terraces = []
for (let i = 0; i < 4; i++)
  for (let b = 0; b < 7; b++) {
    const z0 = -79 + b * 26 + sin(i * 4.8 + b) * 1.3
    if (i >= 3 && b < 3) continue
    const rows = []
    let top = 0
    for (let j = 0; j <= 8; j++) {
      const z = z0 + 2.8 * j
      const edge = 13 + smooth((z + 24) / 80) * 14 + 5 * sin(z * 0.063) + 5 * sin(z * 0.12) + i * 12
      const x = edge + 1.1 * cos(j * 0.71 + i)
      const w = 10.6 - 1.7 * cos(j * 0.78)
      rows.push({ x, z, w })
      top = max(top, land(x, z), land(x + w, z), land(x + w * 0.52, z))
    }
    terraces.push({ rows, y: top + 0.38 })
  }
export function deck(x, z, y) {
  if (x < 0 || x > 100 || z < -82 || z > 106) return y
  for (const t of terraces) {
    const v = (z - t.rows[0].z) / 2.8
    if (v < 0 || v >= 8) continue
    const a = t.rows[floor(v)],
      b = t.rows[floor(v) + 1],
      f = v - floor(v),
      left = a.x + (b.x - a.x) * f
    if (x >= left && x <= left + a.w + (b.w - a.w) * f) return max(t.y, y)
  }
  return y
}
