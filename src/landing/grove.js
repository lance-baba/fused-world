// The large walk reuses the survey's indexed relief. Divide only the visible
// cells into nine patches, preserving its diagonal and all shared edges.
import { grid, COUNT, hash } from '../land/globe.js'
import { normals } from '../land/art.js'
import { unit, mul, dot, cross } from '../view/mesh.js'

export function trianglePoint(c, a, b) {
  const base = c[0],
    mid = c[a > b ? 1 : 3],
    end = c[2]
  const u = 1 - Math.max(a, b),
    v = Math.abs(a - b),
    w = Math.min(a, b)
  return [0, 1, 2].map((j) => u * base[j] + v * mid[j] + w * end[j])
}
export function corners(map, site, k) {
  return [0, 1, 2, 3].map((j) => {
    const i = grid.quads[k + j]
    return mul(normals[i], site.radius + map.height[i] / 10)
  })
}
export function panel(c, id) {
  const x = id % 3,
    z = Math.floor(id / 3)
  return [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([i, j]) => trianglePoint(c, (x + i) / 3, (z + j) / 3))
}
let adjacent
function indexCells() {
  const cells = new Uint16Array(COUNT * 4).fill(65535)
  for (let j = 0; j < grid.quads.length; j++) {
    let pos = grid.quads[j] * 4
    while (cells[pos] !== 65535) pos++
    cells[pos] = j - (j % 4)
  }
  return cells
}
// Rendering, chopping and collisions all use the same immutable tree IDs.
// Evicting a cell never changes the cut list or a replay.
export function understorySites(site, map) {
  adjacent ??= indexCells()
  const cache = new Map(),
    right = cross(site.f, site.n)
  function cell(k) {
    if (cache.has(k)) return cache.get(k)
    const c = corners(map, site, k),
      list = []
    for (let j = 0; j < 9; j++) {
      if (j === 0) continue
      const id = COUNT + (k / 4) * 9 + j
      const seed = hash(map.seed, id, 53)
      const x = ((j % 3) + 0.08 + (seed % 99) * 0.002) / 3
      const z = (Math.floor(j / 3) + 0.08 + ((seed >>> 8) % 99) * 0.002) / 3
      const point = trianglePoint(c, x, z)
      const ground = Math.hypot(...point),
        h = ground - site.radius
      if (h < 0.42 || h > 10) continue
      const wood = h < 6.5 && hash(map.seed, id, 25) % 10 < 5 ? 1 + (hash(map.seed, id, 17) % 3) : 0
      if (!wood && (h < 4.5 || seed % 6 !== 0)) continue
      const n = unit(point)
      // Leave the landing corridor, stone gate and tower accessible.
      if (dot(n, site.n) > 0.991) {
        const a = dot(point, right),
          b = dot(point, site.f)
        if (
          (a > -5.2 && a < 6.8 && b > -5 && b < 16) ||
          site.features.some((f) => dot(n, f.n) > Math.cos((f.r + 1.2) / site.radius))
        )
          continue
      }
      list.push({ n, id, ground, wood, r: wood ? 0.4 : 1.04, rock: !wood })
    }
    if (cache.size >= 512) cache.delete(cache.keys().next().value)
    cache.set(k, list)
    return list
  }
  function around(k, list) {
    const seen = new Set()
    for (let j = 0; j < 4; j++) {
      const pos = grid.quads[k + j] * 4
      for (let i = pos; i < pos + 4; i++) {
        const a = adjacent[i]
        if (a !== 65535 && !seen.has(a)) {
          seen.add(a)
          list.push(...cell(a))
        }
      }
    }
  }
  return { cell, around }
}
