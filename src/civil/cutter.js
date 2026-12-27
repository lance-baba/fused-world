// Two routes, always derived from the simulation tick. No extra path state,
// no teleport from the river to the basin when the western ferry opens.
import { cos, sin } from '../view/mesh.js'
import { R, at, land, river } from './land.js'
import { local, iron, slate, ivory, brass, teal } from './carpentry.js'
import { logistics } from './sim.js'

const vermilion = 0xd64a27,
  oak = 0x986339
const { atan2, hypot, max } = Math
function course(t, west) {
  if (west) return [-286 + cos(t * 0.103) * 34, 48 + sin(t * 0.103) * 24]
  // Extra time at both bends keeps the bow in the flooded channel.
  const phase = t * 0.105 + 1.59
  const z = -26 + 49 * sin(phase)
  return [river(z) + 11.4 * cos(phase), z]
}
export function passage(g, west = false, t = g.tick / 20) {
  const [x, z] = course(t, west),
    [a, b] = course(t - 0.05, west),
    [c, d] = course(t + 0.05, west)
  const speed = hypot(c - a, d - b) * 10
  const yaw = atan2(c - a, d - b)
  const water = west ? g.lake : g.level
  const heave = sin(t * 2.46 + x * 0.33) * 0.067 + g.rain * 0.081 * sin(t * 4.1)
  const roll = 0.031 * sin(t * 2.19) + 0.041 * g.rain * sin(t * 3.71)
  return { x, z, yaw, speed, water, heave, roll }
}

// Hull planking, scuppers, bridgedeck and a split windscreen. The bow
// rises independently of the waterline, which also keeps the keel wetted.
const plan = [
  [-1.89, -5.6],
  [-2.19, -4.9],
  [-2.26, 1.5],
  [-1.56, 4.62],
  [0, 6.42],
  [1.56, 4.62],
  [2.26, 1.5],
  [2.19, -4.9],
  [1.89, -5.6],
].reverse()
// Stamp local coordinates for cabin glass and the hull's broken reflection.
function panel(m, a, b, c, d, kind) {
  let k = m.v.length + 6
  m.quad(a, b, c, d, 0, kind)
  for (const i of [0, 1, 2, 0, 2, 3]) {
    m.v[k] = i === 1 || i === 2 ? 1 : 0
    m.v[k + 1] = i >= 2 ? 1 : 0
    k += 10
  }
}
function hull(m, q, t, near, west) {
  const { x, z, yaw, water, heave, roll } = q
  local(m, x, water + heave, z, yaw)
  const place = m.f
  m.f = (u, v, w) => place(u - v * roll, v + roll * u + w * 0.021 * sin(t * 2.44), w)
  const skin = west ? teal : vermilion
  const section = (h, s) => plan.map(([u, w]) => m.f(u * s, h + 0.47 * max(0, (w - 2.1) / 4.3), w * s))
  const chine = section(0.83, 1),
    rim = section(1.27, 0.99)
  m.join(section(-0.9, 0.82), chine, iron, 26)
  m.join(chine, section(1.01, 1.026), ivory, 26)
  m.join(section(1.01, 1.026), rim, skin)
  for (let i = 1; i < rim.length - 1; i++) m.tri(rim[0], rim[i], rim[i + 1], oak, 9, [0, 1, 0])
  const deck = west ? 1.4 : 0.48
  // Chamfered wheelhouse, raked glass, folded roof and brass sill.
  const corners = [
    [-1.48, -1.78],
    [-1.71, -1.4],
    [-1.71, 1.12],
    [-1.12, 1.74],
    [1.12, 1.74],
    [1.71, 1.12],
    [1.71, -1.4],
    [1.48, -1.78],
  ].reverse()
  const shell = (h, s, skew = 0.0) => corners.map(([u, w]) => m.f(u * s, h, deck + w * s + skew))
  const sill = shell(2.38, 0.981),
    brow = shell(3.51, 0.91, -0.12)
  m.join(shell(1.24, 1.02), sill, west ? ivory : skin)
  m.join(sill, shell(2.47, 0.984), brass)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    panel(m, sill[i], sill[j], brow[j], brow[i], 21.875)
  }
  const lip = shell(3.55, 1.067, -0.09),
    cap = shell(3.89, 0.85, -0.08)
  m.join(brow, lip, iron)
  m.join(lip, shell(3.67, 1.061, -0.09), ivory)
  m.join(shell(3.67, 1.061, -0.09), cap, skin)
  for (let i = 1; i < 7; i++) m.tri(cap[0], cap[i], cap[i + 1], skin, 0, [0, 1, 0])
  m.rect(0, 3.94, deck, 1.08, 0.16, 1.75, ivory)
  for (const side of [-1, 1]) {
    m.rect(1.67 * side, 3.79, deck + 0.56, 0.27, 0.25, 0.42, side > 0 ? 0x74ffb5 : 0xff432b, 17)
    m.rect(1.22 * side, 1.71, 4.5, 0.48, 0.31, 0.23, 0xffecb8, 17)
    if (near) {
      m.rod([side * 1.72, 2.41, deck - 0.07], [side * 1.56, 3.54, deck - 0.16], 0.064, ivory, 5)
      m.rod([side * 0.42, 2.41, deck + 1.7], [side * 0.4, 3.53, deck + 1.47], 0.077, iron, 4)
      for (const h of [1.49, 1.92]) m.rect(1.73 * side, h, deck - 0.36, 0.025, 0.069, 2.18, brass)
      m.rect(0.87 * side, 1.71, deck - 1.79, 0.99, 0.28, 0.09, 0xff9849, 17)
      m.rect(side * 1.21, 2.24, -4.51, 0.12, 0.52, 0.12, iron)
      m.rect(side * 1.21, 2.53, -4.51, 0.32, 0.18, 0.32, 0xffcb72, 17)
    }
  }
  m.cone(0, 3.92, deck, 0.16, 1.6, ivory, 5, 0.092)
  m.rect(0, 5.19, deck, 1.68, 0.11, 0.14, iron)
  const danger = !west && q.water >= 6
  m.cone(0, 5.52, deck, 0.252, 0.44, danger ? 0xff6527 : 0x77f5ff, 6, 0.22, 17)
  m.rect(0, 6.01, deck, 0.19, 0.18, 0.18, ivory)
  if (west) {
    for (const s of [-1, 1]) {
      m.rect(s * 0.88, 1.91, -2.96, 1.6, 1.32, 3.92, oak)
      for (const j of [-4, -2]) m.rect(s * 0.88, 1.91, j, 1.68, 1.39, 0.21, brass)
    }
  } else {
    m.rect(0, 1.62, -3.61, 2.9, 0.68, 2.73, slate)
    m.rect(0, 2.012, -3.61, 2.98, 0.16, 2.8, ivory)
    for (const s of [-1, 1]) m.rect(s * 0.53, 2.11, -3.61, 0.67, 0.071, 1.77, vermilion)
  }
  if (!near) return
  for (const side of [-1, 1]) {
    for (const j of [-4.94, -3.49, -1.7, 0.3, 1.3]) {
      m.rod([side * 2.09, 1.26, j], [side * 2.09, 2.01, j], 0.037, ivory, 4)
    }
    m.rod([side * 2.09, 2.01, -4.94], [side * 2.09, 2.01, 1.3], 0.049, ivory, 5)
    m.rod([side * 2.09, 2.01, 1.3], [side * 1.54, 2.27, 4.48], 0.049, ivory, 5)
    m.rod([side * 1.54, 2.27, 4.48], [0, 2.57, 6.1], 0.049, ivory, 5)
    m.rod([side * 1.54, 1.49, 4.48], [side * 1.54, 2.27, 4.48], 0.048, ivory, 5)
    m.rod([side * 1.34, 3.81, deck - 0.58], [side * 1.43, 5.41, deck - 0.58], 0.042, slate, 4)
    for (const j of [-4.25, -2.13, 0.7]) {
      m.rod([side * 2.25, 1.24, j], [side * 2.24, 0.54, j], 0.16, 0x24323a, 6)
    }
    // Four ivory bands in a life ring on each quarter.
    const arc = (i) => [
      side * 2.17,
      1.64 + 0.475 * sin((i * Math.PI) / 8),
      -2.77 + 0.475 * cos((i * Math.PI) / 8),
    ]
    for (let i = 0; i < 16; i++) m.rod(arc(i), arc(i + 1), 0.121, i % 4 ? vermilion : ivory, 4)
  }
  const phase = t * 1.26
  m.rod(
    [-0.7 * cos(phase), 4.62, deck - 0.7 * sin(phase)],
    [0.7 * cos(phase), 4.62, deck + 0.7 * sin(phase)],
    0.12,
    ivory,
    5,
  )
  m.rod([0, 1.56, 5.21], [0, 2.39, 5.21], 0.091, brass, 4)
  m.rect(0, 2.44, 5.21, 0.72, 0.35, 0.34, iron)
  m.rect(0, 2.44, 5.41, 0.53, 0.22, 0.08, 0xffe9a8, 17)
}
// Wakes follow previous positions instead of spinning in place at a turn.
// Altitude is the current surface so even a fast rise cannot submerge them.
function foam(m, g, q, t, west) {
  local(m, q.x, q.water + 0.039, q.z, q.yaw)
  panel(m, m.f(-8, 0, -10), m.f(8, 0, -10), m.f(8, 0, 10), m.f(-8, 0, 10), 21.75)
  for (const side of [-1, 1]) {
    let a, b
    for (let j = 0; j <= 17; j++) {
      const v = j / 17
      const p = passage(g, west, t - v * 4.22)
      const width = (1 - v * v) * (0.155 + 0.54 * q.speed * 0.18 + 1.26 * v)
      const f = (u) => {
        const off = side * (2.47 + 3.62 * v + u * width + 0.29 * sin(j * 2.3 - t * 4))
        return at(
          p.x + cos(p.yaw) * off - sin(p.yaw) * 2.21,
          q.water + 0.069 + 0.021 * sin(j * 2.4 + t),
          p.z - sin(p.yaw) * off - cos(p.yaw) * 2.21,
        )
      }
      const c = f(-1),
        d = f(1)
      if (j) {
        const begin = m.v.length
        panel(m, a, b, d, c, 21.625)
        for (let k = begin + 6; k < m.v.length; k += 10) {
          m.v[k + 2] = m.v[k]
          m.v[k] = 1 - v + (1 - m.v[k + 1]) / 17
        }
      }
      a = c
      b = d
    }
  }
}
export function boats(m, g, t, eye, visible) {
  if (!g.mine) return
  for (const west of [false, true]) {
    if (west && !logistics(g).ferry) continue
    const q = passage(g, west, t)
    const { x, z, water } = q
    const dist = hypot(x - eye[0], water + R - eye[1], -z - eye[2])
    if (dist > 680 || !visible([x - 34, R + water - 1, -z - 34, x + 34, R + water + 7, -z + 34])) continue
    if (west && land(x, z, g.dig) > water - 0.7) continue
    hull(m, q, t, dist < 86, west)
    if (dist < 364) foam(m, g, q, t, west)
  }
}
