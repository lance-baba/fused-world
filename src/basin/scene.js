import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Mesh, unit, clamp, plus, mul } from '../view/mesh.js'
import { camera } from '../view/lens.js'
import { ensemble } from '../landing/hero.js'
import { identity } from '../landing/identity.js'
import { bounds, inView } from '../landing/horizon.js'
import {
  at,
  up,
  R,
  terrace,
  part,
  pieceShade,
  streetShade,
  scenery,
  meadow,
  water,
  blocks,
  liveMesh,
  flora,
} from './art.js'
import { X, Z, cell, dist, floor, wall, wet, interior, tide } from './world.js'
const { sin, cos, min, max, hypot, round, abs } = Math
function actor(g) {
  const p = g.p,
    j = g.job
  const position = at(p.x, p.y, p.z),
    n = unit(position),
    r = hypot(...position)
  const people = g.people.map((a, i) => ({
    ...a,
    i: i - 1,
    f: [sin(a.facing), 0, -cos(a.facing)],
    n: unit(at(a.x, floor(g, a.x, a.z), a.z)),
    phase: a.walk ? 'moving' : 'idle',
    key: 'family' + i,
  }))
  const work = j
    ? {
        type: {
          plug: 'joinery',
          dry: 'stow',
          trade: 'stow',
          bamboo: 'chop',
          supply: 'stow',
          build: 'joinery',
          gather: 'chop',
          cut: 'makePick',
          guide: 'callCrew',
          carry: 'stow',
          drop: 'stow',
          valve: 'crank',
          bell: 'hoist',
        }[j.type],
        target: { key: 'project' },
        elapsed: j.age,
        total: j.total,
      }
    : null
  return {
    ...p,
    n,
    r,
    f: [0, 0, -1],
    tick: g.tick + 260,
    pushing: g.river && g.pack === 0,
    stride: p.step,
    v: p.vy,
    radius: R,
    night: { axe: true, work, vale: { worker: people[0] }, district: { homes: people.slice(1) } },
  }
}
export function scene(dev, seed) {
  let state,
    old,
    grass,
    version = -1,
    surface = -1,
    trees,
    range,
    previous,
    carved
  const kit = ensemble(dev, {
    identity: identity(seed),
    radius: R,
    f: [0, 0, -1],
    sample(n) {
      const x = n[0] * R,
        z = -n[2] * R,
        y = floor(state, x, z)
      return { ground: hypot(x, R + y, z) }
    },
  })
  const u = new Float32Array(1868)
  let town, occupied
  const sectors = Array(6)
  const store = (name, draw) => {
    const m = new Mesh()
    // The light is orthographic and fixed. For a closed cuboid the
    // back three faces never write the nearest shadow depth.
    if (name === 'shadeTown' || name.startsWith('shadow')) {
      m.rect = function (...args) {
        const v = this.v
        let n = v.length
        Mesh.prototype.rect.call(this, ...args)
        for (let i = n; i < v.length; i += 60) {
          if (-0.7 * v[i + 3] + 0.87 * v[i + 4] + 0.35 * v[i + 5] <= 0) continue
          if (i !== n) for (let j = 0; j < 60; j++) v[n + j] = v[i + j]
          n += 60
        }
        v.length = n
      }
    }
    draw(m)
    if (m.v.length) dev.set(name, m)
    return m
  }
  const staticSets = scenery().map(([name, build, shadow, house]) => {
    const m = store(name, build)
    return { name, box: bounds(m.v), shadow, house }
  })
  store('sky', (m) => m.rect(0, 0, 0, 2, 2, 2, 0, 11))
  u.set([1, 0, 0, 0, 0, 0, -1, 0], 48)
  u.set(up, 60)
  return (g, w, h, preview = null) => {
    state = g
    const p = g.p,
      t = g.tick / 60
    if (old !== g) {
      version = surface = -1
      town = occupied = trees = grass = range = null
      old = g
    }
    const focus = at(p.x, p.y + 1.36, p.z)
    const pitch = preview ? max(p.pitch, 0.59) : p.pitch
    const arm = [-sin(p.yaw) * cos(pitch), sin(pitch), cos(p.yaw) * cos(pitch)]
    const inside = interior(p.x, p.z)
    let limit = preview ? max(p.range, 6.42) : p.range
    for (let q = 0.56; q < limit; q += 0.19) {
      const x = p.x + q * arm[0],
        z = p.z - q * arm[2],
        y = p.y + 1.36 + q * arm[1]
      const a = interior(x, z)
      if (
        (!inside && interior(x + Math.sign(arm[0] || 0.01) * 0.58, z) && y < floor(g, x, z) + 6.1) ||
        y < floor(g, x, z) + 0.24 ||
        y < wet(g, x, z) + 0.14 ||
        (a && a !== inside && y < floor(g, x, z) + 7.5) ||
        (inside && (wall(x, z) || y > p.y + 3.1))
      ) {
        limit = max(0.61, q - 0.22)
        break
      }
    }
    range = min(limit, (range || limit) + (limit - (range || limit)) * clamp((g.tick - previous || 1) * 0.13))
    previous = g.tick
    const eye = plus(focus, mul(arm, range))
    const b = clamp(0.61 / Math.sqrt(w / h), 0.53, 0.84) * 0.067,
      a = (b * w) / h
    const vp = camera(new Matrix4().makePerspective(-a, a, b, -b, 0.067, 780), eye, focus)
    const sun = unit([-0.7, 0.87, 0.35])
    const side = 20
    const light = camera(
      new Matrix4().makeOrthographic(-side, side, side, -side, 1, 163),
      plus(focus, mul(sun, 84)),
      focus,
      [0, 0, -1],
    )
    const dark = g.live ? 0.17 + 0.28 * sin((Math.PI * g.clock) / tide(g).duration) : g.result ? 0.32 : 0.052
    u.set(vp.elements)
    u.set(light.elements, 16)
    u.set([...eye, t, ...sun, 0, 1 - dark, 1, 0.91, dark, ...at(-10, 3.8, 0), 1], 32)
    u.set([...at(p.x, p.y, p.z), R], 56)
    const list = [],
      cast = []
    if (version !== g.revision) {
      const tag = [!!g.river, g.round, g.harvest, g.cuts, g.rebuilt, g.found].join('|')
      if (town !== tag) {
        store('blocks', (m) => blocks(m, g))
        town = tag
      }
      const groups = Array.from({ length: 6 }, () => ({}))
      for (const [i, b] of Object.entries(g.structures)) {
        const sector = (Z(i) < 0 ? 0 : 3) + (X(i) < -14 ? 0 : X(i) > 14 ? 2 : 1)
        groups[sector][i] = b
      }
      groups.forEach((structures, j) => {
        const key = JSON.stringify(structures)
        if (sectors[j]?.key === key) return
        const name = 'street' + j,
          shadow = 'shadow' + j
        const mesh = store(name, (m) => {
          for (const [i, b] of Object.entries(structures)) part(m, +i, b)
        })
        const shade = store(shadow, (m) => pieceShade(m, { structures }))
        sectors[j] = {
          key,
          name,
          shadow,
          box: mesh.v.length ? bounds(mesh.v) : null,
          light: shade.v.length ? bounds(shade.v) : null,
        }
      })
      if (!grass || g.carved !== carved) {
        store('land', (m) => terrace(m, g))
        carved = g.carved
      }
      const cells = Object.keys(g.structures).join()
      if (cells !== occupied) {
        occupied = cells
        grass = null
      }
      const key = g.resources.map((a) => (a.used ? 1 : 0)).join('')
      if (trees !== key) {
        store('shadeTown', (m) => streetShade(m, g))
        store('flora', (m) => flora(m, g))
        trees = key
      }
      version = g.revision
    }
    if (surface !== g.waterRev) {
      store('water', (m) => water(m, g))
      surface = g.waterRev
    }
    if (!grass || dist(p, grass) > 9) {
      const x = round(p.x / 6) * 6,
        z = round(p.z / 6) * 6
      store('grass', (m) => meadow(m, x, z, g))
      grass = { x, z }
    }
    for (const o of staticSets) {
      if (inView(vp.elements, o.box)) list.push(o.name)
      if (o.shadow && !o.house && inView(light.elements, o.box)) cast.push(o.name)
    }
    for (const s of sectors) {
      if (s.box && inView(vp.elements, s.box)) list.push(s.name)
      if (s.light && inView(light.elements, s.light)) cast.push(s.shadow)
    }
    list.push('land', 'water', 'flora', 'blocks', 'grass')
    cast.push('shadeTown')
    const m = kit(actor(g), t, u, list, cast, false, vp.elements)
    liveMesh(m, g, preview)
    dev.set('active', m)
    list.push('active', 'sky')
    cast.push('active')
    return { ...dev.draw(u, list, cast), range, backend: dev.name }
  }
}

// Trace from the same shoulder and lens that produced the frame. A pick
// never bypasses distance, occupancy, cost or slope checks.
export function pick(g, range, w, h, x, y) {
  const p = g.p,
    k = max(0.59, p.pitch),
    s = sin(p.yaw),
    c = cos(p.yaw)
  const scale = clamp(0.61 / Math.sqrt(w / h), 0.53, 0.84)
  const u = (scale * (2 * x - w)) / h,
    v = scale * (1 - (2 * y) / h)
  for (let t = 0.1; t <= range + 8; t += 0.064) {
    const d = (t - range) * cos(k) + v * sin(k) * t
    const a = p.x + d * s + c * t * u,
      b = p.z + d * c - s * t * u
    if (abs(a) > 46 || abs(b) > 46) continue
    const height = p.y + 1.36 + (range - t) * sin(k) + v * cos(k) * t
    if (height <= max(floor(g, a, b), wet(g, a, b))) return cell(a, b)
  }
}
