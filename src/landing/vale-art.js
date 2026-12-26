import { gridBarn, gridField, utilityMotion } from './grid-art.js'
import { kiln, smithMotion } from './forge-art.js'
import { pumpFrame, windMotion } from './wind-art.js'
// Timber frames on stone feet. Only the sails, bundles and survey ropes
// join the transient layer. The rest changes with supplies or growth.
import { bounds, inView } from './horizon.js'
import { raiseFloor, bindBed, drawRefuge, stormMotion } from './surge-art.js'
import { Mesh, rng, dot, sub, unit, plus, mul } from '../view/mesh.js'
import { distance, tangent } from './surface.js'
import { local } from './hero.js'
import { heading } from './walk.js'
import { stage } from './vale.js'

const dark = 0x53362d,
  beam = 0x87462d,
  cut = 0xe5af64,
  rope = 0xffda92,
  linen = 0xffedc5,
  teal = 0x166865,
  blue = 0x315886,
  clay = 0xc3482c,
  gold = 0xffb52c
function anchor(m, site, o) {
  local(m, o.n, o.f, site.sample(o.n).ground)
}
function lantern(m, x, y, z) {
  m.rod([x, y + 0.42, z], [x, y, z], 0.019, dark)
  m.ball(x, y, z, 0.126, 0.238, 0.126, 0xff9939, 8, 7)
  for (const h of [-0.125, 0.125]) m.cone(x, y + h - 0.035, z, 0.112, 0.07, dark, 8, 0.102)
}
function shed(m, rain, stock, logs = false) {
  const tile = logs ? teal : rain ? blue : clay
  for (const x of [-1.15, 1.15])
    for (const z of [-0.88, 0.88]) {
      m.cone(x, -0.64, z, 0.225, 1.05, 0x71645d, 7, 0.166)
      m.rect(x, 1.36, z, 0.182, 2.1, 0.182, beam)
      m.rect(x, 0.55, z, 0.209, 0.18, 0.209, cut)
      m.rod([x, 1.62, z], [x * 0.52, 2.2, z], 0.076, beam)
      m.rod([x, 1.66, z], [x, 2.23, z * 0.4], 0.08, beam)
    }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.244
    m.rect(x, 0.39, 0, 0.239, 0.14, 2.16, i % 3 ? cut : 0xc38847)
    m.rect(x, 1.34, -0.89, 0.237, 1.89, 0.11, i % 3 ? beam : 0x773d29)
  }
  for (const z of [-0.91, 0.91]) {
    m.rect(0, 0.3, z, 2.58, 0.16, 0.16, dark)
    m.rect(0, 2.21, z, 2.99, 0.17, 0.18, beam)
    m.tri(m.f(-1.41, 2.25, z), m.f(1.41, 2.25, z), m.f(0, 3.27, z), linen)
    m.rect(0, 2.67, z, 0.13, 1, 0.135, beam)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = i * 0.33,
        y = 3.33 - i * 0.242
      const a = (dx, z) => m.f(s * (x + dx), y - 0.733 * dx, z)
      m.quad(
        a(0, 1.32),
        a(0.395, 1.32),
        a(0.395, -1.32),
        a(0, -1.32),
        i % 2 ? tile : tile + 0x0c0903,
        0,
        m.up,
      )
      m.rod([s * (x + 0.395), y - 0.294, 1.32], [s * (x + 0.395), y - 0.294, -1.32], 0.038, tile, 5)
    }
    for (const z of [-1.3, 1.3]) {
      m.rod([0, 3.29, z], [s * 1.71, 2.07, z], 0.084, dark, 6)
      m.rod([0, 3.38, z], [s * 1.71, 2.14, z], 0.042, cut, 6)
    }
    for (let j = 0; j < 3; j++) m.rect(s * 1.15, 0.7 + j * 0.22, 0, 0.08, 0.18, 1.72, j === 2 ? cut : beam)
    lantern(m, 1.12 * s, 1.69, 1.16)
  }
  // Lattice on the uphill wall, with one amber tally per stored sheaf.
  m.rect(0, 1.535, -0.969, 1.585, 0.79, 0.094, dark)
  m.rect(0, 1.533, -1.02, 1.421, 0.65, 0.022, 0x194051)
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.233
    if (!logs && i < stock) m.rect(x, 1.536, -1.044, 0.202, 0.61, 0.052, 0xffb853, 7)
    m.rect(x - 0.113, 1.533, -1.075, 0.038, 0.691, 0.053, cut)
  }
  m.rect(0, 1.52, -1.093, 1.53, 0.047, 0.082, cut)
  m.rect(0, 1.12, -1.124, 1.84, 0.085, 0.367, beam)
  m.rect(0, 1.208, -1.186, 1.54, 0.135, 0.197, tile)
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.13,
      y = 1.285 + 0.063 * (i % 3)
    m.rod([x, 1.24, -1.184], [x, y, -1.27], 0.035, 0x578337, 4)
    m.ball(x, y, -1.27, 0.064, 0.079, 0.067, i % 3 ? gold : linen, 5)
  }
  m.rod([0, 3.32, -1.44], [0, 3.32, 1.44], 0.105, tile, 8)
  m.ball(0, 2.59, 1.03, 0.22, 0.215, 0.064, tile, 8)
  m.ball(0, 2.59, 1.074, 0.106, 0.11, 0.05, gold, 7)
  for (let j = 0; j < 2; j++) m.rect(0, 0.14 - j * 0.17, 1.23 + j * 0.33, 1.19, 0.19, 0.34, beam)
  m.rect(0, 1.915, 0.97, 1.48, 0.38, 0.048, tile)
  for (const x of [-0.54, -0.27, 0, 0.27, 0.54]) m.rect(x, 1.84, 1, 0.09, 0.12, 0.024, rope)
  if (logs) {
    for (let i = 0; i < stock; i++) {
      const x = ((i % 4) - 1.5) * 0.44,
        y = 0.665 + 0.39 * Math.floor(i / 4)
      m.rod([x, y, -0.65], [x, y, 0.91], 0.205, 0x683a21, 9)
      m.rod([x, y, 0.92], [x, y, 0.95], 0.174, cut, 9)
      m.rod([x, y, 0.96], [x, y, 0.97], 0.088, 0xc48247, 7)
    }
  } else
    for (let i = 0; i < stock; i++) {
      const x = ((i % 3) - 1) * 0.61,
        z = i < 3 ? 0.46 : -0.265
      m.ball(x, 0.84, z, 0.31, 0.502, 0.36, i % 3 ? 0xdd9b47 : linen, 8)
      m.cone(x, 1.13, z, 0.071, 0.142, rope, 7, 0.132)
      m.cone(x, 1.126, z, 0.108, 0.045, teal, 7, 0.101)
    }
}
function mill(m, rain) {
  const roof = rain ? blue : teal
  m.cone(0, -0.56, 0, 1.88, 1.2, 0x756154, 14, 1.72)
  m.cone(0, 0.63, 0, 1.72, 4.92, linen, 14, 1.12)
  for (const h of [0.61, 0.84, 2.55, 4.98, 5.48]) {
    const r = 1.86 - h * 0.121
    m.cone(0, h, 0, r, 0.14, dark, 14, r - 0.016)
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.sin((i * Math.PI) / 7),
      z = Math.cos((i * Math.PI) / 7)
    m.rod([x * 1.73, 0.62, z * 1.73], [x * 1.1, 5.5, z * 1.1], 0.07, beam, 5)
    if (i % 2) m.rod([x * 1.48, 3.1, z * 1.48], [x * 1.35, 3.88, z * 1.35], 0.18, 0x294659, 6)
  }
  for (let i = 0; i < 5; i++)
    m.cone(
      0,
      5.45 + i * 0.322,
      0,
      1.83 - i * 0.348,
      0.395,
      i % 2 ? roof : roof + 0x0c0903,
      14,
      1.41 - i * 0.348,
    )
  m.cone(0, 6.92, 0, 0.122, 0.63, cut, 8)
  m.ball(0, 7.3, 0, 0.18, 0.174, 0.18, gold, 7)
  m.rod([0, 7.26, 0], [0, 8.29, 0], 0.034, dark)
  m.tri(m.f(0, 8.27, 0), m.f(1.39, 8.02, 0.14), m.f(0, 7.72, 0), clay)
  m.tri(m.f(0.09, 8.19, 0.024), m.f(0.57, 8.01, 0.08), m.f(0.09, 7.834, 0.024), gold)
  m.rect(0, 1.07, 1.65, 1.07, 2.17, 0.21, dark)
  for (let i = 0; i < 5; i++) m.rect((i - 2) * 0.189, 1, 1.764, 0.177, 1.89, 0.034, beam)
  for (const y of [0.29, 1.68]) m.rect(0, y, 1.8, 1, 0.12, 0.053, cut)
  lantern(m, -0.89, 1.77, 1.64)
  for (const side of [-1, 1]) {
    m.rod([side * 0.665, -0.24, 1.53], [side * 0.592, 2.186, 1.49], 0.096, beam, 7)
    m.rod([0, 2.654, 1.83], [side * 0.839, 2.085, 1.83], 0.064, roof, 7)
    m.quad(
      m.f(0, 2.65, 1.84),
      m.f(side * 0.85, 2.07, 1.84),
      m.f(side * 0.85, 2.07, 1.18),
      m.f(0, 2.65, 1.18),
      roof,
      0,
      m.up,
    )
    m.rect(0.87 * side, 0.17, 1.58, 0.33, 0.475, 0.51, cut)
    for (let i = 0; i < 5; i++) {
      const x = (0.74 + 0.073 * i) * side,
        h = 0.61 + (i % 3) * 0.084
      m.rod([x, 0.34, 1.67], [x, h, 1.71], 0.017, teal)
      m.ball(x, h, 1.71, 0.037, 0.138, 0.055, i % 2 ? gold : rope, 5)
    }
  }
  m.rod([0, 4.67, 1], [0, 4.67, 2.18], 0.18, beam, 10)
}
function plot(m, level) {
  const rand = rng(142)
  // A ragged pennant and tied bamboo mark the plot from the path.
  m.cone(1.46, 0.47, -1.445, 0.064, 1.26, beam, 6, 0.04)
  m.rod([0.762, 1.62, -1.45], [1.59, 1.62, -1.45], 0.035, cut)
  m.rect(1.08, 1.402, -1.449, 0.513, 0.423, 0.045, teal)
  for (const x of [0.935, 1.08, 1.225])
    m.ball(x, 1.402, -1.448, 0.052, 0.13, 0.043, level === 3 ? gold : linen, 5)
  m.rect(0, -0.14, 0, 2.96, 0.73, 2.92, 0x724025)
  for (const s of [-1, 1]) {
    m.rect(1.48 * s, -0.086, 0, 0.11, 0.79, 3.02, beam)
    m.rect(0, -0.086, 1.46 * s, 2.97, 0.8, 0.12, 0xa76539)
    for (const z of [-1.47, 1.47]) {
      m.cone(s * 1.48, -0.38, z, 0.105, 0.92, dark, 6, 0.096)
      m.cone(s * 1.48, 0.43, z, 0.113, 0.072, rope, 6, 0.112)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.552
    m.rect(x, 0.22, 0, 0.379, 0.107, 2.75, level === 0 ? 0x935630 : 0x603920)
    for (let j = 0; j < 12 && level; j++) {
      const z = (j - 5.5) * 0.218,
        a = x + (rand() - 0.5) * 0.21
      const h = (level === 1 ? 0.21 : level === 2 ? 0.52 : 0.78) * (0.65 + 0.53 * rand())
      const tip = a + 0.152 * (rand() - 0.5)
      const c = level === 3 ? 0xe2a532 : 0x78aa35
      m.rod([a, 0.26, z], [tip, 0.27 + h, z], 0.017, c, 3)
      for (const s of [-1, 1])
        m.tri(
          m.f(a, 0.29, z - 0.06),
          m.f(tip + 0.18 * s, 0.25 + h * 0.83, z + 0.079),
          m.f(a, 0.34, z + 0.068),
          level === 3 ? 0xeebf45 : 0x9fcf4d,
          0,
          m.up,
        )
      if (level > 1)
        m.ball(
          tip,
          0.27 + h,
          z,
          0.066,
          0.184,
          0.053,
          level === 3 ? (rand() > 0.5 ? gold : rope) : 0xa6ce48,
          5,
        )
    }
  }
}
function path(m, site, v) {
  const a = v.barn.n,
    b = v.field.n,
    n = Math.ceil((distance(a, b) * site.radius) / 0.36),
    rand = rng(628)
  for (let i = 4; i < n - 4; i++) {
    const at = unit(plus(mul(a, n - i), mul(b, i)))
    local(m, at, tangent(at, b), site.sample(at).ground)
    m.rect(0, -0.046, 0, 1.33 + rand() * 0.26, 0.159, 0.4, 0xb08753)
    for (const s of [-1, 1]) {
      m.ball(0.27 * s, 0.04, 0.024, 0.35, 0.068, 0.198, rand() < 0.58 ? 0xd5b580 : 0xe1bf8a, 6)
      if (i % 10 === 5) {
        m.cone(0.86 * s, -0.12, 0, 0.068, 0.91, dark, 6, 0.059)
        m.ball(0.86 * s, 0.79, 0, 0.092, 0.133, 0.092, 0xffb43a, 6, 7)
      }
    }
  }
}
// Keep shadows if a roof would force the camera inside the traveller.
// A barn load never rebuilds the mill, the road or the lumber yard.
export function village(dev, site) {
  const refuge = drawRefuge(dev, site)
  const rain = site.identity.roof === 'bell',
    saved = {}
  function draw(p, eye, layers, cast, vp, shadow) {
    const v = p.night.vale
    if (!v) return
    const f = p.night.storm
    if (f) refuge(p, layers, cast)
    const head = mul(p.n, p.r + 1.25),
      arm = sub(eye, head)
    for (const key of ['barn', 'field', 'lodge', 'mill', 'forge']) {
      const o = key === 'forge' ? p.night.smith?.forge : v[key],
        id = 'vale-' + key
      if (!o || distance(o.n, p.n) * site.radius > 178) continue
      const value =
        key === 'forge'
          ? p.night.smith.built
          : key === 'field'
            ? stage(v)
            : key === 'barn'
              ? v.stock
              : key === 'lodge'
                ? v.hauled
                : true
      let state = f
        ? key === 'field'
          ? 1 + 2 * Number(f.raft) + Number(f.salted) + (p.night.wind?.rotor ? 8 : p.night.wind?.pump ? 4 : 0)
          : key === 'barn'
            ? 1 + f.tier + 3 * Number(f.breached) + 6 * f.wet
            : 0
        : 0
      if (p.night.grid) {
        const g = p.night.grid
        if (key === 'field' && g.generator) state += 64
        if (key === 'barn' && g.barn) state += g.seal ? 128 : 64
      }
      if (saved[key]?.o !== o || saved[key].value !== value || saved[key].state !== state) {
        const m = new Mesh()
        anchor(m, site, o)
        if (key === 'forge') kiln(m, value, rain)
        if (key === 'mill') mill(m, rain)
        if (key === 'lodge') shed(m, rain, value ? 4 : 8, true)
        if (key === 'barn' && f) raiseFloor(m, site, o, f)
        if (key === 'barn') {
          shed(m, rain, value)
          gridBarn(m, p.night, site)
        }
        if (key === 'field') {
          plot(m, value)
          if (f) bindBed(m, f)
          pumpFrame(m, p.night.wind, rain)
          gridField(m, p.night)
          path(m, site, v)
        }
        dev.set(id, m)
        saved[key] = { o, value, state, box: bounds(m.v) }
      }
      // Distant outposts cannot cast into the local 36-metre shadow map.
      if (
        distance(o.n, p.n) * site.radius < 52 &&
        (!p.night.grid || key === 'field' || !shadow || inView(shadow, saved[key].box))
      )
        cast.push(id)
      // Keep casting nearby shadows and always include the floating bed.
      if (f && key !== 'field' && !inView(vp, saved[key].box)) continue
      if (key !== 'field' && distance(o.n, p.n) * site.radius < 13) {
        const ground = site.sample(o.n).ground
        const delta = sub(mul(o.n, ground + 1.55), head)
        const closest = dot(arm, delta) / Math.max(0.001, dot(arm, arm))
        if (closest > 0) {
          const q = plus(head, mul(arm, Math.min(1, closest)))
          if (
            distance(unit(q), o.n) * site.radius < o.r + 0.19 &&
            Math.hypot(...q) <
              ground + (key === 'mill' ? 7 : 3.35 + (key === 'barn' && f ? f.tier * 1.25 : 0))
          )
            continue
        }
      }
      layers.push(id)
    }
  }
  return draw
}
function bundle(m, y, z) {
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.121
    m.rod([x * 0.6, y - 0.19, z], [x, y + 0.18, z], 0.042, cut)
    m.ball(x, y + 0.175, z, 0.081, 0.165, 0.091, i % 2 ? rope : gold, 6)
  }
  m.rect(0, y, z, 0.677, 0.093, 0.125, teal)
}
export function valeMotion(m, site, p, t) {
  const v = p.night.vale
  if (!v) return
  if (p.night.storm) stormMotion(m, site, p, t)
  if (p.night.grid) utilityMotion(m, site, p)
  if (p.night.smith) smithMotion(m, site, p)
  if (p.night.wind) windMotion(m, site, p)
  if (v.mill && distance(p.n, v.mill.n) * site.radius < 178) {
    anchor(m, site, v.mill)
    for (let i = 0; i < 4; i++) {
      const a = t * 0.55 + i * Math.PI * 0.5
      const blade = (d, w) => [
        d * Math.sin(a) + w * Math.cos(a),
        4.67 + d * Math.cos(a) - w * Math.sin(a),
        2.15,
      ]
      m.rod(blade(0, 0), blade(3.25, 0), 0.059, beam, 6)
      for (let j = 0; j < 6; j++) {
        const panel = (d, w) => m.f(...blade(d, w))
        const d = 0.882 + j * 0.39
        m.quad(
          panel(d, 0),
          panel(d, 0.675),
          panel(d + 0.365, 0.675),
          panel(d + 0.365, 0),
          j === 4 ? clay : linen,
        )
      }
      m.rod(blade(0.84, 0.675), blade(3.27, 0.675), 0.022, beam)
    }
    m.ball(0, 4.67, 2.21, 0.28, 0.28, 0.25, gold, 8)
  }
  if (v.plan && v.ghost) {
    const o = v.ghost,
      c = o.reason ? 0xff482c : 0xffc149
    anchor(m, site, o)
    const h = p.night.work ? (1.64 * p.night.work.elapsed) / p.night.work.total : 0
    for (const x of [-1.42, 1.42])
      for (const z of [-1.35, 1.35]) {
        m.cone(x, -0.46, z, 0.071, 1.35 + h, beam, 6, 0.065)
        m.ball(x, 0.84 + h, z, 0.091, 0.094, 0.091, c, 6, 7)
        if (z > 0) m.rod([x, 0.52 + h, z], [x, 0.52 + h, -z], 0.026, c, 4, 7)
        if (x > 0) m.rod([x, 0.52 + h, z], [-x, 0.52 + h, z], 0.026, c, 4, 7)
      }
    if (!v.barn)
      for (const s of [-1, 1])
        for (const z of [-1.35, 1.35]) m.rod([1.42 * s, 0.88 + h, z], [0, 1.84 + h, z], 0.038, c, 5, 7)
  }
  if (v.worker?.phase === 'back' && distance(p.n, v.worker.n) * site.radius < 31.5) {
    anchor(m, site, v.worker)
    bundle(m, 1.14, -0.396)
  }
  if (v.load) {
    local(m, p.n, heading(p.n, p.f, p.angle), p.r)
    bundle(m, 1.32, 0.391)
    if (p.night.district?.sling)
      for (const k of [-1, 1]) {
        m.rod([0.224 * k, 1.442, 0.121], [0.168 * k, 1.384, 0.501], 0.027, 0xae3048, 5)
        m.rod([0.168 * k, 1.384, 0.501], [0.139 * k, 1.195, 0.442], 0.026, 0xffbd59, 5)
      }
  }
}
