import { tuft, tree, stand, soilPoint, soilQuad } from './flora.js'
import { Mesh, sin, cos, PI, TAU, mix, clamp, rng } from '../view/mesh.js'
import {
  R,
  terraces,
  up,
  at,
  land,
  grid,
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
  const points = X.map((x) => Z.map((z) => soilPoint(x, z, dig)))
  for (let a = 1; a < X.length; a++)
    for (let b = 1; b < Z.length; b++) {
      const x = X[a - 1],
        z = Z[b - 1]
      let k = 28
      for (const { x: tx, z: tz } of towns)
        if (abs(x - tx) < 60 && abs(z - tz) < 60 && (abs(x - tx) < 8 || abs(z - tz) < 9)) k = 29
      soilQuad(m, points[a - 1][b - 1], points[a][b - 1], points[a - 1][b], points[a][b], k)
    }
}
export function trees(m, i) {
  stand(i, (x, y, z, h, r) => tree(m, x, y, z, r, false, h))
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
      towns.some((t) => abs(t.x - x) < 60 && abs(t.z - z) < 60 && (abs(t.x - x) < 9.7 || abs(t.z - z) < 10.7))
    )
      continue
    const size = 0.18 + r() * 0.46
    tuft(m, x, y - 0.1, z, size * 1.93, size, 3, mix(0x506525, 0xafb440, r()), r, 1)
    if (i % 18 === 0) tuft(m, x, y - 0.13, z, 1.47, 0.83, 2, r() < 0.22 ? 0xc55724 : 0x809439, r, 2)
  }
}
// The two heights of each glass panel encode a continuous lantern profile.
function lantern(m, x, y, z, r, h, c, n = 6) {
  const first = m.v.length
  m.cone(x, y, z, r, h, c, n, r * 0.87, 17)
  const middle = m.f(x, y + h * 0.5, z)[1]
  for (let j = first; j < m.v.length; j += 10) m.v[j + 9] += m.v[j + 1] < middle ? 0.25 : 0.75
}
function residence(m, h, i) {
  const { x, z, w, d, roof } = h,
    y = land(x, z),
    H = h.h
  local(m, x, y, z, (i % 2 ? 0 : PI) + 0.093 * sin(i * 1.45))
  const trim = m.trim || m
  if (trim !== m) local(trim, x, y, z, (i % 2 ? 0 : PI) + 0.093 * sin(i * 1.45))
  const c = roof < 0.18 ? 0x764330 : roof < 0.72 ? 0x3c4754 : 0x385353
  const awning = [0x276068, 0x975034, 0xc48d4a, 0x256968][i % 4]
  const r = rng(218 + i)
  const family = (floor(roof * 17) + i) % 4
  const cedar = family === 1 ? 0x8b4f32 : 0x5a3225
  const frame = family === 2 ? 0x376161 : 0x76442a
  // Flush insets have no hidden backs. Spend the saved triangles on the
  // timber bays, shutters, fabric canopies, planters and dormer lights.
  const pane = (side, sign, u, v, out, width, height, col, k = 9) => {
    const p = (a, b) =>
      side ? m.f(sign * out, v + b * height, u + a * width) : m.f(u + a * width, v + b * height, sign * out)
    const group = k !== 31 && (width < 0.5 || height < 0.2) ? trim : m
    const start = group.v.length
    const centre = p(0, 0),
      origin = m.f(0, v, 0)
    group.quad(
      p(-0.5, -0.5),
      p(0.5, -0.5),
      p(0.5, 0.5),
      p(-0.5, 0.5),
      col,
      k,
      centre.map((x, j) => x - origin[j]),
    )
    if (k === 31) {
      // Fractional material encodes the local window corners. The
      // shader reconstructs the interior perspective in pane space.
      let n = start + 9
      for (const flag of [0, 1, 3, 0, 3, 2]) {
        group.v[n] += (flag + 1) / 8
        n += 10
      }
    }
  }
  const garden = ([x, y, z]) => [x, y - R, -z]
  const lamp = () => (r() < 0.22 ? 0x446570 : mix(0xd8772e, 0xffcd75, r()))
  function sill(s, x, y, width) {
    const pos = (a, v, t) => m.f(x + a * width, y + v, s * (d + t))
    const p = pos(-0.5, 0, 0.49),
      q = pos(0.5, 0, 0.49)
    trim.quad(p, q, pos(0.5, -0.24, 0.43), pos(-0.5, -0.24, 0.43), frame, 9)
    trim.quad(p, q, pos(0.5, 0, 0), pos(-0.5, 0, 0), 0xca9458, 9, up)
    for (let j of [-0.5, 0.5])
      trim.quad(pos(j, 0, 0.49), pos(j, 0, 0), pos(j, -0.24, 0), pos(j, -0.24, 0.43), cedar, 9)
  }
  // The dry-stone footing continues under the veranda on the downslope side.
  m.rect(0, -1.92, 0, w * 2 + 0.56, 4.28, d * 2 + 0.38, 0x89755c, 6)
  m.rect(0, 0.45, 0, 2 * w + 0.61, 0.16, 2 * d + 0.46, 0x81583c, 9)
  for (const s of [-1, 1]) {
    pane(true, s, 0, 1.72, w + 0.17, 5, 1.77, iron)
    for (let l = -1; l <= 1; l++) pane(true, s, l * 1.52, 1.7, w + 0.213, 1.32, 1.39, lamp(), 31)
    m.rect(s * (w + 0.28), 3, 0, 1.4, 0.28, d * 2 + 0.4, 0x764a30)
    for (let v = 5.45; v < H; v += 3.2) {
      pane(true, s, 0, v, w + 0.17, 7.1, 1.78, iron)
      for (let j = -2; j <= 2; j++) pane(true, s, 1.35 * j, v, w + 0.22, 1.19, 1.43, lamp(), 31)
    }
    pane(true, s, 0, H + 1.66, w + 1.045, 2.9, 1.12, iron)
    pane(true, s, 0, H + 1.66, w + 1.095, 2.67, 0.93, lamp(), 31)
  }
  m.rect(0, H / 2, 0, 2 * w, H, 2 * d, mix(0x966244, 0xf3d09c, roof), 9)
  for (let s of [-1, 1]) {
    m.rect(s * w, H / 2, 0, 0.26, H, 2 * d + 0.42, 0x59372c)
    trim.rect(0, 0.09, s * (d + 1), 3.25, 0.27, 2, 0x96795d, 6)
    trim.rect(0, 0.244, s * (d + 0.39), 2.48, 0.156, 0.87, 0xca9868, 9)
    pane(false, s, 0, 1.49, d + 0.06, 1.91, 2.83, iron)
    pane(false, s, 0, 1.33, d + 0.08, 1.48, 2.66, 0x875233)
    pane(false, s, 0, 2.13, d + 0.1, 1.18, 0.72, lamp(), 31)
    for (const j of [-1, 1]) {
      trim.rect(j * 1.07, 1.44, s * (d + 0.72), 0.16, 2.87, 0.16, 0x7b4829, 9)
      pane(false, s, j * (w - 0.33), H * 0.5, d + 0.05, 0.23, H, 0x543122)
    }
    // Rolled canvas over painted timber braces.
    const apron = (a, t) =>
      m.f(a * (1.42 + 0.31 * t), 3.37 - 0.54 * t - 0.144 * sin(t * PI), s * (d + t * 1.88))
    for (let j = 0; j < 3; j++)
      m.quad(apron(-1, j / 3), apron(1, j / 3), apron(1, (j + 1) / 3), apron(-1, (j + 1) / 3), awning, 4, up)
    for (const j of [-1, 1]) {
      trim.rod([j * 1.06, 2.18, s * (d + 0.72)], [j * 1.48, 2.78, s * (d + 1.8)], 0.076, cedar, 4, 9)
      pane(false, s, j * 0.795, 1.55, d + 0.17, 0.135, 2.65, 0xae7741)
    }
    pane(false, s, 0, 2.63, d + 0.185, 1.83, 0.135, brass)
    pane(false, s, 0, 2.7, d + 1.88, 3.46, 0.26, awning, 4)
    pane(false, s, 0, 2.623, d + 1.89, 3.46, 0.046, 0xf8c986)
    const latch = (i % 2 ? 1 : -1) * s
    trim.rect(0.51 * latch, 1.11, s * (d + 0.12), 0.113, 0.33, 0.078, iron)
    trim.rod([0.51 * latch, 1.16, s * (d + 0.18)], [0.296 * latch, 1.16, s * (d + 0.18)], 0.042, brass, 4)
    for (const j of [-1, 1]) {
      // Mount the light directly below the beam. The sill projects past the wall.
      lantern(trim, 1.32 * j, 2.006, s * (d + 1.17), 0.157, 0.518, 0xffb050, 5)
      trim.cone(j * 1.32, 2.524, s * (d + 1.17), 0.19, 0.374, cedar, 5, 0.046)
      trim.cone(j * 1.32, 1.94, s * (d + 1.17), 0.078, 0.07, iron, 5, 0.17)
    }

    for (let j = -1; j <= 1; j += 2) {
      pane(false, s, w * 0.59 * j, 1.85, d + 0.09, 1.86, 1.74, 0x422d26)
      pane(false, s, w * 0.59 * j, 1.85, d + 0.135, 1.54, 1.45, lamp(), 31)
      sill(s, w * 0.59 * j, 1.12, 2.02)
      pane(false, s, w * 0.59 * j, 2.74, d + 0.2, 2.14, 0.14, cedar)
      for (const l of [-1, 1]) pane(false, s, w * 0.59 * j + l * 1.12, 1.86, d + 0.12, 0.38, 1.61, awning)
      if (r() < 0.72)
        for (const q of [-0.43, 0, 0.43])
          tuft(
            trim,
            ...garden(m.f(w * 0.59 * j + q, 1.07, s * (d + 0.35))),
            0.98,
            0.4 + r() * 0.36,
            2,
            mix(0x395b24, 0xadc242, r()),
            r,
            2,
          )
    }
    if (H > 6) {
      m.rect(0, 4, s * d, w * 2 + 1, 0.31, 2, 0x79462f)
      pane(false, s, 0, 5.55, d + 0.07, w * 1.7, 1.72, 0x503329)
      if (H > 9) {
        pane(false, s, 0, 8.6, d + 0.08, w * 1.4, 1.59, 0x52352a)
        for (let j = -2; j <= 2; j++) pane(false, s, j * w * 0.267, 8.6, d + 0.14, w * 0.22, 1.28, lamp(), 31)
      }
      for (const j of [-1, 1]) {
        trim.rod([j * (w - 0.32), 2.98, s * d], [j * (w - 0.32), 3.9, s * (d + 0.96)], 0.15, cedar, 4, 9)
        trim.rect(j * (w - 0.23), 4.62, s * (d + 0.92), 0.18, 1.21, 0.18, cedar, 9)
      }
      m.rect(0, 5.06, s * (d + 0.94), 2 * w, 0.154, 0.185, 0xb98050, 9)
      for (let j = -5; j <= 5; j++) pane(false, s, w * 0.19 * j, 4.52, d + 0.95, 0.104, 1, 0x70462a)

      for (let j = -1; j <= 1; j++) pane(false, s, w * 0.535 * j, 5.55, d + 0.14, w * 0.334, 1.38, lamp(), 31)
    }
  }
  // Four profiles share the same structural span. The river side has
  // a deep overhang, with metal edge caps following the actual curve.
  const shape = (t) => {
    const q = abs(t)
    if (family === 1) return 3.01 * (1 - q) + 0.32 * sin(PI * q)
    if (family === 2) return 2.18 * (1 - q * q) + 0.46 * smoothRoof(q)
    if (family === 3) return 2.81 * (1 - q) + 0.65 * sin(PI * q)
    return 2.6 * cos(t * PI * 0.5)
  }
  function smoothRoof(q) {
    return max(0, 1 - q * 4)
  }
  const p = (u, t) => m.f(u * (w + 1.04), H + 0.87 + shape(t), t * (d + 1.29))
  for (let j = -4; j < 4; j++) {
    const t = j / 4,
      v = t + 0.25
    m.quad(p(-1, t), p(-1, v), p(1, v), p(1, t), c, 30, up)
    for (let s of [-1, 1]) {
      m.tri(p(s, t), p(s, v), m.f(s * (w + 0.18), H - 0.6, 0), 0x926341, 9)
      if (family !== 1) {
        const shift = (pt, h) => [pt[0], pt[1] + h, pt[2]]
        const z = 0.62 * s
        trim.quad(
          shift(p(z, t), 0.044),
          shift(p(z + 0.021, t), 0.044),
          shift(p(z + 0.021, v), 0.044),
          shift(p(z, v), 0.044),
          0xa78052,
          0,
          up,
        )
      }
    }
  }
  m.rect(0, H + 0.33, 0, w * 2 + 1.89, 1.09, d * 2 + 0.72, cedar, 9)
  m.rect(0, H + 0.88 + shape(0), 0, w * 2 + 2.56, 0.24, 0.356, family === 2 ? teal : brass)
  for (const s of [-1, 1]) {
    m.rect(0, H + 0.76, s * (d + 1.21), 2 * w + 2.16, 0.32, 0.24, frame, 9)
    trim.rect(0, H + 0.56, s * (d + 1.18), w * 2 + 2.37, 0.094, 0.17, brass)
    for (let k = -3; k <= 3; k++) {
      const x = k * w * 0.31
      const a = (u, t) => m.f(x + u, H + t, s * (d + 1.17))
      trim.quad(a(-0.103, 0.54), a(0.103, 0.54), a(0.067, 0.16), a(-0.067, 0.16), 0xc58d5a, 9)
    }
  }
  if (family === 2 || family === 0) {
    const z = family === 2 ? -0.2 : 0.1
    m.rect(z, H + 3.48, 0, w * 0.96, 1.45, 2.19, 0x5a4833, 9)
    for (const s of [-1, 1]) pane(false, s, z, H + 3.75, 1.15, w * 0.83, 0.63, 0xffb257, 31)
    m.rect(z, H + 4.23, 0, w * 1.23, 0.31, 2.91, slate, 30)
    m.rect(z, H + 4.39, 0, w * 1.28, 0.128, 2.96, 0xb87e4c)
  }
  // A low open arcade on the river frontage. The deck runs to the
  // outer posts, rather than hanging from a row of isolated window bays.
  const front = x <= towns[h.town].x - 46
  if (front) {
    const f = i % 2 ? -1 : 1
    const post = w + 2.13
    m.rect(f * (w + 1.05), -0.48, 0, 2.66, 1.13, d * 2 + 0.82, 0x8f7251, 6)
    for (let k = -2; k <= 2; k++) {
      const t = k * d * 0.5
      m.rect(f * post, 1.56, t, 0.14, 3.16, 0.18, cedar, 9)
      m.rod([f * post, 2.1, t], [f * (post - 0.64), 3.18, t], 0.126, 0x8c5936, 4, 9)
      if (k % 2 === 0) {
        lantern(m, f * post, 2.12, t, 0.22, 0.5, 0xffae4e)
        trim.cone(f * post, 2.031, t, 0.14, 0.095, iron, 6, 0.235)
        m.cone(f * post, 2.62, t, 0.28, 0.19, brass, 6, 0.18)
      }
    }
    const canopy = (a, t) =>
      m.f(f * (w + 0.04 + 3.11 * t), 3.63 - 0.77 * t - 0.146 * sin(PI * t), a * (d + 0.53))
    for (let j = 0; j < 4; j++)
      m.quad(
        canopy(-1, j / 4),
        canopy(1, j / 4),
        canopy(1, (j + 1) / 4),
        canopy(-1, (j + 1) / 4),
        awning,
        4,
        up,
      )
    m.rect(f * (w + 3.15), 2.82, 0, 0.11, 0.19, d * 2 + 1.08, 0xdb9b5c)
    const ivy = rng(4662 + i)
    for (let j = 0; j < 18; j++)
      tuft(
        m,
        ...garden(m.f(f * (w + 2.02), 2.98, (ivy() - 0.5) * 2 * d)),
        2.4,
        1.04 + ivy() * 0.8,
        2,
        mix(0x254f24, 0x91a538, ivy()),
        ivy,
      )
  }
  // The balconies face west onto the valley.
  const f = i % 2 ? -1 : 1
  for (let j = 0; j < Math.floor(H / 3); j++) {
    const t = 0.27 + 3.2 * j
    m.rect(f * (w + 0.68), t, 0, 2.13, 0.22, 2 * d + 0.9, 0x814827, 9)
    m.rect(f * (w + 1.68), t + 0.87, 0, 0.114, 0.13, 2 * d + 0.94, 0xe8af65)
    for (const s of [-1, 1]) {
      const top = j === floor(H / 3) - 1
      const height = top ? 1.05 : 3.2
      if (top) m.rect(f * (w + 0.82), t + 0.87, s * d, 1.67, 0.118, 0.132, 0xd1a16e, 9)
      m.rect(f * (w + 1.61), t + height * 0.5, s * d, 0.24, height, 0.24, cedar, 9)
      trim.rod(
        [f * (w + 0.09), t - 1.19, s * (d - 0.36)],
        [f * (w + 1.48), t - 0.1, s * (d - 0.36)],
        0.13,
        cedar,
        4,
        9,
      )
      if (j === 0) m.rect(f * (w + 1.48), -1.33, s * d, 0.53, 3.31, 0.52, 0x8c7763, 6)
    }
    if (j > 0) {
      for (let a = -4; a <= 4; a++) pane(true, f, a * 0.964, t + 0.45, w + 1.68, 0.095, 0.91, cedar)
      if (i % 3 !== 0) {
        pane(true, f, 1.4, t + 0.64, w + 1.72, 1.83, 0.45, 0x795031)
        for (let a = -1; a <= 1; a++)
          tuft(trim, ...garden(m.f(f * (w + 1.72), t + 0.74, 1.4 + 0.55 * a)), 1.53, 0.86, 2, 0x749038, r)
      }
    }
  }
  if (i % 3 === 0) {
    m.rect(w * 0.67, H + 2.3, 1, 0.96, 4.6, 1.04, slate, 26)
    m.rect(w * 0.67, H + 4.5, 1, 1.21, 0.2, 1.18, brass)
  }
  // A sunshade over the valley-facing balcony. Vary its spread
  // and colour by household, leaving some balconies uncovered.
  if (i % 4 && !front) {
    const span = 1.83 + 1.2 * r()
    const sail = (u, t) => m.f(f * (w + 0.12 + t * 2.29), 3.6 - 0.94 * t - 0.19 * sin(t * PI), span * u)
    for (let j = 0; j < 3; j++)
      m.quad(sail(-1, j / 3), sail(1, j / 3), sail(1, (j + 1) / 3), sail(-1, (j + 1) / 3), awning, 9, up)
    pane(true, f, 0, 2.52, w + 2.41, span * 2, 0.29, awning)
    pane(true, f, 0, 2.46, w + 2.42, span * 2, 0.062, ivory)
    for (let j = -3; j <= 3; j++) pane(true, f, j * 1.18, 0.69, w + 1.62, 0.098, 0.87, 0x886042)
  }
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
  local(m, 0, 8, 253)
  m.rect(0, -0.51, 0, 168, 1, 7, slate)
}
export function quarter(m, i, endPart) {
  buildings.forEach((b, j) => {
    if (b.town === i) {
      residence(m, b, j)
      endPart?.()
    }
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
  // Hanging pennants, hammered copper eaves and a faceted glass dial.
  for (let i = 0; i < 4; i++) {
    local(m, x, land(x, z), z, PI * 0.5 * i)
    for (const s of [-1, 1]) {
      m.rect(s * 1.76, 4.92, 3.47, 0.18, 3.18, 0.17, brass, 9)
      m.rect(s * 1.76, 4.96, 3.62, 0.86, 2.54, 0.07, teal, 9)
      m.rect(s * 1.76, 3.94, 3.69, 0.88, 0.1, 0.04, amber)
      m.cone(s * 1.76, 4.6, 3.72, 0.29, 0.82, 0xefaf59, 4)
    }
    for (let j = 0; j < 12; j++) {
      const point = (a) => [1.47 * cos((a * PI) / 6), 8.28 + 1.47 * sin((a * PI) / 6), 3.46]
      m.rod(point(j), point(j + 1), 0.106, brass, 4)
    }
    for (let j of [-1, 1]) m.rod([0, 8.28, 3.53], [j * 0.72, 8.97, 3.53], 0.09, ivory, 4)
  }
  for (let j = -4; j <= 4; j++) {
    const u = x + j * 11,
      v = land(u, z)
    local(m, u, v, z)
    m.rect(0, 1.86, 6, 0.17, 3.9, 0.17, iron)
    m.cone(0, -0.67, 6, 0.32, 1.5, slate, 8, 0.21)
    m.cone(0, 3.7, 6, 0.45, 0.2, brass, 8, 0.5)
    lantern(m, 0, 3.9, 6, 0.41, 1, amber)
    for (let k = 0; k < 4; k++)
      m.rect(0.37 * cos((k * PI) / 2), 4.41, 6 + 0.37 * sin((k * PI) / 2), 0.06, 1.07, 0.06, iron)
    if (j % 3 === 0) {
      m.rect(0, 0.62, -4, 3.21, 0.23, 1.35, 0x965231, 9)
      m.rect(0, 1.15, -4.58, 3.25, 0.88, 0.16, 0x865233, 9)
      for (let s of [-1, 1]) m.rect(s, 0.31, -4, 0.22, 0.66, 1.25, slate)
    }
    m.cone(0, 4.9, 6, 0.54, 0.37, slate)
    if (j < 4) {
      const rise = land(u + 11, z) - v
      const pt = (t) => [11 * t, 5.04 + t * rise - 0.78 * sin(t * PI), 6]
      for (let a = 0; a < 6; a++) m.rod(pt(a / 6), pt((a + 1) / 6), 0.035, iron, 3)
      for (let a of [1, 3, 5]) {
        const [X, Y, Z] = pt(a / 6)
        m.rod([X, Y, Z], [X, Y - 0.33, Z], 0.027, brass, 3)
        lantern(m, X, Y - 0.62, Z, 0.147, 0.32, 0xffb95b, 5)
        m.cone(X, Y - 0.32, Z, 0.18, 0.092, iron, 5, 0.091)
      }
    }
    if (j && j % 2 === 0) {
      const h = land(u, z - 6),
        r = rng(67 + j)
      tree(m, u, h, z - 6, r, true)
      local(m, u, h, z - 6)
      m.cone(0, -0.19, 0, 1.36, 0.49, 0x7f7362, 8, 1.21, 26)
      m.cone(0, 0.31, 0, 1.08, 0.05, 0x503927, 8, 1.06, 9)
      for (let k = 0; k < 14; k++) {
        const a = k * 0.449
        tuft(
          m,
          u + 0.78 * cos(a),
          h + 0.29,
          z - 6 + 0.78 * sin(a),
          0.95,
          0.41 + r() * 0.33,
          2,
          k % 3 === 0 ? 0xa84926 : 0x698339,
          r,
        )
      }
    }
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
      m.quad(m.f(...a), m.f(...b), m.f(...c), m.f(...d), mix(0x739342, 0xc5e6ee, j * 0.21), 3.5, up)
      m.rod(a, d, 0.22, ivory, 4)
      if (j === 0 || j === 2) m.rod(a, b, 0.19, j === 0 ? amber : ivory, 4)
      if (j === 0) m.rod([a[0], 1.25, a[2]], [b[0], 1.25, b[2]], 0.19, 0xffbc56, 3, 17)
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
}
export function outposts(m) {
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
}
export function remains(m) {
  local(m, wreck.x, land(wreck.x, wreck.z), wreck.z)
  for (let i = -1; i <= 1; i++) {
    const y = i === 0 ? 76 : i > 0 ? 38 : 51
    m.rod([i * 25, -25, 0], [i * 25 + 54, y, -12], 11, slate, 7, 26)
    for (let l = 1; l <= 6; l++) {
      const u = l / 7
      const a = i * 25 + 54 * u,
        v = (y + 25) * u - 25,
        b = -12 * u - 10
      m.rod([a - 9, v + 6, b], [a + 10, v - 4, b], 1.1, l % 3 ? 0xbeb3a2 : brass, 4, 26)
      m.rod([a - 4, v + 4, b - 1], [a + 4, v, b - 1], 0.78, 0x98c8d5, 4, 17)
    }
    for (let k = 0; k < 7; k++) {
      const f = k / 7
      m.rod([i * 25 + f * 54 - 2, f * y, 2], [i * 25 + f * 54 + 4, f * y + y * 0.108, 1], 9, ivory, 6)
      m.rod([i * 25 + f * 54 - 12, f * y, 3], [i * 25 + f * 54 + 9, f * y - 3, 3], 1.5, iron, 5)
    }
    m.rod([i * 25 - 4, 10, 12], [i * 25 + 43, y * 0.88, 4], 8, slate, 5)
    m.rod([i * 25 + 40, y * 0.8, 6], [i * 25 + 50, y * 0.91, 7], 7, amber, 5)
  }
  // Exposed hoops and split cladding on the broken end of the ship.
  for (let j = 0; j < 22; j++) {
    const pt = (a) => [12 + 28 * cos(a), 25 + 28 * sin(a), 15]
    const a = j * 0.255
    if (j !== 6 && j !== 12) m.rod(pt(a), pt(a + 0.255), 1.45, 0x6c797d, 4, 26)
  }
  for (let i = 0; i < 14; i++) {
    const x = 48 + (i % 3) * 10,
      z = -184 + floor(i / 3) * 15
    local(m, x, land(x, z), z)
    m.rect(0, 0, 0, 9.8, 0.54, 14.8, 0xc89037)
    for (let j = 0; j < 5; j++) m.rect(1.9 * j - 3.8, 0.46, 0, 1.45, 0.63, 14.8, 0xe8bb48, 5.34)
  }
}

export function escarpment(m) {
  const r = rng(558),
    fault = rng(903)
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
      // Split and tilt the exposed outer faces of the basalt. Buried
      // ends are open, with a chipped cap broken on the valley side.
      const foot = [],
        lip = [],
        tip = m.f(-s * w * 0.17, h + 0.18 * w, 0)
      for (let j = 0; j < 5; j++) {
        const a = ((j + fault() * 0.27) * TAU) / 5,
          u = w * cos(a),
          v = w * sin(a)
        foot.push(m.f(u * 1.49 - s * 1.5, -17, v * 1.71))
        lip.push(m.f(u * (0.63 + 0.54 * fault()), h + w * (0.25 * abs(sin(a)) - 0.52 * fault()), v * 0.94))
      }
      for (let j = 0; j < 5; j++) {
        const k = (j + 1) % 5
        const n = [lip[j][0] - x, 0, lip[j][2] + z]
        m.quad(foot[j], foot[k], lip[k], lip[j], col, 18, n)
        m.tri(lip[j], lip[k], tip, col, 18, up)
      }
      if (i % 3 === 0) tuft(m, x, y + h - 0.52, z, w * 1.9, 1.2 + fault() * 2.7, i % 2 ? 3 : 1, 0x778431, r)
    }
  for (let i = 0; i < 490; i++) {
    const z = r() * 202 - 98,
      x = 40 + r() * 159,
      y = land(x, z)
    // Keep mature crowns outside the new porches and balcony overhangs.
    if (
      y < 4 ||
      buildings.some((b) => abs(x - b.x) < b.w + 5 && abs(z - b.z) < b.d + 3.65) ||
      abs(z + 52) < 10 ||
      abs(z + 96) < 8 ||
      (x < 70 && z < 70 && z > -35)
    )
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
    const crop = r() < 0.42 ? mix(0x718031, 0x9dba41, r()) : mix(0xbf9033, 0xeeae38, r())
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
      if (j === 2 && r() < 0.67 && x > 31 && y > 5.6) {
        if (buildings.some((b) => abs(x - b.x) < b.w + 5 && abs(-z - b.z) < b.d + 3.65)) r()
        else tuft(m, x, y - 0.25, -z, 5, 6, 1, 0x7d8f20, r)
      }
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
    if (i % 3 === 0 && h > 4) tuft(m, x, h + 0.91 * size * 0.16, z, 4.3, 3.6, 1, 0x8c9128, r)
  }
  for (let i = 0; i < 209; i++) {
    const x = -42 - r() * 42,
      z = r() * 181 - 68
    const y = land(x, z)
    if (
      y < 4 ||
      Math.abs(z - 48) < 24 ||
      blocked(x, z) ||
      abs(land(x + 2, z) - land(x - 2, z)) > 3.3 ||
      abs(land(x, z + 2) - land(x, z - 2)) > 3.3
    )
      continue
    tuft(m, x, y - 0.42, z, 4 + r() * 6, 4 + r() * 9, y > 40 ? 0 : 1, mix(0x174138, 0x829732, r()), r)
  }
  // Riparian reeds, clusters of willows and low outcrops beyond
  // the lip of the landing site. Avoid both the bridge and the canal.
  const bank = rng(841)
  for (let j = 0; j < 171; j++) {
    const z = bank() * 91 - 71,
      x = river(z) - 20 - bank() * 20
    const y = land(x, z)
    if (y < 2.3 || y > 14 || abs(y - land(x + 1.4, z)) > 1.8) continue
    if (j % 5 === 0) slab(m, bank, x, y - 0.27, z, 2.1, 1.7, 3.4)
    else if (j % 3 === 0 && y > 4) tuft(m, x, y - 0.37, z, 4.5, 4.4 + bank() * 2, 1, 0x677a29, bank)
    else tuft(m, x, y - 0.38, z, 3 + bank() * 3, 1.7 + bank(), 3, mix(0x525b21, 0xb89c37, bank()), bank)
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
