// Metres from the old ferry. +Z north. Rendering, flood masks, survey
// previews and collision interpolate the same triangulated height field.
import { clamp, rng } from '../view/mesh.js'
const { abs, min, max, sin, cos, hypot, floor, round } = Math
export const edge = 756,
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
  let y =
    5 + smooth((a - 95) / 300) * (76 + hills + n * 10) + smooth((z - 321) / 303) * (141 + hills + n * 21)
  y += smooth((a - 411) / 242) * (116 + 2 * hills + n * 26)
  y +=
    smooth((z - 80) / 60) *
    smooth((330 - z) / 83) *
    smooth((a - 56 + 18 * sin(z * 0.04)) / 47) *
    (68 + 22 * n)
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
  const channel = 25 + 7 * sin(z / 32) + 24 * smooth((z - 232) / 83)
  y += (-7 + 0.5 * n - y) * smooth((channel + 15 - c) / 19) * (1 - smooth((z - 318) / 154))
  y += (-17 + 2 * n - y) * smooth((-z - 439 + sin(x * 0.018) * 22) / 96)
  const lip = hypot((x - start.x) / 1.32, z - start.z)
  y += (59 + 0.18 * n - y) * smooth((10 - lip) / 6)
  if (z > 264)
    y += (min(y, 68 + (z - 264) * 0.115 + n * 4) - y) * smooth((z - 264) / 105) * smooth((280 - a) / 187)
  if (z > 340) y -= smooth((z - 340) / 380) * smooth((420 - a) / 240) * 102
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
const axis = grid(-768, 768),
  side = axis.length
const coord = (v) => Math.round((v + 768) / 6)
const data = new Float32Array(257 * 257)
for (const z of axis) for (const x of axis) data[coord(x) + coord(z) * 257] = height(x, z)
export function vertex(x, z, dig = 0) {
  let y = data[coord(x) + coord(z) * 257]
  if (dig && x <= 0 && x >= -240) y -= dig * 10 * smooth((19 - abs(z - waterway(x))) / 10)
  return y
}
const size = (x) => (x < -384 || x >= 384 ? 24 : x < -192 || x >= 192 ? 12 : 6)
export function land(x, z, dig = 0) {
  x = clamp(x, -768, 767.99)
  z = clamp(z, -768, 767.99)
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
