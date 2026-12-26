// Vertex IDs are shared by the six charts. One compass step follows a mesh
// edge, never a diagonal. Corners have three neighbours, all other sites four.
export const SIDE = 40
export const COUNT = 6 * SIDE * SIDE + 2
export const FLOOR = -120,
  CEILING = 180 // decimetres

export function globe() {
  const points = new Float32Array(COUNT * 3)
  const links = new Int16Array(COUNT * 4).fill(-1)
  const quads = new Uint16Array(24 * SIDE * SIDE)
  const keys = new Map()
  let q = 0
  function vertex(x, y, z) {
    const key = (x * 128 + y) * 128 + z
    if (keys.has(key)) return keys.get(key)
    const i = keys.size
    keys.set(key, i)
    const r = Math.sqrt(x * x + y * y + z * z)
    points.set([x / r, y / r, z / r], 3 * i)
    return i
  }
  function add(i, j) {
    for (let k = 4 * i; k < 4 * i + 4; k++) {
      if (links[k] === j) return
      if (links[k] === -1) {
        links[k] = j
        return
      }
    }
    throw Error('球面邻接溢出')
  }
  const N = SIDE
  for (const side of [N, -N]) {
    for (const face of [
      (u, v) => vertex(u, side, v),
      (u, v) => vertex(side, u, v),
      (u, v) => vertex(u, v, side),
    ]) {
      for (let u = -N; u < N; u += 2)
        for (let v = -N; v < N; v += 2) {
          const corners = [face(u, v), face(u + 2, v), face(u + 2, v + 2), face(u, v + 2)]
          quads.set(corners, q)
          q += 4
          for (let k = 0; k < 4; k++) {
            const a = corners[k],
              b = corners[(k + 1) % 4]
            add(a, b)
            add(b, a)
          }
        }
    }
  }
  if (keys.size !== COUNT) throw Error('球面闭合错误')
  return { points, links, quads }
}
export const grid = globe()
export function nearby(id) {
  return Array.from(grid.links.subarray(4 * id, 4 * id + 4)).filter((x) => x >= 0)
}
// Stateless streams. Weather, height and deposits never share a draw counter.
export function hash(seed, x, y = 0, z = 0) {
  let n = seed ^ Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
const smooth = (t) => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t
function noise(seed, x, y, z, f) {
  x *= f
  y *= f
  z *= f
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z)
  const t = smooth(x - i)
  const row = (b, c) => lerp(hash(seed, i, b, c), hash(seed, i + 1, b, c), t)
  const layer = (c) => lerp(row(j, c), row(j + 1, c), smooth(y - j))
  return lerp(layer(k), layer(k + 1), smooth(z - k)) / 4294967296 - 0.5
}

export function landscape(seed) {
  const height = new Int16Array(COUNT),
    timber = new Uint8Array(COUNT)
  const ore = new Uint8Array(COUNT)
  let ocean = 0
  for (let i = 0; i < COUNT; i++) {
    const [x, y, z] = grid.points.subarray(3 * i, 3 * i + 3)
    const n = (f) => noise(seed, x, y, z, f)
    const h = Math.round(n(2.8) * 218 + n(6) * 95 + n(13) * 45 + n(23) * 20 - 8)
    height[i] = Math.max(FLOOR, Math.min(CEILING, h + Math.max(0, h - 40)))
    if (height[i] < height[ocean]) ocean = i
    if (h > 0 && h < 65 && hash(seed, i, 53) % 5 < 3) timber[i] = 1 + (hash(seed, i, 17) % 3)
    else if (h > 45 && hash(seed, i, 22) % 4 === 0) ore[i] = 1 + (hash(seed, i, 90) % 4)
  }
  return { height, timber, ore, ocean }
}

// Multi-level flood from the open ocean. Entry at j costs max(previous
// sill, elevation[j]); the first discovery from the lowest bucket is optimal.
// Rebuilt on terrain edits only. A normal tide lookup has constant cost.
export function shoreline(height, links, ocean) {
  const next = new Int16Array(height.length)
  const buckets = new Int16Array(CEILING - FLOOR + 1).fill(-1)
  const spill = new Int16Array(height.length).fill(CEILING + 1)
  const submerged = new Uint16Array(buckets.length)
  function push(i, h) {
    const b = h - FLOOR
    spill[i] = h
    next[i] = buckets[b]
    buckets[b] = i
  }
  push(ocean, height[ocean])
  let total = 0
  for (let b = 0; b < buckets.length; b++) {
    while (buckets[b] !== -1) {
      const i = buckets[b]
      buckets[b] = next[i]
      total++
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const j = links[k]
        if (j >= 0 && spill[j] > CEILING) push(j, Math.max(spill[i], height[j]))
      }
    }
    submerged[b] = total
  }
  return { spill, submerged }
}
