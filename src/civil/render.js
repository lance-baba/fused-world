import { cityStream } from './district-stream.js'
import { animateCity } from './skyline.js'
import { distance, planets, survey, snap, keyOf } from './frontier.js'
import { drawArk } from './ark.js'
import { boats } from './cutter.js'
import { weather, stormEffects } from './tempest.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { basinFill } from './sim.js'
import { camera } from '../view/lens.js'
import { Mesh, mix, unit, clamp, rng, plus, mul } from '../view/mesh.js'
import { bounds, inView } from '../landing/horizon.js'
import { ensemble } from '../landing/hero.js'
import { identity } from '../landing/identity.js'
import { land, Stream, R, at, up, towns, sites, waterway } from './land.js'
import {
  terrain,
  grass,
  trees,
  distant,
  shade,
  quarter,
  landmarks,
  outposts,
  remains,
  escarpment,
  local,
  rail,
  slate,
  amber,
  ivory,
  teal,
} from './vista.js'
import { wards, flotation } from './ward.js'
import { residents, passers } from './crowd.js'
import { promenade, machinery } from './promenade.js'
import { indexedScenery } from './batch.js'
import { understory } from './canopy.js'
import { rimSector, rimBuilder } from './flora.js'
import { lens, floor, groves } from './pilot.js'
import { hulls, structures, waterMesh, effects, contour } from './works.js'
const { min, max, round, floor: down, sin, cos, hypot, atan2 } = Math
function character(g, group) {
  const p = g.p,
    P = at(p.x, p.y, p.z)
  return {
    ...p,
    n: unit(P),
    r: hypot(...P),
    f: [0, 0, -1],
    tick: g.tick * 3 + 330,
    stride: p.step,
    v: p.vy,
    radius: R,
    night: {
      axe: false,
      vale: { worker: group.rigs[0] },
      district: { homes: group.rigs.slice(1).filter(Boolean) },
    },
  }
}
// Testing the four side planes alone leaves large sectors directly
// behind a low camera alive when they straddle both side planes.
export function ahead(m, box) {
  let w = m[15]
  for (let i = 0; i < 3; i++) {
    const c = m[4 * i + 3]
    w += c * box[c > 0 ? i + 3 : i]
  }
  return w > 0 && inView(m, box)
}
// Neighbouring homes are contiguous in the static buffer. Coalesce
// the visible spans, bridging the cheapest gaps to bound draw calls.
export function streetSpans(key, parts, visible, cap = 4) {
  const spans = []
  for (const p of parts)
    if (visible(p.box)) {
      const last = spans.at(-1)
      if (last && last.first + last.count === p.first) last.count += p.count
      else spans.push({ key, first: p.first, count: p.count })
    }
  while (spans.length > cap) {
    let best = Infinity,
      k = 0
    for (let j = 1; j < spans.length; j++) {
      const gap = spans[j].first - spans[j - 1].first - spans[j - 1].count
      if (gap < best) {
        k = j
        best = gap
      }
    }
    spans[k - 1].count += best + spans[k].count
    spans.splice(k, 1)
  }
  return spans
}
// A long view can see every port and the new skyline. Join the cheapest
// gaps in existing draw ranges before spending the remaining city budget.
function packValley(list, cap) {
  while (list.length > cap) {
    let pos = -1,
      best = Infinity
    for (let j = 1; j < list.length; j++) {
      const a = list[j - 1],
        b = list[j]
      if (!a.key || a.key !== b.key) continue
      const gap = b.first - a.first - a.count
      if (gap >= 0 && gap < best) {
        best = gap
        pos = j
      }
    }
    if (pos < 0) return
    list[pos - 1] = { ...list[pos - 1], count: list[pos - 1].count + best + list[pos].count }
    list.splice(pos, 1)
  }
}
export function renderer(device) {
  const sizes = new Map()
  const dev = {
    ...device,
    set(id, m) {
      sizes.set(id, (m.count ?? (m.vertices ?? m.v).length / 10) / 3)
      device.set(id, m)
    },
  }
  const weight = (s, r) => s + (typeof r === 'string' ? sizes.get(r) || 0 : r.count / 3)
  let city = null
  let frontier = -1,
    clearance = null
  // Live props change every frame. Upload only the active prefix, reusing
  // its conversion buffer even as boats, rain and bystanders come and go.
  let stream = new Float32Array(0)
  let world, rev, dig, waterKey, sector, remoteSector, contourKey, outline
  const kit = ensemble(dev, {
    residentSpans: true,
    identity: identity(42),
    radius: R,
    f: [0, 0, -1],
    sample(n) {
      let r = R
      for (let i = 0; i < 3; i++) r = (R + floor(world, n[0] * r, -n[2] * r)) / n[1]
      return { ground: r }
    },
  })
  const nearby = understory(dev)
  const scenery = { set: (id, m) => dev.set(id, indexedScenery(m)), drop: (id) => dev.drop(id) }
  const grasses = new Stream(scenery, 16)
  const boundsByGrass = new Map()
  const outerTiles = new Stream(scenery, 4)
  let buildRim
  const u = new Float32Array(1868),
    sets = []
  u.set([1, 0, 0, 0, 0, 0, -1, 0], 48)
  u.set(up, 60)
  function set(name, fn, shadow = false) {
    const m = new Mesh()
    if (/^(ground|town|canyon|lanes)/.test(name)) nearby.attach(m, name)
    fn(m)
    if (name === 'canyon' || name === 'ship') nearby.collect(m.v, name === 'ship')
    if (!m.v.length) return
    if (name === 'water' || name === 'survey') dev.set(name, m)
    else scenery.set(name, m)
    const batch = { name, box: bounds(m.v), shadow }
    // Clip whole, contiguous runs without sorting triangles or increasing
    // the number of calls. The shadow pass still has its separate hull.
    if (
      name === 'site' ||
      name === 'siteFar' ||
      name === 'civic' ||
      name === 'canyon' ||
      name.startsWith('lanes') ||
      name.startsWith('ground')
    ) {
      batch.blocks = []
      for (let start = 0; start < m.v.length; start += 30 * 80) {
        const block = m.v.slice(start, start + 30 * 80)
        const box = bounds(block)
        if (name === 'lanes0' && block.some((v, i) => i % 10 === 9 && v >= 30.5 && v < 31)) {
          box[4] += 12
          batch.box[4] = max(batch.box[4], box[4])
        }
        batch.blocks.push({ first: start / 10, count: block.length / 10, box })
      }
    }
    return batch
  }
  // Pack the immutable outskirts together. The four inner sectors stay
  // independent so opening the spillway still replaces only sector 9.
  const sectors = [[0, 4, 8, 12], [1, 2], [3, 7, 11, 15], [5], [6], [9], [10], [13, 14]]
  function rebuild(i, group = [i]) {
    sets[i] = set('ground' + i, (m) => {
      for (const k of group) {
        terrain(m, k, dig || 0)
        m.clearing = clearance
        trees(m, k)
      }
    })
  }
  for (const group of sectors) rebuild(group[0], group)
  set('civicShade', shade)
  for (let i = 0; i < 9; i++)
    if (i !== 4) {
      sets.push({ ...set('rim' + i, (m) => rimSector(m, i)), rim: i })
    }
  sets.push(
    set('civic', landmarks, true),
    set('canyon', escarpment),
    set('outposts', outposts),
    set('ship', remains),
  )
  for (let i = 0; i < 3; i++) {
    set('low' + i, (m) => distant(m, i))
    const parts = [],
      trim = new Mesh(),
      fine = []
    const town = set('town' + i, (m) => {
      m.trim = trim
      const record = (source, spans) => {
        const prev = spans.at(-1)
        const first = prev ? prev.first + prev.count : 0
        const end = source.v.length / 10
        if (end !== first) spans.push({ first, count: end - first, box: bounds(source.v.slice(first * 10)) })
      }
      quarter(m, i, () => {
        record(m, parts)
        record(trim, fine)
      })
      record(m, parts)
      record(trim, fine)
    })
    scenery.set('trim' + i, trim)
    sets.push({ ...town, i, parts, fine })
    sets.push({ ...set('lanes' + i, (m) => promenade(m, i)), centre: towns[i] })
  }
  set('sky', (m) => m.rect(0, 0, 0, 2, 2, 2, 0, 11))
  return (g, w, h, v) => {
    world = g
    groves.set(g, nearby)
    if (v.owner && v.owner !== g) groves.set(v.owner, nearby)
    const { eye, aim } = lens(g, w / h, v.fixedAim, v.shoulder),
      p = g.p,
      t = g.tick / 20
    const b = clamp((g.drone ? 0.6 : 0.515) / Math.sqrt(w / h), g.drone ? 0.444 : 0.375, 0.82),
      a = (b * w) / h,
      n = g.drone ? 2 : 0.15
    const vp = camera(new Matrix4().makePerspective(-a * n, a * n, b * n, -b * n, n, 9400), eye, aim)
    const sun = unit(
        g.city?.planet === 1 ? [1, 0.53, -0.22] : g.city?.planet === 2 ? [-0.72, 0.98, 0.35] : [1, 0.88, 0.42],
      ),
      s = g.drone ? 240 : 39
    const shadow = camera(
      new Matrix4().makeOrthographic(-s, s, s, -s, 1, 980),
      plus(aim, mul(sun, 480)),
      aim,
      [0, 0, -1],
    )
    const climate = weather(g, v.steady)
    u.set(vp.elements)
    u.set(shadow.elements, 16)
    u.set(
      [
        ...eye,
        t,
        ...sun,
        climate.rain,
        g.channel || 0,
        1,
        0.93,
        0.03 + g.rain * 0.08,
        g.wall?.z || 0,
        g.wall?.h || 0,
        climate.flow,
        g.dig,
      ],
      32,
    )
    // P6 has no orbital lift mesh (kind 25). Use coastZ.w for the lock
    // meter, leaving info.w exclusively for the sky's dusk lighting.
    u[55] = basinFill(g)
    // The valley has no kind-24 lift. Use pole.w for the aerial survey
    // lens, keeping the ground and non-city camera exactly as before.
    u[63] = g.city?.nodes.length && g.drone ? clamp((g.d.range - 225) / 380) * 0.79 : 0
    u.set([...at(p.x, p.y, p.z), R], 56)
    const list = [],
      cast = []
    const id = g.city?.planet ?? -1
    if (frontier !== id) {
      frontier = id
      if (id >= 0) {
        const claims = new Set(survey(id).map(keyOf))
        clearance = (x, z) => {
          if (z > -124 || distance({ x, z }, planets[id]) > 502) return false
          const t = snap(id, { x, z })
          return distance(t, { x, z }) < 11.3 && claims.has(keyOf(t))
        }
        if (id)
          clearance.pigment = (x, z, c, fir) => {
            const f = Math.min(1, Math.max(0, (303 - Math.hypot(x - planets[id].x, z - planets[id].z)) / 90))
            return mix(
              c,
              id === 1 ? (fir ? 0x74502d : 0xdd6523) : fir ? 0x578b9b : 0xb8e0ec,
              f * (fir ? 0.64 : 0.76),
            )
          }
      } else clearance = null
      nearby.clear(clearance)
      for (const index of [0, 1, 3, 5, 6])
        rebuild(
          index,
          sectors.find((s) => s[0] === index),
        )
    }
    if ((dig ?? 0) !== g.dig) {
      dig = g.dig
      rebuild(9)
    }
    if (rev !== v.key) {
      rev = v.key
      sector = set('site', (m) => structures(m, g), true)
      remoteSector = undefined
      if (sector) set('siteShade', (m) => hulls(m, g))
    }
    // Past 900 m, keep the viaduct, domes and bridges from
    // their shadow meshes. The original meshes stay resident for the return.
    const distantWorks = hypot(eye[0], eye[2], eye[1] - R) > 900
    let selected = sector
    if (g.wall && hypot(eye[0], eye[2] + g.wall.z, eye[1] - R) > 510) {
      remoteSector ??= set('siteFar', (m) => structures(m, g, true), true)
      selected = remoteSector
    }
    for (const o of [...sets, selected]) {
      if (!o) continue
      const far = o.i != null && hypot(towns[o.i].x - eye[0], towns[o.i].z + eye[2], eye[1] - R) > 392
      if (ahead(vp.elements, o.box)) {
        const box = o.box
        const close =
          o.rim != null && Math.max(0, box[0] - aim[0], aim[0] - box[3], box[2] - aim[2], aim[2] - box[5]) < 548
        if (close) {
          const id = 'detail' + o.rim
          buildRim ??= rimBuilder(nearby)
          outerTiles.load(id, () => buildRim(o.rim))
          list.push(id)
        } else if (distantWorks && o.name === 'civic') list.push('civicShade')
        else if (o.blocks) {
          if (!o.centre || hypot(o.centre.x - eye[0], o.centre.z + eye[2], eye[1] - R) <= 392)
            list.push(
              ...streetSpans(
                o.name,
                o.blocks,
                (b) => ahead(vp.elements, b),
                o.name === 'canyon' || o.name === 'site' ? 2 : 1,
              ),
            )
        } else if (o.parts && !far) {
          list.push(...streetSpans(o.name, o.parts, (b) => ahead(vp.elements, b)))
          list.push(
            ...streetSpans(
              'trim' + o.i,
              o.fine,
              (b) =>
                hypot(
                  (b[0] + b[3]) * 0.5 - eye[0],
                  (b[1] + b[4]) * 0.5 - eye[1],
                  (b[2] + b[5]) * 0.5 - eye[2],
                ) < 63 && ahead(vp.elements, b),
              2,
            ),
          )
        } else list.push(far ? 'low' + o.i : o.name)
      }
      if (o.shadow && inView(shadow.elements, o.box))
        cast.push(
          o.name.startsWith('site')
            ? 'siteShade'
            : o.name === 'civic'
              ? 'civicShade'
              : o.i != null
                ? 'low' + o.i
                : o.name,
        )
    }
    if (g.waterKey !== waterKey) {
      waterKey = g.waterKey
      set('water', (m) => waterMesh(m, g))
    }
    list.push('water')
    const j = v.preview
    if (g.drone && j && (j.type === 'dam' || j.type === 'cut')) {
      const id = [j.type, j.z, j.size].join()
      if (id !== contourKey) {
        outline = set('survey', (m) => contour(m, j))
        contourKey = id
      }
      if (outline) list.push('survey')
    }
    if (!g.drone) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const x = down(p.x / 32) + i,
            z = down(p.z / 32) + j
          const id = 'grass' + x + '_' + z + '_' + (z >= 0 && z < 3 && x < 0 && x >= -8 ? dig : 0)
          if (
            grasses.load(id, () => {
              const m = new Mesh()
              grass(m, x, z, dig)
              if (m.v.length) {
                for (const key of boundsByGrass.keys()) if (!grasses.pool.has(key)) boundsByGrass.delete(key)
                const b = bounds(m.v)
                for (let axis = 0; axis < 3; axis++) {
                  b[axis] -= 0.2
                  b[axis + 3] += 0.2
                }
                boundsByGrass.set(id, b)
              }
              return m
            }) &&
            ahead(vp.elements, boundsByGrass.get(id))
          )
            list.push(id)
        }
    }
    nearby.draw(eye, g.drone, u, list, cast)
    const town = towns.findIndex((b) => hypot(b.x - eye[0], b.z + eye[2], land(b.x, b.z) + R - eye[1]) < 235)
    const crowd = residents(g, town)
    const m = g.drone ? new Mesh() : kit(character(g, crowd), t, u, list, cast, false, vp.elements)
    u.set([climate.shadow, climate.bolt, climate.dawn], 1857)
    u.set([climate.stain, g.spill, g.level], 1864)
    u[1863] = 0
    u[1867] = flotation(g)
    if (town >= 0) {
      const station = wards[town],
        { x, z } = station
      const y = land(x, z) + R
      const illumination = g.relay?.town === town ? clamp((g.tick - g.relay.start) / 100) : 0.11
      u.set([x, y + 2 + (town === 0 ? u[1867] : 0), -z, illumination], 1860)
      if (ahead(vp.elements, [x - 4, y - 1, -z - 4, x + 13, y + 32, -z + 13])) machinery(m, g, town)
      passers(m, g, crowd, (a) =>
        ahead(vp.elements, [a.x - 1, a.y + R - 1, -a.z - 1, a.x + 1, a.y + R + 3, -a.z + 1]),
      )
    }
    let droneAnchor
    if (!g.drone) {
      local(m, p.x, p.y, p.z, p.angle)
      if (p.vy > 1 && !p.grounded)
        for (const s of [-1, 1]) {
          m.cone(0.2 * s, 0.28, -0.21, 0.017, 0.66, 0x66deff, 5, 0.061, 17)
        }
      const x = -1.35,
        y = 1.53 + sin(t * 2.4) * 0.094
      droneAnchor = m.f(x, y, 0.46)
      m.ball(x, y, 0.46, 0.195, 0.14, 0.15, ivory, 7)
      for (const a of [-1, 1]) {
        m.rect(x + a * 0.205, y, 0.46, 0.135, 0.104, 0.21, slate)
        m.cone(x + a * 0.21, y - 0.08, 0.46, 0.055, 0.058, 0x56eeff, 6, 0.065, 17)
        m.rod(
          [x + a * 0.21 + 0.16 * cos(t * 22), y + 0.07, 0.46 + 0.16 * sin(t * 22)],
          [x + a * 0.21 - 0.16 * cos(t * 22), y + 0.07, 0.46 - 0.16 * sin(t * 22)],
          0.014,
          amber,
          4,
        )
      }
      m.ball(x, y, 0.325, 0.064, 0.062, 0.051, 0x31eafa, 5, 17)
    }
    effects(m, g, v, t)
    if (g.voyage) drawArk(m, g, eye, (box) => ahead(vp.elements, box))
    const solid = m.v.length / 10
    const wall = g.wall
    const visible = wall && ahead(vp.elements, [-88, R - 10, -wall.z - 26, 88, R + wall.h + 21, 88 - wall.z])
    if (g.city) animateCity(m, g, v, t, eye, (box) => ahead(vp.elements, box))
    stormEffects(m, g, t, climate, !!visible)
    boats(m, g, t, eye, (box) => ahead(vp.elements, box))
    // A high, empty drone view can cull both the boat and the dam.
    // Don't upload a zero-sized vertex buffer or submit the previous frame.
    if (m.v.length) {
      if (stream.length < m.v.length) stream = new Float32Array(2 ** Math.ceil(Math.log2(m.v.length)))
      stream.set(m.v)
      dev.set('live', { vertices: stream.subarray(0, m.v.length), stream: true })
      list.push('live')
      if (solid) cast.push({ key: 'live', first: 0, count: solid })
    }
    if (g.city?.nodes.length) {
      city ??= cityStream(dev)
      packValley(list, 43 - cast.length)
    } else if (city) {
      dev.drop('skyline')
      dev.drop('cityShade')
      city = null
    }
    if (g.city?.nodes.length)
      city(
        g,
        eye,
        (b) => ahead(vp.elements, b),
        (b) => inView(shadow.elements, b),
        list,
        cast,
        188700 - list.reduce(weight, 0) - cast.reduce(weight, 0),
      )
    list.push('sky')
    const stats = dev.draw(u, list, cast)
    const project = (x, y, z) => {
      const p = new Vector3(...at(x, y, z)).applyMatrix4(vp)
      return p.z > 1 || p.z < -1 ? null : [((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2]
    }
    const pick = (x, y) => {
      const d = new Vector3((2 * x) / w - 1, 1 - (2 * y) / h, 0.2)
        .applyMatrix4(vp.clone().invert())
        .sub(new Vector3(...eye))
        .normalize()
      for (let i = n; i < 1900; i += 1.4) {
        const a = eye[0] + i * d.x,
          c = -eye[2] - i * d.z
        if (eye[1] + i * d.y - R <= max(0, land(a, c, g.dig))) return { x: a, z: c }
      }
    }
    return {
      ...stats,
      backend: dev.name,
      project,
      dronePin: droneAnchor && project(droneAnchor[0], droneAnchor[1] - R, -droneAnchor[2]),
      pick,
      tiles: grasses.pool.size,
      outer: outerTiles.pool.size,
    }
  }
}
