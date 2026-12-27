// World-space launch cradle. All parts share the live mesh with the freight
// drones. From the valley floor only the silhouette and beacons are needed.
import { pad, R, smooth } from './land.js'
import { local, ivory, iron, brass, slate, teal } from './carpentry.js'
import { liftTicks } from './voyage.js'
const { PI, sin, cos, min, max, hypot } = Math
const ice = 0x79eeff,
  gold = 0xffab39,
  porcelain = 0xe9e1cf,
  glass = 0x214365
const tilt = (t) => smooth((t - 32) / 196)
export function height(a) {
  return 574 * tilt(a.lift) ** 2 + max(0, a.lift - 25) * 0.125
}
export function pursuit(g, steady) {
  const a = g.voyage
  const r = a.lift / liftTicks
  return {
    ...g,
    drone: true,
    d: {
      ...g.d,
      x: pad.x,
      z: pad.z,
      yaw: steady ? 0.64 : 0.64 + smooth(r) * 1.36,
      pitch: steady ? 0.7 : 0.22 + 0.9 * smooth(r),
      range: steady ? 105 : 75 + 56 * smooth(r),
    },
  }
}
export const padAim = (g) =>
  g.voyage && g.drone && hypot(g.d.x - pad.x, g.d.z - pad.z) < 3 ? pad.y + 12 + height(g.voyage) : undefined
export function drawArk(m, g, eye, visible) {
  const a = g.voyage
  if (!a) return
  const { x, y, z } = pad
  const dy = height(a)
  const near = hypot(eye[0] - x, eye[1] - R - y - dy, eye[2] + z) < 215
  const under = g.job?.type === 'ship' ? g.job : null
  const pct = under ? under.done / under.cost : 0
  const build = a.hull ? 1 : pct
  const fitting = a.engine || under?.size || 0
  const open = a.engine ? 1 : under?.size ? pct : 0
  const lit = a.end === 'launch' || a.end === 'orbit'
  const angle = g.tick * 0.025
  if (visible([x - 21, y + R - 8, -z - 21, x + 21, y + R + 25, -z + 21])) {
    local(m, x, y, z)
    const n = near ? 16 : 8
    m.cone(0, -7, 0, 20, 6.6, slate, n, 15, 26)
    m.cone(0, -0.4, 0, 15, 0.4, porcelain, n, 15)
    m.cone(0, 0, 0, 13, 0.18, iron, n, 13)
    m.cone(0, 0.18, 0, 9.4, 0.07, brass, n, 9.4)
    m.cone(0, 0.25, 0, 8.7, 0.07, slate, n, 8.7)
    for (let i = 0; i < 4; i++) {
      local(m, x, y, z, PI * 0.5 * i + 0.27)
      m.rect(0, 1, 10, 2.4, 3, 2.8, iron, 26)
      m.rect(0, 2.5, 10, 2.4, 0.35, 2.8, lit ? gold : ice, 17)
      const yaw = smooth(a.lift / 40)
      const h = 14 - 10 * yaw
      m.rod([0, 1.5, 10], [0, h, 7 + 5 * yaw], 0.66, brass, 4)
      m.rect(0, h, 7 + 5 * yaw, 1.4, 1.1, 4.1, ivory)
      if (near) {
        m.rod([0, 1.5, 11], [0, h, 8 + 5 * yaw], 0.27, slate, 4)
        m.rect(0, h + 0.65, 7.85 + 5 * yaw, 1, 0.24, 1.95, lit ? gold : ice, 17)
        m.rect(0, 0, 13.75, 2, 0.2, 1.3, ivory)
      }
    }
    if (near)
      for (let i = 0; i < 32; i++) {
        local(m, x, y, z, (PI / 16) * i)
        m.rect(0, 0.25, 11.72, 1.58, 0.16, 0.32, i < a.fuel * 0.32 ? ice : 0x404d54, i < a.fuel * 0.32 ? 17 : 0)
      }
  }
  if (near && a.payload && g.tick - a.arrival < 95) {
    const t = Math.min(1, (g.tick - a.arrival) / 60)
    const hue = a.payload === 1 ? ice : gold
    local(m, x, y + 1 + 65 * (1 - t) ** 2, z, 0.62)
    m.cone(11, 0, 1, 1.45, 2.8, slate, 8, 1.32)
    m.cone(11, 2.8, 1, 1.32, 1.3, ivory, 8, 0.24)
    m.cone(11, 1.5, 1, 1.49, 0.63, hue, 8, 1.45, 17)
    if (t < 1) m.cone(11, -2.6, 1, 0.12, 2.6, hue, 7, 1.18, 17)
  }
  if (!visible([x - 17, y + R + dy - 28, -z - 17, x + 17, y + R + dy + 36, -z + 17])) return
  local(m, x, y + dy, z)
  const n = near ? 12 : 7
  const drum = (b, r, top, d, c, k = 0) => m.cone(0, b, 0, r, d, c, n, top, k)
  const ring = (b, r, c, k = 0) => drum(b, r, r, 0.4, c, k)
  if (build > 0) {
    drum(0.54, 3.8, 2.45, 3.6, iron)
    ring(0.8, 3.91, brass)
    drum(3.5, 2.66, 4.47, 3.1, brass)
    if (near)
      for (let i = 0; i < 6; i++) {
        local(m, x, y + dy, z, (PI * i) / 3)
        m.rod([0, 2.6, 2.98], [0, 6.8, 4.3], 0.27, ivory, 4)
      }
    local(m, x, y + dy, z)
    if (build > 0.22) {
      drum(6.55, 4.48, 4, 8, porcelain, 26)
      ring(6.6, 4.61, iron)
      ring(7.2, 4.56, ice, 17)
      drum(14.55, 4, 3.42, 4, teal)
    }
    if (build > 0.55) {
      ring(17.91, 3.67, brass)
      drum(18.5, 3.44, 2.96, 4.7, ivory)
      drum(23.18, 2.97, 2.53, 2, glass)
      drum(25.18, 2.57, 1.2, 3.1, ivory)
      drum(28.25, 1.23, 0.07, 2.43, brass)
      if (near)
        for (let i = 0; i < 10; i++) {
          local(m, x, y + dy, z, (i * PI) / 5)
          m.rect(0, 16.4, 3.86, 1, 0.7, 0.3, 0xffcf71, 17)
          m.rod([0, 23.1, 2.97], [0, 25.2, 2.58], 0.106, ivory, 3)
        }
    }
    for (let i = 0; i < 3 && build > 0.78; i++) {
      local(m, x, y + dy, z, (i * PI * 2) / 3 + 0.44)
      m.cone(0, 1.2, 5, 1.39, 9, slate, 6, 1.47)
      m.cone(0, 10.2, 5, 1.48, 3.7, brass, 6, 0.19)
      m.cone(0, 2.1, 5, 1.52, 0.62, ice, 6, 1.52, 17)
      if (near) m.rect(0, 6.5, 6.35, 0.58, 5.1, 0.35, ivory)
    }
  }
  if (open > 0 && fitting === 2)
    for (let i = 0; i < 2; i++) {
      local(m, x, y + dy, z, i * PI + 0.47)
      const r = 10 * open
      m.rect(3 + r * 0.5, 13, 0, r + 1, 0.6, 0.84, brass)
      m.rect(4 + r * 0.5, 14, 0, r, 6.56, 0.55, glass, 26)
      for (const side of [-1, 1]) m.rect(4 + r * 0.5, 14 + side * 3.29, 0, r, 0.29, 0.76, brass)
      if (near) for (let j = 0; j < 5; j++) m.rect(4 + (j * r) / 5, 14, 0, 0.09, 6.54, 0.62, ice, 17)
    }
  if (open > 0 && fitting === 1) {
    const count = near ? 18 : 10
    for (let i = 0; i < count * open; i++) {
      local(m, x, y + dy, z, (i * PI * 2) / count + angle * 0.26)
      m.rect(0, 11, 5.57, 35.5 / count, 1.6, 1, brass)
      m.rect(0, 11, 6.09, 26 / count, 0.93, 0.18, ice, 17)
      if (near && !(i % 3)) m.rod([0, 8.8, 4.17], [0, 11, 5.9], 0.3, slate, 4)
    }
  }
  if (!a.hull && !under && near) {
    local(m, x, y, z, angle)
    m.cone(0, 2, 0, 2.6, 4, teal, 6, 2.6)
    m.cone(0, 6, 0, 2.71, 0.45, ice, 6, 2.7, 17)
    for (let i = 0; i < 3; i++) {
      local(m, x, y, z, angle + (i * PI * 2) / 3)
      m.rod([0, 7, 1.8], [0, 13, 0.4], 0.17, ice, 4, 17)
    }
  }
  if (lit) {
    local(m, x, y + dy, z)
    const len = min(24, dy + 1) * smooth(a.lift / 30)
    if (len > 0.1) {
      drum(1 - len, 0.07, 3.56, len, ice, 17)
      for (let j = 0; j < 11; j++) {
        local(m, x, y + dy, z, (j * PI * 2) / 11 + angle)
        m.rod(
          [0, 1, 3.5],
          [0, 1 - len * (0.54 + 0.38 * sin(j * 6.63 + angle * 7)), 1],
          0.36,
          j % 2 ? ivory : ice,
          4,
          17,
        )
      }
    }
    if (a.lift < 98)
      for (let j = 0; j < 16; j++) {
        const t = ((a.lift + 17 * j) % 37) / 37
        local(m, x, y, z, j * 2.4)
        m.ball(0, 2 + 5 * t * t, 2 + t * 15, 1 + t * 1.3, 2.7 * (1 - t), 1.3, 0xcddece, 4)
      }
  }
}
