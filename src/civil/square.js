// Three unrelated silhouettes on the same footprint. A single profile
// describes the large forms at all viewing distances.
import { PI, TAU, sin, cos } from '../view/mesh.js'
import { towns, land, up } from './land.js'
import { iron, teal, amber, brass, slate, local, lantern } from './carpentry.js'

const white = 0xf0ddbd,
  red = 0xc04327,
  stone = 0xc9ac81,
  brassLight = 0xe7ad5b,
  slateBlue = 0x24455a
export function square(m, i, far = false) {
  const { x, z } = towns[i],
    y = land(x, z)
  const q = m.trim || m
  const place = (angle = 0) => {
    local(m, x, y, z, angle)
    if (q !== m) local(q, x, y, z, angle)
  }
  const frieze = (h, r, col, height = 0.23, material = 0, other = r) =>
    m.cone(0, h, 0, r, height, col, far ? 8 : 16, other, material)
  function gallery(h, r, n) {
    frieze(h - 0.29, r + 0.22, brass, 0.29, 0, r + 0.11)
    if (far) return
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n,
        b = (TAU * (j + 1)) / n
      const post = (t) => [r * cos(t), h + 1, r * sin(t)]
      const p = post(a)
      q.rod([p[0], h - 0.09, p[2]], p, 0.051, iron, 4)
      q.rod(p, post(b), 0.083, brassLight, 4)
    }
  }
  function facade(distance, h, w, H, col, k = 0) {
    m.rect(0, h, distance, w, H, 0.144, col, k)
  }
  place()
  frieze(-3.4, 4.18, slate, 3.88, 6, 4.03)
  frieze(0.45, 4.29, stone, 0.28, 6)
  if (i === 0) {
    // A masonry base, clock chamber, open belfry and stepped copper crown.
    m.rect(0, 3.61, 0, 6.52, 7.13, 6.52, stone, 6)
    m.rect(0, 6.81, 0, 7.71, 0.64, 7.71, slateBlue)
    m.rect(0, 7.18, 0, 7.47, 0.29, 7.47, brassLight)
    m.rect(0, 10.09, 0, 6.59, 5.67, 6.59, 0x5e3928, 9)
    m.rect(0, 12.93, 0, 7.58, 0.38, 7.58, brass)
    frieze(13, 5.72, teal, 1.68, 30, 3.05)
    frieze(14.59, 3.11, iron, 0.31)
    frieze(14.87, 1.31, amber, 2.49, 17)
    frieze(17.23, 3.62, brassLight, 0.25)
    frieze(17.48, 3.7, teal, 1.03, 30, 2.5)
    frieze(18.51, 2.5, 0x206166, 2.26, 30, 1.39)
    frieze(20.77, 1.39, teal, 1.12, 30, 0.66)
    frieze(21.74, 0.75, brass, 5.85, 0, 0.049)
    if (far) return
    for (let j = 0; j < 4; j++) {
      place(PI * j * 0.5)
      // Large dial with a metal bezel. Corners are decoded in the shader.
      const pos = (u, v) => m.f(u, 10.03 + v, 3.415)
      const size = 2.655,
        start = m.v.length
      m.quad(pos(-size, -size), pos(size, -size), pos(size, size), pos(-size, size), 0xf1cb76, 22.5)
      let n = start + 9
      for (const flag of [1, 2, 4, 1, 4, 3]) {
        m.v[n] += flag / 16
        n += 10
      }
      for (let k = 0; k < 20; k++) {
        const pt = (a) => [2.52 * cos(a * PI * 0.1), 10.03 + 2.52 * sin(a * PI * 0.1), 3.44]
        q.rod(pt(k), pt(k + 1), 0.112, brassLight, 4)
      }
      facade(3.35, 2.94, 3.44, 5.98, 0x394752)
      facade(3.45, 2.51, 2.76, 4.03, 0x75422a, 9)
      facade(3.55, 3.71, 2.16, 0.85, amber, 31)
      m.rect(0, 5.04, 3.74, 4.01, 0.27, 1.11, teal)
      for (const s of [-1, 1]) {
        m.rect(s * 2.91, 3.61, 3.36, 0.57, 6.12, 0.47, 0xae8151, 6)
        m.rect(s * 2.91, 9.91, 3.31, 0.27, 5.31, 0.26, brass, 0)
        q.rect(s * 2.29, 4.18, 3.43, 0.75, 3.73, 0.087, teal, 4)
        q.rect(s * 2.29, 2.56, 3.5, 0.74, 0.12, 0.12, brassLight)
        lantern(q, s * 1.67, 4.05, 3.91, 0.19, 0.67, 0xff9b35)
        q.rod([s * 1.67, 4.72, 3.91], [s * 1.67, 5.03, 3.91], 0.044, brass, 4)
        m.rect(s * 0.6, 1.82, 3.56, 0.98, 1.83, 0.12, 0x603429, 9)
      }
      m.cone(2.89, 13.16, 2.89, 0.48, 2.16, brass, 6)
    }
    place()
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8
      m.rod([2.43 * cos(a), 14.84, 2.43 * sin(a)], [2.43 * cos(a), 17.31, 2.43 * sin(a)], 0.165, slate, 5)
      q.rod(
        [3.65 * cos(a), 17.47, 3.65 * sin(a)],
        [2.51 * cos(a), 18.54, 2.51 * sin(a)],
        0.081,
        brassLight,
        4,
      )
      q.rod(
        [2.51 * cos(a), 18.54, 2.51 * sin(a)],
        [1.39 * cos(a), 20.78, 1.39 * sin(a)],
        0.073,
        brassLight,
        4,
      )
    }
    m.ball(0, 24.09, 0, 0.59, 0.67, 0.59, brassLight, 8)
  } else if (i === 1) {
    // Salt-stained masonry and broad daymarks carry above the harbour roofs.
    frieze(0.68, 4.02, 0x536577, 4.51, 6, 3.78)
    frieze(5.17, 4.41, brass, 0.46)
    for (let j = 0; j < 5; j++)
      frieze(5.58 + j * 3.62, 3.69 - j * 0.32, j % 2 ? red : white, 3.63, 22.125, 3.37 - j * 0.32)
    frieze(23.66, 2.13, slateBlue, 1.22, 26, 3.62)
    gallery(25.12, 3.59, 20)
    frieze(25.1, 2.41, slateBlue, 1.04)
    frieze(26.08, 2.16, 0xffc36b, 3.76, 22.4375)
    frieze(29.76, 2.69, iron, 0.33)
    frieze(30.09, 2.81, red, 1.81, 30, 0.71)
    frieze(31.9, 0.54, brass, 3.68, 0, 0.049)
    if (far) return
    gallery(5.88, 4.18, 16)
    for (let j = 0; j < 10; j++) {
      const a = (TAU * j) / 10
      m.rod([2.16 * sin(a), 26, 2.16 * cos(a)], [2.16 * sin(a), 29.96, 2.16 * cos(a)], 0.105, slate, 4)
    }
    for (let h of [26.41, 28.91]) frieze(h, 2.21, brassLight, 0.117)
    for (let j = 0; j < 4; j++) {
      place(PI * j * 0.5)
      facade(3.99, 2.31, 2.12, 3.73, iron)
      facade(4.081, 2.24, 1.72, 3.59, 0x923727, 9)
      facade(4.18, 3.1, 1.25, 1.1, 0xffce7a, 31)
      for (let k = 0; k < 4; k++) {
        const d = 3.57 - k * 0.31
        facade(d, 7.57 + k * 3.62, 0.89, 1.66, iron)
        facade(d + 0.075, 7.57 + k * 3.62, 0.57, 1.24, 0xffb046, 31)
        q.rect(0, 6.76 + k * 3.62, d + 0.14, 1.31, 0.156, 0.46, stone)
      }
    }
    place()
    // Port and starboard signal yards, with halyards and swallowtails.
    m.rod([-7.6, 18.84, 0], [7.6, 18.84, 0], 0.162, walnut, 6)
    for (const s of [-1, 1]) {
      m.rod([0, 23.6, 0], [s * 7.49, 18.84, 0], 0.047, ink, 4)
      m.rod([s * 7.38, 18.84, 0], [s * 3.37, 5.87, 0], 0.047, ink, 4)
      for (let k = 0; k < 4; k++) {
        const f = (u, v) => m.f(s * (6.94 - 0.69 * k + u - 0.32 * v), 17.94 - 2.22 * k - v, 0.07 + u * 0.23)
        m.quad(f(0, 0), f(1.89, 0), f(1.01, 0.67), f(0, 0.72), k % 2 ? amber : teal, 4)
        m.quad(f(0, 0.72), f(1.01, 0.67), f(1.77, 1.45), f(0, 1.45), k % 2 ? white : red, 4)
      }
    }
  } else {
    frieze(0.6, 4.04, 0x826a62, 7.16, 6, 4.04)
    gallery(7.95, 5.13, 20)
    frieze(7.86, 4.11, slateBlue, 4.31, 26)
    frieze(12.16, 4.53, brassLight, 0.37)
    frieze(12.53, 4.83, slateBlue, 1.26, 26, 5.74)
    frieze(13.79, 5.83, brassLight, 0.48)
    // An offset slit in an oxidised copper dome, with a rifled telescope.
    const radius = 5.77,
      sections = far ? 4 : 8,
      slices = far ? 10 : 20
    const dome = (j, k) => {
      const az = (TAU * j) / slices + PI * 0.14,
        el = (PI * k) / (2 * sections)
      return [radius * sin(az) * cos(el), 14.24 + radius * sin(el), radius * cos(az) * cos(el)]
    }
    for (let j = 0; j < slices; j++) {
      for (let k = 0; k < sections; k++) {
        const p = (u, v) => m.f(...dome(u, v))
        const colour = j === 0 || j === slices - 1 ? ink : teal
        if (k === sections - 1) m.tri(p(j, k), p(j + 1, k), p(j, k + 1), colour, 30, up)
        else m.quad(p(j, k), p(j + 1, k), p(j + 1, k + 1), p(j, k + 1), colour, 30, up)
        if (!far && j % 2 === 1) q.rod(dome(j, k), dome(j, k + 1), 0.069, brassLight, 4)
      }
    }
    const bore = (s) => [0.403 * s, 14.65 + s * 0.592, 0.698 * s]
    m.rod(bore(2), bore(12), 1.08, slateBlue, 12, 26)
    for (const s of [5.58, 8.5, 11.29]) m.rod(bore(s), bore(s + 0.69), 1.31, brassLight, 12)
    m.rod(bore(11.99), bore(12.09), 1.12, ink, 12)
    m.ball(...bore(12.05), 1.02, 0.94, 1, 0x2e7bb6, 8, 22.25)
    if (far) return
    for (let j = 0; j < 12; j++) {
      place((j * PI) / 6)
      facade(4.03, 10, 1.42, 3.16, 0x80b2b9, 31)
      m.rect(0.98, 9.96, 4.02, 0.17, 4.28, 0.24, brass)
      if (j % 3) {
        facade(4.03, 4.88, 1.44, 2.56, walnut)
        facade(4.14, 4.88, 1.19, 2.24, 0xffbb66, 31)
      } else {
        facade(4.13, 2.21, 2.48, 3.8, walnut)
        facade(4.21, 3.18, 1.87, 1.01, 0xf7ab4b, 31)
        m.rect(0, 4.33, 4.35, 3.23, 0.25, 1.34, slate)
      }
      q.rod([0.92, 5.72, 3.88], [1.16, 7.64, 5.14], 0.145, oak, 4, 9)
    }
  }
}
const walnut = 0x5c3425,
  oak = 0x915131,
  ink = 0x122834
