import { at, land, rim } from './land.js'
import { mix, rng } from '../view/mesh.js'
const { sin, cos, abs, min, max, hypot } = Math
// Normal channels on cutout leaves carry atlas UV and inverse world size.
// Overlapping planes keep the silhouettes readable when circling overhead.
export function tuft(m, x, y, z, w, h, kind, c, r, n = 2) {
  const a = r() * 3.14159,
    red = (c >> 16) / 255,
    green = ((c >> 8) & 255) / 255,
    blue = (c & 255) / 255
  const u0 = (kind & 1) * 0.5,
    v0 = kind >= 2 ? 0.5 : 0
  const push = (p, u, v) =>
    m.v.push(...p, u0 + u * 0.494 + 0.003, v0 + v * 0.494 + 0.003, 0.39 / h, red, green, blue, 19 + v * 0.81)
  for (let j = 0; j < n; j++) {
    const dx = w * 0.5 * cos(a + (j * Math.PI) / n),
      dz = w * 0.5 * sin(a + (j * Math.PI) / n)
    const lean = kind == 2 ? 0.5 : kind == 3 ? 0.23 : 0.058
    const p = (i, f) => at(x + dx * i + dz * lean * f, y + h * f, z + dz * i - dx * lean * f)
    const A = p(-1, 0),
      B = p(1, 0),
      C = p(1, 1),
      D = p(-1, 1)
    push(A, 0, 0)
    push(B, 1, 0)
    push(C, 1, 1)
    push(A, 0, 0)
    push(C, 1, 1)
    push(D, 0, 1)
  }
}
export function tree(m, x, y, z, r, near) {
  const fir = (!near && r() < 0.48) || y > 102,
    h = (near ? 5 : 4) + r() * 10
  const c = fir
    ? mix(0x0b3437, 0x527443, r())
    : r() < (x < -800 ? 0.9 : 0.18)
      ? mix(0x9f3416, 0xe4a329, r())
      : mix(0x24422c, 0x8b9d32, r())
  tuft(m, x, y - 0.65, z, h * (fir ? 0.68 : 1.04), h, fir ? 0 : 1, c, r, near ? 4 : 2)
  if (near) {
    const Q = at(x, y + h * 0.68, z)
    for (let j = 0; j < 5; j++) {
      const p = (a) => at(x + 0.22 * cos(a * 1.25664), y - 0.68, z + 0.22 * sin(a * 1.25664))
      m.tri(p(j), p(j + 1), Q, 0x513228, 9)
    }
  }
}
export function rimSector(m, i, step = 48) {
  const x0 = [-rim, -768, 768][i % 3],
    z0 = [-rim, -768, 768][Math.floor(i / 3)]
  const x1 = x0 < -768 ? -768 : x0 < 768 ? 768 : rim,
    z1 = z0 < -768 ? -768 : z0 < 768 ? 768 : rim
  const r = rng(i * 516 + 892)
  for (let x = x0; x < x1; x += step)
    for (let z = z0; z < z1; z += step) {
      const p = (a, b) => at(a, land(a, b), b)
      const a = p(x, z),
        b = p(x + step, z),
        c = p(x, z + step),
        d = p(x + step, z + step)
      const col = x < -768 ? 0x945c2b : 0x526c48
      m.tri(a, b, c, col, 28)
      m.tri(d, c, b, col, 28)
    }
  if (step > 24) return
  for (let j = 0; j < 1980; j++) {
    const x = x0 + r() * (x1 - x0),
      z = z0 + r() * (z1 - z0),
      y = land(x, z)
    if (y < 1 || y > 165 || sin(x * 0.012) + cos(z * 0.006) < 0.02) continue
    const h = 9 + r() * 16
    tuft(
      m,
      x,
      y - 1,
      z,
      h * 0.83,
      h,
      y > 105 ? 0 : 1,
      x < -748 ? mix(0x832d1b, 0xe48b2b, r()) : mix(0x1f4b38, 0x828e33, r()),
      r,
    )
  }
}

// Device uploads consume the view synchronously. Reuse one staging allocation
// across sector crossings instead of growing a boxed array for every tile.
export function rimBuilder() {
  const buf = new Float32Array((76 * 76 * 6 + 1980 * 12) * 10)
  let cursor = 0
  const writer = {
    push(x, y, z, a, b, c, r, g, h, k) {
      buf[cursor++] = x
      buf[cursor++] = y
      buf[cursor++] = z
      buf[cursor++] = a
      buf[cursor++] = b
      buf[cursor++] = c
      buf[cursor++] = r
      buf[cursor++] = g
      buf[cursor++] = h
      buf[cursor++] = k
    },
  }
  const m = {
    v: writer,
    tri(a, b, c, col, k) {
      const x1 = b[0] - a[0],
        y1 = b[1] - a[1],
        z1 = b[2] - a[2]
      const x2 = c[0] - a[0],
        y2 = c[1] - a[1],
        z2 = c[2] - a[2]
      const nx = y1 * z2 - z1 * y2,
        ny = z1 * x2 - x1 * z2,
        nz = x1 * y2 - y1 * x2
      const t = 1 / Math.hypot(nx, ny, nz)
      for (const p of [a, b, c])
        writer.push(
          p[0],
          p[1],
          p[2],
          nx * t,
          ny * t,
          nz * t,
          (col >> 16) / 255,
          ((col >> 8) & 255) / 255,
          (col & 255) / 255,
          k,
        )
    },
  }
  return (i) => {
    cursor = 0
    rimSector(m, i, 24)
    if (cursor > buf.length) throw Error('rim staging capacity exceeded')
    return { v: buf.subarray(0, cursor) }
  }
}
