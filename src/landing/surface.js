import { understorySites } from './grove.js'
import { identity } from './identity.js'
// Invert the six chart projections. Use the same diagonal as art.js and
// intersect a radial ray with the *plane* of each visible triangle.
import { grid, SIDE, nearby } from '../land/globe.js'
import { normals } from '../land/art.js'
import { dot, mul, unit, plus, cross, clamp, sub } from '../view/mesh.js'

export const add = (p, v, d) => [p[0] + v[0] * d, p[1] + v[1] * d, p[2] + v[2] * d]
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const tangent = (n, f) => unit(add(f, n, -dot(n, f)))
export function face(n) {
  const [x, y, z] = n
  const v = Math.max(Math.abs(x), Math.abs(y), Math.abs(z))
  const axis = Math.abs(y) === v ? 1 : Math.abs(x) === v ? 0 : 2
  const index = (n[axis] < 0 ? 3 : 0) + (axis === 1 ? 0 : axis === 0 ? 1 : 2)
  const u = clamp(((axis === 0 ? y : x) / v + 1) * SIDE * 0.5, 0, SIDE)
  const w = clamp(((axis === 2 ? y : z) / v + 1) * SIDE * 0.5, 0, SIDE)
  const i = Math.min(SIDE - 1, Math.floor(u)),
    j = Math.min(SIDE - 1, Math.floor(w))
  return { k: 4 * ((index * SIDE + i) * SIDE + j), u: u - i, w: w - j, v, index }
}
const inv = normals.map((p) => 1 / Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])))
// Scale the walkable sphere in metres. Topology IDs and height in
// decimetres stay shared with the survey and the archived small planet.
export const LARGE = 100 * Math.sqrt(10)
export function surface(map, R = 100) {
  const coeff = Float64Array.from(inv, (s, i) => s / (R + map.height[i] * 0.1))
  return (n, level = 0) => {
    const { k, u, w, v } = face(n)
    const q = grid.quads,
      a = q[k],
      b = q[k + (u > w ? 1 : 3)],
      c = q[k + 2]
    const s = 1 - Math.max(u, w),
      t = Math.abs(u - w),
      r = Math.min(u, w)
    const ground = 1 / (v * (coeff[a] * s + coeff[b] * t + coeff[c] * r))
    const id = s > t && s > r ? a : t > r ? b : c
    const water =
      map.spill[a] <= 0 || map.spill[b] <= 0 || map.spill[c] <= 0
        ? (R + 0.05) / (v * (inv[a] * s + inv[b] * t + inv[c] * r))
        : 0
    if (level > 0) {
      // Match the displaced water mesh, including the dry side of a sill.
      const h = level * 10
      if (Math.min(map.spill[a], map.spill[b], map.spill[c]) > h) return { ground, water: 0, id }
      const radius = (i) =>
        R + 0.05 + (map.spill[i] > h && map.height[i] <= h ? map.height[i] / 10 - 0.2 : level)
      return {
        ground,
        water: 1 / (v * ((inv[a] * s) / radius(a) + (inv[b] * t) / radius(b) + (inv[c] * r) / radius(c))),
        id,
      }
    }
    return { ground, water, id }
  }
}
export function offset(origin, f, x, z, R = 100) {
  return unit(add(add(origin, cross(f, origin), x / R), f, z / R))
}
// Select a sheltered headland with a flat arrival corridor and an ocean
// view. Do not reshape the world to fit a scene, or inspect future tides.
export function landfall(map, R = 100) {
  const sample = surface(map, R)
  let site = null,
    best = -Infinity
  const positions = [
    [0, 0],
    [-3, 3],
    [0, 5],
    [0, 9],
    [4, 8],
    [-4, 9],
    [0, 14],
    [4, 16],
    [7, 20],
    [-8, 22],
    [-5, 25],
    [0, -4],
    [11, 14],
    [14, 8],
    [6, 30],
    [11, 22],
    [2, 23],
  ]
  for (let i = 0; i < normals.length; i++) {
    if (map.height[i] < 14 || map.height[i] > 35 || map.timber[i]) continue
    const n = normals[i]
    const nearHigh =
      R !== LARGE || nearby(i).some((j) => map.height[j] >= 51 || nearby(j).some((k) => map.height[k] >= 51))
    const a = unit(cross(n, Math.abs(n[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0])),
      b = cross(a, n)
    for (let j = 0; j < 12; j++) {
      const yaw = (j * Math.PI) / 6
      const f = plus(mul(a, Math.cos(yaw)), mul(b, Math.sin(yaw)))
      let score = nearHigh ? 0 : -100
      for (const [x, z] of positions) {
        const cell = sample(offset(n, f, x, z, R)),
          h = cell.ground - R
        if ((x >= 10 || (z >= 20 && x >= 2)) && (h > -0.3 || !cell.water)) score -= 15
        const target = x < 0 && z >= 22 ? 5 : z >= 16 ? -0.7 : z === 14 ? 0.5 : 2
        score -= Math.abs(h - target) * (z <= 9 ? 2 : 1)
        if (z < 10 && h < 0.3) score -= 20
        if (score < best) break
      }
      if (score > best) {
        best = score
        site = { n, f }
      }
    }
  }
  if (!site) throw Error('未找到落点')
  const { n, f } = site
  const at = (x, z) => offset(n, f, x, z, R)
  const wreck = at(-2.45, 4.15),
    arch = at(3.4, 16),
    tower = at(-2.22, 21.3)
  const features = [
    { name: '坠落舱', n: wreck, r: 2.35, solid: 1.48 },
    { name: '回声石门', n: arch, r: 3.8, solid: 0 },
    { name: '风鸣塔', n: tower, r: 3.5, solid: 1.3 },
  ]
  const obstacles = features.filter((x) => x.solid).map((x) => ({ n: x.n, r: x.solid }))
  for (const x of [-3.1, 3.1]) obstacles.push({ n: at(3.4 + x, 16), r: 1.05 })
  // The arrival lane has no obstructing trunks. Resources still exist in
  // the planet data, which is also used by the survey mode.
  const clear = new Set()
  for (let i = 0; i < normals.length; i++) {
    const p = normals[i],
      d = sub(p, n),
      x = dot(d, cross(f, n)) * R,
      z = dot(d, f) * R
    if (
      (Math.abs(x) < 3.7 && z > -6 && z < 14 && distance(n, p) * R < 16) ||
      features.some((k) => distance(k.n, p) * R < k.r + 1)
    )
      clear.add(i)
  }
  const result = { radius: R, n, f, at, features, obstacles, clear, sample, identity: identity(map.seed) }
  if (R === LARGE) result.groves = understorySites(result, map)
  return result
}

export function nearbyObstacles(site, map, n) {
  const { k } = face(n),
    ids = new Set()
  for (let i = 0; i < 4; i++) {
    const j = grid.quads[k + i]
    ids.add(j)
    for (const a of nearby(j)) ids.add(a)
  }
  const list = site.obstacles.slice()
  for (const i of ids)
    if (!site.clear.has(i) && map.spill[i] > 0 && (map.timber[i] || map.ore[i]))
      list.push({ id: i, n: normals[i], r: map.timber[i] ? 0.39 : 1.08, rock: !!map.ore[i] })
  site.groves?.around(k, list)
  return list
}
