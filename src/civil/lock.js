// The lake and river can sit several metres apart. Keep their join underneath
// the headworks, even at the largest excavation and with the gates shut.
import { waterway, at, up } from './land.js'
import { local, slate, iron, ivory, brass, teal } from './carpentry.js'

export const divideX = -154
const centre = waterway(divideX)
const road = 13.5
const stone = 0xa59e90
const west = -226,
  east = -37
const towers = [
  { z: -15, top: 22.5, r: 4.6 },
  { z: 15, top: 18.7, r: 4 },
]

export function lockFloor(x, z, y) {
  if (x < west || x > east) return y
  const u = Math.abs(x - divideX),
    w = z - centre
  if (u <= 4.2 && Math.abs(w) <= 25) y = Math.max(y, road)
  if (u < 5) {
    for (const tower of towers) {
      if (u ** 2 + (w - tower.z) ** 2 <= tower.r ** 2) y = Math.max(y, tower.top)
    }
  }
  if (Math.abs(Math.abs(z - waterway(x)) - 13.3) < 1.1) y = Math.max(y, 6.26)
  return y
}

// One shared section at each bend replaces overlapping box ends. There is
// no separate render pass for the parapets or the rotating intake blades.
export function headworks(m, shadow = false) {
  for (const side of [-1, 1]) {
    const sideAt = (x, y, w) => at(x, y, waterway(x) + side * w)
    for (let x = west; x < east; x += 9) {
      const next = x + 9
      for (const offset of [12.2, 14.4]) {
        m.quad(
          sideAt(x, -4, offset),
          sideAt(x, 6.26, offset),
          sideAt(next, 6.26, offset),
          sideAt(next, -4, offset),
          stone,
          26,
          [0, 0, offset < 13 ? side : -side],
        )
      }
      m.quad(
        sideAt(x, 6.26, 12.2),
        sideAt(x, 6.26, 14.4),
        sideAt(next, 6.26, 14.4),
        sideAt(next, 6.26, 12.2),
        brass,
        0,
        up,
      )
      if (shadow || x === divideX || (x - west) % 27) continue
      local(m, x, 6.26, waterway(x) + side * 13.3)
      m.rect(0, 0.45, 0, 1.1, 0.9, 1.18, iron)
      m.rect(0, 1.09, 0, 0.92, 0.41, 0.91, ivory, 21.125)
    }
  }
  local(m, divideX, 0, centre)
  m.rect(0, 3.7, 0, 7, 17.4, 50, stone, 26)
  m.rect(0, road - 0.55, 0, 8.4, 1.1, 50, slate, 26)
  for (const { z, top, r } of towers) {
    m.cone(0, -4, z, r + 1.5, 18, stone, 8, r, 26)
    if (shadow) {
      m.cone(0, 14, z, r, top - 14, slate, 8, r)
      continue
    }
    m.cone(0, 14, z, r * 0.93, top - 15.6, teal, 10, r * 0.74, 26)
    m.cone(0, top - 3.75, z, r, 0.52, iron, 10, r)
    m.cone(0, top - 3.23, z, r * 0.9, 1.86, 0xffac4d, 10, r * 0.88, 21.0625)
    m.cone(0, top - 1.37, z, r + 0.58, 0.6, slate, 10, r + 0.44)
    m.cone(0, top - 0.77, z, r + 0.44, 0.77, brass, 10, r * 0.61)
    for (let j = 0; j < 10; j++) {
      const angle = (j * Math.PI) / 5
      m.rect(Math.cos(angle) * r * 0.89, top - 2.31, z + Math.sin(angle) * r * 0.89, 0.36, 2, 0.36, iron)
    }
  }
  if (shadow) return
  m.rod([0, 22.5, -15], [0, 28, -15], 0.18, iron, 4)
  m.cone(0, 28, -15, 0.44, 0.94, ivory, 6, 0.35, 21.125)
  for (const side of [-1, 1]) {
    m.rect(side * 3.93, 13.96, 0, 0.24, 0.91, 48, iron, 26)
    m.rect(side * 3.93, 14.48, 0, 0.3, 0.14, 48, brass)
    m.rect(side * 3.2, 13.52, 0, 0.15, 0.03, 48, ivory)
    m.rect(side * 3.59, 11.97, 0, 0.32, 0.32, 47.6, ivory, 21.1875)
    for (const z of [-9.9, 0, 9.9]) {
      m.rect(side * 3.82, 4, z, 1.76, 16.75, 1.14, slate, 26)
      m.rect(side * 4.77, 7.1, z, 0.17, 8.62, 0.42, brass)
    }
    for (const z of [-5, 5]) {
      m.rect(side * 3.62, 5.2, z, 0.3, 10.34, 8.68, iron, 26)
      const point = (y, w) => m.f(side * 3.81, y, z + w)
      m.quad(point(1, -4), point(1, 4), point(9, 4), point(9, -4), ivory, 21.375, [side, 0, 0])
    }
  }
}
