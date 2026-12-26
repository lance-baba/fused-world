import { woodland, blades, understory } from './woodland.js'
import { stump } from './camp.js'
import { Mesh, mul, dot, cross, sub, clamp, rng, mix, TAU } from '../view/mesh.js'
import { grid, hash } from '../land/globe.js'
import { normals, above } from '../land/art.js'
import { distance, add } from './surface.js'

function patch(map, site, k) {
  const m = new Mesh(),
    r = rng(hash(4096, k)),
    q = grid.quads
  const corners = [0, 1, 2, 3].map((i) => above(q[k + i], map.height[q[k + i]]))
  const right = cross(site.f, site.n)
  for (let j = 0; j < 116; j++) {
    const a = r(),
      b = r(),
      e = Math.min(a, b)
    const corner = corners[a > b ? 1 : 3]
    const p = add(add(mul(corners[0], 1 - Math.max(a, b)), corner, Math.abs(a - b)), corners[2], e)
    const h = Math.hypot(...p) - 100
    if (h < 0.06 || h > 9) continue
    const d = sub(p, mul(site.n, 102)),
      x = dot(d, right),
      z = dot(d, site.f)
    const trail =
      z > -4 &&
      z < 15 &&
      Math.abs(x - 0.6 * Math.sin(z * 0.54) - z * 0.13) < 0.55 + r() * 0.5 &&
      Math.hypot(...d) < 18
    m.local(p, r() * TAU)
    if (h < 0.5 || trail || h > 7) {
      if (j % 12 === 0) {
        const s = r() * 0.061 + 0.016
        m.ball(0, 0, 0, s, 0.56 * s, 1.3 * s, mix(0x997a58, 0xf9d294, r()), 4, 18)
      }
      continue
    }
    const size = 0.092 + r() * 0.21
    const tint = mix(0x467938, 0xcad250, clamp(0.28 + 0.26 * Math.sin(x * 1.6 + z) + r() * 0.48))
    blades(m, r, size, tint)
    if (j === 7 || j === 28 || j === 63)
      understory(m, r, 0.21 + r() * 0.145, j === 7 ? k % 7 : j === 63 ? 1 : 2 + (k % 5))
  }
  return new Float32Array(m.v)
}

// Cache nearby quads and submit only changed groups. Patch seeds do not
// depend on traversal order. Generate up to six new patches per frame.
export function coast(dev, site, map, land) {
  const blocks = new Map()
  const dirty = new Set()
  const forest = normals
    .map((n, i) => ({ n, i }))
    .filter(({ i }) => land.grove(i) && map.spill[i] > 0 && !site.clear.has(i))
  let center,
    groups = [],
    signature = '',
    desired = [],
    active = []
  function refresh(p) {
    center = p.n
    signature = ''
    // Work in distance order, with a bounded detailed tier even in the
    // densest grove. Cache independently of camera occlusion and felling.
    const keepTrees = new Set()
    groups = forest.filter(({ n }) => dot(center, n) > 0.822)
    groups.sort((a, b) => dot(center, b.n) - dot(center, a.n))
    for (let j = 0; j < groups.length; j++) {
      const c = groups[j],
        d = dot(c.n, center)
      const lod = j < 18 && d > 0.986 ? 2 : j < 76 && d > 0.957 ? 1 : 0
      if (c.lod !== lod) {
        c.lod = lod
        c.mesh = woodland(map, c.i, lod)
      }
      keepTrees.add(c)
    }
    for (const c of forest)
      if (c.mesh && !keepTrees.has(c)) {
        c.mesh = null
        c.lod = null
      }
    // Local shadow camera sees only the nearby slopes. Keep the full sphere
    // for the colour pass so distant coasts never pop into view.
    const floor = [],
      source = land.ground.v
    for (let k = 0; k < grid.quads.length; k += 4)
      if (dot(center, normals[grid.quads[k]]) > 0.914) floor.push(...source.subarray(k * 15, k * 15 + 60))
    dev.set('nearGround', { v: floor })
    const keys = []
    for (let k = 0; k < grid.quads.length; k += 4) {
      const score = dot(center, normals[grid.quads[k]])
      if (score > 0.981) keys.push({ k, score })
    }
    keys.sort((a, b) => b.score - a.score)
    desired = keys.slice(0, 72).map((a) => a.k)
    const keep = new Set(desired)
    for (const key of blocks.keys())
      if (!keep.has(key)) {
        blocks.delete(key)
        dirty.add((key / 4) % 8)
      }
  }
  function frame(p, eye) {
    if (!center || distance(center, p.n) > 0.045) refresh(p)
    let count = 0
    for (const k of desired)
      if (!blocks.has(k)) {
        blocks.set(k, patch(map, site, k))
        dirty.add((k / 4) % 8)
        if (++count >= 6) break
      }
    if (dirty.size) {
      // Stable buckets avoid a large vertex upload on every walking frame.
      const buckets = Array.from({ length: 8 }, () => [])
      for (const [k, v] of blocks) buckets[(k / 4) % 8].push(v)
      active = []
      buckets.forEach((batch, i) => {
        const size = batch.reduce((n, v) => n + v.length, 0)
        if (!size) return
        const key = 'grass' + i
        if (dirty.has(i)) {
          const buffer = new Float32Array(size)
          let j = 0
          for (const v of batch) {
            buffer.set(v, j)
            j += v.length
          }
          dev.set(key, { v: buffer })
        }
        active.push(key)
      })
      dirty.clear()
    }
    // Omit a crown only when it intersects the sightline to the survivor.
    const head = mul(p.n, p.r + 1.1),
      line = sub(eye, head),
      ll = dot(line, line)
    const hidden = []
    for (const { n, i } of groups) {
      if (dot(n, p.n) < 0.993 || p.night?.cut[i]) continue
      const trunk = mul(n, 101.7 + map.height[i] / 10)
      const q = clamp(dot(sub(trunk, head), line) / ll)
      if (distance(add(head, line, q), trunk) < 1.93) hidden.push(i)
    }
    const key = (p.night?.cutRevision ?? 0) + ':' + groups[0]?.i + ':' + groups.length + ':' + hidden.join()
    if (key !== signature) {
      signature = key
      const visible = groups.filter((c) => !hidden.includes(c.i))
      const shade = visible
        .filter((c) => dot(center, c.n) > 0.944 && !p.night?.cut[c.i])
        .map((c) => land.grove(c.i).cast)
      const shadow = new Float32Array(shade.reduce((sum, t) => sum + t.length, 0))
      let offset = 0
      for (const mesh of shade) {
        shadow.set(mesh, offset)
        offset += mesh.length
      }
      if (offset) dev.set('woodShade', { v: shadow })
      else dev.drop('woodShade')
      const cells = visible.map((c) => (p.night?.cut[c.i] ? stump(c.n, site) : c.mesh))
      const v = new Float32Array(cells.reduce((n, t) => n + t.length, 0))
      let i = 0
      for (const tree of cells) {
        v.set(tree, i)
        i += tree.length
      }
      if (v.length) dev.set('wood', { v })
      else dev.drop('wood')
    }
    return active
  }
  return frame
}
