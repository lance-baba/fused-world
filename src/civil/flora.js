import { at, land, rim, cuts, towns, start } from './land.js'
import { mix, rng } from '../view/mesh.js'
const { sin, cos, abs, min, max, hypot, sqrt } = Math
// Normal channels on cutout leaves carry atlas UV and inverse world size.
// Overlapping planes keep the silhouettes readable when circling overhead.
export function tuft(m, x, y, z, w, h, kind, c, r, n = 2, layered = false) {
  // Willows on the riverbanks and orchard trees also use local branches.
  if (!layered && kind < 2 && h >= 4) {
    m.root?.({ x, y: y + 0.4, z, h, c, fir: kind === 0 })
    layered = true
  }
  const a = r() * 3.14159,
    red = (c >> 16) / 255,
    green = ((c >> 8) & 255) / 255,
    blue = (c & 255) / 255
  const u0 = (kind & 1) * 0.5,
    v0 = kind >= 2 ? 0.5 : 0
  const push = (p, u, v) =>
    m.v.push(
      ...p,
      u0 + u * 0.494 + 0.003,
      v0 + v * 0.494 + 0.003,
      (layered ? -0.39 : 0.39) / h,
      red,
      green,
      blue,
      19 + v * 0.81,
    )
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
  let c = fir
    ? mix(0x0b3437, 0x527443, r())
    : r() < (x < -800 ? 0.9 : 0.18)
      ? mix(0x913317, 0xcb792a, r())
      : mix(0x27422b, 0x829037, r())
  if (m.clearing?.pigment) c = m.clearing.pigment(x, z, c, fir)
  m.root?.({ x, y, z, h, c, fir, street: near })
  tuft(m, x, y - 0.43, z, h * (fir ? 0.79 : 1.03), h, fir ? 0 : 1, c, r, 2, true)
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
    const fir = y > 105
    const c = x < -748 ? mix(0x832d1b, 0xe48b2b, r()) : mix(0x1f4b38, 0x828e33, r())
    m.root?.({ x, y, z, h, c, fir })
    tuft(m, x, y - 1, z, h * 0.83, h, fir ? 0 : 1, c, r, 2, true)
  }
}

// Device uploads consume the view synchronously. Reuse one staging allocation
// across sector crossings instead of growing a boxed array for every tile.
export function rimBuilder(nearby) {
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
    m.root = undefined
    nearby?.attach(m, 'outer' + i)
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
