// Civic landmarks share the material palette of the first landing.
// Split the construction at real storey boundaries so a project is readable
// while waiting for parts, during construction and after commissioning.
import { local, ivory, slate, brass, iron } from './carpentry.js'
import { isWork } from './industry.js'
const { PI, sin, cos } = Math
const steel = 0x546779,
  glass = 0x175067,
  fern = 0x629d51,
  glow = 0x74efe9
export function factoryHeight(c, k) {
  const t = c.industry.tier
  return {
    smelt: 21,
    logic: 17,
    pantry: 14,
    depot: 21,
    canopy: 16 + 16 * t,
    breakwater: 18 + 13 * t,
    orbital: 22 + 26 * t,
  }[k]
}
export function factory(m, c, n, h, detail, base, angle, trim, lit, cap) {
  const { x, z, kind: k } = n,
    f = c.industry
  const origin = (a = 0) => local(m, x, base, z, angle + a)
  const drum = (y, r, depth, color, s = 8, r2 = r) => {
    m.cone(0, y, 0, r, depth, color, s, r2, 26)
    cap(y + depth, r2, color, s)
  }
  const belt = (y, r, col = lit) => m.cone(0, y, 0, r, 0.46, col, 8, r, 17)
  if (k === 'smelt') {
    m.rect(0, 3, 0, 14, 6, 10, iron, 26)
    m.rect(0, 6, 0, 15, 0.62, 11, trim)
    for (const s of [-1, 1]) {
      local(m, x + 4.1 * s * cos(angle), base, z - 4.1 * s * sin(angle), angle)
      const top = s > 0 ? 20 : 16
      drum(6, 3.7, top - 8, steel, 7, 2.36)
      drum(top - 2, 2.77, 1.4, brass, 7)
      drum(top - 0.6, 1.98, 0.62, n.on ? 0xf68a28 : iron, 7)
      if (detail) {
        for (let j = 0; j < 4; j++)
          m.cone(0, 6.5 + j * 2.2, 0, 3.98 - j * 0.34, 0.46, ivory, 7, 3.95 - j * 0.34)
        for (let j = 0; j < 3; j++)
          m.rect((j - 1) * 2, 2.85, -5.13, 0.78, 3.11, 0.39, n.on ? 0xffb347 : slate, 17)
      }
    }
    origin()
    if (detail) for (const s of [-1, 1]) m.rod([7 * s, 2, 4], [4 * s, 14, 2], 0.7, brass, 6)
  } else if (k === 'logic') {
    drum(0.1, 9.5, 5, trim, 8, 8.2)
    for (let j = 0; j < 3; j++) {
      drum(5 + 3.7 * j, 7.25 - j, 3.5, glass)
      drum(8.24 + 3.7 * j, 8.46 - j, 0.55, ivory)
      belt(7.32 + 3.7 * j, 7.35 - j)
    }
    if (detail)
      for (let i = 0; i < 8; i++) {
        origin((PI * i) / 4)
        m.rod([0, 1, 9.6], [0, 14.7, 5.85], 0.41, steel, 5)
        m.rect(1.36, 3, 8.8, 1.72, 3, 0.49, lit, 17)
      }
  } else if (k === 'pantry') {
    drum(0.2, 9.47, 6, ivory, 10, 8.45)
    drum(6.2, 9.58, 5.94, 0xad5131, 10, 3.05)
    drum(12, 3.06, 1.75, trim)
    belt(12.45, 3.22)
    if (detail)
      for (let i = 0; i < 10; i++) {
        origin((PI * i) / 5)
        m.rect(0, 3, 8.53, 2.94, 3.87, 0.73, i % 2 ? glass : 0xd28c48, 26)
        m.rect(0, 4.64, 8.99, 3.76, 0.59, 1.88, i % 2 ? fern : ivory)
        m.rod([0, 6.2, 9.69], [0, 12, 3.08], 0.14, brass, 4)
      }
  } else if (k === 'depot') {
    m.rect(0, 2.6, 0, 13, 5.3, 12, slate)
    for (const s of [-1, 1]) {
      m.rect(s * 6, 11, 0, 2.2, 18, 2.44, trim)
      m.rod([6 * s, 7, -4.45], [6 * s, 15, 0], 0.64, brass, 4)
      if (detail)
        for (let i = 0; i < 4; i++) {
          m.rect(s * 3.1, 1.22 + i * 2.22, -4.74, 5.7, 2.08, 3.23, [brass, ivory, trim][(i + s + 1) % 3], 26)
          m.rect(s * 3.1, 1 + i * 2.22, -6.42, 4.8, 0.22, 0.18, lit, 17)
        }
    }
    m.rect(0, 19.4, 0, 18.7, 1.74, 2.7, ivory)
    m.rect(0, 20.28, 0, 16, 0.32, 2.04, lit, 17)
    if (n.utility) {
      const flood = n.utility === 'dyke'
      for (const s of [-1, 1]) {
        m.rect(s * 6, 12, 1.44, 1.65, 15, 0.3, flood ? glow : 0xffb856, 17)
        if (flood) {
          m.cone(s * 4, 0, 6, 3, 8, glass, 7, 2)
          m.cone(s * 4, 8, 6, 2, 0.62, glow, 7, 0.5, 17)
        } else {
          m.rect(s * 4, 7, 5.5, 5, 12, 3, iron, 26)
          for (let i = 0; i < 4; i++) m.rect(s * 4, 4.4 + i * 2.5, 7.1, 4.4, 0.65, 0.39, brass, 17)
        }
      }
    }
  } else if (isWork(k)) {
    const tower = k === 'orbital',
      garden = k === 'canopy'
    drum(0, 10, 6, steel, 8, 9)
    drum(6, 9.4, 1.76, trim)
    belt(5.3, 9.47)
    drum(7.5, tower ? 4 : 6, h - 8, glass, 8, tower ? 2 : 4.2)
    for (let j = 0; j <= f.tier; j++) {
      const v = h - 4 - j * (tower ? 26 : garden ? 16 : 13),
        size = garden ? 11 - j * 0.75 : 8
      drum(v - 1, size * 0.73, 2, ivory, 8, size)
      drum(v + 1, size, 0.78, garden ? fern : trim, 8)
      belt(v + 0.26, size + 0.07)
      if (detail || j === 0)
        for (let i = 0; i < 4; i++) {
          origin(PI * (i * 0.5 + j * 0.25))
          if (garden) {
            m.cone(0, v + 1.5, 7, 0.46, 3.2, brass, 5, 0.35)
            m.ball(0, v + 5, 7, 2.8, 2.6, 2.8, i % 2 ? 0x86b253 : 0x39725b, 4)
          } else if (tower) {
            m.rect(0, v, 8, 3.2, 4.45, 3.2, trim)
            m.rod([0, v, 8], [0, v + 7, 10], 0.18, brass, 4)
          } else {
            m.rod([0, v - 6, 6], [0, v + 5, 9.6], 1.7, steel, 5)
            m.rod([0, v, 9], [0, v + 6, 10], 0.62, lit, 4, 17)
          }
        }
    }
    if (tower)
      for (let i = 0; i < 3; i++) {
        origin((i * PI * 2) / 3)
        m.rod([0, 0, 9], [0, h + 9, 4], 0.8, ivory, 5)
        m.rod([0, 0, 9.83], [0, h + 9, 4.8], 0.19, lit, 3, 17)
      }
    origin()
    if (f.building || f.tier < 3) {
      m.rect(8, h * 0.5, 0, 0.92, h + 12, 1.12, brass)
      m.rect(4, h + 5, 0, 16, 0.86, 1.16, brass)
      m.rod([-2, h + 5, 0], [-2, h - 2, 0], 0.115, iron, 4)
    } else {
      drum(h, 3.1, 5, ivory, 7, 0.41)
      m.ball(0, h + 6, 0, 1.08, 1.4, 1.08, glow, 5, 17)
    }
  }
}
export function machinery(m, n, f, h, t) {
  if (!n.on) return
  if (n.kind === 'depot') {
    const x = 4 * sin(t * 0.55),
      y = 13 + 1.8 * cos(t * 1.1)
    m.rod([x, 19, 0], [x, y, 0], 0.121, iron, 4)
    m.rect(x, y, 0, 2.78, 2.6, 3.14, f.train ? 0xd97521 : ivory)
    m.rect(x, y - 0.65, 0, 2.92, 0.42, 3.27, glow, 17)
  } else if (n.kind === 'logic' && n.rate) {
    m.ball(3 * cos(t * 0.85), 18, 3 * sin(t * 0.85), 0.89, 0.89, 0.89, glow, 4, 17)
  } else if (isWork(n.kind)) {
    if (f.building) m.cone(0, h - 6 + ((t * 3) % 12), 0, 11.6, 0.35, glow, 12, 11.6, 17)
    else if (f.tier === 3) {
      if (n.kind === 'orbital') m.rect(0, 7 + ((t * 8) % (h - 8)), 5.4, 3, 4, 2.56, ivory)
      for (let i = 0; i < 6; i++) {
        const a = t * 0.48 + (i * PI) / 3
        m.ball(12 * cos(a), h + 1.2 + 1.6 * sin(a * 2 + t), 12 * sin(a), 0.77, 0.77, 0.77, glow, 4, 17)
      }
    }
  }
}
