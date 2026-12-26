import { ribbon } from './ribbons.js'
import { flowerBits } from '../core/life.js'
import { Mesh, TAU, sin, cos, mix, rng, abs, min, max, unit, frame, surface, clamp } from './mesh.js'
import { woods, plots, river, wet } from '../core/basin.js'
import { pos } from './planet.js'
const timber = 0x753c26,
  cream = 0xffe3ab,
  gold = 0xffbd42,
  blue = 0x254956
function house(m, x, z, i, stage = 1) {
  const paint = [0xd44d21, 0x23848b, 0xf18828, 0xa54331][i % 4]
  m.local(pos(x, z, -0.15), i === 8 ? 0 : ((i % 3) - 1) * 0.12)
  m.rect(0, 0.12, 0, 3, 0.36, 2.85, 0x907655)
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.rect(a * 1.18, 1.02, b, 0.15, 2.04, 0.15, timber)
  if (stage < 0.25) return
  m.rect(0, 1.09, 0, 2.34, 1.54, 1.98, cream)
  m.rect(0, 0.9, 1.02, 0.72, 1.28, 0.1, timber)
  m.rect(0, 0.88, 1.08, 0.52, 1.18, 0.08, 0x387275)
  m.rect(0, 0.25, 1.33, 1.27, 0.2, 0.6, 0xc6a471)
  for (let a of [-1, 1]) {
    m.rect(a * 0.8, 1.21, 1.03, 0.54, 0.61, 0.1, blue)
    m.rect(a * 0.8, 1.21, 1.09, 0.38, 0.45, 0.04, gold, 7)
    m.rect(a * 0.8, 1.21, 1.12, 0.05, 0.45, 0.03, timber)
    m.rect(a * 0.8, 0.9, 1.12, 0.66, 0.086, 0.26, timber)
    m.rect(a * 1.2, 1.2, 0, 0.13, 0.75, 0.7, blue)
    m.rect(a * 1.27, 1.2, 0, 0.07, 0.54, 0.5, gold, 7)
  }
  if (stage < 0.72) return
  const f = m.f
  for (let a of [-1, 1]) {
    m.tri(f(-1.25, 1.84, a), f(1.25, 1.84, a), f(0, 3.04, a), cream, 0, [0, 0, a])
    m.rod([0, 3.07, a * 1.4], [1.58 * a, 1.64, a * 1.4], 0.1, timber)
    m.rod([0, 3.07, -a * 1.4], [1.58 * a, 1.64, -a * 1.4], 0.1, timber)
    for (let j = 0; j < 6; j++) {
      const t = j / 6,
        v = (j + 1) / 6
      m.quad(
        f(a * t * 1.62, 3.15 - t * 1.47, -1.42),
        f(a * t * 1.62, 3.15 - t * 1.47, 1.42),
        f(a * v * 1.62, 3.15 - v * 1.47, 1.42),
        f(a * v * 1.62, 3.15 - v * 1.47, -1.42),
        j % 2 ? paint : mix(paint, 0xffffff, 0.07),
        0,
        m.up,
      )
      m.rod([a * t * 1.62, 3.15 - t * 1.47, -1.42], [a * t * 1.62, 3.15 - t * 1.47, 1.42], 0.04, paint, 4)
    }
  }
  m.rect(0, 3.2, 0, 0.17, 0.16, 3.1, timber)
  m.rect(0.77, 2.85, -0.48, 0.41, 1.04, 0.43, 0xaa6550)
  m.rect(0.77, 3.37, -0.48, 0.54, 0.16, 0.55, cream)
  m.rect(0, 1.98, 1.21, 2.6, 0.15, 0.55, paint)
  m.ball(0.16, 1, 1.15, 0.05, 0.06, 0.04, gold, 4, 4)
}
export function camp() {
  const m = new Mesh()
  // A storehouse, a canvas camp and a two-span wooden footbridge
  house(m, 0, -2, 8)
  for (let a of [-1, 1]) {
    m.local(pos(7, 2 * a), 0.34 * a)
    const f = m.f
    for (let sign of [-1, 1]) {
      m.quad(
        f(0, 1.75, -1.18),
        f(0, 1.75, 1.18),
        f(1.32 * sign, 0, 1.18),
        f(1.32 * sign, 0, -1.18),
        a > 0 ? 0xffbd54 : 0xe66039,
        0,
        m.up,
      )
      m.rod([0, 1.77, 1.18], [1.32 * sign, 0, 1.18], 0.07, cream)
    }
    m.tri(f(-1.3, 0, -1.18), f(1.3, 0, -1.18), f(0, 1.76, -1.18), cream)
  }
  m.local(surface(-10, 0, 0.59))
  for (let j = -10; j <= 10; j++) m.rect(j * 0.44, 0, 0, 0.413, 0.14, 1.6, j % 2 ? 0xb86f42 : 0xb98251)
  for (let a of [-1, 1]) {
    for (let j = -2; j <= 2; j++) m.rect(j * 1.87, 0, a * 0.76, 0.14, 1.84, 0.14, timber)
    m.rect(0, 0.7, a * 0.76, 8.8, 0.09, 0.12, 0xe29a53)
  }
  m.local(pos(3, -1.7))
  m.cone(0, 0, 0, 0.085, 4.35, timber, 6, 0.055)
  m.ball(0, 4.32, 0, 0.15, 0.18, 0.15, gold)
  m.tri(m.f(0, 4.2, 0), m.f(1.45, 3.85, 0), m.f(0, 3.51, 0), 0xff592a, 5)
  for (let j = 0; j < 3; j++) {
    m.rect(-0.64 - j * 0.52, 0.26, -0.15, 0.5, 0.5, 0.51, 0xc0803d)
    m.rect(-0.64 - j * 0.52, 0.29, -0.15, 0.1, 0.52, 0.52, timber)
  }
  return m
}
// One shared mesh for a hand-held gift and the keepsake at the door.
function bouquet(m, x, y, z) {
  for (const a of [-1, 0, 1]) {
    const tip = [x + 0.116 * a, y + 0.29 - 0.05 * Math.abs(a), z + 0.05 * a]
    m.rod([x, y - 0.045, z], tip, 0.016, 0x558539, 4)
    m.ball(...tip, 0.09, 0.078, 0.095, a === 0 ? 0xffc83d : a === 1 ? 0xff7545 : 0xfff8c9, 4)
  }
}
export function district(s, selection = -1) {
  const m = new Mesh()
  for (const [f, i] of s.homes.entries()) {
    house(m, ...plots[i], i)
    if (s.life || s.portraits) {
      const v = m.f
      m.quad(v(-0.16, 1.93, 1.52), v(-0.16, 1.66, 1.52), v(0.16, 1.66, 1.52), v(0.16, 1.93, 1.52), ribbon(f))
      m.tri(v(-0.16, 1.66, 1.52), v(0, 1.49, 1.52), v(0.16, 1.66, 1.52), ribbon(f))
      m.tri(v(-0.081, 1.79, 1.53), v(0, 1.68, 1.53), v(0.081, 1.79, 1.53), cream)
    }
    if ((s.flowers ?? flowerBits(s)) & (1 << f)) {
      m.cone(-0.92, 0.3, 1.35, 0.16, 0.34, 0xb85937, 7, 0.23)
      bouquet(m, -0.92, 0.61, 1.35)
    }
  }
  for (const j of s.jobs)
    house(m, ...plots[j.id], j.id, (j.delivered / j.logs.length) * 0.58 + j.progress * 0.01)
  for (const [i, [x, z]] of woods.entries()) {
    m.local(pos(x, z, -0.12), i)
    const h = s.trees[i] > s.tick ? 0.24 : 2.9 + 0.35 * cos(i)
    m.cone(0, 0, 0, 0.21, h, timber, 7, 0.16)
    if (h > 1) {
      m.cone(0, 0.9, 0, 0.97, 2.1, 0x307a51, 7, 0, 5)
      m.cone(0, 1.9, 0, 0.78, 1.84, 0x64983c, 7, 0, 5)
    } else m.ball(0, h, 0, 0.16, 0.04, 0.16, 0xe2a983)
  }
  if (selection >= 0) {
    const [x, z] = plots[selection]
    m.local(pos(x, z, 0.23))
    for (let a of [-1, 1]) {
      m.rod([a * 1.33, 1.42, -1.2], [a * 1.33, 1.42, 1.2], 0.036, 0xffe283, 4, 4)
      m.rod([0, 2.47, -1.2], [0, 2.47, 1.2], 0.034, 0xffe283, 4, 4)
      for (let b of [-1, 1]) {
        m.rod([a * 1.33, 0, b * 1.2], [a * 1.33, 1.42, b * 1.2], 0.036, 0xffe283, 4, 4)
        m.rod([a * 1.33, 1.42, b * 1.2], [0, 2.47, b * 1.2], 0.036, 0xffe283, 4, 4)
      }
    }
    for (let side of [-1, 1]) {
      m.rect(side * 1.65, 0.05, 0, 0.08, 0.13, 3.3, 0xffde81, 4)
      m.rect(0, 0.05, side * 1.65, 3.3, 0.13, 0.08, 0xffde81, 4)
    }
  }
  return m
}
const shirts = [0xed572c, 0x147377, 0xf9c656, 0xf6edce, 0x375186, 0x845581]
export function people(s, t, near) {
  const m = new Mesh()
  for (let [i, p] of s.people.entries()) {
    const x = p.x / 100,
      z = p.z / 100,
      angle = p.face
        ? Math.atan2(p.face[0] - p.x, p.face[1] - p.z)
        : p.goal
          ? Math.atan2(p.goal[0] - p.x, p.goal[1] - p.z)
          : i
    const action = p.pose
    const age = action ? Math.max(0, t - p.hello / 10) : 0
    const on = Math.max(0, Math.min(1, age * 1.35, ((action === 'rest' ? 9.5 : 7.6) - age) * 1.3))
    const blendPose = on * on * (3 - 2 * on)
    const sit = action === 'rest' || action === 'listen' ? blendPose : 0
    const showing = action === 'share' || action === 'discover'
    const turn = action === 'talk' || action === 'listen'
    const speak = turn ? Math.max(0, sin(age * 2.06 + (p.lead ? 0 : Math.PI))) * blendPose : 0
    const stride = p.goal && !p.wait ? sin(t * 8 + i) : 0
    const water = p.kind === '提水'
    m.local(x < -5.5 && abs(z) < 0.75 ? surface(x, z, 0.72) : pos(x, z, 0.018 + 0.045 * abs(stride)), angle)
    const duration = p.hello ? Math.max(0, t - p.hello / 10) : 0
    const greeting = p.hello ? sin(Math.min(1, duration / 2.3) * Math.PI) : 0
    const waveHome = p.call ? sin(Math.min(1, Math.max(0, t - p.call / 10) / 1.8) * Math.PI) : greeting
    const presenting = p.kind === '送花',
      taking = p.kind === '收下野花'
    const exchange = presenting || taking
    const holding = (p.gift && (!presenting || duration < 1.15)) || (taking && duration >= 1.15)
    const reach = exchange ? greeting * 0.21 : 0
    if (action) {
      // Bend around the hips and neck. Feet plant independently as knees fold.
      const base = m.f,
        nod = turn ? 0.11 * sin(age * 4.12 + i) * (blendPose - speak) : 0
      const tilt = showing ? -0.105 * blendPose : action === 'rest' ? 0.085 * blendPose : 0.045 * speak
      const glance = showing ? sin(age * 1.28 + i) * 0.36 * blendPose : 0
      const ca = cos(glance),
        sa = sin(glance)
      m.f = (a, b, d) => {
        const head = b > 0.72,
          shift = head ? nod + tilt : 0
        const dx = head ? a * ca + d * sa : a
        const depth = head ? d * ca - a * sa : d
        return base(
          dx,
          b - 0.226 * sit - depth * shift,
          depth + shift * (b - 0.7) + Math.max(0, b - 0.35) * 0.076 * sit,
        )
      }
    } else if (p.face) {
      const base = m.f,
        lean = 0.08 * greeting + 0.012 * sin(t * 2 + i)
      m.f = (a, b, d) => base(a, b - 0.03 * greeting * Math.max(0, b - 0.4), d + lean * Math.max(0, b - 0.32))
    }
    const cloth = (s.life || s.portraits) && ribbon(Math.floor(i / 3))
    const color = shirts[i % 6],
      skin = 0xe9a16c
    m.cone(0, 0.29, 0, 0.246, 0.42, color, 6, 0.17)
    m.ball(0, 0.87, 0, 0.205, 0.224, 0.2, skin, 6)
    m.ball(0, 0.968, -0.053, 0.224, 0.181, 0.218, 0x482826, 6)
    if (i % 3 !== 1) {
      m.ball(0, 1.068, 0, 0.331, 0.075, 0.332, 0xffd477, 7)
      m.cone(0, 1.07, 0, 0.22, 0.17, 0xda8639, 7)
    } else m.ball(0, 1.124, -0.11, 0.105, 0.13, 0.106, 0x342735)
    if (cloth && near) {
      // Dyed straw band, or a tie around a water carrier's bun.
      if (i % 3 !== 1) m.cone(0, 1.11, 0, 0.18, 0.061, cloth, 7, 0.105)
      else m.cone(0, 1.083, -0.11, 0.118, 0.055, cloth, 6, 0.106)
      const v = m.f
      m.tri(v(-0.136, 0.672, 0.164), v(0, 0.503, 0.217), v(0.136, 0.672, 0.164), cloth)
      m.tri(v(0.151, 0.671, -0.178), v(0, 0.452, -0.222), v(-0.151, 0.671, -0.178), cloth)
    }
    for (const a of [-1, 1]) {
      if (sit) {
        const knee = [a * 0.118, 0.215 + 0.18 * sit, 0.18 * sit]
        m.rod([a * 0.09, 0.38, 0], knee, 0.078, blue, 4)
        m.rod(knee, [a * 0.116, 0.052 + 0.226 * sit, 0.27 * sit], 0.071, blue, 4)
      } else m.rod([0.088 * a, 0.38, 0], [0.11 * a, 0.044, 0.16 * a * stride], 0.075, blue, 4)
      if (near) m.ball(0.082 * a, 0.88, 0.174, 0.024, 0.033, 0.02, 0x302a28, 4)
      const wave = p.work ? sin(t * 8) : 0
      const hand = [0.213 * a, 0.37 + 0.11 * wave, p.load ? 0.28 : 0.07 - 0.135 * a * stride]
      if (action) {
        // Alternate listening and gesturing. Only the guide points things out.
        const point = showing && p.lead && a === 1 ? blendPose * Math.max(0, sin((age - 0.7) * 1.25)) : 0
        hand[0] = a * (0.213 + 0.052 * speak - 0.074 * sit)
        hand[1] += 0.1 * sit + 0.26 * speak + 0.38 * point
        hand[2] += 0.155 * sit + 0.169 * speak + 0.237 * point
      } else if (holding || exchange) {
        hand[0] = a * 0.092
        hand[1] = 0.51 + 0.128 * greeting
        hand[2] = 0.276 + reach
      } else if (p.face && a === 1) {
        hand[0] += 0.17 * waveHome
        hand[1] += (0.54 + 0.07 * sin(t * 11 + i)) * waveHome
        hand[2] += 0.14 * waveHome
      }
      m.rod([0.16 * a, 0.61, 0], hand, 0.069, color, 5)
      if (near) m.ball(...hand, 0.069, 0.088, 0.074, skin, 4)
    }
    if (holding) bouquet(m, 0, 0.51 + 0.128 * greeting, 0.285 + reach)
    if (p.load) {
      if (water) {
        m.cone(0, 0.35, 0.28, 0.125, 0.22, 0x8a5734, 7, 0.16)
        m.ball(0, 0.56, 0.28, 0.156, 0.03, 0.152, 0x70ecff)
      } else m.rod([-0.44, 0.39, 0.34], [0.44, 0.39, 0.34], 0.116, timber, 7)
    }
  }
  return m
}
export function current(level) {
  const m = new Mesh()
  let prev
  for (let i = -96; i <= 96; i++) {
    const z = i * 0.25,
      x = river(z),
      w = level >= 4 ? 2.4 + (level - 3) * 1.48 : 2.4,
      h = 0.015 + (level - 1) * 0.167
    const row = [
      surface(x - w, z, h),
      surface(x, z, h),
      surface(level >= 4 ? Math.max(-3.6, x + w) : x + w, z, h),
    ]
    if (prev)
      for (let j = 0; j < 2; j++) m.quad(prev[j], row[j], row[j + 1], prev[j + 1], 0x31b6ab, 2, [0, 1, 0])
    prev = row
  }
  return m
}
