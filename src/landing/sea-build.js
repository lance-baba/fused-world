// Tideborne towns. All coordinates below are metres. The floating pieces
// share the same radial tide displacement as the feet on their decks.
import { Mesh, TAU, mix, rng, dot, cross, plus, mul, unit } from '../view/mesh.js'
import { local } from './hero.js'
import { distance, tangent } from './surface.js'
import { tile, deck } from './shoal.js'
const { cos, sin, PI, abs } = Math
const timber = 0x78412d,
  tar = 0x39283a,
  pearl = 0xffdfa3,
  bronze = 0xd57e30,
  brass = 0xffbf48
export const dye = [
  [0x14666a, 0x38bbb5, 0xff7344, 0xffeeaf],
  [0x134766, 0x159da7, 0xff7341, 0xffefc8],
  [0x912b29, 0xef6642, 0x216d72, 0xf4bf76],
  [0x683676, 0xba61ab, 0x7dfadd, 0xffffc5],
  [0x17384d, 0x4282a5, 0xffc054, 0xf8fcff],
]
export function at(m, o, x, z, a = 0, y = 0) {
  const n = tile(o, x, z),
    f = tangent(n, plus(mul(o.f, cos(a)), mul(cross(o.f, o.n), sin(a))))
  return local(m, n, f, deck(o, 0) + y)
}
function round(m, r, y, t, c, n = 20, k = 0) {
  for (let j = 0; j < n; j++) {
    const a = (TAU * j) / n,
      b = (TAU * (j + 1)) / n
    m.quad(
      m.f(r * cos(a), y, r * sin(a)),
      m.f(r * cos(b), y, r * sin(b)),
      m.f((r - t) * cos(b), y, (r - t) * sin(b)),
      m.f((r - t) * cos(a), y, (r - t) * sin(a)),
      c,
      k,
      m.up,
    )
  }
}
function lamp(m, x, y, z, c, size = 0.2) {
  m.cone(x, y - size * 0.75, z, size * 0.57, size * 0.82, c, 7, size, 17)
  m.cone(x, y, z, size, size * 0.76, c, 7, size * 0.65, 17)
  m.cone(x, y + size * 0.76, z, size * 0.83, size * 0.55, bronze, 7, 0.045)
  m.rod([x, y - size * 0.78, z], [x, y - size * 1.6, z], 0.026, brass, 4)
}
function deckMesh(m, o, r) {
  const [a, b, c, l] = dye[o.id]
  const p = (rad, angle, y) => mul(tile(o, cos(angle) * rad, sin(angle) * rad), deck(o, 0) + y)
  local(m, o.n, o.f, deck(o, 0))
  const n = 60
  for (let i = 0; i < n; i++) {
    const j = (i * TAU) / n,
      k = ((i + 1) * TAU) / n
    const R = 17.9 + 0.62 * cos(j * 6)
    for (let u = 0; u < 9; u++) {
      const q = u * 2,
        t = u === 8 ? R : 2 + q
      let color = mix(0xb5764a, 0xe7b970, r() * 0.8)
      if (o.id === 3) color = mix(0x67537d, 0xbf8b7d, r() * 0.75)
      if (o.id === 4) color = mix(0x6e7482, 0xe2bf96, r() * 0.78)
      m.quad(p(q, j, 0), p(q, k, 0), p(t, k, 0), p(t, j, 0), color, 0, o.n)
      m.quad(p(q, j, 0.004), p(t, j, 0.004), p(t, j + 0.002, 0.004), p(q, j + 0.002, 0.004), timber, 0, o.n)
      if (u === 2 || u === 4 || u === 8) {
        for (const [off, w, color] of [
          [0, 0.34, a],
          [0.32, 0.077, brass],
        ]) {
          m.quad(
            p(q + off, j, 0.008),
            p(q + off, k, 0.008),
            p(q + off + w, k, 0.008),
            p(q + off + w, j, 0.008),
            color,
            0,
            o.n,
          )
        }
      }
    }
    m.quad(p(R, j, 0), p(R, k, 0), p(R, k, -2), p(R, j, -2), i % 2 ? a : b)
    if (i % 3 === 0) {
      const n = tile(o, cos(j) * 16.6, sin(j) * 16.6)
      local(m, n, tangent(n, o.n), deck(o, 0))
      m.cone(0, -3.3, 0, 0.36, 4.2, timber, 7, 0.217)
      m.cone(0, 0.67, 0, 0.235, 0.12, brass, 7, 0.242)
      lamp(m, 0, 1.1, 0, c, 0.25)
    }
  }
  local(m, o.n, o.f, deck(o, 0))
  round(m, 2.15, 0.02, 0.27, a, 36)
  round(m, 1.75, 0.025, 0.057, brass, 36)
  for (let i = 0; i < 12; i++) {
    const j = (i * PI) / 6
    m.tri(
      m.f(0.26 * cos(j), 0.03, 0.26 * sin(j)),
      m.f(1.6 * cos(j + 0.15), 0.03, 1.6 * sin(j + 0.15)),
      m.f(0.83 * cos(j + 0.47), 0.03, 0.83 * sin(j + 0.47)),
      i % 2 ? l : b,
      0,
      m.up,
    )
  }
  for (let i = 0; i < 11; i++) {
    at(m, o, 0, -10 + i * 0.71)
    m.rect(0, 0.021, 0, 2.3, 0.028, 0.68, i % 2 ? a : mix(a, b, 0.27))
    for (const k of [-1, 1]) m.rect(k, 0.04, 0, 0.055, 0.02, 0.68, brass)
  }
}
// Ring-by-ring profiles make roofs read differently even against the sun.
function canopy(m, h, size, id, palette, far) {
  const [a, b, c, l] = palette
  const profile = [
    [],
    [
      [1, 0.16],
      [0.84, 0.46],
      [0.56, 1.05],
      [0.22, 1.39],
      [0.09, 1.96],
    ],
    [
      [1, 0],
      [0.79, 0.55],
      [0.55, 0.85],
      [0.42, 0.94],
      [0.33, 1.41],
    ],
    [
      [1, 0.32],
      [0.75, 0.1],
      [0.59, 0.77],
      [0.43, 1.33],
      [0.07, 1.9],
    ],
    [
      [1, 0.08],
      [0.58, 0.52],
      [0.55, 0.92],
      [0.28, 1.92],
      [0.035, 2.61],
    ],
  ][id]
  const point = (idx, j) => {
    const [r, y] = profile[idx],
      d = (j * PI) / 8
    const flute = idx === 0 && j % 2 ? 1.045 : 1
    return m.f(
      size * r * flute * sin(d),
      h + y + (idx === 0 && j % 2 ? (id === 3 ? 0.81 : 0.21) : 0),
      size * r * flute * cos(d),
    )
  }
  const step = far ? 2 : 1
  for (let j = 0; j < 16; j += step) {
    for (let i = 0; i < 4; i++) {
      const color = j % 4 === 0 ? mix(b, l, 0.24) : mix(a, b, 0.26 + 0.12 * i + 0.08 * (j % 3))
      m.quad(point(i, j), point(i, j + step), point(i + 1, j + step), point(i + 1, j), color, 0, m.up)
    }
    if (!far) {
      const u = point(0, j),
        v = point(0, j + 1)
      m.quad(u, v, plus(v, mul(m.up, -0.126)), plus(u, mul(m.up, -0.126)), j % 2 ? brass : c)
      if (j % 2 === 0) {
        const f = m.f
        m.f = (x, y, z) => [x, y, z]
        for (let i = 0; i < 4; i++) m.rod(pointWorld(f, i, j), pointWorld(f, i + 1, j), 0.039, bronze, 4)
        m.f = f
      }
    }
  }
  function pointWorld(f, i, j) {
    const old = m.f
    m.f = f
    const p = point(i, j)
    m.f = old
    return p
  }
  if (id === 2) {
    m.cone(0, h + 1.25, 0, 0.72, 1.5, a, 10, 0.54)
    m.cone(0, h + 2.61, 0, 0.64, 0.28, c, 10, 0.73)
  } else m.cone(0, h + profile[4][1] - 0.06, 0, 0.24, 0.68, brass, 7, 0.035)
}
function dwelling(m, o, q, far) {
  const [a, b, c, l] = dye[o.id],
    height = 2.72 + (q.i % 3 === 0 ? 1.79 : q.i % 3 === 1 ? 0.82 : 0)
  at(m, o, q.x, q.z, q.a)
  m.cone(0, -0.42, 0, 2.24, height + 0.48, o.id === 2 ? 0xc25937 : o.id === 4 ? 0xc1d6d6 : 0xf5cf97, 10, 1.92)
  canopy(m, height, 2.85, o.id, dye[o.id], far)
  if (far) return
  for (const y of [0.12, 0.37, height - 0.39, height - 0.12])
    m.cone(0, y, 0, 2.28 - y * 0.064, 0.14, y === 0.12 ? a : timber, 10, 2.27 - y * 0.064)
  for (let j = -3; j <= 3; j++) {
    const yaw = q.a + (j * PI) / 5
    at(m, o, q.x, q.z, yaw)
    m.rod([1.28, 0, 1.83], [1.18, height, 1.62], 0.114, timber, 5)
    const h = j ? 1.45 : 1.18,
      z = 2.121
    m.rect(0, h, z, 1.37, j ? 1.37 : 2.32, 0.18, a)
    if (j) {
      m.rect(0, h, z + 0.113, 1.13, 1.05, 0.062, o.id === 4 ? 0xf2933c : o.id === 3 ? 0x3c9996 : 0xd28a49, 17)
      for (const k of [-0.41, 0, 0.41]) m.rect(k, h, z + 0.158, 0.057, 1.13, 0.054, timber)
      for (const k of [-0.29, 0.17]) m.rect(0, h + k, z + 0.16, 1.16, 0.067, 0.061, timber)
      m.rect(0, h - 0.68, z + 0.17, 1.57, 0.114, 0.36, bronze)
    } else {
      for (let k = -2; k <= 2; k++) m.rect(k * 0.23, h, z + 0.109, 0.21, 2.18, 0.083, k % 2 ? b : a)
      m.rect(0, 2.34, z + 0.17, 1.84, 0.171, 0.4, bronze)
      m.ball(0.35, 1.05, z + 0.221, 0.087, 0.087, 0.07, brass)
      for (const k of [-1, 1]) lamp(m, k * 0.95, 1.94, 2.48, c, 0.21)
    }
  }
  at(m, o, q.x, q.z, q.a)
  if (q.i % 2 === 0) {
    for (let k = -4; k <= 4; k++) {
      const x = k * 0.416
      m.quad(
        m.f(x - 0.21, 2.51, 1.7),
        m.f(x + 0.21, 2.51, 1.7),
        m.f(x + 0.21, 2.25, 3.19),
        m.f(x - 0.21, 2.25, 3.19),
        k % 2 ? l : b,
        0,
        m.up,
      )
      m.rect(x, 2.131, 3.19, 0.417, 0.26, 0.04, k % 2 ? l : b)
    }
    for (const k of [-1, 1]) m.rod([1.7 * k, 0, 3.11], [1.7 * k, 2.38, 3.11], 0.052, timber, 5)
  }
  // Each doorstep has its own wares.
  for (const k of [-1, 1]) {
    m.cone(k * 1.4, 0.02, 2.13, 0.33, 0.59, 0x8e4b33, 8, 0.49)
    for (const y of [0.14, 0.49]) m.cone(k * 1.4, y, 2.13, 0.38 + y * 0.26, 0.057, bronze, 8, 0.4 + y * 0.26)
    for (let j = 0; j < 5; j++)
      m.ball(
        k * 1.4 + 0.28 * sin(5 * j),
        0.68 + 0.067 * (j % 2),
        2.13 + 0.26 * cos(5 * j),
        0.14,
        0.16,
        0.135,
        j % 2 ? c : b,
        5,
      )
  }
}
function rib(m, s, z, h, w, color) {
  let last
  for (let j = 0; j <= 10; j++) {
    const t = j / 10,
      x = s * w * (0.82 + 0.195 * sin(t * 4.4) - 0.58 * t ** 3),
      y = t * h
    const r = 0.37 * (1 - 0.91 * t * t)
    const cur = [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ].map(([dx, dz]) => m.f(x + r * dx, y, z + r * dz))
    if (last)
      for (let i = 0; i < 4; i++)
        m.quad(last[i], cur[i], cur[(i + 1) % 4], last[(i + 1) % 4], i === 3 ? bronze : color)
    last = cur
  }
}
export function blossom(m, x, y, z, size, c, foliage = false) {
  const count = foliage ? 11 : 8
  for (let j = 0; j < count; j++) {
    const a = 2.4 * j,
      d = size * (0.65 + 0.31 * sin(j * 7)),
      tip = foliage ? 1.9 : 0.73
    const point = (r, h, w) =>
      m.f(x + d * (r * cos(a) - w * sin(a)), y + d * h, z + d * (r * sin(a) + w * cos(a)))
    const base = point(0, 0, 0),
      end = point(1, tip + 0.28 * sin(j), 0),
      k = point(0.49, tip * 0.85, 0)
    for (const s of [-1, 1]) {
      const e = point(0.51, tip * 0.64, s * 0.26)
      m.tri(base, k, e, mix(c, tar, 0.32), 0, m.up)
      m.tri(e, k, end, mix(c, 0xffe384, 0.21), 0, m.up)
    }
  }
  if (!foliage) m.ball(x, y + 0.38 * size, z, 0.27 * size, 0.34 * size, 0.27 * size, brass, 7, 17)
}
function landmark(m, o, far) {
  const [a, b, c, l] = dye[o.id]
  at(m, o, 0, 10)
  if (o.id === 1) {
    for (let i = 0; i < 5; i++) {
      const h = 10 - i * 1.11
      for (const s of [-1, 1]) rib(m, s, 2 - i * 2, h, 4.25 - i * 0.25, pearl)
      m.rod([0, h - 0.21, 2 - 2 * i], [0, h - 1.26, -2 * i], 0.26, bronze, 6)
      lamp(m, 0, h - 1.01, 2 - 2 * i, i % 2 ? c : 0x83fff7, 0.42)
    }
  } else if (o.id === 2) {
    for (let j = -1; j <= 1; j++) {
      const x = j * 3
      m.cone(x, 0, 0, 1.91, 6 - j * 1.82, 0xcb5135, 10, 1.21)
      m.cone(x, 5 - j * 1.82, 0, 1.21, 5, 0x783543, 10, 0.72)
      for (let k = 0; k < 6; k++)
        m.cone(x, 4 + k - j * 1.82, 0, 1.39 - k * 0.093, 0.24, k % 2 ? brass : a, 10, 1.4 - k * 0.093)
      for (let k = 0; k < 8; k++) m.rect(x, 0.8 + k * 0.35, 1.66, 0.84, 0.14, 0.09, bronze)
      m.cone(x, 9.84 - j * 1.82, 0, 1, 0.66, c, 10, 1.36, 17)
    }
  } else if (o.id === 3) {
    for (let j = 0; j < 7; j++) {
      const x = sin(j * 4.45) * 2,
        h = 5 + cos(4 * j) * 2
      m.rod([0, 0, 0], [x, h, -1.3], 0.32, a, 7)
      m.rod([x, h, -1.3], [x * 2.1, h + 2, -2], 0.21, 0x307e73, 6)
      blossom(m, x * 2.1, h + 2, -2, 3.2, j % 2 ? c : b)
    }
  } else {
    m.cone(0, 0, 0, 3.2, 11, 0xdbeced, 12, 1.78)
    for (let j = 0; j < 4; j++) {
      const y = 2 + 2.5 * j
      m.cone(0, y, 0, 3.17 - 0.31 * j, 0.46, a, 12, 3.35 - 0.29 * j)
      m.cone(0, y + 0.42, 0, 3.31 - 0.29 * j, 0.094, c, 12, 3.34 - 0.29 * j)
    }
    for (let j = 0; j < 12; j++)
      m.rod(
        [1.78 * cos((j * PI) / 6), 9.7, 1.78 * sin((j * PI) / 6)],
        [1.78 * cos((j * PI) / 6), 12.99, 1.78 * sin((j * PI) / 6)],
        0.094,
        a,
        6,
      )
    m.cone(0, 10, 0, 1.67, 3, 0xffbf57, 12, 1.69, 17)
    canopy(m, 12.75, 2.83, 4, dye[4], far)
  }
}
export function town(o, far) {
  const it = assembleTown(o, far)
  let chunk
  do {
    chunk = it.next()
  } while (!chunk.done)
  return chunk.value
}
export function* assembleTown(o, far) {
  const m = new Mesh(),
    r = rng(8273 + o.id)
  if (!far) deckMesh(m, o, r)
  else {
    at(m, o, 0, 0)
    m.cone(0, -1.8, 0, 17, 1.82, timber, 24, 17.2)
    round(m, 17.25, 0.015, 17.25, 0xc68759, 24)
  }
  for (const q of o.houses) {
    yield
    dwelling(m, o, q, far)
  }
  yield
  landmark(m, o, far)
  if (!far) {
    yield
    dressing(m, o)
    yield
    const [a, b, c, l] = dye[o.id]
    // Chains of cut-paper signal sails hung between real eaves.
    for (let i = 0; i < o.houses.length - 1; i++) {
      const u = o.houses[i],
        v = o.houses[i + 1]
      const rope = (t) => [u.x * (1 - t) + v.x * t, 4.03 - 3.48 * t * (1 - t), -u.z * (1 - t) - v.z * t]
      at(m, o, 0, 0)
      for (let k = 0; k < 9; k++) {
        const l0 = rope(k / 9),
          l1 = rope((k + 1) / 9)
        m.rod(l0, l1, 0.025, tar, 3)
        if (k % 2 === 0) {
          const mid = rope((k + 0.5) / 9)
          mid[1] -= 0.78
          m.tri(m.f(...l0), m.f(...l1), m.f(...mid), k % 4 ? b : c)
        }
      }
    }
    for (let j = 0; j < 19; j++) {
      if (j % 4 === 0) yield
      const theta = (j * TAU) / 19
      at(m, o, sin(theta) * 14.97, cos(theta) * 14.97, theta)
      const size = 1 + r()
      m.cone(0, -0.12, 0, 0.71, 0.82, timber, 8, 0.98)
      blossom(m, 0, 0.65, 0, size, o.id === 4 ? 0x7adce1 : 0x249573, true)
      blossom(m, 0, 1.41, 0, 0.8 + size * 0.26, j % 2 ? c : b)
    }
    for (const x of [-2.2, 2.2]) {
      at(m, o, x, -11)
      m.cone(0, 0, 0, 0.29, 4.7, timber, 7, 0.091)
      for (const y of [1, 2.8, 3.9]) m.cone(0, y, 0, 0.19, 0.15, brass, 7, 0.21)
      lamp(m, 0, 4.93, 0, c, 0.31)
    }
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8
      at(m, o, 26 * cos(a), 26 * sin(a), a)
      blossom(m, 0, -1, 0, 2 + r() * 2, i % 2 ? c : b, true)
    }
  }
  const v = new Float32Array(m.v)
  for (let j = 9; j < v.length; j += 10) v[j] = v[j] === 17 ? 27 : 26
  return { v }
}
export function landingGate(o, site) {
  const m = new Mesh()
  local(m, o.n, o.f, site.sample(o.n).ground)
  for (const s of [-1, 1]) {
    rib(m, s, 0, 5.1, 3.62, pearl)
    m.rod([s * 3, 0.68, 0], [s * 3.5, 5.31, 0.25], 0.088, timber, 6)
    m.tri(m.f(s * 3.52, 5.22, 0.25), m.f(s * 3.4, 3.15, 0.24), m.f(s * 0.77, 4.88, 0), 0x17a5a2)
    lamp(m, 2.75 * s, 3.89, 0, 0xff9524, 0.25)
    for (let j = 0; j < 3; j++) {
      blossom(m, s * (2.46 + j * 0.53), -0.22, j * 0.58, 0.8 + 0.3 * j, 0x238d82, true)
      blossom(m, s * (2.46 + j * 0.53), 0.62, j * 0.58, 0.45, j % 2 ? 0xff4266 : 0xfda335)
    }
  }
  return { v: new Float32Array(m.v) }
}

// Each district builds with what it harvests. A radial frame follows the
// mast instead of bending trunks and ropes around the observer.
function orchard(m, height, a, c, species) {
  let root = [0, 0, 0]
  const r = rng(a * 371117)
  for (let j = 0; j < 6; j++) {
    const t = (j + 1) / 6,
      u = t * height
    const end = [sin(t * 2.3 + a) * t * 0.78, u, cos(t * 3 + a) * t * 0.68]
    m.rod(root, end, 0.26 - 0.124 * t, 0x6e3932, 7)
    if (j >= 2) {
      for (const side of [-1, 1]) {
        const b = a + j * 1.719 + side * PI * 0.5,
          w = 0.6 + r() * 1.83
        const branch = [end[0] + cos(b) * w, u + 0.5 + r() * 0.91, end[2] + sin(b) * w]
        m.rod(end, branch, 0.086, 0x833d37, 5)
        const [x, y, z] = branch
        if (species === 3) {
          // Radial parasol leaves with a turned edge and translucent veins.
          const width = 0.86 + r() * 0.72
          for (let k = 0; k < 11; k++) {
            const f = (k * TAU) / 11
            const pt = (w, b, h) => m.f(x + width * cos(b) * w, y + h, z + width * sin(b) * w)
            const p = pt(1, f, 0.49 + 0.17 * sin(f * 3))
            m.tri(
              pt(0, 0, 0.025),
              p,
              pt(1, f + 0.572, 0.49 + 0.17 * sin((f + 0.572) * 3)),
              mix(0x11645d, 0x74d7bf, r()),
              0,
              m.up,
            )
            m.quad(
              p,
              pt(1.06, f, 0.38),
              pt(1.06, f + 0.572, 0.38),
              pt(1, f + 0.572, 0.49 + 0.17 * sin((f + 0.572) * 3)),
              0x81ddce,
            )
          }
          m.rod([x, y, z], [x, y - 0.89, z], 0.014, 0x2f9676, 4)
          lamp(m, x, y - 0.92, z, 0x7de6eb, 0.148)
        } else {
          for (let k = 0; k < 5; k++) {
            const w = cos(k * 7) * 0.55,
              p = sin(k * 7) * 0.67
            m.ball(x + w, y + r() * 0.54, z + p, 0.76, 0.48, 0.74, mix(c, 0xffdd65, 0.05 + 0.26 * r()), 5)
          }
        }
        for (let k = 0; k < 10; k++) {
          const f = a + k * 2.4,
            e = sin(f),
            u = cos(f)
          const p = m.f(x + e * 0.64, y + 0.26, z + u * 0.64)
          m.tri(
            p,
            m.f(x + e * 1.5 - 0.18, y + 0.61 + r() * 0.49, z + u * 1.5),
            m.f(x + e * 1.62 + 0.21, y + 0.36, z + u * 1.55),
            k % 3 ? c : 0xffca46,
            0,
            m.up,
          )
        }
      }
    }
    root = end
  }
}
function canopySail(m, a, b, c, d, color) {
  const pt = (u, v) =>
    m.f(
      ...a.map(
        (k, i) =>
          (k * (1 - u) + b[i] * u) * (1 - v) +
          (c[i] * (1 - u) + d[i] * u) * v -
          (i === 1 ? 0.66 * sin(u * PI) * sin(v * PI) : 0),
      ),
    )
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 4; i++) {
      const u = j * 0.1,
        v = i * 0.25
      m.quad(
        pt(u, v),
        pt(u + 0.1, v),
        pt(u + 0.1, v + 0.25),
        pt(u, v + 0.25),
        j % 5 === 0 ? pearl : j % 2 ? color : mix(color, pearl, 0.22),
        0,
        m.up,
      )
    }
}
function dressing(m, o) {
  const [a, b, c, l] = dye[o.id],
    r = rng(482 + o.id),
    id = o.id
  // Cargo, patterned rugs, herb beds and navigation marks break the
  // straight approach. Keep the paths between the three workstations clear.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = s * (3.54 + 0.5 * j),
        z = -9.97 + 0.85 * j
      at(m, o, x, z, 0.55 * s)
      if (id === 1 || id === 4) {
        m.rect(0, 0.29, 0, 0.95, 0.55, 0.81, j % 2 ? 0xa85f3c : 0xd89147)
        for (const k of [-1, 1]) m.rect(k * 0.34, 0.3, 0, 0.083, 0.59, 0.882, tar)
        if (j % 2)
          for (let v = 0; v < 6; v++) {
            const w = ((v % 3) - 1) * 0.24,
              h = 0.16 * (v < 3 ? 1 : -1)
            m.ball(w, 0.64, h, 0.11, 0.115, 0.127, v % 3 ? c : b, 6)
            m.rod([w, 0.71, h], [w + 0.04, 0.81, h], 0.017, 0x4d6936, 4)
          }
        else if (j === 0) {
          for (let k = 0; k < 6; k++)
            m.cone(0, 0.59 + 0.082 * k, 0, 0.36, 0.068, k % 2 ? 0xd6a858 : pearl, 12, 0.34)
          m.cone(0, 1.06, 0, 0.19, 0.05, tar, 12, 0.19)
        }
      } else {
        m.cone(0, 0, 0, 0.412, 0.67, a, 10, 0.64)
        if (id === 2) {
          m.cone(0, 0.62, 0, 0.641, 0.49, j % 2 ? c : 0xe3793b, 10, 0.32)
          m.cone(0, 1.1, 0, 0.33, 0.11, bronze, 10, 0.39)
          m.cone(0, 1.2, 0, 0.34, 0.02, tar, 10, 0.34)
        } else {
          blossom(m, 0, 0.54, 0, 0.76 + r(), 0x168e72, true)
          blossom(m, 0, 0.96, 0, 0.632, j % 2 ? c : b)
        }
      }
      for (let u = 0; u < 6; u++)
        m.ball(-s * (0.64 + r() * 0.43), 0.075, r() * 0.54, 0.095, 0.064, 0.104, j % 2 ? b : c, 4)
    }
    if (id === 1) {
      at(m, o, 6.65 * s, 3.86)
      // Net drying rack and a split lateen.
      for (const x of [-1.32, 1.32]) m.rod([x, 0, 0], [x, 4.9, 0], 0.093, timber, 6)
      for (let j = 0; j < 12; j++) {
        const x = j * 0.23 - 1.26
        m.rod([x, 1, 0], [x, 4 - 0.32 * cos(x), 0], 0.018, pearl, 4)
        m.rod([-1.32, 1 + j * 0.245, 0], [1.32, 1 + j * 0.245, 0], 0.018, bronze, 4)
      }
      for (let j = -2; j <= 2; j++)
        m.ball(0.44 * j, 1.87 + 0.33 * cos(j * 3), 0.08, 0.12, 0.34, 0.105, j % 2 ? b : sandColor, 6)
      at(m, o, s * 8, -6)
      m.rod([0, 0, 0], [0, 8.41, 0], 0.099, timber, 7)
      canopySail(m, [0, 8, 0], [-s * 0.16, 8.14, 0.11], [0, 3, 0], [-s * 4, 3.67, 1], b)
    } else if (id === 2) {
      at(m, o, s * 6.35, 5.35)
      m.cone(0, 0, 0, 1.34, 1.13, 0x673232, 11, 0.98)
      for (let i = 0; i < 3; i++) {
        m.cone(0, 1.12 + i * 0.64, 0, 1 - 0.19 * i, 0.65, i % 2 ? 0x763237 : 0xc45c32, 12, 0.83 - 0.19 * i)
        m.cone(0, 1.13 + i * 0.64, 0, 1.07 - 0.19 * i, 0.126, brass, 12, 1.04 - 0.19 * i)
      }
      m.ball(0, 3.2, 0, 0.66, 0.44, 0.66, 0xff7238, 9, 17)
      for (let i = 0; i < 3; i++) {
        at(m, o, 5.4 * s, -7 + i * 3)
        m.rod([0, 0, 0], [0, 5.17, 0], 0.074, 0x73352a, 6)
        lamp(m, 0, 5.28, 0, 0xff4c28, 0.38)
      }
    } else if (id === 3) {
      for (let j = 0; j < 3; j++) {
        at(m, o, s * (6.57 + j * 0.54), j * 5.64 - 6)
        orchard(m, 3.45 + j, 0.34 * j, c, 3)
      }
    } else {
      for (let i = 0; i < 4; i++) {
        at(m, o, 6 * s, i * 3.9 - 6)
        m.rect(0, 2.79, 0, 0.19, 5.8, 0.19, tar)
        m.cone(0, 5.58, 0, 0.49, 0.61, bronze, 6, 0.038)
        for (let j = 0; j < 5; j++) lamp(m, 0, 2 + j * 0.68, 0, j % 2 ? 0xff7643 : 0xffcb59, 0.318)
      }
      at(m, o, 4 * s, -3.42)
      m.rect(0, 0.38, 0, 2.71, 0.76, 1, 0x933c2f)
      m.rect(0, 0.79, 0, 2.95, 0.11, 1.27, pearl)
      for (let i = 0; i < 8; i++) {
        m.cone(-1.17 + i * 0.333, 0.85, 0, 0.135, 0.49, i % 2 ? b : bronze, 7, 0.082)
        m.cone(-1.17 + i * 0.333, 1.33, 0, 0.089, 0.11, brass, 7, 0.049)
      }
    }
  }
  local(m, o.n, o.f, deck(o, 0))
  if (id === 2) canopySail(m, [-5.4, 5.17, 4], [5.4, 5.17, 4], [-5.4, 6.13, 1], [5.4, 6.13, 1], 0xcc4724)
  if (id === 4) {
    for (let j = 0; j < 4; j++) {
      const z = 6 - j * 3.9
      for (let i = 0; i < 15; i++) {
        const x = i * 0.8 - 5.6,
          y = 5.73 - 1.36 * cos(x * 0.245)
        m.rod(
          [x - 0.4, 5.73 - 1.36 * cos((x - 0.4) * 0.245), z],
          [x + 0.4, 5.73 - 1.36 * cos((x + 0.4) * 0.245), z],
          0.024,
          tar,
          4,
        )
        lamp(m, x, y - 0.34, z, (i + j) % 3 ? 0xffb343 : 0x5afbe6, 0.197)
      }
    }
  }
  for (const side of [-1, 1]) {
    if (id !== 3) {
      at(m, o, 9.6 * side, -6.8)
      orchard(m, 3.83, 0.92, id === 2 ? 0xd63729 : id === 1 ? 0x24896c : 0x9963bd, id)
    }
  }
}
const sandColor = 0xeac598

// Tide gardens. A curved strip follows the same samples as the feet.
// A single extra surface, reused on the way home.
export function reefWalk(o) {
  const m = new Mesh(),
    rand = rng(834),
    h = deck(o, 0)
  const [a, b, c, l] = dye[1]
  const pos = (p, x, y) => plus(mul(p.n, h + y), mul(cross(p.f, p.n), x))
  for (let i = 0; i < o.reef.length; i++) {
    const p = o.reef[i],
      next = o.reef[i + 1]
    local(m, p.n, p.f, h)
    if (next) {
      const board = (u, v, y, color) =>
        m.quad(pos(p, u, y), pos(p, v, y), pos(next, v, y), pos(next, u, y), color, 0, p.n)
      board(-1.87, 1.87, 0.013, mix(0xab623e, 0xe5a65f, rand() * 0.89))
      for (const side of [-1, 1]) {
        board(side * 1.46, side * 1.84, 0.032, a)
        board(side * 1.53, side * 1.61, 0.039, brass)
        board(side * 0.35, side * 0.38, 0.018, timber)
        m.quad(
          pos(p, side * 1.86, 0.014),
          pos(next, side * 1.86, 0.014),
          pos(next, side * 1.86, -0.55),
          pos(p, side * 1.86, -0.55),
          a,
        )
      }
      m.rect(0, 0.014, 0, 3.72, 0.028, 0.024, timber)
    }
    if (p.r > 2.5) {
      m.cone(0, -1.45, 0, p.r - 0.16, 1.502, a, 26, p.r + 0.04)
      m.cone(0, 0.05, 0, p.r, 0.031, 0xc99259, 26, p.r)
      round(m, p.r - 0.22, 0.09, 0.12, brass, 24)
      round(m, p.r - 0.38, 0.09, 0.29, b, 24)
      for (const side of [-1, 1]) rib(m, side, 0, next ? 4 : 7, p.r, l)
    }
    if (i % 5 === 0 && next) {
      for (const side of [-1, 1]) {
        m.cone(side * 1.83, -1.93, 0, 0.175, 2.94, timber, 6, 0.102)
        lamp(m, side * 1.83, 1.26, 0, i % 2 ? c : 0x2effec, 0.21)
        if (i + 5 < o.reef.length) {
          const q = o.reef[i + 5]
          const point = (t) =>
            plus(
              mul(pos(p, 1.83 * side, 0.87 - 0.79 * t * (1 - t)), 1 - t),
              mul(pos(q, 1.83 * side, 0.87 - 0.79 * t * (1 - t)), t),
            )
          for (let j = 0; j < 4; j++) {
            const u = point(j / 4),
              v = point((j + 1) / 4),
              d = mul(p.n, 0.064)
            m.quad(u, v, plus(v, d), plus(u, d), l)
          }
        }
      }
    }
    if (i % 2 === 0) {
      const side = i % 4 ? 1 : -1
      const x = side * (4.6 + rand() * 3.6),
        scale = 1.7 + rand() * 2.8
      m.cone(x, -3, 0, scale * 0.8, 2.01, 0x156671, 7, scale * 0.69)
      for (let k = 0; k < 8; k++) {
        const angle = k * 2.4 + rand() * 0.35,
          h = scale * (0.53 + 0.81 * rand())
        const u = cos(angle),
          v = sin(angle)
        const leaf = (t, side) => {
          const d = scale * (0.18 + 0.76 * t ** 1.76),
            w = scale * side * 0.175 * sin(t * PI)
          return m.f(x + d * u - w * v, -1.14 + h * (1.64 * t - 0.87 * t ** 3) - abs(w) * 0.58, d * v + w * u)
        }
        for (let j = 0; j < 4; j++)
          for (const side of [-1, 1]) {
            const t = j * 0.25
            m.quad(
              leaf(t, 0),
              leaf(t, side),
              leaf(t + 0.25, side),
              leaf(t + 0.25, 0),
              mix(side === 1 ? 0x076960 : 0x128369, 0x92c957, t * 0.83),
              0,
              m.up,
            )
          }
      }
      blossom(m, x, -0.41, 0, scale * 0.72, i % 8 ? 0xf7795d : 0xffda87)
      for (let k = 0; k < 4; k++)
        m.rod([x, -0.92, 0], [x + sin(k) * 1.53, k * 0.56, cos(k) * 1.53], 0.077, 0x2ac5a6, 4)
    }
  }
  local(m, o.shell.n, o.shell.f, h)
  m.cone(0, 0, 0, 0.62, 0.53, a, 12, 0.41)
  m.cone(0, 0.52, 0, 0.46, 0.12, brass, 12, 0.49)
  // A flared nautilus. Elliptical sections grow toward a rolled gold lip.
  let previous
  for (let i = 0; i <= 52; i++) {
    const t = i / 52,
      theta = 2.94 * PI * t - 1.3,
      r = 0.061 + 0.486 * t * t
    const width = 0.038 + 0.245 * t ** 2 + 0.12 * t ** 14
    const ring = []
    for (let j = 0; j < 12; j++) {
      const u = (j * PI) / 6,
        k = r + width * cos(u)
      ring.push(m.f(k * cos(theta), 1.21 + k * sin(theta), width * sin(u) - 0.16 * t))
    }
    if (previous)
      for (let j = 0; j < 12; j++) {
        const k = (j + 1) % 12
        const shade = i >= 51 ? brass : i % 5 === 0 ? 0xdb7944 : mix(pearl, 0xff8864, 0.31 + 0.23 * cos(j))
        m.quad(previous[j], ring[j], ring[k], previous[k], shade)
        if (i === 52) m.tri(ring[j], ring[k], m.f(r * cos(theta), 1.21 + r * sin(theta), -0.16), tar)
      }
    previous = ring
  }
  const v = new Float32Array(m.v)
  for (let j = 9; j < v.length; j += 10) v[j] = v[j] === 17 ? 27 : 26
  return { v }
}
