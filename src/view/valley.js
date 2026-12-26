import { Mesh, TAU, PI, sin, cos, mix, rng, abs, min, max, unit, sub, mul, plus, hypot } from './mesh.js'
import { river } from '../core/basin.js'
import { pos } from './planet.js'
// Narrow, terrain-following ribbons keep paths smooth at street level.
export function outskirts() {
  const m = new Mesh(),
    r = rng(475)
  function path(a, b, w, bend) {
    let dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = hypot(dx, dz),
      q = Math.ceil(l * 4),
      prev
    for (let i = 0; i <= q; i++) {
      const u = i / q,
        d = bend * sin(PI * u) + sin(u * 9) * 0.07,
        h = w * (0.95 + 0.09 * sin(u * 14) + 0.09 * r())
      const point = (k) => pos(a[0] + u * dx - ((d + k) * dz) / l, a[1] + u * dz + ((d + k) * dx) / l, 0.05)
      const row = [point(-h - 0.09), point(-h), point(h), point(h + 0.09)]
      if (prev)
        for (let j = 0; j < 3; j++)
          m.quad(prev[j], row[j], row[j + 1], prev[j + 1], j === 1 ? 0xd5af67 : 0xc1b45b, 0, [0, 1, 0])
      if (i % 5 === 2) {
        let v = (r() - 0.5) * w * 1.7
        m.local(point(v)).ball(0, 0.008, 0, 0.055 + r() * 0.07, 0.014, 0.043, 0xb58a50, 4)
      }
      prev = row
    }
  }
  path([-5.8, 0], [16.5, 0], 0.62, 0.2)
  path([2, -10], [3, 14], 0.45, -0.3)
  path([-4, 7.6], [12, 6.7], 0.38, 0.33)
  path([-5, -3.5], [11, -3.4], 0.38, 0.38)
  path([-3.5, 0], [-3.3, 7.6], 0.32, 1)
  path([3.3, 4.6], [7, 1], 0.26, 0.22)
  function fence(x, z, n, dx, dz) {
    let last
    for (let i = 0; i <= n; i++) {
      let at = pos(x + dx * i, z + dz * i)
      m.local(at).rect(0, 0.32, 0, 0.115, 0.78, 0.13, 0x8c5534)
      if (last) {
        m.f = (...a) => a
        for (const h of [0.2, 0.53]) m.rod(plus(at, [0, h, 0]), plus(last, [0, h, 0]), 0.052, 0xbd8143, 4)
      }
      last = at
    }
  }
  fence(-2.8, -1.4, 3, 0, -1)
  fence(4, -1.22, 4, 0.93, 0)
  fence(9, 3.17, 4, 0.9, 0)
  fence(-2, 8.8, 5, 0.93, 0)
  fence(13, -6, 4, 0, 1)
  fence(-6.5, -8, 3, 1, 0)
  for (const [x, z] of [
    [4.4, 2.5],
    [-1.8, 4],
    [9, -2.3],
    [6.5, 10.5],
    [-3, -8.5],
    [11.9, -8],
  ]) {
    for (let i = 0; i < 64; i++) {
      let a = x + (i % 8) * 0.205,
        b = z + Math.floor(i / 8) * 0.18
      m.local(pos(a, b, -0.05), r() * 4)
      let h = 0.36 + r() * 0.28
      m.cone(0, 0, 0, 0.061, h, 0xa7a238, 3, 0.024, 5)
      m.ball(0, h, 0, 0.083, 0.15, 0.075, i % 3 ? 0xfac239 : 0xffed7c, 4, 5)
    }
  }
  for (const [x, z] of [
    [-2, -2.6],
    [-1, 5.7],
    [5, -4.4],
    [7.5, 4.6],
    [13.5, 6],
    [3, -10],
    [-2, 11],
    [9.8, 1.5],
    [13, 12.8],
    [-5.7, 2.5],
  ]) {
    const h = 1.6 + r() * 0.85,
      c = r() < 0.55 ? 0xec873e : 0xe58580
    m.local(pos(x, z, -0.12), r() * 4)
    m.cone(0, 0, 0, 0.15, h, 0x673821, 6, 0.087)
    for (let j = 0; j < 5; j++) {
      const u = sin(j * 4) * 0.66,
        v = cos(j * 4) * 0.61
      m.rod([0, h * 0.51, 0], [u, h, v], 0.061, 0x714425)
      m.ball(u, h + r() * 0.43, v, 0.73, 0.72, 0.69, mix(c, 0xffdd83, r() * 0.5), 7, 5)
    }
    for (let j = 0; j < 6; j++) m.ball((r() - 0.5) * 1.85, 0.18, r() * 0.62, 0.28, 0.32, 0.29, 0x6a9638, 5)
  }
  for (let i = 0; i < 280; i++) {
    const z = r() * 28 - 13,
      x = river(z) + (i % 2 ? 1 : -1) * (2.75 + r() * 0.71)
    if (abs(z) < 1) continue
    m.local(pos(x, z, -0.086), r() * TAU)
    const h = 0.33 + r() * 0.56
    m.cone(0, 0, 0, 0.065, h, i % 2 ? 0x809834 : 0xa9ae32, 4, 0, 5)
    if (i % 5 === 0) m.ball(0, h, 0, 0.047, 0.13, 0.05, 0x934c2e, 4, 5)
  }
  // Watermill on the far bank
  const x = river(3) - 3.6
  m.local(pos(x, 3, -0.33))
  m.rect(0, 1.27, 0, 2.8, 2.55, 2.65, 0xffdb99)
  m.cone(0, 2.4, 0, 2.7, 1.88, 0x2b7878, 8)
  for (let i of [-1, 1]) {
    m.rect(1.4, 1.69, i * 0.86, 0.09, 0.92, 0.48, 0x314957)
    m.rect(1.46, 1.69, i * 0.86, 0.06, 0.73, 0.31, 0xf5c56a, 7)
  }
  return m
}
export function animated(t, s) {
  const m = new Mesh()
  m.local(pos(river(3) - 2, 3, 0.9))
  for (let i = 0; i < 12; i++) {
    const a = t * 0.62 + (i * TAU) / 12,
      b = a + TAU / 12
    const pt = (x, v) => [x, 1.26 * sin(v), 1.26 * cos(v)]
    for (const x of [0, 0.57]) m.rod(pt(x, a), pt(x, b), 0.085, 0x75402b)
    m.rod(pt(0.25, a), [0.25, 0, 0], 0.066, 0x964b2a)
    m.rod(pt(0, a), pt(0.57, a), 0.14, 0xc78243)
  }
  for (let i = 0; i < 6; i++) {
    const a = (t * 0.36 + i / 6) % 1,
      r = 0.08 + a * 0.21
    m.local(pos(0.77, -2.48, 3.26))
    m.ball(a * a * 1.23, a * 2.05, 0.13 * sin(i + t), r, r, r, 0xede0c8, 5, 3)
  }
  for (let j = 0; j < 6; j++) {
    const x = sin(t * 0.24 + j * 0.41) * 11,
      z = cos(t * 0.24 + j * 0.41) * 7
    m.local(pos(x, z, 5.5 + 0.52 * cos(t + j)), t * 0.24 + j * 0.41)
    for (const a of [-1, 1])
      m.tri(m.f(0, 0, -0.12), m.f(a * 0.46, 0.24 * sin(t * 6 + j), 0), m.f(0, 0, 0.16), 0xfff2db, 0, m.up)
  }
  return m
}
