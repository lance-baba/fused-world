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
  for (let j = 0; j < 66; j++) {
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
      if (j % 5 === 0) {
        const s = r() * 0.13 + 0.036
        m.ball(0, 0, 0, s, 0.56 * s, 1.3 * s, mix(0x997a58, 0xf9d294, r()), 4)
      }
      continue
    }
    const size = 0.12 + r() * 0.29
    const tint = mix(0x467438, 0xbcce50, r())
    for (let i = -1; i < 2; i++) {
      const y = size * (1 - 0.29 * Math.abs(i))
      m.tri(m.f(-0.047, -0.05, 0), m.f(0.051, -0.04, 0), m.f(i * size * 0.68, y, size * 0.31), tint, 5, m.up)
    }
    if (j % 33 === 5) {
      const s = size * 0.95
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57
        m.tri(
          m.f(0, 0, 0),
          m.f(s * Math.sin(a), s * 1.4, s * Math.cos(a)),
          m.f(0.098, 0.112, 0.12),
          0x166e5c,
          5,
          m.up,
        )
      }
      m.ball(0, s * 1.23, 0, 0.089, 0.123, 0.091, r() < 0.5 ? 0xff693e : 0x7be6f9, 5, 5)
    } else if (j % 16 === 1) {
      m.ball(0, size, 0, 0.078, 0.051, 0.076, r() < 0.5 ? 0xffdf65 : 0xfff5e5, 4, 5)
    }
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
    groups = forest.filter(({ n }) => dot(center, n) > 0.81)
    const keys = []
    for (let k = 0; k < grid.quads.length; k += 4) {
      const score = dot(center, normals[grid.quads[k]])
      if (score > 0.981) keys.push({ k, score })
    }
    keys.sort((a, b) => b.score - a.score)
    desired = keys.slice(0, 96).map((a) => a.k)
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
      const cells = groups
        .filter((c) => !hidden.includes(c.i))
        .map((c) => (p.night?.cut[c.i] ? stump(c.n, site) : land.grove(c.i).trees))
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
