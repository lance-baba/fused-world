import { TAU, rng, mix } from '../view/mesh.js'
import {
  orchard,
  landing,
  ready,
  springs,
  terrain,
  ground,
  houses,
  cell,
  X,
  Z,
  bridgeY,
  bridge,
  goods,
  spill,
  interior,
  top,
  closed,
  N,
  W,
  floor,
  wet,
} from './world.js'
const { sin, cos, min, max, abs, hypot, PI } = Math
export const R = 1024,
  up = [0, 1, 0],
  at = (x, y, z) => [x, R + y, -z]
const pine = 0x164d51,
  sea = 0x257a79,
  blue = 0x213855,
  iron = 0x483139,
  wood = 0x844232,
  honey = 0xc37b3b,
  brass = 0xffbf58,
  cream = 0xffe7b4,
  lime = 0xfff1cf,
  sun = 0xff6537,
  glow = 0xffbb47,
  tile = 0xbb482b,
  ore = 0x415466
const roofs = [tile, sea, 0x374f82]
export function local(m, x, y, z, a = 0) {
  const c = cos(a),
    s = sin(a)
  // Local positive depth faces the door.
  m.f = (u, v, w) => at(x - c * u + s * w, y + v, z + s * u + c * w)
  m.up = up
  return m
}
function lamp(m, x, y, z, h = 0.21) {
  m.cone(x, y - h, z, h * 0.71, h * 0.65, glow, 6, h, 17)
  m.cone(x, y - h * 0.35, z, h, h * 1.14, 0xffd05d, 6, h * 0.68, 17)
  m.rect(x, y + h * 0.9, z, h * 1.52, h * 0.29, h * 1.52, iron)
  m.rod([x, y + h, z], [x, y + h * 2, z], 0.018, brass, 4)
}
function pane(m, x, y, z, side = false) {
  const box = (off, up, w, h, d, c, k) =>
    side ? m.rect(x, y + up, z + off, d, h, w, c, k) : m.rect(x + off, y + up, z, w, h, d, c, k)
  box(0, 0, 1.32, 1.54, 0.13, wood)
  box(0, 0, 1.11, 1.36, 0.15, 0xffbd70, 30)
  box(0, 0.2, 1.14, 0.065, 0.18, wood)
  box(0, 0, 0.06, 1.42, 0.19, wood)
  box(0, -0.77, 1.53, 0.084, 0.37, honey)
}
function roof(m, y, w, d, h, c, detail = true) {
  // Swept hip trusses, a curved lip and double ceramic ridge.
  const p = (u, v, s) =>
    m.f(
      u * (w - v * 0.83),
      y + h * (0.72 * v + 0.28 * v * v) + (0.14 + 0.21 * (1 - v)) * u ** 6,
      s * d * (1 - v),
    )
  for (const s of [-1, 1]) {
    const rows = detail ? 4 : 1
    for (let j = 0; j < rows; j++) {
      const v = j / rows,
        t = (j + 1) / rows
      for (let i = 0; i < 6; i++) {
        const a = i / 3 - 1,
          b = (i + 1) / 3 - 1
        m.quad(
          p(a, v, s),
          p(b, v, s),
          p(b, t, s),
          p(a, t, s),
          mix(c, 0xffb661, 0.034 * ((i + j) % 3) + j * 0.039),
          26,
          up,
        )
      }
      for (const u of [-1, 1]) m.tri(m.f(u * w, y + 0.32, 0), p(u, v, s), p(u, t, s), mix(c, iron, 0.31))
    }
    m.rect(0, y, s * d, 2 * w, 0.19, 0.19, wood)
    if (detail) {
      m.rect(0, y - 0.095, s * (d + 0.019), 2 * w, 0.052, 0.21, brass)
      for (let i = -6; i <= 6; i++) {
        const q = i / 6
        const a = m.f
        m.f = (...p) => p
        m.rod(pLocal(a, q, 0, s), pLocal(a, q, 0.5, s), 0.05, mix(c, cream, 0.18), 3)
        m.rod(pLocal(a, q, 0.5, s), pLocal(a, q, 1, s), 0.05, mix(c, cream, 0.18), 3)
        m.f = a
      }
    }
  }
  function pLocal(f, u, v, s) {
    return f(
      u * (w - v * 0.83),
      y + h * (0.72 * v + 0.28 * v * v) + (0.14 + 0.21 * (1 - v)) * u ** 6 + 0.027,
      s * d * (1 - v),
    )
  }
  m.rect(0, y + h + 0.055, 0, w * 2 - 1.28, 0.22, 0.31, c)
  for (const s of [-1, 1]) m.cone(s * (w - 0.7), y + h, 0, 0.146, 0.68, brass, 6)
}
function house(m, a) {
  const { x, z, r, c, i } = a,
    b = ground(x, z)
  local(m, x, b, z, r * PI * 0.5)
  const tint = roofs[c],
    facade = [0xffda9c, 0xfde5bd, 0xe6c49e][i % 3]
  m.rect(0, -0.073, 0, 6.5, 0.21, 6.5, 0xb77951, 9)
  for (const s of [-1, 1]) {
    m.rect(s * 3.11, 1.72, 0, 0.22, 3.45, 6.44, facade)
    m.rect(s * 2.18, 1.68, 3.1, 2.02, 3.43, 0.24, facade)
    for (const j of [-3, 0, 3]) m.rect(3.22 * s, 1.8, j, 0.26, 3.7, 0.26, wood)
    for (const t of [-1, 1]) pane(m, s * 3.26, 1.75, t * 1.49, true)
    pane(m, s * 2.13, 1.72, 3.26)
    m.rect(1.14 * s, 1.61, 3.17, 0.22, 3.25, 0.3, iron)
    m.rect(s * 3.19, 0.42, 0, 0.31, 0.62, 6.43, ore)
    m.rect(2.16 * s, 0.42, 3.17, 2.1, 0.62, 0.31, ore)
    lamp(m, 1.35 * s, 2.66, 3.74)
  }
  m.rect(0, 1.78, -3.1, 6.41, 3.56, 0.26, facade)
  for (const s of [-1, 1]) {
    pane(m, s * 1.56, 1.77, -3.25)
    m.rect(s * 1.54, 2.73, -3.54, 2.03, 0.135, 0.83, tint)
  }
  m.rect(0, 0.37, -3.21, 6.51, 0.56, 0.22, ore)
  m.rect(0, 1.81, -3.25, 0.19, 3.43, 0.17, wood)
  m.rect(0, 3.08, 3.17, 6.64, 0.72, 0.3, wood)
  m.rect(0, 3.02, 3.38, 1.78, 0.59, 0.1, tint)
  m.rect(0, 3, 3.45, 1.43, 0.068, 0.06, brass)
  m.rect(0, 3.42, 0, 7.1, 0.25, 7.03, iron)
  const tall = i % 3 === 1 || i === 12
  if (tall) {
    m.rect(0, 4.81, 0, 5.94, 2.69, 5.9, facade)
    for (const s of [-1, 1]) {
      for (const k of [-2.82, 0, 2.82]) m.rect(k, 4.78, s * 2.97, 0.21, 2.83, 0.22, wood)
      for (const k of [-1, 1]) pane(m, k * 1.42, 4.8, s * 3.01)
      m.rect(s * 2.99, 4.81, 0, 0.13, 2.67, 0.24, wood)
      m.rect(0, 3.79, s * 3.36, 6.87, 0.19, 1.11, tint)
    }
  }
  const y = tall ? 6.16 : 3.62
  roof(m, y, 3.83, 3.87, 1.96, tint)
  m.rect(1.89, y + 1.62, -1.19, 0.8, 2.61, 0.86, ore)
  m.rect(1.89, y + 2.97, -1.19, 0.98, 0.25, 1.06, cream)
  if (i === 12) spire(m, 0, y + 1.9, 0, 2.13, 11, 0x1b6267)
  // Open workshops, distinct workbenches, goods and suspended lamps.
  m.rect(0, 0.57, -2.32, 3.46, 1.04, 1.02, wood, 9)
  m.rect(0, 1.12, -2.32, 3.8, 0.14, 1.17, honey)
  for (let j = 0; j < 4; j++) {
    const u = j * 0.85 - 1.26
    if (i % 3 === 1)
      for (let k = 0; k < 3; k++)
        m.rect(u, 1.24 + k * 0.17, -2.24, 0.75, 0.16, 0.83, [sun, sea, brass][(k + j) % 3])
    else {
      m.cone(u, 1.16, -2.3, 0.23, 0.46, i % 3 ? tint : 0xd7ae70, 7, 0.34)
      m.cone(u, 1.59, -2.3, 0.34, 0.22, honey, 7, 0.21)
      m.cone(u, 1.79, -2.3, 0.22, 0.04, cream, 7, 0.23)
    }
  }
  m.rect(0, 0.051, 0.35, 2.84, 0.04, 2.4, tint)
  m.rect(0, 0.077, 0.35, 2.58, 0.018, 2.21, brass)
  m.rect(0, 0.092, 0.35, 2.43, 0.017, 2.08, tint)
  lamp(m, 0, 2.69, 0, 0.32)
  for (const j of [-1, 1]) {
    m.rect(j * 2.97, 2.41, -0.25, 0.09, 0.85, 1.9, tint)
    m.rect(j * 2.92, 2.14, -0.25, 0.075, 0.075, 1.86, brass)
    m.rect(j * 2.95, 1.62, 1.72, 0.14, 1.36, 1.16, glow, 30)
    for (const u of [-1, 1]) m.rect(j * 2.82, 1.6, 1.72 + u * 0.59, 0.18, 1.63, 0.12, honey)
    m.rect(j * 2.82, 1.6, 1.72, 0.19, 0.12, 1.25, honey)
  }
  if (i === 1 || i === 6) {
    for (let j = 0; j < 6; j++) {
      const u = -2.38 + 0.26 * j
      m.rect(u, 2.35, -2.65, 0.23, 1.69, 0.08, [sea, sun, cream][j % 3])
      m.rect(u, 1.83, -2.58, 0.23, 0.15, 0.05, brass)
    }
  } else if (i === 3 || i === 4 || i === 5) {
    m.cone(0, 1.14, -2.46, 0.86, 1.32, ore, 8, 0.43)
    m.cone(0, 2.46, -2.46, 0.44, 1.06, iron, 8, 0.38)
    m.rect(0, 1.53, -1.79, 1.13, 0.74, 0.17, iron)
    m.rect(0, 1.51, -1.67, 0.91, 0.56, 0.13, glow, 17)
  } else {
    for (const u of [-1.9, 0, 1.9]) m.rect(u, 2.43, -2.69, 0.1, 1.52, 0.23, wood)
    m.rect(0, 2.16, -2.6, 4.36, 0.12, 0.72, honey)
    for (let j = 0; j < 11; j++) {
      const u = (j - 5) * 0.335
      if (i === 0 || i === 9) m.cone(u, 2.19, -2.54, 0.038, 0.73 - (j % 3) * 0.09, brass, 5, 0.135)
      else if (i === 2) m.cone(u, 2.23, -2.52, 0.14, 0.46, [sea, tile, cream][j % 3], 6, 0.084)
      else m.rect(u, 2.51, -2.54, 0.3, 0.56 + 0.07 * (j % 3), 0.43, [sea, wood, brass][j % 3])
    }
  }
}
function spire(m, x, y, z, r, h, c) {
  m.cone(x, y, z, r, h * 0.72, cream, 10, r * 0.77)
  for (let j = 0; j < 4; j++)
    m.cone(x, y + h * (0.11 + j * 0.196), z, r * 1.18, 0.42, j === 3 ? brass : c, 10, r * 1.15)
  for (let j = 0; j < 8; j++)
    m.rod(
      [x + sin((j * PI) / 4) * r * 0.87, y, z + cos((j * PI) / 4) * r * 0.87],
      [x + sin((j * PI) / 4) * r * 0.81, y + h * 0.89, z + cos((j * PI) / 4) * r * 0.81],
      r * 0.083,
      wood,
      5,
    )
  m.cone(x, y + h * 0.72, z, r * 0.77, h * 0.14, glow, 10, r * 0.77, 30)
  m.cone(x, y + h * 0.84, z, r * 1.48, h * 0.12, c, 10, r * 0.72)
  m.cone(x, y + h * 0.96, z, r * 0.72, h * 0.24, c, 10, 0.024)
  m.rod([x, y + h, z], [x, y + h * 1.32, z], 0.083, brass, 4)
  m.ball(x, y + h * 1.19, z, 0.18, 0.31, 0.18, brass)
}
export function terrace(m, g) {
  const rand = rng(421)
  for (let x = -48; x < 48; x += 2)
    for (let z = -48; z < 48; z += 2) {
      const p = (i, j) => at(i, terrain(i, j) - (g.structures[cell(i, j)]?.k === 7 ? 0.76 : 0), j)
      const path =
        abs(x + 11) < 2 ||
        abs(x - 11) < 2 ||
        abs(z + 1) < 2 ||
        abs(z - 5) < 2 ||
        abs(z - 19) < 2 ||
        abs(z + 19) < 2 ||
        abs(z - 33) < 2
      let c = path ? mix(0xb58c61, 0xf2ce8d, 0.21 + rand() * 0.21) : mix(0x5b9048, 0xacc555, rand() * 0.36)
      if (abs(x + 1) < 5) c = 0x31645c
      if (abs(x + 1) === 5 || abs(x + 1) === 7) c = 0x837763
      if (abs(x) > 36) c = 0x54805c
      const k = path ? 29 : 28
      m.tri(p(x, z), p(x + 2, z), p(x, z + 2), c, k, up)
      m.tri(p(x + 2, z + 2), p(x, z + 2), p(x + 2, z), c, k, up)
    }
}
function landscape(m) {
  const rand = rng(3211)
  // Folded skyline. Lobes continue across strata and snow fields.
  for (let row = 0; row < 3; row++) {
    const dist = 56 + row * 44
    for (let i = 0; i < 32; i++) {
      const a = ((i + rand() * 0.64) * TAU) / 32,
        x = sin(a) * dist,
        z = cos(a) * dist
      const w = (0.83 + rand() * 0.54) * (15 + row * 7)
      const h = (10 + rand() ** 1.7 * 32 + row * 12) * (abs(x) < 35 && z > 0 && row < 2 ? 0.54 : 1)
      local(m, x, -9, z, a)
      const rings = []
      for (let j = 0; j < 6; j++) {
        const v = j / 5
        rings.push(
          Array.from({ length: 11 }, (_, l) => {
            const b = (TAU * l) / 11,
              rr = w * (1 - v * 0.86) * (0.78 + 0.2 * rand() + 0.08 * sin(l * 6 + j))
            return m.f(rr * sin(b) + sin(a * 7) * w * v * 0.6, h * v + rand() * w * 0.112, rr * cos(b))
          }),
        )
      }
      for (let j = 0; j < 5; j++)
        for (let l = 0; l < 11; l++) {
          const k = (l + 1) % 11,
            top = rings[j + 1],
            base = rings[j]
          const stone = mix(0x304956, 0x837578, rand() * 0.51)
          const col =
            (h * (j + 1)) / 5 > 51 && row > 0 ? 0xf1f8ff : j === 4 || (j === 1 && i % 3) ? 0x39705e : stone
          m.quad(base[l], base[k], top[k], top[l], col, 18)
        }
    }
  }
  // A hanging citadel to the east. Aqueduct crests lead to the falls.
  for (let s of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const x = s * (12 + rand() * 42),
        z = 48 + rand() * 12,
        b = 9 + rand() * 11 + 8 * (s === 1 && j < 7)
      local(m, x, b, z)
      m.cone(0, -b, 0, 5.5, b, 0x907764, 7, 4.7)
      m.rect(0, 1.98, 0, 5.9, 3.99, 5.9, cream)
      roof(m, 3.96, 3.6, 3.56, 2.66, j % 3 ? tile : sea, false)
      if (j % 4 === 0) spire(m, 0, 5, 0, 1.82, 5 + rand() * 8, sea)
    }
    for (let j = 0; j < 8; j++) {
      const x = s * (9 + j * 7)
      local(m, x, 0, 46)
      m.rect(0, 7, 0, 1.62, 20, 1.69, 0xac8566)
      m.rect(0, 16.5, 0, 7.25, 1.39, 2.63, 0xe6c291)
      m.rect(0, 17.19, 0, 7.24, 0.34, 2.93, wood)
      m.rect(0, 17.73, -1.18, 7.12, 0.46, 0.33, honey)
      m.cone(0, 17.33, -1, 0.29, 1.01, brass, 6, 0.24)
      for (let k of [-1, 1]) m.rod([0, 11, 0], [k * 3.52, 15.96, 0], 0.74, 0xc7a883, 5)
    }
  }
  local(m, 0, 0, 57)
  m.rect(0, 13, 0, 20, 26, 7, ore)
  for (let i = -9; i <= 9; i++) {
    const h = 25 + cos(i * 0.71)
    m.rect(i, 12.5, -3.65, 1.06, h, 0.55, 0x238eaa, 21)
    m.rod([i, h * 0.96, -4], [i * 1.04, 6, -6], 0.55, i % 3 ? 0x8de5ec : 0xc5faff, 5, 21)
  }
}
function tree(m, x, y, z, h, type, r, near = true) {
  local(m, x, y, z, r() * 6.28)
  const tint = [0x24816b, 0xb73929, 0xde7724, 0x365839, 0x1a5253][type]
  m.cone(0, -0.5, 0, h * 0.061, h * 0.91, 0x52312c, 6, 0.02)
  if (type === 4) {
    for (let i = 0; i < (near ? 5 : 4); i++)
      m.cone(
        0,
        h * (0.17 + i * (near ? 0.143 : 0.18)),
        0,
        h * (0.24 - 0.032 * i),
        0.37 * h,
        mix(tint, 0x97cc69, i * 0.11),
        near ? 7 : 5,
        near ? 0.018 : 0,
        10.6,
      )
    return
  }
  for (let j = 0; j < (near ? 7 : 4); j++) {
    const a = j * 2.4,
      d = h * (j === 0 ? 0 : 0.18 + r() * 0.12),
      u = sin(a) * d,
      v = cos(a) * d,
      H = h * (0.62 + r() * 0.21 + (j === 0 ? 0.21 : 0))
    const q = h * (0.147 + r() * 0.07)
    if (near) m.rod([0, 0.31 * h, 0], [u, H, v], h * 0.023, wood, 4)
    const col = mix(tint, type === 1 ? sun : 0xffdc54, r() * 0.35)
    m.ball(u, H, v, q, q * 0.72, q * 0.9, col, 5, 10.86)
    if (near)
      for (let k = 0; k < 15; k++) {
        const a = k * 2.4,
          ang = (r() - 0.36) * 2.05
        const start = r() > 0.5 ? 0.002 : 0.502
        const pt = (x, y) => [
          ...m.f(
            u + q * (cos(a) * (0.61 + y * cos(ang)) - sin(a) * x),
            H + q * (sin(ang) * (0.38 + y) + 0.14 * cos(k)),
            v + q * (sin(a) * (0.61 + y * cos(ang)) + cos(a) * x),
          ),
          start + 0.49 * (x * 0.83 + 0.5),
          0.492 * (1 - y),
          0.6,
        ]
        const points = [pt(-0.59, 0), pt(0.59, 0), pt(0.59, 1), pt(-0.59, 1)]
        const leaf = mix(col, 0xffc844, r() * 0.23)
        for (const j of [0, 1, 2, 0, 2, 3])
          m.v.push(...points[j], (leaf >> 16) / 255, ((leaf >> 8) & 255) / 255, (leaf & 255) / 255, 19.69)
      }
  }
}
function woods(m) {
  const r = rng(3891)
  for (let i = 0; i < 155; i++) {
    const a = i * 2.4,
      d = 48 + 18 * r()
    const x = sin(a) * d,
      z = cos(a) * d
    if (abs(x) < 13) continue
    tree(m, x, 7 + r() * 12, z, 5 + r() * 14, i % 7 ? 4 : 3, r, false)
  }
  for (const [x, z, k, h] of orchard) tree(m, x, ground(x, z), z, h, k, r)
}
function crossings(m) {
  for (const s of [-1, 1])
    for (let z = -24; z <= 24; z += 2) {
      if (abs(abs(z) - 10) <= 2) continue
      local(m, s * 6, 0, z)
      for (let j = 0; j < 4; j++)
        m.rect(s * (1.62 - j * 0.41), 1.46 + j * 0.788, 0, 0.34, 0.82, 1.99, j % 2 ? 0x898278 : 0x757779, 18)
      m.rect(0, 4.3, 0, 1.11, 0.27, 1.99, 0xb49972)
      if (z % 4 === 0 && abs(z) % 20) {
        m.rect(0, 4.81, 0, 0.225, 1.19, 0.22, wood)
        m.cone(0, 5.42, 0, 0.209, 0.24, brass, 5, 0.05)
      }
    }
  for (const z of [-20, 0, 20]) {
    local(m, 0, 0, z)
    const w = z === 0 ? 1.93 : 1.63
    for (let i = -10; i < 10; i++) {
      const a = bridgeY(i),
        b = bridgeY(i + 1)
      m.quad(
        m.f(i, a, w),
        m.f(i, a, -w),
        m.f(i + 1, b, -w),
        m.f(i + 1, b, w),
        i % 2 ? 0x985839 : 0xb06845,
        9,
        up,
      )
      for (let s of [-1, 1]) {
        m.rod([i, a - 0.22, s * w], [i + 1, b - 0.22, s * w], 0.24, wood, 4)
        if (abs(i + 0.5) < 5) m.rod([i, a + 0.96, s * w], [i + 1, b + 0.96, s * w], 0.064, sun, 4)
      }
    }
    for (let x = -6; x <= 6; x += 3)
      for (let s of [-1, 1]) {
        m.rect(x, 4.84, s * w, 0.21, 1.8, 0.22, tile)
        lamp(m, x, 5.83, s * w, 0.183)
        if (x !== 0) m.rect(x, 1.72, s * w, 0.41, 5.62, 0.51, wood)
      }
    if (!z) {
      roof(m, 8.38, 5.56, 2.74, 1.61, sea)
      for (let x of [-4.5, -1.5, 1.5, 4.5])
        for (let s of [-1, 1]) m.rect(x, 6.52, s * 1.74, 0.25, 4.07, 0.24, tile)
    }
  }
  for (const [x, z] of [
    [-10, 0],
    [-12, 34],
  ]) {
    local(m, x, ground(x, z), z)
    for (const s of [-1, 1]) m.rect(s * 1.16, 1.83, 0, 0.17, 3.66, 0.18, tile)
    m.rect(0, 3.36, 0, 3.53, 0.24, 0.31, wood)
    m.rect(0, 3.61, 0, 3.1, 0.17, 0.29, brass)
    roof(m, 3.78, 2, 0.97, 0.69, sea)
    m.cone(0, 1.74, 0, 0.66, 1.26, 0xe9a138, 12, 0.28)
    m.cone(0, 1.69, 0, 0.74, 0.14, brass, 12, 0.69)
    m.rod([0, 2.8, 0], [0, 3.54, 0], 0.065, iron)
  }
}

function bazaar(m) {
  const rand = rng(71)
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = s * (16 + 4 * j),
        z = s === 1 ? -7 : -4
      local(m, x, ground(x, z), z, s === 1 ? PI : 0)
      for (const k of [-1, 1]) {
        m.rect(k * 1.55, 1.33, 0, 0.13, 2.72, 0.14, wood)
        lamp(m, k * 1.23, 2.21, 0.85, 0.15)
      }
      for (let i = 0; i < 7; i++) {
        const c = i % 2 ? cream : [tile, sea, honey][j]
        m.quad(
          m.f(i * 0.5 - 1.75, 2.94, -1.14),
          m.f(i * 0.5 - 1.25, 2.94, -1.14),
          m.f(i * 0.5 - 1.25, 2.54, 1.06),
          m.f(i * 0.5 - 1.75, 2.54, 1.06),
          c,
          0,
          up,
        )
        m.rect(i * 0.5 - 1.5, 2.43, 1.059, 0.495, 0.27, 0.05, c)
      }
      m.rect(0, 0.46, 0, 2.97, 0.91, 1.05, wood)
      m.rect(0, 0.94, 0, 3.15, 0.16, 1.14, honey)
      for (let i = 0; i < 19; i++)
        m.ball(
          -1.21 + (i % 7) * 0.41,
          1.11 + rand() * 0.09,
          ((i / 7) | 0) * 0.3 - 0.33,
          0.18,
          0.17,
          0.16,
          [sun, brass, 0x83ad42][j],
          4,
        )
    }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (9 + i * 4.51),
        z = s * 4.4
      local(m, x, ground(x, z), z)
      m.rect(0, 2.16, 0, 0.132, 4.48, 0.132, wood)
      lamp(m, 0, 4.73, 0, 0.34)
      if (i === 4) continue
      const p = (t) => [s * t * 4.51, 4.26 - 2.15 * t * (1 - t), 0]
      for (let k = 0; k < 9; k++) {
        const a = p(k / 9),
          b = p((k + 1) / 9),
          c = p((k + 0.5) / 9)
        m.rod(a, b, 0.022, wood, 3)
        m.tri(m.f(...a), m.f(...b), m.f(c[0], c[1] - 0.67, 0.16), [sea, sun, cream, brass][k % 4], 5.9)
      }
    }
  }
}
function flora(m, g) {
  for (const [j, a] of g.resources.entries()) {
    const r = rng(g.seed + 36 + j * 349)
    const x = a.x,
      z = a.z,
      y = ground(x, z)
    if (a.used) {
      local(m, x, y, z)
      if (a.kind === 'tree') {
        m.cone(0, 0, 0, 0.31, 0.36, wood)
        m.cone(0, 0.34, 0, 0.21, 0.04, honey, 7, 0.2)
      } else m.ball(0, 0.01, 0, 0.48, 0.22, 0.61, ore)
    } else if (a.kind === 'tree')
      tree(m, x, y, z, 4.83 + r() * 2.2, [0, 1, 4, 4, 2][(r() * 5) | 0], r, abs(x) < 30)
    else {
      local(m, x, y, z)
      for (let i = 0; i < 3; i++)
        m.ball(r() - 0.5, 0.41, r() - 0.5, 0.8, 0.74 + 0.56 * r(), 0.68, i ? 0x637077 : 0xa3bfc1, 5, 18)
      for (let i = 0; i < 5; i++) m.cone(r() - 0.5, 0.82, r() - 0.5, 0.106, r() * 0.68, 0xf9bc58, 4)
    }
  }
}
export function meadow(m, x0, z0, g) {
  const r = rng(1061 + cell(x0, z0))
  for (let i = 0; i < 3600; i++) {
    const x = x0 + 36 * r() - 18,
      z = z0 + 36 * r() - 18
    if (
      g.structures[cell(x, z)] ||
      abs(x) < 7.51 ||
      abs(x) > 43 ||
      abs(z) > 44 ||
      interior(x, z) ||
      abs(abs(x) - 11) < 1.55 ||
      abs(z) < 2.7 ||
      abs(abs(z) - 20) < 1.81 ||
      abs(z - 5) < 1.4
    )
      continue
    const h = ground(x, z) - 0.045,
      b = 0.18 + r() * 0.29
    for (let j = -1; j <= 1; j++) {
      const u = x + 0.082 * j
      m.tri(
        at(u - 0.044, h, z),
        at(u + 0.044, h, z),
        at(u + 0.126 * j, h + b * r() * 0.56 + b * 0.68, z + 0.107),
        mix(0x4a8838, 0xc9dd55, r() * 0.84),
        5.96,
        up,
      )
    }
    if (i % 7 === 0) {
      const a = at(x, h + b, z)
      for (let j = 0; j < 5; j++) {
        const f = (t) => at(x + 0.102 * cos(t), h + b + 0.07, z + 0.102 * sin(t))
        m.tri(a, f(j * 1.257), f((j + 1) * 1.257), [cream, sun, brass][i % 3], 5.8, up)
      }
    }
  }
}
export function blocks(m, g) {
  for (const [j, a] of spill.entries()) {
    local(m, a.x, ground(a.x, a.z), a.z)
    for (const s of [-1, 1]) {
      m.rect(s * 1.64, 1.5, 0, 0.66, 3.61, 1.5, ore)
      m.cone(s * 1.64, 3.29, 0, 0.43, 0.62, brass, 6)
    }
    m.rect(0, 3.15, 0, 4.2, 0.42, 1.63, tile)
    if (!g.cuts[j]) {
      for (let i = 0; i < 8; i++)
        m.ball((i % 3) - 1, 0.34 + 0.65 * ((i / 3) | 0), sin(i) * 0.32, 0.87, 0.91, 0.9, 0x636475, 6, 18)
      m.rect(0, 1.54, -0.94, 1.46, 0.21, 0.16, brass)
    } else m.rect(0, 1.36, 0, 2.65, 2.78, 0.94, 0x6beef3, 21)
  }
  for (const s of [-1, 1])
    for (const z of [10, -10]) {
      local(m, s * 6, 1.18, z)
      if (g.round === 0 && z < 0) {
        for (let i = -2; i <= 2; i++)
          m.rect(0, 1.46, i * 1.19, 1.8, 2.94, 1.161, i % 2 ? 0xa78464 : 0x896852, 18)
        for (const y of [0.29, 2.71]) m.rect(0, y, 0, 1.96, 0.23, 6, wood)
        for (let i = -1; i <= 1; i++) {
          m.rect(0, 1.5, i * 2, 2.02, 3.24, 0.26, tile)
          for (const j of [-1, 1])
            m.rod([1.01 * j, 0.46, i * 2 - 0.92], [1.01 * j, 2.65, i * 2 + 0.92], 0.091, wood, 4)
          m.rect(0, 3.03, i * 2, 2.12, 0.16, 1.97, honey)
        }
      } else
        for (const u of [-3, 3]) {
          m.rect(0, 1.84, u, 0.15, 3.87, 0.15, sun)
          for (let k = 0; k < 4; k++) m.rect(0, 0.57 + k * 0.83, u, 0.205, 0.26, 0.2, cream)
          m.tri(m.f(0, 3.82, u), m.f(1.39, 3.55, u), m.f(0, 3.21, u), sun, 5.91)
        }
    }
  if (g.river) granary(m, g)
  for (const a of houses) {
    const { x, z, i, r } = a
    local(m, x, ground(x, z), z, r * PI * 0.5)
    if (!g.found.includes(i)) {
      m.rect(0, 0.36, -1.36, 1.26, 0.69, 0.69, wood)
      m.rect(0, 0.74, -1.36, 1.27, 0.12, 0.71, brass)
      for (const s of [-1, 1]) m.rect(s * 0.42, 0.38, -1.36, 0.11, 0.89, 0.78, honey)
      m.cone(0, 0.97, -1.35, 0.125, 0.28, glow, 5, 0, 17)
    }
    if (i >= 3) continue
    for (let j = 0; j < g.rebuilt[i]; j++) {
      const q = j * 1.14 - 1.14
      m.rect(q, 3.88, 3.49, 0.81, 1.43, 0.06, [brass, sea, sun][i], 5.65)
      m.rect(q, 3.57, 3.55, 0.73, 0.094, 0.05, cream)
      lamp(m, q, 3.01, 3.59, 0.174)
    }
  }
}
export function part(m, i, b) {
  const x = X(i),
    z = Z(i),
    y = ground(x, z),
    h = top(b, i) - y,
    k = b.k
  local(m, x, y, z, b.r * PI * 0.5)
  if (k === 11) {
    for (const s of [-1, 1]) m.rect(0.78 * s, 0.73, 0, 0.22, 1.62, 1.11, wood)
    for (let j = 0; j < 4; j++) m.rect(0, 0.17 + j * 0.34, 0, 1.99, 0.335, 0.94, j % 2 ? wood : honey, 9)
    m.rect(0, 1.41, 0, 2, 0.12, 1.17, sea)
  } else if (k === 9) {
    m.rect(0, 0.097, 0, 1.92, 0.24, 1.92, 0x673c26)
    for (const s of [-1, 1]) m.rect(0.9 * s, 0.19, 0, 0.137, 0.38, 2, honey)
    for (let j = 0; j < 5; j++) {
      const x = sin(j * 2.4) * 0.64,
        z = cos(j * 2.4) * 0.64,
        h = (b.ripe ? 2.86 : 1.37) + sin(i * 3 + j) * 0.32
      m.cone(x, 0.2, z, 0.061, h, b.ripe ? brass : 0x879941, 4, 0.043)
      for (let q = 0; q < 7; q++) {
        const a = q * 2.4 + j,
          v = h - q * 0.104
        m.tri(
          m.f(x, v, z),
          m.f(x + 0.5 * sin(a), v + 0.42, z + 0.5 * cos(a)),
          m.f(x + 0.24 * sin(a), v + 0.38, z + 0.24 * cos(a)),
          q % 2 ? 0x5d8d37 : 0x9abc58,
          5.76,
        )
      }
    }
  } else if (k === 0 || k === 1) {
    if (!b.open) {
      for (let j = 0; j < 5; j++)
        m.rect(0, 0.3 + j * 0.6, 0, 1.99, 0.589, 1.95, k === 1 ? wood : j % 2 ? 0x685d56 : 0x7e7469, 18)
    }
    for (let s of [-1, 1]) m.rect(s * 0.86, 1.5, 0, 0.27, 3.26, 1.99, iron)
    m.rect(0, 3, 0, 2, 0.16, 2, k === 0 ? honey : sea)
    if (k === 1) {
      m.cone(0, 3, 0, 0.16, 0.61, brass)
      m.rect(0, 3.57, 0, 1.18, 0.1, 0.14, sun)
    }
  } else if (k === 4) {
    for (let j = 0; j < 9; j++) m.rect(0, 0.155 + 0.31 * j, -0.88 + j * 0.22, 1.99, 0.21, 0.23, honey)
    for (let s of [-1, 1]) m.rod([0.76 * s, 0, -1], [0.76 * s, 2.7, 1], 0.09, wood, 4)
  } else if (k === 7) {
    m.rect(0, -0.737, 0, 1.93, 0.08, 1.99, 0x493835)
    for (let s of [-1, 1]) m.rect(0.88 * s, -0.29, 0, 0.17, 0.85, 2, 0x89614b)
  } else if (k === 6) {
    m.rect(0, 1.6, 0, 0.17, 3.2, 0.17, wood)
    lamp(m, 0, 3.14, 0, 0.38)
    m.cone(0, 3.56, 0, 0.58, 0.43, sea)
  } else {
    if (k === 5 || k === 10) m.rect(0, h - 0.09, 0, 2, 0.18, 2, honey)
    else
      for (let j = 0; j < 6; j++)
        m.rect(0, h - 0.09, j * 0.334 - 0.834, 2, 0.176, 0.315, j % 2 ? wood : honey, 9)
    for (let s of [-1, 1])
      for (let t of [-1, 1]) m.rect(s * 0.84, h * 0.5, t * 0.84, 0.17, h + 0.48, 0.17, wood)
    if (k === 10) {
      for (const s of [-1, 1]) {
        for (const j of [-1, 1]) m.rect(s * 0.85, h + 1.4, j * 0.87, 0.14, 2.92, 0.14, tile)
        m.quad(
          m.f(-1, h + 2.73, s * 1.18),
          m.f(1, h + 2.73, s * 1.18),
          m.f(1, h + 3.46, 0),
          m.f(-1, h + 3.46, 0),
          sea,
          26,
          up,
        )
        m.rect(0, h + 2.72, s * 1.14, 2, 0.12, 0.14, honey)
      }
      m.rect(0, h + 3.46, 0, 2, 0.16, 0.19, sea)
      lamp(m, 0.76, h + 2.18, 0.76, 0.16)
    }
    if (k === 5) {
      for (let s of [-1, 1]) m.rect(s * 0.91, h + 1, 0, 0.16, 2, 1.96, cream)
      m.rect(0, h + 1, -0.91, 1.99, 2, 0.16, sea)
      for (const s of [-1, 1]) {
        m.quad(
          m.f(-1.12, h + 2, s * 1.14),
          m.f(1.12, h + 2, s * 1.14),
          m.f(1.12, h + 2.88, 0),
          m.f(-1.12, h + 2.88, 0),
          tile,
          26,
          up,
        )
        m.tri(m.f(s, h + 2, -1), m.f(s, h + 2, 1), m.f(s, h + 2.88, 0), cream)
      }
      m.rect(0, h + 2.88, 0, 2.28, 0.09, 0.18, brass)
      lamp(m, 0.76, h + 1.51, 1)
    }
  }
}
export function water(m, g) {
  const depth = g.depth,
    head = g.head
  function corner(x, z, h) {
    let sum = 0,
      count = 0
    for (let j of [-1, 1])
      for (let u of [-1, 1]) {
        const i = cell(x + j, z + u)
        if (depth[i] > 0.005 && abs(head[i] - h) < 0.95) {
          sum += head[i]
          count++
        }
      }
    return at(x, (count ? sum / count : h) + 0.028, z)
  }
  for (let i = W; i < N - W; i++) {
    if (depth[i] < 0.035 || abs(X(i)) >= 46) continue
    const x = X(i),
      z = Z(i),
      h = head[i],
      c = mix(0x08748d, 0x65dec4, 1 / (1 + depth[i]))
    const ring = [
      corner(x - 1, z - 1, h),
      corner(x + 1, z - 1, h),
      corner(x + 1, z + 1, h),
      corner(x - 1, z + 1, h),
    ]
    m.quad(...ring, c, 1, up)
    // Continue the water to its actual intersection with a sloping shore.
    for (let d = 0; d < 4; d++) {
      const j = i + [-W, 1, W, -1][d]
      if (depth[j] >= 0.035 || closed(g.structures[j])) continue
      const du = X(j) - x,
        dv = Z(j) - z
      const A = ring[d],
        B = ring[(d + 1) % 4]
      const reach = (a) => {
        const u = a[0],
          v = -a[2],
          y = a[1] - R
        if (ground(u, v) >= y) return a
        const bank = ground(u + du * 0.5, v + dv * 0.5)
        const f = bank > y ? 0.5 : 0
        return at(u + du * f, y - (f ? 0.012 : 0.39), v + dv * f)
      }
      const C = reach(B),
        D = reach(A)
      if (B !== C || A !== D) m.quad(A, B, C, D, mix(c, 0xfff8dc, 0.22), 1, up)
    }
  }
}
function wheel(m, t) {
  local(m, -7.92, 3.64, 15, PI / 2)
  const p = (j, r, z) => [r * cos((j * TAU) / 18 + t), r * sin((j * TAU) / 18 + t), z]
  for (let j = 0; j < 18; j++) {
    for (const z of [-0.8, 0.8]) {
      m.rod(p(j, 3.71, z), p(j + 1, 3.71, z), 0.166, wood, 4)
      if (j % 3 === 0) m.rod([0, 0, z], p(j, 3.6, z), 0.13, honey, 4)
    }
    m.quad(
      ...[p(j, 3.22, -0.96), p(j, 4, -0.96), p(j, 4, 0.96), p(j, 3.22, 0.96)].map((v) => m.f(...v)),
      j % 3 ? honey : brass,
    )
  }
  m.rod([0, 0, -1.7], [0, 0, 1.7], 0.54, iron, 8)
}
export function liveMesh(m, g, preview) {
  const t = g.tick / 60
  if (g.creative || ready(g)) {
    const h = g.aloft * g.aloft * (3 - 2 * g.aloft)
    local(m, landing.x, 8 + 38 * h, landing.z, PI)
    m.rect(0, -0.06, 0, 3.41, 0.21, 4.16, wood)
    for (const s of [-1, 1]) {
      m.rod([0, -0.48, s * 1.96], [0, 0.21, s * 2.55], 0.24, honey, 5)
      m.rect(s * 1.59, 0.19, 0, 0.21, 0.44, 4.09, sea)
      m.rect(s * 1.58, 0.46, 0, 0.22, 0.11, 4.12, brass)
      for (const k of [-1, 1]) {
        m.rod([s * 1.58, 0.22, k * 1.75], [s * 2.12, 6.62, k * 2.13], 0.046, honey, 4)
        lamp(m, s * 1.56, 1, k * 1.71, 0.25)
      }
    }
    for (let j = 0; j < 16; j++) {
      const p = (a, v) =>
        m.f(4.27 * sin((a * PI) / 8) * sin(v), 9.82 - 5.9 * cos(v), 4.27 * cos((a * PI) / 8) * sin(v))
      for (let i = 1; i < 10; i++) {
        const v = i * 0.31416
        m.quad(
          p(j, v),
          p(j + 1, v),
          p(j + 1, v + 0.315),
          p(j, v + 0.315),
          i === 3 || i === 7 ? brass : [sea, tile, cream, tile][j % 4],
        )
      }
    }
    m.cone(0, 3.73, 0, 1.24, 0.5, honey, 12, 1.38)
    m.cone(0, 3.5, 0, 0.42, 0.81, glow, 10, 0.75, 17)
  }
  for (const a of springs.slice(0, max(0, g.round - 1))) {
    const y = ground(a.x, a.z)
    local(m, a.x, y, a.z)
    for (let j = 0; j < 3; j++) {
      m.cone(j * 0.31 - 0.32, 2.18 + 0.28 * sin(t * 2 + j), 0, 0.19, 0.41, sun, 5, 0, 17)
      if (g.live && wet(g, a.x, a.z) > y)
        m.cone(
          j * 0.54 - 0.54,
          -0.24,
          0,
          0.67,
          wet(g, a.x, a.z) - y + 0.45 + 0.29 * sin(t * 5 + j * 2),
          0x86dae9,
          6,
          0.34,
          21,
        )
    }
  }
  if (g.live || g.result) {
    for (let j = 0; j < 46; j++) {
      const x = sin(4.32 * j) * (6 + (j % 17)),
        z = ((((j * 15.14 - t * 0.74) % 42) + 42) % 42) - 21,
        y = wet(g, x, z)
      if (y < ground(x, z) + 0.05 || bridge(x, z)) continue
      local(m, x, y + 0.056, z, t * 0.34 + j)
      m.rect(0, 0, 0, 0.14, 0.035, j % 4 ? 0.3 : 1.14, j % 3 ? 0xcf732d : 0xffd455)
    }
  }
  traders(m, g, t)
  wheel(m, -t * 0.42)
  for (const [j, a] of g.cargo.entries()) {
    if (g.river && j === 0) {
      grainCart(m, g, a, t)
      continue
    }
    if (a.lost) continue
    const c = g.pack === j,
      p = c ? g.p : a,
      y = c ? p.y + 1.11 : floor(g, a.x, a.z) + 0.5
    local(m, p.x, y, p.z, c ? p.angle : 0)
    const z = c ? -0.38 : 0
    m.rect(0, 0, z, 0.81, 0.75, 0.64, [honey, pine, tile][j])
    for (let s of [-1, 1]) m.rect(s * 0.28, 0, z, 0.09, 0.81, 0.69, brass)
    if (!c) m.cone(0, 0.73 + 0.088 * sin(t * 3), 0, 0.16, 0.31, brass, 5, 0, 17)
  }
  if (g.live && g.river) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 12; j++) {
        const f = (t * 0.56 + j * 0.38) % 1
        const x = side * (9.5 + f * 3.7),
          z = 16 + sin(j * 1.92) * 0.74 - f * 3,
          y = wet(g, x, z)
        if (y > ground(x, z) + 0.06) {
          local(m, x, y + 0.046, z, side * -0.76)
          m.rect(0, 0, 0, 0.065, 0.022, 0.18 + f * 0.4, j % 4 ? 0xc0f6eb : brass)
        }
      }
    }
  }
  if (preview) {
    for (const i of preview.cells?.slice(1) ?? []) {
      const x = X(i),
        z = Z(i),
        c = preview.error ? 0xfa5239 : 0x42f6c1
      local(m, x, max(ground(x, z), wet(g, x, z)) + 0.14, z, preview.r * PI * 0.5)
      for (const s of [-1, 1]) {
        m.rect(0, 0.02, s, 2, 0.07, 0.08, c, 17)
        m.rect(s, 0.02, 0, 0.08, 0.07, 2, c, 17)
        if (preview.k <= 1) m.rect(0, 2.98, s, 2, 0.07, 0.07, c, 17)
      }
      m.tri(m.f(0, 0.06, 1), m.f(-0.35, 0.06, 0.21), m.f(0.35, 0.06, 0.21), c, 17, up)
    }
    const { i, k, r, error } = preview,
      x = X(i),
      z = Z(i),
      y = max(ground(x, z), wet(g, x, z)) + 0.14
    local(m, x, y, z, (r * PI) / 2)
    const c = error ? 0xfa5239 : 0x42f6c1,
      h = [3, 3, 0.16, 2.82, 2.82, 4.8, 3, 0.06, 1, 1.56, 6.2, 1.4][k]
    for (const s of [-1, 1]) {
      m.rect(0, 0.02, s, 2, 0.064, 0.063, c, 17)
      m.rect(s, 0.02, 0, 0.06, 0.06, 2, c, 17)
      for (const j of [-1, 1]) m.rect(s * 0.96, h * 0.5, j * 0.96, 0.045, h, 0.045, c, 17)
      m.rect(s, h, 0, 0.059, 0.05, 2, c, 17)
      m.rect(0, h, s, 2, 0.05, 0.057, c, 17)
    }
    m.tri(m.f(0, 0.06, 1), m.f(-0.35, 0.06, 0.21), m.f(0.35, 0.06, 0.21), c, 17, up)
  }
  if (g.job) {
    const k = g.job.age / g.job.total,
      p = g.p
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4 + k,
        u = 0.9 * k
      local(m, p.x, p.y, p.z, p.angle)
      m.ball(sin(a) * u, 0.68 + sin(PI * k) * 0.54, 1 + u * cos(a), 0.04, 0.056, 0.032, brass, 4, 17)
    }
  }
  for (let i = 0; i < 15; i++) {
    const a = t * 0.17 + i * 0.31,
      x = sin(a) * (25 + i),
      z = cos(a) * 20 + 15
    local(m, x, 14 + sin(a * 4 + i) * 2.5 + i * 0.51, z, a + PI / 2)
    for (let s of [-1, 1])
      m.tri(m.f(0, 0, -0.25), m.f(0, 0, 0.27), m.f(s * 0.69, 0.32 * sin(i + t * 5), -0.16), cream)
  }
}
export function scenery() {
  return [
    ['range', landscape, false],
    ['canopy', woods, false],
    ['bridges', crossings, true],
    ['market', bazaar, true],
    ...houses.map((a) => ['roof' + a.i, (m) => house(m, a), true, a]),
  ]
}
export { flora }

// Silhouette casters share the position and pitch of the visible models.
// Thin roof ribs, pottery and banners never need a second full draw.
export function streetShade(m, g) {
  for (const a of houses) {
    const { x, z, r, i } = a
    local(m, x, ground(x, z), z, r * PI * 0.5)
    const h = i % 3 === 1 || i === 12 ? 6.16 : 3.62
    m.rect(0, 1.76, -0.5, 6.34, 3.5, 5.4, wood)
    for (const u of [-2, 2]) m.rect(u, 1.74, 2.72, 2, 3.46, 0.84, wood)
    if (h > 4) m.rect(0, 4.86, 0, 5.98, 2.64, 5.98, wood)
    m.rect(0, h, 0, 7.68, 0.16, 7.73, wood)
    for (const s of [-1, 1])
      m.quad(m.f(-3.83, h, s * 3.87), m.f(3.83, h, s * 3.87), m.f(3, h + 2, 0), m.f(-3, h + 2, 0), wood)
    if (i === 12) m.cone(0, 7, 0, 2, 14, wood, 6, 1)
  }
  for (const a of g.resources)
    if (!a.used) {
      local(m, a.x, ground(a.x, a.z), a.z)
      if (a.kind === 'tree') {
        m.cone(0, 0, 0, 0.28, 4, wood, 4, 0.14)
        m.ball(0, 4.58, 0, 1.82, 1.78, 1.82, pine, 5)
      } else m.ball(0, 0.5, 0, 0.96, 0.87, 1, ore, 4)
    }
  for (const [x, z, k, h] of orchard) {
    local(m, x, ground(x, z), z)
    m.cone(0, 0, 0, 0.06 * h, h * 0.76, wood, 4, 0.12)
    m.ball(0, h * 0.79, 0, 0.37 * h, 0.24 * h, 0.36 * h, pine, 6)
  }
}
export function pieceShade(m, g) {
  for (const [j, b] of Object.entries(g.structures)) {
    const i = +j,
      y = ground(X(i), Z(i)),
      h = top(b, i) - y
    local(m, X(i), y, Z(i), (b.r * PI) / 2)
    if (b.k === 7) continue
    if (b.k === 11 || b.k === 9) {
      m.rect(0, 0.69, 0, 2, 1.38, 1, wood)
      continue
    }
    if (b.k === 6) m.rect(0, 1.6, 0, 0.23, 3.3, 0.23, wood)
    else if (b.k === 4) for (let q = -1; q <= 1; q++) m.rect(0, 1.27 + q, 0.66 * q, 2, 0.26, 0.69, wood)
    else if (b.k === 10) m.rect(0, h + 2.79, 0, 2, 0.46, 2, wood)
    else if (b.k === 5) m.rect(0, h + 1, 0, 2, 2.46, 2, wood)
    else if (b.k === 2 || b.k === 3) m.rect(0, h - 0.11, 0, 2, 0.22, 2, wood)
    else if (!b.open) m.rect(0, 1.5, 0, 2, 3, 2, wood)
  }
}
// Street traders head uphill as the warning travels along the quays.
function traders(m, g, t) {
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1,
      j = i >> 1
    const travel = g.live ? min(1, max(0, (g.clock - j * 1.35) / 18)) : g.result ? 1 : 0
    const z0 = j < 3 ? (side === 1 ? -5.71 : -2.74) : j === 3 ? 3 : 11.7
    const x0 = j < 3 ? 16 + j * 4 : j === 4 ? 12 : 14
    const lane = side < 0 ? 10 : 9.12
    const x = side * (x0 + (lane - x0) * min(1, travel * 5) + 0.12 * sin(t * 0.79 + i))
    const z = z0 + max(0, (travel - 0.2) * 1.25) * (30 + 2 * j - z0)
    if (hypot(g.p.x - x, g.p.z - z) > 36) continue
    const walking = travel > 0 && travel < 1,
      phase = i + t * (walking ? 8.83 : 1.42)
    const c = [tile, sea, 0x424768, 0xb37634, 0x692c43][j]
    local(
      m,
      x,
      max(floor(g, x, z), wet(g, x, z) - 0.99),
      z,
      walking ? (travel < 0.2 ? -side * 1.57 : 0) : j < 3 ? -side * 1.37 + 0.31 * sin(phase * 0.6) : 3.16,
    )
    const bob = walking ? 0.056 * abs(sin(phase)) : 0.013 * sin(phase)
    for (const s of [-1, 1]) {
      const v = walking ? s * 0.29 * sin(phase) : 0
      m.rod([s * 0.13, 0.74, 0], [s * 0.142, 0.11 + max(0, v) * 0.56, v], 0.106, blue, 4)
      m.rect(s * 0.14, 0.09 + max(0, v) * 0.56, v + 0.05, 0.216, 0.18, 0.32, iron)
      m.rod([s * 0.23, 1.26 + bob, 0], [s * 0.31, 1 + bob, 0.21 - v * 0.5], 0.116, c, 5)
      m.rod([s * 0.31, 1 + bob, 0.21 - v * 0.5], [s * 0.16, 0.96 + bob, 0.36 - v * 0.66], 0.092, cream, 5)
    }
    m.cone(0, 0.52 + bob, 0, 0.386, 0.48, c, 7, 0.24)
    m.cone(0, 0.97 + bob, 0, 0.236, 0.37, c, 7, 0.32)
    m.cone(0, 0.94 + bob, 0, 0.279, 0.107, honey, 8, 0.27)
    m.cone(0, 1.28 + bob, 0, 0.295, 0.102, cream, 7, 0.174)
    m.ball(0, 1.52 + bob, 0, 0.218, 0.264, 0.22, 0xeaa570, 6)
    m.ball(0, 1.58 + bob, -0.056, 0.244, 0.255, 0.216, iron, 6)
    for (const s of [-1, 1]) m.rect(s * 0.086, 1.54 + bob, 0.196, 0.038, 0.05, 0.027, iron)
    m.cone(0, 1.69 + bob, 0, 0.414, 0.24, i % 2 ? honey : c, 9, 0.17)
    m.cone(0, 1.69 + bob, 0, 0.434, 0.047, brass, 9, 0.405)
    m.rect(0, 1 + bob, 0.376, 0.52, 0.23, 0.28, wood)
    m.rect(0, 1.14 + bob, 0.376, 0.54, 0.067, 0.32, brass)
  }
}

// A pair of sheaves identifies the south field and its cargo at a distance.
function sheaf(m, x, y, z) {
  for (let j = -1; j <= 1; j++) {
    m.rod([x, y, z], [x + j * 0.13, y + 0.48, z], 0.026, brass, 4)
    m.cone(x + j * 0.13, y + 0.41, z, 0.059, 0.21, j ? brass : cream, 5, 0.014)
  }
  m.rect(x, y + 0.18, z, 0.21, 0.07, 0.11, tile)
}
function granary(m, g) {
  for (const x of [-9, 9]) {
    local(m, x, ground(x, 6), 6)
    m.rect(0, 0.93, 0, 0.21, 2.18, 0.17, iron)
    for (let i = 1; i < 9; i++)
      m.rect(0, i * 0.22, 0, i % 3 ? 0.27 : 0.56, 0.045, 0.21, i === 3 ? sun : cream)
    m.rect(0, 0.67, 0, 0.57, 0.095, 0.24, sun)
    for (const s of [-1, 1])
      m.tri(m.f(0, 2, s * 0.1), m.f(-1, 1.83, s * 0.1), m.f(0, 1.51, s * 0.1), sun, 5.7)
  }
  local(m, -13.8, ground(-13.8, -30), -30)
  for (const s of [-1, 1]) {
    m.rect(s * 0.94, 1, 0, 0.14, 2.51, 0.14, wood)
    m.rod([s * 0.94, 1.51, 0], [s * 0.34, 2.16, 0], 0.06, honey, 5)
  }
  m.rect(0, 2.18, 0, 2.47, 0.17, 0.3, iron)
  m.rect(0, 1.72, 0, 0.98, 0.92, 0.095, sea)
  sheaf(m, 0, 1.4, 0.077)
  for (const s of [-1, 1]) lamp(m, s * 0.79, 1.88, 0, 0.146)
  for (let i = 0; i < 3; i++) {
    const x = -16.5 - i * 1.14
    for (let j = 0; j < 9; j++) {
      const z = -32 + j * 0.55
      local(m, x, ground(x, z), z)
      m.rect(0, -0.05, 0, 1.04, 0.21, 0.57, 0x965136)
      if (g.harvest === 'sown') sheaf(m, sin(j) * 0.12, 0.08, 0)
      else
        for (const s of [-1, 1])
          m.tri(m.f(0.18 * s, 0.05, 0), m.f(0.45 * s, 0.23, 0), m.f(0.26 * s, 0.05, 0.12), 0x95b84b)
    }
  }
  if (['wet', 'dried'].includes(g.harvest)) {
    local(m, -18, ground(-18, 6), 6)
    for (const s of [-1, 1]) m.rect(s * 0.73, 0.42, 0, 0.12, 0.83, 1.1, wood)
    m.rect(0, 0.83, 0, 1.78, 0.09, 1.26, honey)
    for (let j = -1; j <= 1; j++)
      m.ball(j * 0.48, 0.88, 0, 0.34, 0.13, 0.56, g.harvest === 'wet' ? 0x8a6647 : brass, 5)
  }
}
function grainCart(m, g, a, t) {
  if (a.lost || (!g.round && g.harvest === 'sown')) return
  const moving = g.pack === 0,
    p = moving ? g.p : a
  const angle = moving ? p.angle : (a.angle ?? Math.PI * 0.5),
    spin = moving ? p.step * 0.63 : 0,
    d = moving ? 1.27 : 0
  const x = p.x + d * sin(angle),
    z = p.z + d * cos(angle)
  const y = moving ? p.y : floor(g, x, z)
  const grade = moving ? max(-0.56, min(0.56, (floor(g, x, z) - y) / d)) : 0
  local(m, x, y + grade * d, z, angle)
  if (grade) {
    const f = m.f
    m.f = (u, v, w) => f(u, v + grade * w, w)
  }
  m.rect(0, 0.49, 0, 1.18, 0.14, 1.17, wood)
  for (const s of [-1, 1]) {
    m.rod([s * 0.42, 0.49, 0.49], [s * 0.34, 1.03, -0.94], 0.045, honey, 5)
    m.rect(s * 0.57, 0.67, 0, 0.07, 0.24, 1.17, sea)
    m.rect(0, 0.65, s * 0.56, 1.16, 0.21, 0.075, honey)
    m.rect(s * 0.57, 0.81, 0, 0.085, 0.062, 1.21, brass)
    for (let j = 0; j < 10; j++) {
      const v = (i) => [
        s * 0.68,
        0.36 + 0.333 * cos(spin + (i * TAU) / 10),
        0.333 * sin(spin + (i * TAU) / 10),
      ]
      m.rod(v(j), v(j + 1), 0.046, iron, 4)
      if (j % 2 === 0) m.rod([s * 0.68, 0.36, 0], v(j), 0.029, honey, 4)
    }
    m.ball(s * 0.68, 0.36, 0, 0.083, 0.098, 0.098, brass, 5)
    for (const r of [-1, 1]) {
      const h = 0.92 + s * r * 0.045
      m.ball(s * 0.26, h, r * 0.25, 0.31, 0.39, 0.3, s * r > 0 ? cream : 0xe2a156, 6)
      m.cone(s * 0.26, h + 0.32, r * 0.25, 0.064, 0.128, honey, 5, 0.13)
      m.rect(s * 0.26, h + 0.34, r * 0.25, 0.18, 0.052, 0.16, tile)
    }
  }
  m.rect(-0.55, 1.29, 0.45, 0.047, 1.55, 0.047, wood)
  m.tri(m.f(-0.55, 2.04, 0.45), m.f(-1.21, 1.86, 0.45 + 0.11 * sin(t * 3)), m.f(-0.55, 1.62, 0.45), sun, 5.7)
  sheaf(m, -0.33, 1.14, 0.36)
}
