import { COUNT, grid, hash } from './globe.js'
import { Mesh, unit, cross, sub, dot, mul, mix, clamp, rng, TAU } from '../view/mesh.js'

export const normals = Array.from({ length: COUNT }, (_, i) =>
  Array.from(grid.points.subarray(i * 3, i * 3 + 3)),
)
export const above = (id, h) => mul(normals[id], 100 + h / 10)

function tint(i, h) {
  const b = (hash(i, 782) % 101) / 100
  if (h < 3) return mix(0xe3ab67, 0xffeca2, b)
  if (h < 17) return mix(0xa2bc4c, 0xf2d674, b)
  if (h < 50) return mix(0x3c995e, 0xb4d964, b)
  if (h < 72) return mix(0x286750, 0x8ba941, b)
  if (h < 99) return mix(0x596573, 0xab9584, b)
  return mix(0xcee3ed, 0xfffffa, clamp((h - 99) / 35))
}

function grove(i, height, timber) {
  const plants = new Mesh(),
    shadows = new Mesh()
  const r = rng(hash(i, 112))
  plants.local(above(i, height[i] - 4), r() * TAU)
  if (timber[i]) {
    const size = 0.74 + timber[i] * 0.24
    const pine = height[i] > 30 || r() > 0.45
    const color = pine ? mix(0x114638, 0x2c8e65, r()) : mix(0x458c49, 0xa0ba42, r())
    plants.cone(0, -0.6, 0, 0.23, 2.4, 0x6e412b, 4, 0.14)
    if (pine) {
      plants.cone(0, 0.8, 0, size, 2.5 * size, color, 6)
      plants.cone(0, 1.6 * size, 0, 0.8 * size, 2.6 * size, mix(color, 0xb2d55b, 0.17), 6)
    } else plants.ball(0, 2, 0, size, 1.4 * size, size, color, 5)
  } else plants.ball(0, 0.6, 0, 1.3, 1.25, 1.05, 0x91929a, 5)
  shadows.local(above(i, height[i] - 4))
  shadows.cone(0, 0, 0, 1.28, timber[i] ? 3 + timber[i] * 0.72 : 1.86, 0xffffff, 5)

  return { trees: new Float32Array(plants.v), cast: new Float32Array(shadows.v) }
}

// Retain a triangle slot per chart quad and a small mesh per resource site.
// Large changes in spill can affect distant forests, so refresh the sorted
// visibility index even if only one saddle was opened.
export function terrainBuilder() {
  const q = grid.quads,
    xyz = new Array(COUNT),
    cache = new Array(COUNT),
    sums = Array.from({ length: COUNT }, () => [0, 0, 0]),
    shading = new Array(COUNT),
    affected = new Uint8Array(COUNT)
  const ground = { v: new Float32Array(q.length * 15) }
  const lastHeight = new Int16Array(COUNT).fill(-999)
  const lastDeposit = new Uint8Array(COUNT)
  const changed = new Uint8Array(COUNT)
  const chunk = new Mesh()
  const buffers = { trees: new Float32Array(), cast: new Float32Array() }
  return ({ height, timber, ore, spill }) => {
    const groups = []
    let dirty = false
    for (let i = 0; i < COUNT; i++) {
      changed[i] = height[i] !== lastHeight[i] ? 1 : 0
      if (changed[i]) {
        dirty = true
        xyz[i] = above(i, height[i])
        lastHeight[i] = height[i]
      }
      const deposit = timber[i] + 8 * ore[i]
      if (deposit) {
        if (changed[i] || deposit !== lastDeposit[i]) cache[i] = grove(i, height, timber)
        groups.push(i)
      } else cache[i] = null
      lastDeposit[i] = deposit
    }
    if (dirty) {
      // Smooth across chart seams, keeping the exact collision triangles.
      // A local edit changes shading on all faces sharing a corner.
      affected.fill(0)
      for (let k = 0; k < q.length; k += 4) {
        const a = q[k],
          b = q[k + 1],
          c = q[k + 2],
          d = q[k + 3]
        if (changed[a] || changed[b] || changed[c] || changed[d])
          affected[a] = affected[b] = affected[c] = affected[d] = 1
      }
      for (let i = 0; i < COUNT; i++) if (affected[i]) sums[i].fill(0)
      function smooth(a, b, c) {
        if (!affected[a] && !affected[b] && !affected[c]) return
        let normal = cross(sub(xyz[b], xyz[a]), sub(xyz[c], xyz[a]))
        if (dot(normal, normals[a]) < 0) normal = mul(normal, -1)
        for (const i of [a, b, c]) if (affected[i]) for (let j = 0; j < 3; j++) sums[i][j] += normal[j]
      }
      for (let k = 0; k < q.length; k += 4) {
        smooth(q[k], q[k + 1], q[k + 2])
        smooth(q[k], q[k + 2], q[k + 3])
      }
      for (let i = 0; i < COUNT; i++) if (affected[i]) shading[i] = unit(sums[i])
      const face = (a, b, c) => {
        const off = chunk.v.length
        chunk.tri(xyz[a], xyz[b], xyz[c], tint(a, (height[a] + height[b] + height[c]) / 3), 8, normals[a])
        let index = off
        for (const i of [a, b, c]) {
          for (let j = 0; j < 3; j++) chunk.v[index + 3 + j] = shading[i][j]
          index += 10
        }
      }
      for (let k = 0; k < q.length; k += 4) {
        const a = q[k],
          b = q[k + 1],
          c = q[k + 2],
          d = q[k + 3]
        if (affected[a] || affected[b] || affected[c] || affected[d]) {
          chunk.v.length = 0
          face(a, b, c)
          face(a, c, d)
          ground.v.set(chunk.v, k * 15)
        }
      }
    }
    groups.sort((a, b) => spill[b] - spill[a])
    function ordered(key) {
      const ends = new Uint32Array(groups.length + 1)
      for (let i = 0; i < groups.length; i++) ends[i + 1] = ends[i] + cache[groups[i]][key].length
      const len = ends[groups.length]
      if (buffers[key].length < len) buffers[key] = new Float32Array(len)
      const v = buffers[key]
      for (let i = 0; i < groups.length; i++) v.set(cache[groups[i]][key], ends[i])
      return (count) => ({ v: v.subarray(0, ends[count]) })
    }
    const foliage = ordered('trees'),
      silhouettes = ordered('cast')
    function vegetation(sea) {
      let lo = 0,
        hi = groups.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (spill[groups[mid]] > sea) lo = mid + 1
        else hi = mid
      }
      return { trees: foliage(lo), cast: silhouettes(lo) }
    }
    return { ground, vegetation, dirty, grove: (i) => cache[i] }
  }
}
// Reuse one staging buffer. Do not stretch a water triangle through a
// submerged but isolated basin across the diagonal of a coastal quad.
export function waterBuilder(moving = false) {
  const v = new Float32Array(grid.quads.length * 15)
  let cursor = 0
  function vertex(i, level, height, spill, threshold) {
    const offset = 3 * i
    const dry = spill[i] > level && height[i] <= level
    const r = 100.05 + (dry ? height[i] - 2 : level) / 10
    const depth = clamp((level - height[i]) / 50)
    for (let j = 0; j < 3; j++) {
      v[cursor + j + 3] = grid.points[offset + j]
      v[cursor + j] = r * grid.points[offset + j]
    }
    v[cursor + 6] = 0.19 - depth * 0.14
    v[cursor + 7] = 0.86 - depth * 0.59
    v[cursor + 8] = 0.8 - depth * 0.26
    v[cursor + 9] = 1
    // The ground walk keeps one crest mesh. Reuse the colour slots for
    // height, spill and the triangle's entry sill (all in decimetres).
    if (moving) {
      v[cursor + 6] = height[i]
      v[cursor + 7] = spill[i]
      v[cursor + 8] = threshold
      v[cursor + 9] = 23
    }
    cursor += 10
  }
  function tri(a, b, c, h, el, spill) {
    if (spill[a] > h && spill[b] > h && spill[c] > h) return
    const threshold = Math.min(spill[a], spill[b], spill[c])
    vertex(a, h, el, spill, threshold)
    vertex(b, h, el, spill, threshold)
    vertex(c, h, el, spill, threshold)
  }
  return ({ height, spill }, sea) => {
    cursor = 0
    const q = grid.quads
    for (let i = 0; i < q.length; i += 4) {
      tri(q[i], q[i + 1], q[i + 2], sea, height, spill)
      tri(q[i], q[i + 2], q[i + 3], sea, height, spill)
    }
    return { v: v.subarray(0, cursor) }
  }
}

export function atmosphere() {
  const clouds = new Mesh(),
    orbit = new Mesh(),
    r = rng(796)
  for (let i = 0; i < 38; i++) {
    const y = r() * 2 - 1,
      a = r() * TAU,
      rad = Math.sqrt(1 - y * y)
    clouds.local(mul([Math.cos(a) * rad, y, Math.sin(a) * rad], 123 + r() * 4), r() * 0.7)
    for (let j = -3; j <= 3; j++) {
      const s = (4 - Math.abs(j)) * (0.6 + r() * 0.5)
      clouds.ball(3.2 * j, r(), r() * 2, 1.6 * s, 0.78 * s, s, 0xfff9ef, 6, 3)
    }
  }
  const p = (t) => [
    Math.sin(t) * 152,
    Math.cos(t) * 138 - Math.sin(t) * 34,
    Math.cos(t) * 54 + Math.sin(t) * 13,
  ]
  for (let i = 0; i < 240; i++) {
    if (i % 5 !== 0) orbit.rod(p((i * TAU) / 240), p(((i + 1) * TAU) / 240), 0.145, 0xcdad7b, 3, 6)
  }
  orbit.local(p(0.24)).ball(0, 0, 0, 7, 7, 7, 0xf8bd77, 10)
  return { clouds, orbit }
}

export function gauge(id, h) {
  const m = new Mesh()
  m.local(above(id, h))
  m.cone(0, -1, 0, 0.21, 8, 0x673520, 6, 0.18)
  for (let i = 0; i < 6; i++) m.cone(0, i + 0.1, 0, 0.26, 0.55, 0xffedbc, 6, 0.26)
  m.ball(0, 7, 0, 0.7, 0.7, 0.7, 0xffae4b, 6, 7)
  m.tri(m.f(0, 6.8, 0), m.f(3, 6, 0), m.f(0, 5.3, 0), 0xed5126, 7)
  return m
}
