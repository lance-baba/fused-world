import { valeMotion } from './vale-art.js'
import { spray, understory } from './woodland.js'
// The entire meadow is a cached batch, rebuilt only on a completed action.
// Keep spray, embers and the few moving points on a separate small mesh.
import { plus, mul, unit, cross, Mesh, TAU, mix, rng } from '../view/mesh.js'
import { local } from './hero.js'
import { tangent, distance } from './surface.js'

import { lightAt, warmSpot } from './night.js'

const bark = 0x693c29,
  cut = 0xf1b474,
  bronze = 0xb15229,
  gold = 0xffbd48,
  rope = 0xf8cf89,
  blue = 0x1f495d,
  aqua = 0x69fcea,
  coal = 0x26303e,
  flame = 0xff9432,
  light = 0xffec95
function place(m, site, o) {
  return local(m, o.n, tangent(o.n, site.f), site.sample(o.n).ground)
}
function lantern(m, x, y, z, on) {
  m.cone(x, y - 0.14, z, 0.12, 0.06, coal, 6, 0.13)
  m.cone(x, y - 0.08, z, 0.097, 0.21, on ? light : 0x90766b, 6, 0.091, on ? 7 : 0)
  m.cone(x, y + 0.13, z, 0.15, 0.1, bronze, 6, 0.045)
  m.rod([x, y + 0.23, z], [x, y + 0.32, z], 0.021, coal, 4)
  for (const k of [-1, 1]) m.rod([x + 0.097 * k, y - 0.09, z], [x + 0.092 * k, y + 0.14, z], 0.012, bronze, 4)
}
function supply(m, s) {
  // Shelf beside the capsule and a torn panel that becomes a sealed hatch.
  m.rect(1.18, 0.29, 1.14, 0.84, 0.59, 0.56, blue)
  m.rect(1.18, 0.52, 1.14, 0.87, 0.09, 0.59, rope)
  for (const x of [0.85, 1.51]) m.rect(x, 0.31, 1.14, 0.065, 0.63, 0.59, bronze)
  m.rect(1.18, 0.49, 1.46, 0.26, 0.07, 0.04, s.plate || s.axe ? gold : aqua, 7)
  if (!s.axe && !s.plate) {
    m.rod([0.9, 0.7, 1.14], [1.46, 0.7, 1.14], 0.126, flame, 8)
    for (const x of [1, 1.34]) m.rod([x, 0.7, 1.14], [x + 0.04, 0.7, 1.14], 0.136, blue, 8)
  } else if (s.plate) m.rect(1.18, 0.63, 1.14, 0.43, 0.07, 0.32, 0xa1c8df)
  if (s.choice !== 'pod') return
  m.rod([-0.73, -0.3, 1.55], [-0.65, 2.29, 1.45], 0.08, bark)
  m.rod([1.42, -0.3, 1.55], [1.28, 2.29, 1.45], 0.08, bark)
  m.quad(
    m.f(-0.67, 2.26, 1.42),
    m.f(1.29, 2.26, 1.42),
    m.f(1.13, 2.43, 0.61),
    m.f(-0.49, 2.43, 0.61),
    flame,
    0,
    m.up,
  )
  for (let i = 0; i < 8; i++) {
    m.rect(-0.55 + i * 0.245, 2.21, 1.43, 0.246, 0.15, 0.04, i % 2 ? rope : bronze)
  }
  m.rod([0.39, 1.42, 1.51], [0.39, 1.42, 1.66], 0.454, light, 16, 7)
  m.ball(0.39, 1.42, 1.67, 0.442, 0.442, 0.03, light, 12, 7)
  for (const x of [0, 0.38]) m.rect(0.21 + x, 1.42, 1.71, 0.044, 0.84, 0.045, blue)
  m.rect(0.39, 1.42, 1.71, 0.88, 0.043, 0.045, blue)
  lantern(m, 1.24, 1.87, 1.55, true)
  m.rect(0.28, 0.15, 1.75, 1.38, 0.3, 0.52, bark)
  m.rect(0.28, 0.29, 1.75, 1.4, 0.06, 0.54, cut)
}
function spring(m) {
  const r = rng(235)
  for (let i = 0; i < 15; i++) {
    const a = (i * TAU) / 15,
      x = 1.02 * Math.sin(a),
      z = 0.83 * Math.cos(a)
    const h = 0.21 + r() * 0.16 + Math.max(0, -z) * 0.97
    m.ball(x, h * 0.28, z, 0.35, h, 0.39, mix(0x34495a, 0x8f9b96, r()), 6, 18)
    if (i > 4 && i < 12) {
      for (let j = 0; j < 6; j++)
        spray(m, r, x + (r() - 0.5) * 0.48, h * 1.18, z + (r() - 0.5) * 0.38, 0.24, 0x51813a, 8)
    }
    if (i % 4 === 1) understory(m, r, 0.31, 0)
    spray(m, r, x, h * 0.9, z, 0.265, 0x498556, 7)
  }
  m.ball(0, 0.145, 0, 1.03, 0.16, 0.87, 0x2393b3, 12)
  m.ball(0, 0.252, 0, 0.88, 0.071, 0.79, 0x3ac6ce, 12, 2)
  m.ball(-0.07, 1.04, -0.62, 0.51, 0.086, 0.51, 0x557381, 7)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.092
    m.quad(
      m.f(x - 0.05, 1.09, -0.22),
      m.f(x + 0.05, 1.09, -0.22),
      m.f(x + 0.06, 0.304, 0.1),
      m.f(x - 0.06, 0.304, 0.1),
      i % 2 ? 0x87d7eb : 0x68c0d9,
      21,
    )
  }
  for (const k of [-1, 1]) m.ball(0.4 * k, 0.325, 0.31, 0.24, 0.036, 0.18, 0x338668, 7)
  for (let i = 0; i < 6; i++)
    m.ball(0.42 + 0.072 * Math.sin(i), 0.38, 0.35 + 0.084 * Math.cos(i), 0.06, 0.074, 0.064, 0xffae96, 5)
}
function fruit(m, picked) {
  const r = rng(41)
  for (let j = 0; j < 17; j++) {
    const a = j * 2.4,
      d = 0.29 + 0.21 * r(),
      x = d * Math.cos(a),
      z = d * Math.sin(a)
    const y = 0.48 + r() * 0.37
    m.rod([0, -0.04, 0], [x, y, z], 0.018, 0x714525, 4, 9)
    const c = mix(0x1e6449, 0x829829, r())
    for (let k = 1; k <= 3; k++) spray(m, r, (x * k) / 3, (y * k) / 3, (z * k) / 3, 0.214 + r() * 0.13, c, 10)
    if (!picked && j % 3) {
      const X = x * 1.18,
        Z = z * 1.18
      m.rod([x, y, z], [X, y + 0.04, Z], 0.009, 0x42712a, 4)
      for (let l = 0; l < 3; l++) {
        const u = X + 0.064 * Math.sin(2.1 * l),
          v = Z + 0.065 * Math.cos(2.1 * l)
        m.ball(u, y + 0.026 * l, v, 0.05, 0.061, 0.053, l ? 0xb9182d : 0xec3334, 6)
        m.ball(u - 0.018, y + 0.026 * l + 0.043, v + 0.018, 0.014, 0.012, 0.012, 0xffc796, 4)
      }
      spray(m, r, X, y + 0.097, Z, 0.1, 0x76a735, 5)
    }
  }
}
function timber(m, log) {
  const r = log ? 0.225 : 0.082
  m.rod([-0.72, r + 0.02, 0], [0.76, r + 0.08, 0.17], r, bark, 9)
  for (const k of [-1, 1]) {
    const end = [k * 0.76, r + 0.056 + 0.03 * k, 0.09 + 0.087 * k]
    m.ball(...end, 0.045, r, r, cut, 8)
    m.ball(end[0] + k * 0.03, end[1], end[2], 0.022, r * 0.55, r * 0.55, bronze, 7)
    m.rod([0.21 * k, r + 0.06, 0.09], [0.49 * k, r + 0.38, -0.12], r * 0.43, bark)
  }
  if (log)
    for (let j = 0; j < 6; j++) m.ball(-0.45 + 0.105 * j, r + 0.188, 0.04, 0.11, 0.089, 0.147, 0x86a639, 5)
}
function tent(m, s) {
  const built = s.choice === 'camp'
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    m.ball(
      0.62 + 0.43 * Math.cos(a),
      0.075,
      1.07 + 0.37 * Math.sin(a),
      0.136,
      0.154,
      0.129,
      i % 2 ? 0x64647a : 0x998981,
      5,
    )
  }
  for (let i = 0; i < 3; i++)
    m.rod(
      [0.32, 0.125 + i * 0.062, 0.83 + i * 0.19],
      [0.89, 0.13 + i * 0.062, 1.26 - i * 0.21],
      0.065,
      built ? bark : 0x67503d,
    )
  for (const x of [-1, 1]) {
    m.rod([x * 0.99, -0.58, 0.41], [x * 0.99, 0.56, 0.41], 0.062, bark)
    m.rod([x * 0.99, 0.38, 0.41], [x * 0.99, 0.48, 0.41], 0.066, rope)
  }
  if (!built) {
    m.rod([-0.97, 0.43, 0.41], [-0.97, 1.6, 0.41], 0.041, bark)
    m.tri(m.f(-0.97, 1.56, 0.41), m.f(-0.37, 1.36, 0.41), m.f(-0.97, 1.17, 0.41), 0xee6427)
    return
  }
  // Raised floor, lashed poles, stitched sailcloth and layered bedding.
  for (let i = 0; i < 7; i++) m.rect(0, 0.285, -1.16 + i * 0.26, 2, 0.093, 0.25, i % 2 ? 0x965335 : 0xba7242)
  for (const k of [-1, 1]) {
    m.rod([0.94 * k, -0.6, -1.08], [0.94 * k, 0.31, -1.08], 0.09, bark)
    for (const z of [-1.25, 0.54]) {
      m.rod([1.21 * k, 0.12, z], [-0.17 * k, 2.18, z], 0.069, bark, 6)
      m.rod([0.97 * k, 0.435, z], [0.9 * k, 0.54, z], 0.078, rope, 6)
    }
    for (let j = 0; j < 6; j++) {
      const z = -1.25 + j * 0.29
      m.quad(
        m.f(0, 1.99, z),
        m.f(0, 1.99, z + 0.294),
        m.f(k * 1.19, 0.23, z + 0.294),
        m.f(k * 1.19, 0.23, z),
        [0xc94324, 0xf27531, 0xff983d, 0xf8792c, 0xffa63d, 0xffcf78][j],
        0,
        m.up,
      )
    }
    m.tri(m.f(0, 1.92, 0.47), m.f(1.12 * k, 0.25, 0.47), m.f(0.44 * k, 0.41, 0.52), 0xd35a32)
    m.rod([0, 1.96, 0.505], [k * 1.16, 0.27, 0.52], 0.039, rope)
    for (let j = 1; j < 5; j++) m.ball(0.21 * k * j, 1.95 - 0.31 * j, 0.58, 0.043, 0.055, 0.047, light, 5, 7)
  }
  m.rod([0, 1.98, -1.48], [0, 1.98, 0.79], 0.074, bronze)
  m.tri(m.f(-1.1, 0.25, -1.22), m.f(0, 1.93, -1.22), m.f(1.1, 0.25, -1.22), 0xaa3e25)
  m.rect(0, 0.386, -0.27, 1.6, 0.126, 1.12, blue)
  m.ball(-0.52, 0.49, -0.27, 0.25, 0.147, 0.35, rope, 7)
  for (let j = 0; j < 4; j++)
    m.rect(0.04 + 0.16 * j, 0.46, -0.28, 0.16, 0.098, 0.94, j === 2 ? gold : 0x429c95)
  lantern(m, -0.85, 0.69, 0.53, true)
}
export function meadow(site, s) {
  const m = new Mesh()
  for (const o of s.nodes) {
    place(m, site, o)
    if (o.key === 'pod') supply(m, s)
    if (o.key === 'spring') spring(m)
    if (o.key === 'bush') fruit(m, s.empty.bush)
    if (o.key === 'camp') tent(m, s)
    if ((o.key === 'branch' || o.key === 'log') && !s.empty[o.key]) timber(m, o.key === 'log')
  }
  if (s.visitor) {
    const start = s.nodes.find((o) => o.key === s.choice).n,
      goal = s.visitor.n
    const steps = Math.ceil((distance(start, goal) * site.radius) / 0.36)
    for (let i = 4; i < steps - 1; i++) {
      const t = i / steps,
        n = unit(plus(mul(start, 1 - t), mul(goal, t)))
      const floor = site.sample(n).ground
      if (floor < site.radius + 0.15) continue
      local(m, n, tangent(n, goal), floor + 0.012)
      const x = i % 2 ? 0.082 : -0.082
      m.ball(x, 0, 0, 0.054, 0.022, 0.093, 0x835e39, 6)
      m.ball(x, 0, 0.105, 0.043, 0.019, 0.043, 0x926f44, 5)
    }
    if (s.flower) {
      const r = rng(141),
        right = unit(cross(site.f, start))
      for (let j = 0; j < 4; j++) {
        const n = unit(plus(mul(start, site.radius), mul(right, 1.6 + 0.15 * j)))
        local(m, n, tangent(n, site.f), site.sample(n).ground)
        understory(m, r, 0.33, j % 2 ? (s.flower === 'gold' ? 2 : 6) : 1)
      }
    }
  }
  return m
}
export function stump(n, site) {
  const m = place(new Mesh(), site, { n })
  m.cone(0, -0.3, 0, 0.24, 0.63, bark, 7, 0.19)
  m.ball(0, 0.335, 0, 0.19, 0.039, 0.19, cut, 7)
  return new Float32Array(m.v)
}
export function glowPoint(site, s) {
  const spot = warmSpot(s)
  if (!spot) return [0, 0, 0, 0]
  const m = place(new Mesh(), site, spot)
  return [...(s.choice === 'camp' ? m.f(0.62, 0.77, 1.07) : m.f(0.49, 1.43, 1.95)), 1]
}
export function meadowMotion(m, site, p, t) {
  valeMotion(m, site, p, t)
  const s = p.night
  const night = lightAt(s)
  const job = s.work
  if (
    job &&
    [
      'joinery',
      'weaving',
      'shoreUp',
      'jackUp',
      'lash',
      'raise',
      'furrow',
      'packBarn',
      'pitch',
      'split',
      'chop',
      'patch',
    ].includes(job.type)
  ) {
    const q = ((job.elapsed / job.total) * 2 + 0.5) % 1
    if (q < 0.68) {
      const r = rng(71)
      const u = q / 0.68
      local(m, p.n, p.f, p.r)
      for (let j = 0; j < 8; j++) {
        const a = (j * TAU) / 8,
          d = 0.68 * r() * u
        const size = 0.036 * (1 - u)
        m.ball(
          0.66 * Math.sin(p.angle) + d * Math.sin(a),
          0.38 + u * (r() * 1.2 + 1 - 2.1 * u),
          -0.66 * Math.cos(p.angle) + d * Math.cos(a),
          size,
          0.54 * size,
          2 * size,
          j % 2 ? gold : cut,
          4,
        )
      }
    }
  }
  for (const o of s.nodes) {
    if (
      o === s.vale?.mill ||
      o === s.vale?.lodge ||
      o === s.vale?.field ||
      o === s.vale?.barn ||
      o === s.tide?.ridge ||
      o === s.tide?.store ||
      o === s.tide?.winch ||
      distance(o.n, p.n) > 0.26
    )
      continue
    place(m, site, o)
    if (o.key === 'spring') {
      for (let i = 0; i < 13; i++) {
        const k = (i * 0.226 + t * 1.92) % 1
        m.ball(
          0.218 * Math.sin(i * 7),
          1.08 - 0.758 * k * k,
          -0.214 + k * 0.37,
          0.026,
          0.064,
          0.035,
          0xcefffd,
          4,
          7,
        )
      }
      const r = 0.05 + ((t * 0.65) % 0.43)
      m.join(m.ring(0, 0.33, 0.128, r, r, 12), m.ring(0, 0.33, 0.128, r + 0.021, r + 0.021, 12), 0xcfffee, 7)
    }
    if (o.key === 'camp' && s.choice === 'camp' && s.lit && !s.tide?.doused) {
      for (let i = 0; i < 6; i++) {
        const a = i * 2.19
        const h = 0.34 + 0.23 * Math.sin(t * 7 + i * 4)
        m.cone(
          0.62 + Math.sin(a) * 0.132,
          0.2,
          1.07 + Math.cos(a) * 0.113,
          0.132,
          0.24 + h,
          i % 2 ? 0xff5e1c : 0xff8024,
          6,
          0,
          7,
        )
        m.cone(
          0.62 + Math.sin(a) * 0.203,
          0.2,
          1.07 + Math.cos(a) * 0.198,
          0.1,
          0.17 + h * 0.44,
          light,
          5,
          0,
          7,
        )
      }
      for (let i = 0; i < 9; i++) {
        const k = (i * 0.173 + t * 0.61) % 1,
          r = 0.042 * (1 - k)
        m.ball(
          0.62 + 0.23 * Math.sin(t * 5 + i),
          0.47 + 1.4 * k,
          1.08 + 0.17 * Math.cos(i),
          r,
          r * 1.64,
          r,
          gold,
          4,
          7,
        )
      }
    }
    if (
      !s.done &&
      !s.empty[o.key] &&
      !(s.choice && (o.key === 'camp' || o.key === 'pod')) &&
      !(s.water && o.key === 'spring')
    ) {
      const y =
        { pod: 1.12, spring: 1.56, camp: 1.23, bush: 1.5, branch: 0.72, log: 1 }[o.key] +
        0.075 * Math.sin(t * 2.9)
      const x = o.key === 'pod' ? 1.2 : 0,
        z = o.key === 'pod' ? 1.28 : 0
      const radius = 0.05 + 0.024 * Math.sin(5 * t + y)
      m.cone(x, y, z, radius, radius * 1.85, light, 5, 0, 7)
      m.cone(x, y, z, radius, -radius * 1.85, gold, 5, 0, 7)
    }
    if (night > 0.18)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.39 + t * 0.42
        const r = (0.019 + 0.012 * Math.cos(t * 3 + i)) * night
        m.ball(
          2 * Math.sin(a),
          1.08 + 0.66 * Math.sin(i + t),
          1.6 * Math.cos(a),
          r,
          r,
          r,
          i % 2 ? aqua : light,
          4,
          7,
        )
      }
  }
}

// During the short time lapse we can see the surveyor under a blanket,
// or the outline of the sleeper through the lit porthole.
export function tuckedIn(site, spot) {
  const m = place(new Mesh(), site, spot)
  if (spot.key === 'pod') {
    m.ball(0.34, 1.29, 1.745, 0.25, 0.22, 0.016, 0x764839, 10)
    m.ball(0.43, 1.315, 1.756, 0.16, 0.128, 0.018, 0xa15a31, 8)
    m.rect(0.39, 1.42, 1.78, 0.88, 0.043, 0.045, blue)
  } else {
    m.ball(-0.38, 0.729, -0.18, 0.158, 0.159, 0.152, 0x51212a, 9)
    m.ball(-0.38, 0.72, -0.106, 0.116, 0.111, 0.122, 0xd49369, 9)
    for (let j = -3; j <= 3; j++)
      m.ball(-0.458, 0.711 + 0.026 * j, -0.073, 0.067, 0.052, 0.107 - 0.008 * Math.abs(j), 0x773127, 6)
    for (const y of [0.687, 0.751]) m.rod([-0.409, y, 0.009], [-0.384, y, 0.013], 0.004, 0x362a2b, 5)
    m.ball(-0.282, 0.684, -0.074, 0.059, 0.149, 0.167, 0xdf7e27, 8)
    m.ball(-0.243, 0.684, -0.074, 0.043, 0.15, 0.17, 0xe5572b, 8)
    m.ball(-0.327, 0.815, -0.126, 0.066, 0.016, 0.078, 0x344762, 7)
    m.ball(-0.327, 0.828, -0.126, 0.05, 0.011, 0.062, 0x84442a, 7)
    m.ball(0.207, 0.535, -0.215, 0.538, 0.259, 0.36, 0x249592, 8)
    m.rod([-0.159, 0.677, 0.077], [-0.159, 0.693, -0.51], 0.072, rope, 5)
  }
  return m
}
