import { woodland, blades, understory, blooms } from './woodland.js'
import { stump } from './camp.js'
import { Mesh, mul, dot, cross, sub, clamp, rng, mix, TAU } from '../view/mesh.js'
import { bounds, inView } from './horizon.js'
import { grid, hash, SIDE } from '../land/globe.js'
import { normals, above } from '../land/art.js'
import { distance, add } from './surface.js'

function patch(map, site, k) {
  const m = new Mesh(),
    r = rng(hash(4096, k)),
    q = grid.quads
  const corners = [0, 1, 2, 3].map((i) => above(q[k + i], map.height[q[k + i]]))
  const right = cross(site.f, site.n),
    flowers = rng(hash(629, k))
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
    const tint = mix(0x2b7145, 0xb6c94b, clamp(0.28 + 0.26 * Math.sin(x * 1.6 + z) + r() * 0.48))
    blades(m, r, size, tint)
    if (z > -6 && z < 18 && Math.hypot(...d) < 19) {
      const verge = Math.abs(x - 0.6 * Math.sin(z * 0.54) - z * 0.13)
      if ((verge < 3.6 && flowers() < 0.151) || (verge >= 3.6 && j === 46)) {
        const hue = Math.floor(0.8 * x + z * 0.41 + flowers() * 0.71)
        blooms(
          m,
          flowers,
          0.176 + flowers() * 0.19,
          site.identity.flowers[((hue % 5) + 5) % 5],
          site.identity.petal,
        )
      }
    }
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
  const tiles = new Map()
  // Buffer names are local slots, never unbounded world coordinates. A
  // new take reuses the slots of the previous walk on the same device.
  const slots = Array.from({ length: 72 }, (_, i) => 'grass' + (71 - i))
  // Three by three neighbouring quads on a cube face share an upload.
  const tile = (k) =>
    Math.floor(k / (4 * SIDE * SIDE)) * 256 +
    Math.floor(((k / 4 / SIDE) % SIDE) / 3) * 16 +
    Math.floor(((k / 4) % SIDE) / 3)
  const forest = normals
    .map((n, i) => ({ n, i }))
    .filter(({ i }) => land.grove(i) && map.spill[i] > 0 && !site.clear.has(i))
  let center,
    groups = [],
    wood = [],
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
        c.mesh = woodland(map, c.i, lod, site.identity)
        c.box = bounds(c.mesh)
      }
      keepTrees.add(c)
    }
    for (const c of forest)
      if (c.mesh && !keepTrees.has(c)) {
        c.mesh = null
        c.lod = null
      }
    // The local shadow camera sees only nearby slopes.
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
        dirty.add(tile(key))
      }
  }
  function frame(p, eye, vp) {
    if (!center || distance(center, p.n) > 0.045) refresh(p)
    let count = 0
    for (const k of desired)
      if (!blocks.has(k)) {
        blocks.set(k, patch(map, site, k))
        dirty.add(tile(k))
        if (++count >= 6) break
      }
    if (dirty.size) {
      const batches = new Map()
      for (const [k, v] of blocks) {
        const key = tile(k)
        if (!dirty.has(key) || !v.length) continue
        if (!batches.has(key)) batches.set(key, [])
        batches.get(key).push(v)
      }
      for (const id of dirty) {
        const batch = batches.get(id),
          existing = tiles.get(id)
        if (!batch) {
          if (existing) {
            tiles.delete(id)
            dev.drop(existing.key)
            slots.push(existing.key)
          }
          continue
        }
        const key = existing?.key ?? slots.pop()
        const buffer = new Float32Array(batch.reduce((n, v) => n + v.length, 0))
        let j = 0
        for (const v of batch) {
          buffer.set(v, j)
          j += v.length
        }
        dev.set(key, { v: buffer })
        tiles.set(id, { key, box: bounds(buffer) })
      }
      active = [...tiles.values()]
      dirty.clear()
    }
    // Omit a crown only when it intersects the sightline to the survivor.
    const head = mul(p.n, p.r + 1.1),
      line = sub(eye, head),
      ll = dot(line, line)
    const hidden = []
    for (const { n, i, box } of groups) {
      if (dot(n, p.n) < 0.993 || p.night?.cut[i]) continue
      const trunk = mul(n, 101.7 + map.height[i] / 10)
      const q = clamp(dot(sub(trunk, head), line) / ll)
      // On a high bank the lens can sit inside a tall crown even with
      // the trunk far below it. Use the wind-expanded mesh bounds there.
      const inside =
        map.timber[i] &&
        p.night?.tide &&
        eye[0] >= box[0] &&
        eye[0] <= box[3] &&
        eye[1] >= box[1] &&
        eye[1] <= box[4] &&
        eye[2] >= box[2] &&
        eye[2] <= box[5]
      if (inside || distance(add(head, line, q), trunk) < 1.93) hidden.push(i)
    }
    const key = (p.night?.cutRevision ?? 0) + ':' + hidden.join()
    if (key !== signature) {
      signature = key
      const visible = groups.filter((c) => !hidden.includes(c.i))
      const shade = visible
        .filter((c) => dot(center, c.n) > 0.944 && !p.night?.cut[c.i])
        .map((c) => land.grove(c.i).cast)
      const batch = (name, cells) => {
        const v = new Float32Array(cells.reduce((n, t) => n + t.length, 0))
        let i = 0
        for (const cell of cells) {
          v.set(cell, i)
          i += cell.length
        }
        if (v.length) dev.set(name, { v })
        else dev.drop(name)
      }
      // Keep shadow casters even when their trunks are behind the lens.
      // The six sectors reuse the same buffers across a camera rotation.
      batch('woodShade', shade)
      const sectors = Array.from({ length: 6 }, () => [])
      const east = cross(p.f, center)
      for (const c of visible) {
        const dir = Math.atan2(dot(c.n, east), dot(c.n, p.f))
        const bucket = Math.floor((dir * 6) / TAU + 6.5) % 6
        if (p.night?.cut[c.i]) {
          const mesh = stump(c.n, site)
          sectors[bucket].push({ mesh, box: bounds(mesh) })
        } else sectors[bucket].push(c)
      }
      wood = sectors.map((trees, i) => {
        const key = 'wood' + i
        batch(
          key,
          trees.map((c) => c.mesh),
        )
        return { key, trees }
      })
    }
    const layers = wood.filter((b) => b.trees.some((c) => inView(vp, c.box))).map((c) => c.key)
    return layers.concat(active.filter((c) => inView(vp, c.box)).map((c) => c.key))
  }
  return frame
}
