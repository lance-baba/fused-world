import { Mesh, sin, cos, PI, TAU, mix, clamp, rng } from '../view/mesh.js'
import {
  R,
  up,
  at,
  land,
  grid,
  vertex,
  cuts,
  river,
  towns,
  buildings,
  bowl,
  wreck,
  blocked,
  start,
} from './land.js'
const { abs, hypot, min, max, floor } = Math
export const slate = 0x344552,
  iron = 0x152b38,
  ivory = 0xf3ebce,
  amber = 0xff9c24,
  teal = 0x227f80,
  brass = 0xd57831
// North maps to -Z. Restore winding for primitives defined in local space.
// Rods derive their own orientation from their already transformed endpoints.
function rect(x, y, z, w, h, d, c, k) {
  Mesh.prototype.rect.call(this, x, y, z, -w, h, d, c, k)
}
function ring(x, y, z, w, d, n, a = 0) {
  return Mesh.prototype.ring.call(this, x, y, z, -w, d, n, -a)
}
export function local(m, x, y, z, a = 0) {
  const c = cos(a),
    s = sin(a)
  m.f = (u, v, w) => at(x + c * u + s * w, y + v, z - s * u + c * w)
  m.up = up
  m.rect = rect
  m.ring = ring
}
export function terrain(m, i, dig) {
  const u = i % 4,
    v = i >> 2,
    X = grid(cuts[u], cuts[u + 1]),
    Z = grid(cuts[v], cuts[v + 1])
  const r = rng(7634 + i)
  for (let a = 1; a < X.length; a++)
    for (let b = 1; b < Z.length; b++) {
      const x = X[a - 1],
        z = Z[b - 1],
        A = X[a],
        B = Z[b]
      const p = (x, z) => at(x, vertex(x, z, dig), z)
      const q = p(x, z),
        t = p(A, z),
        s = p(x, B),
        h = p(A, B)
      const y = (q[1] + t[1] + s[1] + h[1]) / 4 - R
      const cliff = (max(q[1], s[1], t[1], h[1]) - min(q[1], s[1], t[1], h[1])) / (A - x + B - z)
      const grey = mix(0x4a5360, 0xa59679, 0.4 + r() * 0.24 + 0.19 * sin(z * 0.04 + x * 0.1))
      const green = mix(0x63844c, 0xceac56, 0.21 + 0.16 * sin(z * 0.06 - x * 0.043) + r() * 0.11)
      let col = mix(green, grey, clamp((cliff - 0.18) * 2.1))
      col = mix(col, 0xeef4ff, clamp((y - 147 + sin(x * 0.031) * 24) / 45))
      if (y < 3) col = y < 0 ? 0x255257 : 0xc6a56b
      let k = cliff > 0.27 || y > 148 ? 18 : 28
      for (const { x: tx, z: tz } of towns)
        if (abs(x - tx) < 60 && abs(z - tz) < 60 && (abs(x - tx) < 8 || abs(z - tz) < 9)) {
          k = 29
          col = 0xbe996f
        }
      m.tri(q, t, s, col, k, up)
      m.tri(h, s, t, col, k, up)
    }
}
export function horizon(m) {
  const r = rng(738)
  for (let j = 0; j < 3; j++) {
    const n = 192,
      pts = []
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        d = 940 + j * 210 + r() * 100,
        h = 150 + j * 54 + 67 * sin(7 * a + j) + 54 * r() + 51 * cos(21 * a + 0.5)
      pts.push(
        [0, 0.5, 0.74, 1].map((f, k) => at(sin(a) * (d + 124 * k), -42 + f * h, cos(a) * (d + 124 * k))),
      )
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const a = pts[i],
          b = pts[(i + 1) % n]
        m.quad(
          a[k],
          a[k + 1],
          b[k + 1],
          b[k],
          k === 2 ? 0xe2effa : k === 1 ? 0x6b7e8f : 0x415762,
          18,
          [0, 0.35, 1],
        )
      }
  }
}
function tree(m, x, y, z, r, near) {
  const h = (near ? 3 : 4) + r() * 10
  local(m, x, y - 0.48, z)
  const needle = r() < 0.56 || y > 80
  const c = needle ? mix(0x0a3742, 0x317160, r()) : mix(0x932c1b, 0xf6b437, r())
  m.cone(0, 0, 0, h * 0.044, h * 0.76, 0x442b24, 4, 0.06)
  if (needle) {
    for (let j = 0; j < 3; j++)
      m.cone(
        0,
        h * (0.19 + 0.2 * j),
        0,
        h * (0.222 - 0.043 * j),
        h * 0.47,
        mix(c, 0xa4ae56, j * 0.125),
        6,
        0,
        10.55,
      )
  } else {
    for (let j = 0; j < (near ? 6 : 2); j++) {
      const u = cos(j * 2.4) * h * 0.19,
        v = sin(j * 2.4) * h * 0.19,
        H = h * (0.56 + 0.32 * r())
      m.ball(u, H, v, h * 0.235, h * 0.203, h * 0.25, mix(c, 0xffb12d, r() * 0.47), near ? 6 : 4, 10.8)
      if (near) m.rod([0, h * 0.32, 0], [u, H, v], 0.09, 0x6b452b, 4)
    }
  }
}
export function trees(m, i) {
  const r = rng(200 + i)
  for (let j = 0; j < 490; j++) {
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
      abs(y - land(x + 3, z)) > 3 ||
      sin(x * 0.033 + z * 0.021) + cos(z * 0.048) < 0.18
    )
      continue
    tree(m, x, y, z, r, false)
  }
}
export function grass(m, a, b, dig) {
  const r = rng(a * 7721 + b * 11345)
  for (let i = 0; i < 680; i++) {
    const x = a * 32 + r() * 32,
      z = b * 32 + r() * 32,
      y = land(x, z, dig)
    if (
      y < 1 ||
      y > 158 ||
      abs(y - land(x + 1, z, dig)) > 0.76 ||
      blocked(x, z) ||
      towns.some((t) => abs(t.x - x) < 60 && abs(t.z - z) < 60 && (abs(t.x - x) < 7 || abs(t.z - z) < 8))
    )
      continue
    const size = 0.14 + r() * 0.29
    for (let j = 0; j < 3; j++) {
      const u = x + j * 0.09,
        h = y - 0.08
      m.tri(
        at(u - 0.063, h, z),
        at(u + 0.073, h, z + 0.01),
        at(u + 0.2 * sin(j * 2 + x), y + size * r(), z + 0.068),
        mix(0x3f822f, 0xe5c84f, r()),
        5.66,
        up,
      )
    }
    if (i % 17 === 0) {
      local(m, x, y, z)
      m.cone(0, 0, 0, 0.023, size, 0x526532, 3)
      m.ball(0, size, 0, 0.096, 0.065, 0.089, i % 3 ? 0xff6c30 : 0xffdd91, 4, 5.88)
    }
  }
}
function residence(m, h, i) {
  const { x, z, w, d, roof } = h,
    y = land(x, z),
    H = h.h
  local(m, x, y, z, i % 2 ? 0 : PI)
  const c = roof < 0.3 ? 0x9b4830 : roof < 0.72 ? 0x264457 : 0x29686a
  m.rect(0, -1.7, 0, w * 2 + 0.56, 3.94, d * 2 + 0.38, 0x69594d, 18)
  for (const s of [-1, 1]) {
    m.rect(s * (w + 0.17), 1.7, 0, 0.08, 1.6, 4.5, slate)
    for (let l = -1; l <= 1; l++) m.rect(s * (w + 0.24), 1.7, l * 1.36, 0.08, 1.18, 1.14, 0xffb454, 17)
    m.rect(s * (w + 0.28), 3, 0, 1.4, 0.28, d * 2 + 0.4, 0x764a30)
    if (H > 6) m.rect(s * (w + 0.3), 5.7, 0, 0.24, 1.13, 4.8, 0xffab4d, 17)
  }
  m.rect(0, H / 2, 0, 2 * w, H, 2 * d, mix(0xc69468, 0xffe6ad, roof))
  for (let s of [-1, 1]) {
    m.rect(s * w, H / 2, 0, 0.26, H, 2 * d + 0.42, 0x59372c)
    m.rect(0, 1.41, s * (d + 0.06), 1.85, 2.85, 0.18, iron)
    for (let j = -1; j <= 1; j += 2) {
      m.rect(w * 0.57 * j, 2, s * (d + 0.09), 1.4, 1.72, 0.18, slate)
      m.rect(w * 0.57 * j, 2, s * (d + 0.19), 1.09, 1.39, 0.04, 0xffb352, 17)
    }
    if (H > 6) {
      m.rect(0, 4, s * d, w * 2 + 1, 0.31, 2, 0x79462f)
      m.rect(0, 5.55, s * (d + 0.01), w * 1.7, 1.54, 0.18, 0x593328)
      for (let j = -1; j <= 1; j++) m.rect(w * 0.56 * j, 5.55, s * (d + 0.15), 1.32, 1.21, 0.08, 0xffb254, 17)
    }
  }
  const p = (u, t) => m.f(u * (w + 0.76), H + 0.42 + 2.63 * cos(t * PI * 0.5) + 0.45 * u * u, t * (d + 1))
  for (let j = -4; j < 4; j++) {
    const t = j / 4,
      v = t + 0.25
    m.quad(p(-1, t), p(-1, v), p(1, v), p(1, t), c, 26, up)
    for (let s of [-1, 1]) m.tri(p(s, t), p(s, v), m.f(s * w, H - 0.6, 0), 0xa46a42)
  }
  m.rect(0, H + 0.52, 0, w * 2 + 1.49, 0.34, d * 2 + 2, 0x65352b)
  m.rect(0, H + 3.51, 0, w * 2 + 1.9, 0.26, 0.32, brass)
}
export function distant(m, i) {
  for (const b of buildings)
    if (b.town === i) {
      local(m, b.x, land(b.x, b.z), b.z)
      m.rect(0, b.h * 0.5, 0, b.w * 2, b.h, b.d * 2, 0xc3936c)
      m.rect(0, b.h + 1, 0, b.w * 2 + 1.4, 2.5, b.d * 2 + 1.5, b.roof < 0.3 ? 0x9b4830 : 0x264457)
    }
  const { x, z } = towns[i]
  local(m, x, land(x, z), z)
  m.cone(0, 0, 0, 4, 34, brass, 6)
}
export function shade(m) {
  for (let i = 0; i < 55; i++) {
    const p = rail(i / 55),
      q = rail((i + 1) / 55)
    local(m, 0, 0, 0)
    m.rod(p, q, 2.05, slate, 4)
    if (i % 3 === 0) m.rod([p[0], p[1] - 110, p[2]], p, 2.25, slate, 4)
  }
  for (let j = 0; j < 4; j++) {
    const x = 132 + j * 25,
      z = 58 + j * 15
    local(m, x, land(x, z), z)
    m.cone(0, 0, 0, 17, 11, slate, 8, 8)
  }
  local(m, 0, 8, -96)
  m.rect(0, 0, 0, 120, 3, 8.4, slate)
}
export function quarter(m, i) {
  buildings.forEach((b, j) => {
    if (b.town === i) residence(m, b, j)
  })
  const { x, z } = towns[i]
  local(m, x, land(x, z), z)
  m.cone(0, 0, 0, 3.5, 17, 0xc6a784, 8, 2.45)
  for (let j = 0; j < 3; j++) {
    m.cone(0, 12 + j * 5, 0, 5.3 - j, 3.6, teal, 8, 1.4)
    m.cone(0, 15 + j * 5, 0, 1.42, 2.3, 0xffba56, 8, 1.41, 17)
  }
  m.cone(0, 26, 0, 2.5, 9, brass)
  for (let j = -4; j <= 4; j++) {
    const u = x + j * 11,
      v = land(u, z)
    local(m, u, v, z)
    m.rect(0, 1.86, 6, 0.17, 3.9, 0.17, iron)
    m.cone(0, 3.9, 6, 0.5, 1, amber, 6, 0.38, 17)
    m.cone(0, 4.9, 6, 0.54, 0.37, slate)
    if (j) tree(m, u, v, z - 6, rng(67 + j), true)
  }
}
export function rail(t) {
  return [212 - 136 * sin(t * 3.41) + 48 * t, 23 + 77 * t, -298 + t * 575]
}
export function dome(m, x, z, w) {
  local(m, x, land(x, z), z)
  m.cone(0, -4, 0, w, 6, slate, 14, w)
  const p = (i, j) => [
    w * sin((i * TAU) / 16) * cos(j * 0.314),
    2 + w * 0.71 * sin(j * 0.314),
    w * cos((i * TAU) / 16) * cos(j * 0.314),
  ]
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 5; j++) {
      const a = p(i, j),
        b = p(i + 1, j),
        c = p(i + 1, j + 1),
        d = p(i, j + 1)
      m.quad(m.f(...a), m.f(...b), m.f(...c), m.f(...d), mix(0x228888, 0xd7fff3, j * 0.21), 26, up)
      m.rod(a, d, 0.22, ivory, 4)
      if (j === 1) m.rod(a, b, 0.2, brass, 4)
    }
}
export function landmarks(m) {
  for (let j = 0; j < 55; j++) {
    const p = rail(j / 55),
      q = rail((j + 1) / 55)
    local(m, 0, 0, 0)
    for (const s of [-1, 1])
      m.rod([p[0] + s * 1.37, p[1], p[2]], [q[0] + s * 1.37, q[1], q[2]], 0.49, ivory, 5)
    m.rod(p, q, 1.5, slate, 5)
    if (j % 3 === 0) {
      local(m, p[0], p[1], p[2])
      for (const s of [-1, 1]) m.rod([s * 2.7, -3, 0], [s * 1.3, -4, 0], 1.1, ivory, 5)
      m.cone(0, -135, 0, 3.2, 134, 0xd5c2a1, 8, 1.65)
      for (let s of [-1, 1]) {
        m.rod([0, -19, 0], [s * 3, -3, 0], 0.84, 0xb59c79, 6)
        m.rod([0, -24, 0], [0, -2, s * 14], 0.88, 0xb59c79, 6)
      }
      m.rect(0, -2, 0, 6.4, 2, 4, brass)
    }
  }
  local(m, 0, 8, 253)
  m.rect(0, -0.51, 0, 168, 1, 7, slate)
  for (let i = -8; i <= 8; i++) {
    m.rect(i * 10, -8, 0, 1.4, 16, 3, 0x9e8971)
    for (const s of [-1, 1]) m.rect(i * 10, 0.64, s * 3.4, 9.98, 0.34, 0.25, amber)
  }
  for (let j = -10; j < 11; j++) {
    const x = j * 6,
      y = 7 + 6.2 * cos((j * PI) / 21)
    local(m, x, y, -96)
    m.rect(0, -0.38, 0, 6.08, 0.72, 8.4, 0x815034, 9)
    for (const s of [-1, 1]) {
      m.rect(0, 0.65, s * 4, 6, 0.15, 0.14, brass)
      m.rect(0, 0.31, s * 4, 0.15, 1, 0.14, iron)
      if (j % 3 === 0) m.rect(0, -11, s * 3.2, 1.45, 22, 1.7, slate)
    }
  }
  for (let j = 0; j < 4; j++) dome(m, 132 + j * 25, 58 + j * 15, 16)
  escarpment(m)
  // Ruptured landing capsule below the ridge. The operator kept its fabricator.
  local(m, start.x - 11, land(start.x - 11, start.z - 10), start.z - 10, 0.7)
  m.ball(0, 1.3, 0, 3, 2.95, 4, ivory, 12)
  m.ball(0, 1.54, 1.68, 2.31, 2.4, 3.1, iron, 10)
  for (let i = -1; i < 2; i += 2) {
    m.rod([1.9 * i, 2, 0], [4 * i, -1, 1], 0.33, brass, 7)
    m.rod([1.42 * i, 3, -3], [3 * i, 5, -6], 0.42, slate, 6)
    m.rect(2.79 * i, 1, 0, 0.68, 1.5, 4.2, amber)
    m.rect(2.73 * i, 1.48, 0, 0.85, 0.19, 3.9, 0x8de8ff, 17)
  }
  for (let i = 0; i < 6; i++) m.rect(4 + (i % 3), 0, 2 * i - 3, 0.86, 0.68, 0.73, i % 2 ? slate : ivory)
  for (let i = -2; i <= 2; i++)
    for (let j = -1; j <= 1; j++) {
      const x = -286 + 24 * i,
        z = 48 + 21 * j
      local(m, x, land(x, z), z)
      m.rect(0, -1, 0, 22, 2.3, 19, 0x88612f)
      for (let k = -4; k <= 4; k++) m.rect(k * 2.33, 0.44, 0, 2, 0.56, 18, 0xf1c334, 5.27)
    }
  local(m, wreck.x, land(wreck.x, wreck.z), wreck.z)
  for (let i = -1; i <= 1; i++) {
    const y = 96 - abs(i) * 33
    m.rod([i * 25, -25, 0], [i * 25 + 54, y, -12], 17, ivory, 7)
    m.rod([i * 25 - 4, 10, 12], [i * 25 + 43, y * 0.88, 4], 8, slate, 5)
    m.rod([i * 25 + 40, y * 0.8, 6], [i * 25 + 50, y * 0.91, 7], 7, amber, 5)
  }
  for (let i = 0; i < 14; i++) {
    const x = 48 + (i % 3) * 10,
      z = -184 + floor(i / 3) * 15
    local(m, x, land(x, z), z)
    m.rect(0, 0, 0, 9.8, 0.54, 14.8, 0xc89037)
    for (let j = 0; j < 5; j++) m.rect(1.9 * j - 3.8, 0.46, 0, 1.45, 0.63, 14.8, 0xe8bb48, 5.34)
  }
}

function escarpment(m) {
  const r = rng(558)
  // Stacked, faulted basalt on either side of the gorge, with small runs of pine.
  for (const s of [-1, 1])
    for (let i = 0; i < 185; i++) {
      const z = 106 + r() * 169,
        x = s * (61 + r() * 47 - 16 * sin(z * 0.04)),
        y = land(x, z)
      if (y < 15 || y > 98) continue
      local(m, x, y, z, r() * 0.65)
      const col = mix(0x354152, 0x938766, r())
      const h = 1 + r() * 9,
        w = 1 + r() * 3.6
      m.cone(0, -16, 0, w * 1.25, 16 + h, col, 6, w * 0.8, 18)
      m.cone(0, h, 0, w * 0.81, w * 0.27, i % 3 ? col : 0x667744, 6, 0, 18)
      if (i % 5 === 0) tree(m, x, h + y, z, r, false)
    }
  for (let i = 0; i < 490; i++) {
    const z = r() * 202 - 98,
      x = 40 + r() * 159,
      y = land(x, z)
    if (y < 4 || blocked(x, z) || abs(z + 52) < 10 || abs(z + 96) < 8 || (x < 70 && z < 70 && z > -35))
      continue
    if (i % 4 === 0) tree(m, x, y, z, r, false)
    else {
      local(m, x, y, z)
      m.ball(0, 0.7, 0, 2.6, 1.9, 2.4, mix(0x245140, 0xa69b26, r()), 4, 10.4)
    }
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      const x = 39 + i * 13,
        z = -17 + j * 19
      if (land(x, z) < 4 || blocked(x, z)) continue
      local(m, x, land(x, z), z)
      m.rect(0, -4.39, 0, 12, 9.24, 18, 0x765330, 18)
      const c = mix(0x8da33f, 0xffc139, r())
      for (let k = 0; k < 7; k++) m.rect(k * 1.64 - 4.9, 0.62, 0, 1.49, 0.86, 16.8, c, 5.26)
    }
  for (let j = 0; j < 116; j++) {
    const a = r() * TAU,
      d = 1.65 + 8 * r(),
      x = start.x + d * cos(a),
      z = start.z + d * sin(a),
      y = land(x, z)
    if (a < 1.41 && d > 2.3) continue
    local(m, x, y - 0.12, z)
    if (j % 3 === 0)
      m.ball(
        0,
        0,
        0,
        0.35 + r() * 0.61,
        0.26 + r() * 0.35,
        0.48 + r() * 0.49,
        mix(0x373a40, 0x9b7853, r()),
        6,
        18,
      )
    else {
      const color = mix(0x9f351d, 0xffac32, r())
      for (let i = 0; i < 8; i++) {
        const b = i * 2.4,
          w = 0.21 + r() * 0.44,
          h = 0.14 + r() * 0.62
        const p = (f, t) =>
          m.f(w * f * sin(b) + t * cos(b), h * (2 * f - f * f) + 0.09, w * f * cos(b) - t * sin(b))
        m.tri(p(0, 0), p(0.54, -0.088), p(0.54, 0.088), color, 5.34, up)
        m.tri(p(0.54, 0.088), p(0.54, -0.088), p(1, 0), color, 5.73, up)
      }
    }
  }
}
