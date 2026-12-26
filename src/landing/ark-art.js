// The ship, its gantry and the orbital camera share a transported frame.
// Its axis banks from local vertical to the tangent of the escape arc.
import { local } from './hero.js'
import { add, tangent, distance } from './surface.js'
import { clamp, mul, plus, cross, unit, TAU } from '../view/mesh.js'
import { windowAt } from './ark.js'
const paper = 0xffe8b8,
  ivory = 0xfff2d5,
  ink = 0x1d3041,
  teal = 0x157577,
  light = 0x76f7ee,
  brass = 0xffad41,
  lacquer = 0xd0462c,
  beam = 0x864324,
  glass = 0x184969,
  amber = 0xffcf59
const { sin, cos, PI } = Math
const ramp = (t, lo, hi) => {
  const x = clamp((t - lo) / (hi - lo))
  return x * x * (3 - 2 * x)
}
export function trajectory(a, site) {
  const won = a.result && a.result.kind !== 'lost'
  const t = won ? a.scene / 60 : 0
  const radius = site.radius + a.pad.floor + a.lift
  const h = 4.5 * Math.min(5.7, Math.max(0, t - 0.57)) ** 2.21 + 255 * ramp(t, 6.27, 10.3)
  const angle = 0.92 * ramp(t, 2.5, 11.4)
  const { n, f } = a.pad
  const pole = plus(mul(n, cos(angle)), mul(f, sin(angle)))
  const forward = plus(mul(f, cos(angle)), mul(n, -sin(angle)))
  const tilt = 1.36 * ramp(t, 3, 9.2)
  const up = plus(mul(pole, cos(tilt)), mul(forward, sin(tilt)))
  const nose = plus(mul(forward, cos(tilt)), mul(pole, -sin(tilt)))
  return { t, pole, forward, up, nose, pos: mul(pole, radius + h), radius }
}
export function tracking(a, path, w, h) {
  const { t, pole, forward, pos, up } = path
  const lost = a.result?.kind === 'lost',
    k = (a.scene || 0) / 60
  const space = ramp(t, 3.9, 7.6),
    rise = ramp(t, 1, 4)
  const right = cross(forward, pole)
  const turn = 1.05 - 0.72 * ramp(t, 0, 4)
  const side = plus(mul(right, sin(turn)), mul(forward, cos(turn)))
  const back = unit(
    plus(
      mul(side, 1 - 0.88 * space),
      plus(mul(pole, 0.105 + 0.42 * rise + 0.72 * space), mul(right, 0.29 * space)),
    ),
  )
  const lens = Math.max(1, Math.min(1.55, (h / w) * 0.74))
  const dist = (lost ? 13 + 19 * ramp(k, 0, 7) : 10.9 + 4 * rise + 4 * space) * lens
  const focus = add(add(pos, up, lost ? 2.32 : 3.34), right, (w > h ? 2.3 : 1.06) * space)
  const eye = add(focus, back, dist)
  return { eye, focus, up: unit(plus(mul(pole, 1 - space), mul(forward, space))), space }
}
function platform(m, a, t, site) {
  const p = a.pad
  local(m, p.n, p.f, site.radius + p.floor + a.lift)
  for (const k of [-1, 1]) {
    m.rod([k * 1.27, -0.12, -1.64], [k * 1.27, -0.12, 1.64], 0.288, teal, 8)
    for (const z of [-1.34, 1.34]) {
      m.rod([k * 1.27, -0.12, z - 0.075], [k * 1.27, -0.12, z + 0.075], 0.304, brass, 8)
      m.cone(k * 1.36, -1.05, z, 0.104, 1.39, beam, 6, 0.097)
    }
  }
  for (let j = -5; j <= 5; j++) m.rect(0.29 * j, 0.172, 0, 0.281, 0.12, 3.24, j % 2 ? 0xb86a39 : 0xcf874a)
  m.cone(0, 0.221, 0, 1.26, 0.075, ink, 16, 1.26)
  m.cone(0, 0.296, 0, 1.218, 0.03, teal, 16, 1.218)
  for (let i = 0; i < 12; i++) {
    const theta = (i * TAU) / 12
    m.rod(
      [1.05 * cos(theta), 0.329, 1.05 * sin(theta)],
      [1.05 * cos(theta + 0.29), 0.329, 1.05 * sin(theta + 0.29)],
      0.034,
      i % 2 ? paper : brass,
      4,
    )
  }
  for (const side of [-1, 1]) {
    const x = 1.4 * side
    m.cone(x, 0.215, -1.247, 0.079, 0.665, ink, 5, 0.066)
    m.ball(x, 0.891, -1.247, 0.093, 0.136, 0.098, a.active ? (windowAt(a) ? light : lacquer) : amber, 5, 7)
  }
  if (!a.hull) return
  for (const z of [0.76, 1.41]) {
    m.rod([-1.28, 0.25, z], [-1.28, 5.031, z], 0.065, ink, 5)
    for (let j = 0; j < 6; j++) {
      const y = 0.35 + j * 0.761
      m.rod([-1.28, y, z], [-1.28, y + 0.761, 2.17 - z], 0.037, teal, 4)
      m.rod([-1.28, y, 0.76], [-1.28, y, 1.41], 0.041, brass, 4)
    }
  }
  m.rect(-1.28, 5.03, 1.087, 0.452, 0.195, 0.875, teal)
  m.ball(-1.28, 5.22, 1.087, 0.084, 0.123, 0.084, redLamp(t), 5, 7)
  const y = 1 + 3.63 * (a.weld ? 1 - a.weld / 480 : 1)
  const x = -0.38 - 0.94 * ramp(a.scene || 0, 0, 27)
  m.rod([-1.28, y, 0.8], [x, y, 0.62], 0.086, brass, 6)
  m.rod([-1.28, y - 0.48, 0.8], [x, y, 0.62], 0.049, ink, 5)
  if (a.weld) {
    for (let j = 0; j < 13; j++) {
      const q = (t * 2 + j * 0.381) % 1
      m.rod(
        [x - q * 0.6, y - q * q * 0.72, 0.62 + q * sin(31 * j)],
        [x - q * 0.6 - 0.024, y - q * q * 0.72 - 0.045, 0.62 + q * sin(31 * j)],
        0.016,
        j % 2 ? amber : ivory,
        3,
        7,
      )
    }
  }
}
const redLamp = (t) => (sin(4 * t) > 0 ? lacquer : amber)
function hull(m, a, path) {
  const { up, nose, pos, t } = path
  const side = cross(nose, up)
  m.up = up
  m.f = (x, y, z) => add(add(add(pos, up, y), nose, -z), side, x)
  // Bell and heat shield, insulated cabin, upper navigation dome.
  const ring = (y, r, y2, r2, c, kind = 0) => m.cone(0, y, 0, r, y2 - y, c, 14, r2, kind)
  ring(0.36, 0.54, 0.91, 0.335, ink)
  ring(0.37, 0.557, 0.46, 0.522, brass)
  ring(0.88, 0.58, 1.24, 0.82, teal)
  ring(1.24, 0.83, 1.34, 0.85, brass)
  ring(1.34, 0.85, 2.14, 0.9, lacquer)
  ring(2.14, 0.9, 2.29, 0.9, ink)
  ring(2.29, 0.91, 3.84, 0.91, ivory)
  ring(3.84, 0.91, 4.12, 0.879, teal)
  ring(4.12, 0.879, 4.73, 0.74, paper)
  ring(4.73, 0.74, 4.81, 0.72, brass)
  ring(4.81, 0.72, 5.42, 0.402, lacquer)
  ring(5.42, 0.402, 5.79, 0.069, lacquer)
  m.rod([0, 5.69, 0], [0, 6.14, 0], 0.03, brass, 4)
  m.ball(0, 6.16, 0, 0.071, 0.08, 0.071, light, 5, 7)
  for (let i = 0; i < 4; i++) {
    const ang = PI * 0.5 * i,
      x = sin(ang),
      z = cos(ang)
    m.rod([x * 0.863, 3.39, z * 0.863], [x * 0.934, 3.39, z * 0.934], 0.332, brass, 10)
    m.rod([x * 0.93, 3.39, z * 0.93], [x * 0.962, 3.39, z * 0.962], 0.258, glass, 10)
    m.ball(x * 0.969, 3.5, z * 0.969, 0.061, 0.052, 0.061, light, 5, 7)
    m.rod([x * 0.911, 2.43, z * 0.911], [x * 0.925, 2.84, z * 0.925], 0.045, teal, 4)
    const u = ang + 0.785,
      X = cos(u),
      Z = sin(u)
    m.rod([0.61 * X, 1.42, 0.61 * Z], [1.05 * X, 0.394, 1.05 * Z], 0.058, ink, 5)
    m.cone(X * 1.05, 0.319, Z * 1.05, 0.156, 0.078, teal, 6, 0.111)
  }
  const width = a.expanded ? 1 : a.result?.window === 1 ? 0.08 : a.active && a.age >= a.close ? 0.22 : 0.08
  for (const k of [-1, 1]) {
    const x = k * (0.84 + 0.31 * width)
    m.rect(k * 0.847, 2.036, 0, 0.42, 0.23, 0.31, ink)
    m.cone(x, 0.69, 0, 0.262, 2.078, teal, 8, 0.263)
    m.cone(x, 2.768, 0, 0.264, 0.505, paper, 8, 0.029)
    m.cone(x, 0.489, 0, 0.273, 0.21, ink, 8, 0.192)
    for (const y of [0.9, 2.233, 2.544]) m.cone(x, y, 0, 0.272, 0.067, brass, 8, 0.272)
    for (const z of [-1, 1]) {
      const f = (x, y) => m.f(x * k, y, z * 0.069)
      m.tri(f(1.13, 1.53), f(1.824, 0.41), f(1.092, 0.59), lacquer, 0, mul(nose, -z))
      m.tri(f(1.13, 1.53), f(1.392, 1.039), f(1.115, 1.122), paper, 0, mul(nose, -z))
    }
    if (a.expanded) {
      m.rect(k * 1.069, 2.766, 0, 0.63, 0.844, 0.868, paper)
      m.rect(k * 1.075, 2.78, -0.444, 0.52, 0.31, 0.052, teal)
      m.rect(k * 1.075, 2.78, 0.444, 0.52, 0.31, 0.052, teal)
    }
  }
  for (let i = 0; i < 3; i++) {
    const lit = a.people?.some((c) => c.seat === i)
    for (const k of [-1, 1])
      m.rect((i - 1) * 0.194, 2.673, k * 0.917, 0.135, 0.115, 0.028, lit ? light : ink, lit ? 7 : 0)
  }
  if (a.seed) {
    for (const k of [-1, 1]) {
      m.rod([0, 1.53, k * 0.916], [0, 1.93, k * 0.918], 0.026, brass, 4)
      for (const j of [-1, 1]) m.rod([0, 1.75, k * 0.913], [0.167 * j, 1.881, k * 0.91], 0.067, paper, 5)
    }
  }
  if (t > 0) {
    const flame = ramp(t, 0, 0.8) * (0.96 + 0.07 * sin(t * 48))
    for (const x of [0, -1.16, 1.16]) {
      const scale = x ? 0.48 : 1
      for (let i = 0; i < 3; i++)
        m.cone(
          x,
          0.43 - scale * flame * (3.8 - i),
          0,
          0.014,
          scale * flame * (3.8 - i),
          [0xef5021, 0xffb048, 0xfff8ce][i],
          9,
          (0.46 - 0.06 * i) * scale,
          7,
        )
    }
    if (t < 3.5)
      for (let i = 0; i < 22; i++) {
        const l = (i * 0.394 + t * 0.924) % 1,
          ang = i * 2.4,
          d = 2.84 * l + 0.51,
          r = 0.11 + 0.31 * l
        m.ball(
          cos(ang) * d,
          0.38 + l * 0.92 - Math.max(0, t - 0.63) ** 2 * 4.4,
          sin(ang) * d,
          r,
          r * 0.71,
          r,
          0xe3c79a,
          5,
        )
      }
    if (t > 4) {
      const f = ramp(t, 4, 7.2)
      for (const k of [-1, 1]) {
        const edge = k * (1.45 + f * 2.69)
        m.rod([k * 0.94, 3.67, 0], [edge, 3.67, 0], 0.048, brass, 4)
        for (let j = 0; j < 4; j++) {
          const x = k * (1.44 + f * (0.344 + j * 0.657))
          m.rect(x, 3.67, 0, 0.601 * f + 0.01, 1, 0.068, glass)
          m.rect(x, 3.67, -0.041, 0.558 * f + 0.01, 0.041, 0.023, light, 7)
          for (const y of [3.139, 4.201]) m.rect(x, y, 0, 0.646 * f + 0.01, 0.048, 0.095, brass)
        }
      }
    }
  }
}
export function drawArk(m, p, site, path) {
  const a = p.night?.launch
  if (!a?.chart) return
  const t = p.tick / 60
  if (path.t < 4.6 && distance(a.pad.n, p.n) * site.radius < 88) platform(m, a, t, site)
  if (a.hull && (distance(a.pad.n, p.n) * site.radius < 88 || a.result)) hull(m, a, path)
  if (!a.people || a.result) return
  for (const c of a.people) {
    if (c.boarded) continue
    local(m, c.n, c.f, site.sample(c.n).ground + c.lift)
    if (c.lift) {
      for (let i = -2; i <= 2; i++)
        m.rod([i * 0.251, -0.129, -0.838], [i * 0.251, -0.129, 0.838], 0.143, i % 2 ? beam : teal, 6)
      for (const z of [-0.648, 0.648]) m.rect(0, 0.017, z, 1.26, 0.055, 0.064, brass)
    }
    if (!c.called) {
      m.rod([0.57, 0.17, 0.15], [0.57, 2.42, 0.15], 0.026, ink, 4)
      m.tri(
        m.f(0.57, 2.42, 0.15),
        m.f(0.57, 2.03, 0.15),
        m.f(0.022, 2.29, 0.144 + 0.088 * sin(4 * t)),
        brass,
        7,
      )
    }
  }
}
