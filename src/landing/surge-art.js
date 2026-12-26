import { gridHarbour } from './grid-art.js'
import { homesteads, familyMotion } from './hearth-art.js'
import { local } from './hero.js'
import { Mesh, rng } from '../view/mesh.js'
import { distance, tangent } from './surface.js'
import { deck, HIGH2, RISE2, END2, FALL2 } from './surge.js'

const pine = 0x61361f,
  oak = 0x9c5030,
  cut = 0xd49247,
  rope = 0xeec383,
  teal = 0x146e72,
  blue = 0x28466e,
  ochre = 0xffbd48,
  red = 0xef4322,
  sail = 0xffefcf

export function raiseFloor(m, site, o, f) {
  const h = deck[f.tier] - 0.46
  if (h) {
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        const x = 1.16 * k,
          z = j * 0.89
        m.cone(x, -0.67, z, 0.218, h + 1.1, pine, 8, 0.16)
        for (const y of [0.13, h - 0.19, h + 0.21]) m.cone(x, y, z, 0.222, 0.067, rope, 8, 0.222)
        m.rod([x, 0.2, z], [x * 0.1, h + 0.16, z], 0.079, oak, 6)
        m.rod([x, 0.16, z], [x, h + 0.16, -z], 0.072, cut, 6)
      }
      for (let i = 0; i < 3; i++) {
        if (f.breached && k < 0 && i === 1) continue
        m.rect(k * 1.32, 0.21 + i * 0.209, 0, 0.118, 0.186, 2.04, i === 2 ? teal : oak)
      }
      m.rod([k * 0.39, -0.14, 1.78], [k * 0.39, h + 0.53, 1.23], 0.056, pine)
    }
    for (let y = 0.13; y < h + 0.48; y += 0.265)
      m.rod([-0.4, y, 1.76 - (0.51 * y) / (h + 0.48)], [0.4, y, 1.76 - (0.51 * y) / (h + 0.48)], 0.048, cut)
    if (f.breached) m.rod([-1.31, 0.51, 0.87], [-1.93, 0.12, -0.86], 0.102, oak, 6)
  }
  const high = Math.max(0.55, f.barnMax)
  m.cone(-1.47, -0.55, 1.12, 0.061, high + 1.13, pine, 7, 0.054)
  for (let j = 0; j < high * 4; j++)
    m.rect(-1.47, 0.075 + j * 0.25, 1.12, 0.126, 0.12, 0.127, j % 2 ? sail : ochre)
  m.cone(-1.47, high - 0.07, 1.12, 0.095, 0.14, red, 7, 0.095)
  m.rod([-1.47, high, 1.12], [-1.89, high, 1.12], 0.032, red, 5)
  m.ball(-1.47, high + 0.54, 1.12, 0.092, 0.138, 0.086, f.barnMax > deck[f.tier] ? red : 0x65fbc6, 7, 7)
  if (f.wet)
    for (let i = 0; i < 2; i++) {
      m.ball(0.81 + 0.39 * i, 0.26, 1.22, 0.219, 0.336, 0.235, 0x897151, 7)
      m.cone(0.81 + 0.39 * i, 0.45, 1.22, 0.102, 0.064, teal, 6, 0.083)
    }
  local(m, o.n, o.f, site.sample(o.n).ground + h)
}
export function bindBed(m, f) {
  if (f.salted) {
    const rand = rng(63)
    for (let j = 0; j < 47; j++)
      m.ball(
        rand() * 2.66 - 1.33,
        0.28,
        rand() * 2.66 - 1.33,
        0.085,
        0.053,
        0.104,
        j % 2 ? 0xffeacb : 0xc0d0c1,
        4,
      )
  }
  if (!f.raft) return
  for (const k of [-1, 1]) {
    for (const x of [1.42, 1.71])
      m.rod([k * x, -0.008, -1.77], [k * x, -0.008, 1.77], 0.154, k > 0 ? cut : oak, 8)
    for (const z of [-1.33, 0.05, 1.33]) {
      m.rect(1.572 * k, 0.075, z, 0.606, 0.228, 0.113, teal)
      m.rod([1.899 * k, 0.21, z], [1.298 * k, 0.214, z], 0.034, rope)
    }
  }
  // Material 25 is the first visitor's boat lift. After the first crest
  // the boat is released and only this bed follows that uniform.
  for (let i = 9; i < m.v.length; i += 10) m.v[i] = 25
}
function lantern(m, x, y, z) {
  m.ball(x, y, z, 0.151, 0.238, 0.155, ochre, 8, 7)
  for (const dy of [-0.15, 0.15]) m.cone(x, y + dy - 0.03, z, 0.141, 0.075, red, 8, 0.126)
}
function shelter(m, f, rain) {
  const tile = rain ? blue : teal
  for (let i = -5; i <= 5; i++) m.rect(i * 0.303, 0.007, 0.51, 0.294, 0.136, 2.37, i % 2 ? cut : oak)
  for (const k of [-1, 1]) {
    m.rod([k * 1.39, -0.11, -0.81], [k * 1.39, -0.11, 1.93], 0.181, pine, 7)
    for (const z of [-0.21, 1.53]) {
      const x = k * 1.43
      m.cone(x, -0.53, z, 0.108, 2.74, pine, 7, 0.077)
      m.rod([x, 1.64, z], [x * 0.66, 2.15, z], 0.049, cut)
      for (const y of [0.16, 1.92, 2.06]) m.cone(x, y, z, 0.098, 0.071, rope, 7, 0.101)
    }
    m.rod([k * 1.43, 2.08, -0.49], [k * 1.43, 2.08, 1.87], 0.078, pine, 6)
    for (let i = 0; i < 6; i++) {
      const z = i * 0.402 - 0.535
      const at = (x, d) => m.f(x * k, 2.93 - 0.527 * x - 0.12 * Math.sin(1.961 * x), z + d)
      m.quad(at(0, 0), at(0.98, 0), at(0.98, 0.408), at(0, 0.408), i === 1 ? ochre : tile, 0, m.up)
      m.quad(
        at(0.98, 0),
        at(1.696, 0),
        at(1.696, 0.408),
        at(0.98, 0.408),
        i === 1 ? rope : tile + 0x070907,
        0,
        m.up,
      )
      m.tri(at(1.696, 0), at(1.696, 0.405), m.f(1.696 * k, 1.81, z + 0.21), i === 1 ? ochre : tile)
    }
    lantern(m, k * 1.41, 1.69, -0.22)
  }
  m.rod([0, 2.896, -0.71], [0, 2.896, 2.04], 0.068, pine)
  m.rect(0, 0.311, 1.26, 2.52, 0.471, 0.56, oak)
  m.rect(0, 0.567, 1.26, 2.64, 0.069, 0.64, cut)
  for (let i = 0; i < f.stock; i++) {
    const x = (i - 1.48) * 0.553
    m.ball(x, 0.894, 1.26, 0.263, 0.397, 0.25, i % 2 ? rope : sail, 8)
    m.cone(x, 1.169, 1.26, 0.086, 0.073, teal, 6, 0.087)
  }
  m.cone(-1.56, 0.03, -0.37, 0.075, 4.57, pine, 7, 0.043)
  m.ball(-1.56, 4.6, -0.37, 0.11, 0.136, 0.105, ochre, 6, 7)
  m.cone(1.026, 0.086, -0.256, 0.311, 0.21, 0x564c49, 9, 0.271)
  m.cone(1.026, 0.29, -0.256, 0.183, 0.291, 0x303f4b, 10, 0.331)
  m.cone(1.026, 0.58, -0.256, 0.334, 0.047, rope, 10, 0.335)
  m.cone(1.026, 0.619, -0.256, 0.316, 0.004, f.meals ? ochre : 0x453a30, 10)
  if (f.meals) m.ball(1.026, 0.263, -0.256, 0.243, 0.21, 0.219, 0xff7425, 8, 7)
}
export function drawRefuge(dev, site) {
  let saved, version
  return (p, layers, cast) => {
    const f = p.night.storm
    if (!f || distance(p.n, f.haven.n) * site.radius > 95) return
    const g = p.night.grid
    const key =
      (g ? (+g.battery + 2 * Number(g.link) + 4 * Number(g.station) + 8 * Number(g.lit)) * 100000 : 0) +
      f.stock +
      10 * f.meals +
      100 * (p.night.district?.revision || 0)
    if (saved !== f || version !== key) {
      const m = new Mesh(),
        o = f.haven
      local(m, o.n, o.f, site.sample(o.n).ground)
      shelter(m, f, site.identity.roof === 'bell')
      if (f.floating) for (let i = 9; i < m.v.length; i += 10) m.v[i] = 24
      for (let i = 3; i < f.path.length - 3; i += 5) {
        const n = f.path[i]
        local(m, n, tangent(n, f.path[i + 1]), site.sample(n).ground)
        m.rod([0.56, -0.23, 0], [0.56, 1.09, 0], 0.038, oak)
        m.ball(0.56, 1.08, 0, 0.073, 0.12, 0.07, ochre, 5, 7)
        m.tri(m.f(0.56, 1, 0), m.f(0.56, 0.71, 0), m.f(0.56, 0.91, -0.47), teal)
      }
      homesteads(m, site, p.night)
      gridHarbour(m, site, p.night)
      dev.set('harbour', m)
      saved = f
      version = key
    }
    layers.push('harbour')
    if (distance(p.n, f.haven.n) * site.radius < 45) cast.push('harbour')
  }
}
function pennant(m, x, y, z, t, c) {
  for (let i = 0; i < 6; i++) {
    const cloth = (j, height) =>
      m.f(
        x - 0.219 * j,
        y + 0.07 * Math.sin(t * 3 + j * 0.75) - j * 0.027 - height,
        z + 0.169 * Math.sin(t * 3.1 - j * 0.88),
      )
    m.quad(cloth(i, 0), cloth(i + 1, 0), cloth(i + 1, 0.61), cloth(i, 0.61), i === 1 || i === 4 ? sail : c)
  }
}
export function stormMotion(m, site, p, t) {
  const s = p.night,
    f = s.storm
  if (!f) return
  familyMotion(m, site, p, t)
  const v = s.vale,
    o = f.haven,
    a = f.evac
  if (distance(o.n, p.n) * site.radius < 79) {
    local(m, o.n, o.f, site.sample(o.n).ground + f.dock)
    pennant(m, -1.56, f.signal ? 4.44 : 1.51, -0.37, t, f.signal ? red : teal)
    if (f.meals && f.status === 'safe') {
      for (let i = 0; i < 8; i++) {
        const k = (t * 0.52 + i * 0.126) % 1
        m.ball(
          1.026 + Math.sin(i + t) * 0.083,
          0.66 + k * 0.63,
          -0.25 - 0.17 * k,
          0.043,
          0.083,
          0.036,
          sail,
          5,
        )
      }
    }
  }
  if (a?.lift && f.status !== 'safe' && distance(p.n, a.n) * site.radius < 31.5) {
    local(m, a.n, tangent(a.n, a.f), site.sample(a.n).ground + a.lift)
    for (let i = -3; i <= 3; i++)
      m.rod([i * 0.196, -0.074, -0.94], [i * 0.196, -0.074, 0.94], 0.115, i % 2 ? pine : cut, 8)
    for (const z of [-0.663, 0.663]) m.rect(0, 0.022, z, 1.439, 0.053, 0.103, rope)
    for (const k of [-1, 1]) {
      m.rod([k * 0.67, 0.019, -0.86], [k * 0.67, 0.02, 0.86], 0.066, teal)
      const wave = (t * 0.61 + k * 0.17 + 1) % 1
      m.rod(
        [k * (0.746 + wave * 0.27), -0.087, -0.59 + wave * 0.6],
        [k * (0.82 + wave * 0.36), -0.085, 0.32 + wave * 0.6],
        0.016,
        0xe4fdff,
        4,
        7,
      )
    }
    m.rod([0.57, 0.044, 0.69], [0.57, 0.89, 0.69], 0.04, oak)
    lantern(m, 0.57, 0.75, 0.69)
    if (f.status === 'adrift') {
      m.rod([-0.59, 0.015, 0.61], [-0.59, 2.54, 0.61], 0.041, pine)
      pennant(m, -0.59, 2.54, 0.61, t, red)
    } else {
      const swing = Math.sin(t * 4.4)
      m.rod([0.17, 1.33, -0.23], [0.96, -0.24, 0.64 * swing], 0.036, cut)
      m.ball(0.93, -0.143, 0.59 * swing, 0.099, 0.225, 0.066, teal, 6)
    }
  }
  if (distance(p.n, v.barn.n) * site.radius < 47) {
    const b = v.barn
    local(m, b.n, b.f, site.sample(b.n).ground)
    if (!f.done) pennant(m, -1.47, f.barnMax + 0.354, 1.12, t, f.barnMax > deck[f.tier] ? red : teal)
    if (f.barnDepth > 0.12) {
      for (let i = 0; i < 13; i++) {
        const phase = (i * 0.288 + t * 0.6) % 1,
          angle = i * 2.4
        const x = Math.cos(angle) * (1.64 + phase * 0.41),
          z = Math.sin(angle) * (1.37 + phase * 0.41)
        m.ball(x, f.barnDepth + 0.029, z, 0.121 * (1 - phase), 0.033, 0.073, 0xe9fffb, 4, 7)
      }
    }
  }
}
export function weather(f) {
  if (!f || f.done) return 0
  return (
    0.365 *
    Math.min(1, Math.max(0, (f.age - RISE2 + 1800) / (HIGH2 - RISE2 + 1200)), (END2 - f.age) / (END2 - FALL2))
  )
}
