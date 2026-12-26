import { Mesh, mul, plus, cross, clamp, unit } from '../view/mesh.js'
import { add } from './surface.js'
import { heading } from './walk.js'

// In local modelling space +X is right, +Y up, -Z the direction of travel.
export function local(m, n, f, r, roll = 0) {
  const R = cross(f, n),
    right = plus(mul(R, Math.cos(roll)), mul(n, Math.sin(roll)))
  const up = plus(mul(n, Math.cos(roll)), mul(R, -Math.sin(roll)))
  const a = mul(n, r)
  m.up = n
  m.f = (x, y, z) => add(add(add(a, right, x), up, y), f, -z)
  return m
}
const ice = 0xfff1cd,
  orange = 0xf86620,
  gold = 0xfbb239,
  navy = 0x183147,
  dark = 0x102333,
  cyan = 0x7feee3
function helmet(m, y, z, w, h, d, c) {
  let last
  for (let i = 0; i <= 8; i++) {
    const angle = Math.PI * (i / 8 - 0.5),
      r = Math.cos(angle)
    const ring = m.ring(0, y + h * Math.sin(angle), z, w * r, d * r, 14)
    if (last) m.join(last, ring, c)
    last = ring
  }
}
function hatchet(m, base, reach, raise) {
  const [x, y, z] = base
  const head = [x, y + raise, z - reach]
  m.rod([x, y - raise * 0.47, z + reach * 0.47], head, 0.031, 0x873e1f, 6)
  m.ball(...head, 0.041, 0.074, 0.131, 0x7291a1, 6)
  m.rect(x, head[1], head[2] - 0.115, 0.062, 0.171, 0.056, ice)
}
export function explorer(p, site, t) {
  const n = p.n,
    f = heading(n, p.f, p.angle),
    right = cross(f, n)
  const m = local(new Mesh(), n, f, p.r)
  const speed = Math.hypot(p.vx, p.vz),
    amount = clamp(speed / 2.9),
    fast = clamp((speed - 3) / 3.2)
  const swim = p.swim,
    air = !p.grounded && !swim
  const phase = swim ? t * 5 : p.stride
  const job = p.night?.work
  const act = job?.type
  const u = job ? job.elapsed / job.total : 0
  const reach = clamp(Math.min(u, 1 - u) * 6)
  const swingTool = ['chop', 'split', 'patch', 'pitch'].includes(act)
  const chop = reach * (0.5 - 0.5 * Math.cos(4 * Math.PI * u))
  const sleep = act === 'sleep' ? reach : 0
  const crouch =
    sleep * 0.38 +
    (act === 'sleep' ? 0 : reach * (act === 'chop' || act === 'patch' ? 0.05 : 0.22) + 0.076 * chop)
  const bounce = swim
    ? 0.05 * Math.sin(t * 4)
    : 0.012 * Math.sin(t * 2.4) - 0.046 * amount * Math.cos(phase * 2) - p.impact * 0.13
  const lean = swim ? 0.24 : fast * 0.11 + (air ? 0.07 : 0) + 0.17 * reach + 0.097 * chop

  const pelvis = 0.65 + bounce - crouch
  for (let sign of [-1, 1]) {
    const swing = sign * Math.sin(phase) * amount
    const lift = Math.max(0, sign * Math.cos(phase)) * amount
    const x = sign * 0.125
    const z = swim ? 0.33 + swing * 0.14 : air ? sign * 0.24 : 0.03 - swing * (0.262 + 0.12 * fast)
    const foot = unit(add(add(n, right, x / p.r), f, -z / p.r))
    const y = swim
      ? 0.3 + 0.08 * swing
      : air
        ? 0.23 + sign * 0.1
        : 0.058 + lift * (0.145 + 0.12 * fast) + clamp(site.sample(foot).ground - p.r, -0.09, 0.18)
    const hip = [x, pelvis, 0],
      knee = [
        x * 1.09,
        (y + pelvis) * 0.5 + 0.045,
        z * 0.51 - 0.095 - (air ? 0.115 : lift * 0.087) - crouch * 0.51,
      ],
      ankle = [x, y + 0.055, z]
    m.rod(hip, knee, 0.107, orange, 7)
    m.ball(...knee, 0.107, 0.115, 0.115, navy, 7)
    m.rod(knee, ankle, 0.095, ice, 7)
    m.ball(x, y + 0.04, z, 0.108, 0.126, 0.126, navy, 7)
    m.rect(x, y, z - 0.035, 0.215, 0.117, 0.32, dark)
    m.rect(x, y + 0.08, z - 0.065, 0.205, 0.07, 0.255, gold)
    const arm = swim ? Math.sin(t * 5 + sign * 1.55) : swing
    const shoulder = [sign * 0.245, pelvis + 0.37, -lean]
    const elbow = [sign * (air ? 0.45 : 0.32), pelvis + (air ? 0.33 : 0.16), -lean + arm * 0.165]
    const hand = [
      sign * (air ? 0.62 : 0.305),
      pelvis + (air ? 0.47 : swim ? 0.27 : 0.025 + fast * 0.13),
      -lean - 0.125 + arm * 0.29,
    ]
    if (job) {
      const up =
        swingTool && sign === 1
          ? 0.79 * reach - 0.77 * chop
          : (act === 'water' || act === 'berry' ? 0.17 : 0.09) * reach
      elbow[1] += up * 0.54
      elbow[2] -= 0.16 * reach
      hand[1] += up
      hand[2] -= 0.32 * reach + 0.105 * chop
      hand[0] -= 0.138 * reach * sign
      if (sign === 1) {
        if (swingTool) hatchet(m, hand, 0.31 * chop, 0.34 * reach - 0.45 * chop)
        else if (act === 'water' || act === 'sleep') {
          m.ball(...hand, 0.127, 0.175, 0.124, cyan, 7)
          m.cone(hand[0], hand[1] + 0.12, hand[2], 0.059, 0.09, navy)
        } else if (act === 'berry') m.ball(...hand, 0.115, 0.115, 0.115, 0xef362a, 7)
      }
    }
    m.rod(shoulder, elbow, 0.094, orange, 7)
    m.ball(...shoulder, 0.12, 0.124, 0.125, ice, 7)
    m.ball(...elbow, 0.09, 0.09, 0.1, navy, 6)
    m.rod(elbow, hand, 0.084, ice, 6)
    m.ball(...hand, 0.09, 0.105, 0.11, navy, 7)
  }
  m.ball(0, pelvis + 0.01, 0, 0.247, 0.16, 0.197, navy, 8)
  m.rod([0, pelvis, 0], [0, pelvis + 0.4, -lean], 0.237, orange, 10)
  m.cone(0, pelvis + 0.025, 0, 0.235, 0.06, navy, 12, 0.237)
  const base = pelvis + 0.36
  // Ceramic helmet, recessed visor, ear seals and oxygen lines.
  const h = pelvis + 0.82
  m.cone(0, base, -lean, 0.272, 0.15, ice, 10, 0.191)
  helmet(m, h, -lean, 0.35, 0.342, 0.335, ice)
  helmet(m, h - 0.016, -lean - 0.113, 0.337, 0.272, 0.292, gold)
  helmet(m, h - 0.017, -lean - 0.142, 0.327, 0.248, 0.289, 0x102d41)
  m.ball(-0.096, h + 0.08, -lean - 0.398, 0.126, 0.04, 0.029, 0x68bdd0, 8)
  m.ball(0.12, h + 0.057, -lean - 0.404, 0.04, 0.024, 0.021, 0xfffbe6, 6)
  m.cone(0, h - 0.113, -lean, 0.339, 0.055, orange, 14, 0.351)
  m.rect(0, h + 0.067, 0.309 - lean, 0.267, 0.083, 0.041, orange)
  m.rect(0, h + 0.067, 0.338 - lean, 0.117, 0.034, 0.016, ice)
  for (let s of [-1, 1]) {
    m.rod([s * 0.3, h - 0.027, -lean], [s * 0.375, h - 0.027, -lean], 0.124, navy, 10)
    m.rod([s * 0.372, h - 0.027, -lean], [s * 0.39, h - 0.027, -lean], 0.084, orange, 10)
    m.cone(0.192 * s, base - 0.265, 0.237 - lean, 0.064, 0.28, 0x527989, 8, 0.062)
    for (const a of [0.09, 0.31])
      m.ball(0.192 * s, base - 0.345 + a, 0.237 - lean, 0.066, 0.065, 0.068, ice, 7)
  }
  m.rect(0, base - 0.15, 0.236 - lean, 0.36, 0.432, 0.187, navy)
  m.rect(0, base - 0.14, 0.327 - lean, 0.307, 0.352, 0.068, 0xee8134)
  m.rect(0, base - 0.1, 0.365 - lean, 0.24, 0.157, 0.017, dark)
  for (let i = -1; i <= 1; i++) m.rect(i * 0.054, base - 0.1, 0.38 - lean, 0.027, 0.08, 0.014, cyan, 7)
  if (p.night?.axe && !swingTool) hatchet(m, [-0.24, base - 0.22, 0.365 - lean], 0, 0.25)
  if (p.night?.wood)
    for (let i = 0; i < Math.min(3, p.night.wood); i++)
      m.rod(
        [-0.246, base - 0.367, 0.32 + i * 0.058 - lean],
        [0.255, base - 0.367, 0.32 + i * 0.058 - lean],
        0.041,
        0xb16a35,
        6,
      )
  m.rod([0.137, base, 0.24 - lean], [0.18, base + 0.37, 0.25 - lean], 0.014, dark, 4)
  m.ball(0.18, base + 0.37, 0.25 - lean, 0.03, 0.035, 0.03, cyan, 5, 7)
  m.cone(0, base + 0.055, -lean, 0.272, 0.101, 0xed4021, 10, 0.248)
  let a, b
  for (let i = 0; i <= 7; i++) {
    const k = i / 7,
      x = -0.185 - k * 0.23 + 0.05 * k * Math.sin(t * 6 - i * 0.84)
    const y = base + 0.126 - k * (0.45 - 0.32 * amount) + k * 0.068 * Math.sin(t * 6 - i * 0.7)
    const z = 0.195 - lean + k * (0.24 + 0.43 * amount)
    const c = m.f(x - 0.067, y, z),
      d = m.f(x + 0.048, y - 0.019, z)
    if (i) m.quad(a, b, d, c, i === 6 ? gold : 0xe84225, 0, n)
    a = c
    b = d
  }
  return m
}
