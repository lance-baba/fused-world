import { tuft, tree } from './flora.js'
import { Mesh, sin, cos, PI, TAU, mix, clamp, rng } from '../view/mesh.js'
import {
  R,
  terraces,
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
export function trees(m, i) {
  const r = rng(200 + i)
  for (let j = 0; j < 858; j++) {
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
    const size = 0.18 + r() * 0.46
    tuft(m, x, y - 0.1, z, size * 1.93, size, 3, mix(0x506525, 0xafb440, r()), r, 1)
    if (i % 18 === 0) tuft(m, x, y - 0.13, z, 1.47, 0.83, 2, r() < 0.22 ? 0xc55724 : 0x809439, r, 2)
  }
}
function residence(m, h, i) {
  const { x, z, w, d, roof } = h,
    y = land(x, z),
    H = h.h
  local(m, x, y, z, (i % 2 ? 0 : PI) + 0.093 * sin(i * 1.45))
  const c = roof < 0.3 ? 0x64473a : roof < 0.72 ? 0x455364 : 0x394e52
  m.rect(0, -1.7, 0, w * 2 + 0.56, 3.94, d * 2 + 0.38, 0x69594d, 18)
  for (const s of [-1, 1]) {
    m.rect(s * (w + 0.17), 1.7, 0, 0.08, 1.6, 4.5, slate)
    for (let l = -1; l <= 1; l++) m.rect(s * (w + 0.24), 1.7, l * 1.36, 0.08, 1.18, 1.14, 0xffb454, 31)
    m.rect(s * (w + 0.28), 3, 0, 1.4, 0.28, d * 2 + 0.4, 0x764a30)
    if (H > 6) m.rect(s * (w + 0.3), 5.7, 0, 0.24, 1.13, 4.8, 0xffab4d, 31)
  }
  m.rect(0, H / 2, 0, 2 * w, H, 2 * d, mix(0x995c36, 0xdeab6b, roof), 9)
  for (let s of [-1, 1]) {
    m.rect(s * w, H / 2, 0, 0.26, H, 2 * d + 0.42, 0x59372c)
    m.rect(0, 1.41, s * (d + 0.06), 1.85, 2.85, 0.18, iron)
    for (let j = -1; j <= 1; j += 2) {
      m.rect(w * 0.57 * j, 2, s * (d + 0.09), 1.4, 1.72, 0.18, slate)
      m.rect(w * 0.57 * j, 2, s * (d + 0.19), 1.09, 1.39, 0.04, 0xffb352, 31)
    }
    if (H > 6) {
      m.rect(0, 4, s * d, w * 2 + 1, 0.31, 2, 0x79462f)
      m.rect(0, 5.55, s * (d + 0.01), w * 1.7, 1.54, 0.18, 0x593328)
      for (let j = -1; j <= 1; j++) m.rect(w * 0.56 * j, 5.55, s * (d + 0.15), 1.32, 1.21, 0.08, 0xffb254, 31)
    }
  }
  const p = (u, t) => m.f(u * (w + 0.76), H + 0.42 + 2.63 * cos(t * PI * 0.5) + 0.45 * u * u, t * (d + 1))
  for (let j = -4; j < 4; j++) {
    const t = j / 4,
      v = t + 0.25
    m.quad(p(-1, t), p(-1, v), p(1, v), p(1, t), c, 30, up)
    for (let s of [-1, 1]) m.tri(p(s, t), p(s, v), m.f(s * w, H - 0.6, 0), 0xa46a42)
  }
  m.rect(0, H + 0.52, 0, w * 2 + 1.49, 0.34, d * 2 + 2, 0x65352b)
  m.rect(0, H + 3.51, 0, w * 2 + 1.9, 0.26, 0.32, brass)
  // The balconies face west onto the valley.
  const f = i % 2 ? -1 : 1
  for (let j = 0; j < Math.floor(H / 3); j++) {
    const t = 0.27 + 3.2 * j
    m.rect(f * (w + 0.68), t, 0, 2.13, 0.22, 2 * d + 0.9, 0x814827, 9)
    m.rect(f * (w + 1.68), t + 0.87, 0, 0.114, 0.13, 2 * d + 0.94, 0xe8af65)
    for (const s of [-1, 1]) m.rect(f * (w + 1.61), t + 1.54, s * d, 0.24, 3.2, 0.24, 0x693d24, 9)
  }
  if (i % 3 === 0) {
    m.rect(w * 0.67, H + 2.3, 1, 0.96, 4.6, 1.04, slate, 26)
    m.rect(w * 0.67, H + 4.5, 1, 1.21, 0.2, 1.18, brass)
  }
  m.rect(0, 2.94, -d - 0.86, 3.83, 0.26, 2.2, i % 3 ? 0xb85c2a : teal)
  for (let j = -4; j < 4; j++) {
    const a = p(f, j / 4),
      b = p(f, (j + 1) / 4)
    m.quad(a, b, [b[0], b[1] - 0.27, b[2]], [a[0], a[1] - 0.27, a[2]], brass, 9)
  }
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
  m.cone(0, -1.9, 0, 3.6, 18.9, 0x98836a, 12, 2.45, 26)
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    local(m, x, land(x, z), z, a)
    m.rect(0, 5.8, 3.3, 0.29, 12, 0.35, 0x403329, 9)
    if (j % 3 === 0) {
      m.rect(0, 1.74, 3.54, 2.12, 3.56, 0.29, iron)
      m.rect(0, 1.49, 3.72, 1.76, 2.95, 0.22, 0x905132, 9)
      m.rect(0, 2.74, 3.85, 1.16, 0.61, 0.07, amber, 31)
      m.rect(0, 3.76, 3.95, 3.02, 0.31, 2.78, teal)
    }
    if (j % 2 === 0) m.rect(0, 7.8, 3.04, 1.44, 2.3, 0.27, amber, 31)
  }
  local(m, x, land(x, z), z)
  for (let y = 1; y < 13; y += 4) m.cone(0, y, 0, 3.91 - y * 0.058, 0.38, brass, 12, 3.87 - y * 0.058)
  m.cone(0, 10.7, 0, 4.32, 1.18, slate, 12, 4.8)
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
    m.cone(0, -0.67, 6, 0.32, 1.5, slate, 8, 0.21)
    m.cone(0, 3.7, 6, 0.45, 0.2, brass, 8, 0.5)
    m.cone(0, 3.9, 6, 0.41, 1, amber, 6, 0.33, 17)
    for (let k = 0; k < 4; k++)
      m.rect(0.37 * cos((k * PI) / 2), 4.41, 6 + 0.37 * sin((k * PI) / 2), 0.06, 1.07, 0.06, iron)
    if (j % 3 === 0) {
      m.rect(0, 0.62, -4, 3.21, 0.23, 1.35, 0x965231, 9)
      m.rect(0, 1.15, -4.58, 3.25, 0.88, 0.16, 0x865233, 9)
      for (let s of [-1, 1]) m.rect(s, 0.31, -4, 0.22, 0.66, 1.25, slate)
    }
    m.cone(0, 4.9, 6, 0.54, 0.37, slate)
    if (j && j % 2 === 0) tree(m, u, land(u, z - 6), z - 6, rng(67 + j), true)
  }
}
export function rail(t) {
  return [206 - 143 * sin(t * 3.81) + 5 * t + 18 * cos(t * 15), 11 + 58 * t, -298 + t * 575]
}
export function dome(m, x, z, w) {
  local(m, x, land(x, z), z)
  m.cone(0, -28, 0, w + 3, 30, 0x766756, 16, w, 18)
  m.cone(0, 0.28, 0, w + 0.55, 1.7, 0xe7cf98, 16, w + 0.55)
  for (let j = 0; j < 16; j++) {
    const t = (TAU * j) / 16
    m.rod([sin(t) * (w + 2), -18, cos(t) * (w + 2)], [sin(t) * w, 1, cos(t) * w], 0.4, ivory, 4)
  }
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
      m.quad(m.f(...a), m.f(...b), m.f(...c), m.f(...d), mix(0x336154, 0xb4dbee, j * 0.21), 26, up)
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
      if (j % 6 === 0) {
        m.rod([2, 0, 0], [2, 8, 0], 0.19, iron, 4)
        m.rod([2, 8, 0], [-1, 8, 0], 0.16, iron, 4)
        if (j <= 48) {
          const a = rail((j + 6) / 55)
          local(m, 0, 0, 0)
          m.rod([p[0] + 2, p[1] + 8, p[2]], [a[0] + 2, a[1] + 8, a[2]], 0.09, slate, 3)
        }
      }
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
    const y = 71 - abs(i) * 16
    m.rod([i * 25, -25, 0], [i * 25 + 54, y, -12], 11, slate, 7)
    for (let k = 0; k < 7; k++) {
      const f = k / 7
      m.rod([i * 25 + f * 54 - 2, f * y, 2], [i * 25 + f * 54 + 4, f * y + y * 0.108, 1], 9, ivory, 6)
      m.rod([i * 25 + f * 54 - 12, f * y, 3], [i * 25 + f * 54 + 9, f * y - 3, 3], 1.5, iron, 5)
    }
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
      if (i % 3 === 0) tuft(m, x, h + y - 0.4, z, 6, 6, 1, 0x5e6e27, r)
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
      tuft(m, x, y - 0.5, z, 6.7, 4.8, 1, mix(0x255435, 0x9f9d16, r()), r)
    }
  }
  meadows(m, r)
  banks(m, r)
}
// A stepped riverfront broken up by water cuts. Sample at short intervals
// along the bank so the cap and the stone facing meet rather than float.
function meadows(m, r) {
  for (const { rows, y } of terraces) {
    const crop = mix(0xbdac32, 0xe7b937, r())
    const p = (j, s, h) => at(rows[j].x + rows[j].w * s, h, rows[j].z)
    for (let j = 0; j < 8; j++) {
      const a = p(j, 0, y),
        b = p(j + 1, 0, y),
        c = p(j + 1, 1, y),
        d = p(j, 1, y)
      m.quad(a, b, c, d, crop, 8, up)
      m.quad(a, b, p(j + 1, 0, -6), p(j, 0, -6), 0x67594a, 18, [-1, 0, 0])
      m.quad(a, b, p(j + 1, 0.084, y + 0.16), p(j, 0.084, y + 0.16), 0x71802f, 28, up)
      m.quad(c, d, p(j, 1, -6), p(j + 1, 1, -6), 0x665d48, 18, [1, 0, 0])
      if (j === 0 || j === 7) {
        const f = j === 0 ? 0 : 8
        m.quad(p(f, 0, y), p(f, 1, y), p(f, 1, -6), p(f, 0, -6), 0x85735b, 18)
      }
      const [x, , z] = p(j, 0, y)
      tuft(m, x, y - 0.15, -z, 2.6, 0.87, 3, 0xb8aa32, r, 1)
      if (j === 2 && r() < 0.67) tuft(m, x, y - 0.25, -z, 5, 6, 1, 0x7d8f20, r)
      if (j % 3 === 0) tuft(m, x + 7, y - 0.08, -z, 3, 0.65, 3, crop, r, 1)
    }
  }
}
// Fractured rock slabs with offset tops, ledges and exposed vertical seams.
function slab(m, r, x, y, z, w, h, d) {
  const a = r() * TAU
  const strip = []
  for (let j = 0; j < 6; j++) {
    const t = a + (j * TAU) / 6,
      dx = w * sin(t) * (0.8 + 0.32 * r()),
      dz = d * cos(t) * (0.86 + 0.26 * r())
    strip.push([
      at(x + dx * 1.27, y - h * 1.45, z + dz * 1.2),
      at(x + dx, y + h * (0.09 + r() * 0.25), z + dz),
      at(x + dx * 0.71, y + h * (0.36 + 0.11 * r()), z + dz * 0.84),
    ])
  }
  const shade = mix(0x343436, 0x736651, r())
  for (let i = 0; i < 6; i++) {
    const u = strip[i],
      v = strip[(i + 1) % 6]
    const n = [u[1][0] - x, 0.15, u[1][2] + z]
    m.quad(u[0], u[1], v[1], v[0], shade, 18, n)
    m.quad(u[1], u[2], v[2], v[1], shade, 18, n)
    m.tri(at(x, y + 0.46 * h, z), u[2], v[2], shade, 18, up)
  }
}
function banks(m, r) {
  for (let i = 0; i < 168; i++) {
    const z = -87 + r() * 204,
      s = i % 3 ? -1 : 1
    if (s < 0 && Math.abs(z - 52) < 24) continue
    let x = river(z)
    while (Math.abs(x) < 74 && land(x, z) < 1.4) x += s * 1.6
    x += s * (r() * 8 - 3)
    const h = land(x, z),
      size = 1 + r() ** 2 * 4
    if (h > 16) continue
    slab(m, r, x, Math.max(h, 0), z, size, size * 0.91, size * 1.5)
    if (i % 3 === 0) tuft(m, x, h + 0.91 * size * 0.42, z, 4.3, 3.6, 1, 0x8c9128, r)
  }
  for (let i = 0; i < 145; i++) {
    const x = -42 - r() * 42,
      z = r() * 156 - 39
    const y = land(x, z)
    if (y < 2 || Math.abs(z - 48) < 24 || blocked(x, z)) continue
    tuft(m, x, y - 0.42, z, 4 + r() * 6, 4 + r() * 9, y > 40 ? 0 : 1, mix(0x174138, 0x829732, r()), r)
  }
  // Build the broken rim around the actual landing point.
  for (let j = 0; j < 19; j++) {
    const x = start.x + 0.45 + j * 0.157,
      z = start.z - 0.72 + 0.48 * cos(j * 0.87)
    const y = land(x, z)
    slab(m, r, x, y - 0.01, z, 0.5 + r() * 0.69, 0.71 + r() * 0.5, 1.48)
    if (j % 3 === 0) tuft(m, x, y + 0.15, z, 1.25, 0.86, 2, 0xd04518, r)
  }
  for (let i = 0; i < 52; i++) {
    const a = i * 2.4,
      d = 1.29 + r() * 4.97,
      x = start.x + d * cos(a),
      z = start.z + d * sin(a)
    const y = land(x, z)
    if (y < 66.5 || x > start.x + 3.2) continue
    slab(m, r, x, y - 0.24, z, 0.43 + r() * 1.16, 0.58 + r() * 0.73, 0.48 + r() * 0.81)
    if (x < start.x + 1.45) {
      tuft(m, x, y + 0.06, z, 1.52, 0.86, 2, mix(0x9c2614, 0xe4601e, r()), r, 3)
      tuft(m, x - 0.15, y + 0.05, z, 1.34, 0.53, 3, 0xa07834, r, 3)
    }
  }
}
