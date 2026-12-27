import { at, land, rim, cuts, towns, start } from './land.js'
import { mix, rng } from '../view/mesh.js'
const { sin, cos, abs, min, max, hypot, sqrt } = Math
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
export function tree(m, x, y, z, r, near, size) {
  const fir = (!near && r() < 0.58) || y > 77,
    h = size ?? 5 + r() * 10
  const c = fir
    ? mix(0x0b3437, 0x527443, r())
    : r() < (x < -800 ? 0.9 : 0.18)
      ? mix(0x913317, 0xcb792a, r())
      : mix(0x27422b, 0x829037, r())
  if (near) {
    // Branch forks under an open crown. Keep a clear sight line
    // below the foliage along the shopfronts.
    tuft(m, x, y + h * 0.22, z, h * 0.92, h * 0.83, 1, c, r, 3)
    for (let j = 0; j < 6; j++) {
      const angle = j * 2.399,
        spread = h * (0.163 + r() * 0.142)
      const dx = spread * sin(angle),
        dz = spread * cos(angle),
        lift = h * (0.51 + r() * 0.23)
      const u = at(x + dx, y + lift, z + dz),
        w = at(x, y + h * (0.25 + 0.029 * j), z)
      for (let a = 0; a < 3; a++) {
        const pt = (b) => [
          w[0] + 0.109 * sin(b * 2.0944),
          w[1] + 0.12 * cos(b * 2.0944),
          w[2] + 0.104 * cos(b * 2.0944),
        ]
        m.tri(pt(a), pt(a + 1), u, 0x58362b, 9)
      }
      tuft(m, x + dx, y + lift - h * 0.19, z + dz, h * 0.54, h * 0.57, 1, mix(c, 0xcca431, r() * 0.26), r, 2)
    }
  } else tuft(m, x, y - 0.65, z, h * (fir ? 0.84 : 1.12), h, fir ? 0 : 1, c, r, 2)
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
  // Roll across successive columns. Each shared terrain normal only
  // needs to be sampled once even at a high-detail sector crossing.
  const column = (x) => {
    const c = []
    for (let z = z0; z <= z1; z += step) c.push(soilPoint(x, z))
    return c
  }
  let last = column(x0)
  for (let x = x0 + step; x <= x1; x += step) {
    const next = column(x)
    for (let j = 1; j < last.length; j++) soilQuad(m, last[j - 1], next[j - 1], last[j], next[j], 28)
    last = next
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
  const m = { v: writer }
  return (i) => {
    cursor = 0
    rimSector(m, i, 24)
    if (cursor > buf.length) throw Error('rim staging capacity exceeded')
    return { v: buf.subarray(0, cursor) }
  }
}

// Central differences share normals across both sector and triangle boundaries.
// Cache the four samples in the vertex stream. Red carries concavity for skylight.
export function soilPoint(x, z, dig = 0) {
  const y = land(x, z, dig)
  const dx = abs(x) >= 768 ? 24 : abs(x) >= 384 ? 18 : abs(x) >= 192 ? 10 : 6
  const dz = abs(z) >= 768 ? 24 : abs(z) >= 384 ? 18 : abs(z) >= 192 ? 10 : 6
  const l = land(x - dx, z, dig),
    r = land(x + dx, z, dig),
    u = land(x, z + dz, dig),
    d = land(x, z - dz, dig)
  const a = (l - r) / (2 * dx),
    b = (u - d) / (2 * dz),
    t = 1 / sqrt(1 + a * a + b * b)
  const bowl = (l + r - 2 * y) / dx + (u + d - 2 * y) / dz
  return [...at(x, y, z), a * t, t, b * t, min(1, max(0.37, 0.88 - bowl * 0.14)), 0, 0]
}
export function soilQuad(m, a, b, c, d, k) {
  for (const p of [a, b, c, d, c, b]) m.v.push(...p, k)
}

// Placement and appearance have separate random streams. The light bake
// visits the same roots as the renderer without generating geometry.
export function stand(i, spawn) {
  const appearance = rng(583 + i)
  const r = rng(200 + i)
  for (let j = 0; j < ([5, 6, 9, 10].includes(i) ? 2260 : 1050); j++) {
    const x = cuts[i % 4] + r() * 384,
      z = cuts[i >> 2] + r() * 384,
      y = land(x, z)
    if (
      y < 4 ||
      y > 171 ||
      abs(x) < 43 ||
      (abs(x) < 120 && z > 100 && z < 280) ||
      (x < 0 && x > -250 && z > 23 && z < 87) ||
      towns.some((t) => hypot(x - t.x, z - t.z) < 77) ||
      hypot(x - start.x, z - start.z) < 15 ||
      abs(y - land(x + 3, z)) > 4.5 ||
      sin(x * 0.033 + z * 0.021) + cos(z * 0.048) < -0.14
    )
      continue
    spawn(x, y, z, 5 + 11 * r(), appearance)
  }
}
