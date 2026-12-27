// Shared by the bake and by the player. Every tread is placed from
// the walkable profile in ward.js, including the openings onto the quay.
import { mix, rng, PI, TAU, sin, cos, clamp } from '../view/mesh.js'
import { land, towns, up, R } from './land.js'
import { walks, wards, jettyY, raised, gardens, flotation } from './ward.js'
import { tree, tuft } from './flora.js'
import { slate, iron, teal, ivory, brass, local, lantern } from './carpentry.js'
const oak = 0x80472c,
  mahogany = 0x562d24,
  blue = 0x20446a,
  gilt = 0xf0b75a,
  vermilion = 0xb43620,
  lime = 0xd5bf98
const { min, max, hypot, abs } = Math
const rope = (m, a, b, r = 0.055, c = mahogany) => m.rod(a, b, r, c, 4, 9)
const surface = (m, a, b, c, d, t, k = 4) => m.quad(m.f(...a), m.f(...b), m.f(...c), m.f(...d), t, k, up)
function garland(m, a, b, n, drop, clr, lamps) {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? drop * sin(PI * t) : 0))
  for (let j = 0; j < n; j++) {
    const p = at(j / n),
      q = at((j + 1) / n)
    rope(m, p, q, 0.035, iron)
    const [x, y, z] = at((j + 0.5) / n)
    if (lamps && j % 3 === 1) {
      lantern(m, x, y - 0.65, z, 0.216, 0.532, 0xffbc5d, 5)
      m.cone(x, y - 0.13, z, 0.29, 0.14, mahogany, 5, 0.08)
    } else {
      const h = j % 3 === 0 ? 0.93 : 0.72,
        flag = j % 4 === 1 ? ivory : j % 3 === 2 ? gilt : clr
      // Wind response is pinned at the stitched edge.
      const start = m.v.length
      m.tri(
        m.f(...at((j + 0.1) / n)),
        m.f(...at((j + 0.9) / n)),
        m.f(x + 0.128, y - h, z + 0.11),
        flag,
        23.125,
      )
      m.v[start + 29] = 23.25
    }
  }
}
function leaf(m, x, y, z, r, random, color) {
  const [X, Y, Z] = m.f(x, y, z)
  tuft(m, X, Y - R, -Z, r * (1.4 + random()), r * (0.77 + 0.62 * random()), 2, color, random, 3)
}
// Tiered masonry beds with a broken rim, trailing greenery and flowers.
function bed(m, X, Z, r, random, i, canopy) {
  const y = land(X, Z)
  local(m, X, y, Z)
  const lip = i === 2 ? 0xd3e4e9 : lime
  m.cone(0, -1.73, 0, r * 0.93, 2.21, 0x94765c, 10, r, 6)
  m.cone(0, 0.47, 0, r + 0.12, 0.188, lip, 10, r + 0.16, 6)
  m.cone(0, 0.65, 0, r + 0.15, 0.011, 0x563225, 10, 0, 9)
  for (let j = 0; j < 13; j++) {
    const a = j * 2.4,
      x = r * 0.8 * cos(a),
      z = r * 0.8 * sin(a)
    leaf(
      m,
      x,
      0.63,
      z,
      0.43 + 0.535 * random(),
      random,
      mix(i === 2 ? 0x143c34 : 0x235327, i === 2 ? 0x709376 : 0xb1b838, random()),
    )
    if (j % 3 === 1) {
      const c = i === 2 ? 0xba2123 : j % 2 ? 0xfad35e : 0xe1673b
      const h = 1.1 + random() * 0.3
      for (let k = 0; k < 3; k++)
        m.ball(
          x + 0.211 * cos(k * 2),
          h + 0.128 * sin(k * 3),
          z + 0.211 * sin(k * 2),
          0.133,
          0.16,
          0.134,
          c,
          4,
        )
    }
  }
  if (canopy) tree(m, X, y + 0.66, Z, random, true, canopy)
}
function steps(m, i) {
  for (const s of walks)
    if (s.i === i) {
      const deck = i === 1,
        w = s.w,
        d = s.d
      local(m, s.x, s.y, s.z)
      m.rect(0, deck ? -0.215 : -2.57, 0, w, deck ? 0.43 : 5.14, d, deck ? 0x975632 : 0x9e8166, deck ? 9 : 6)
      if (!deck) {
        m.rect(0, -0.083, -d * 0.5 - 0.026, w + 0.119, 0.156, 0.19, i ? 0xb2c1c3 : 0xe9c893, 6)
        if (d < 1) continue
        for (const a of [-1, 1]) {
          const x = a * 5.76
          m.rect(x, 0.263, 0, 0.46, 0.58, d, slate, 6)
          for (let k = -1; k <= 1; k++) {
            m.rect(x, 0.571, 3.92 * k, 0.631, 1.27, 0.651, 0xa69271, 6)
            m.rect(x, 1.23, 3.92 * k, 0.86, 0.135, 0.86, gilt)
            lantern(m, x, 1.31, 3.92 * k, 0.279, 0.54, 0xffbe76)
            m.cone(x, 1.85, 3.92 * k, 0.45, 0.339, teal, 6)
          }
          m.rect(x, 0.916, 0, 0.18, 0.16, d, oak, 9)
        }
      } else {
        if (w < 10 && d < 1) continue
        const n = w > 10 ? 15 : 3
        for (let j = 0; j <= n; j++) {
          const t = (j / n - 0.5) * (w > 10 ? w - 0.53 : d - 0.19)
          for (const a of [-1, 1]) {
            const x = w > 10 ? t : a * 1.861,
              z = w > 10 ? a * 1.865 : t
            m.rect(x, -7.6, z, 0.278, 15.1, 0.263, 0x624335, 9)
            if (w < 10 || a > 0) continue
            m.rect(x, 0.549, z, 0.29, 1.35, 0.29, oak, 9)
            m.cone(x, 1.18, z, 0.242, 0.23, gilt, 6, 0.165)
            if (j < n) rope(m, [x, 0.858, z], [x + (w - 0.53) / n, 0.858, z], 0.078, ivory)
            if (j % 4 === 1) lantern(m, x, 1.38, z, 0.284, 0.67, 0xffbb52, 6)
          }
        }
        for (let a of [-1, 1])
          m.rect(
            w > 10 ? 0 : a * 1.98,
            -0.22,
            w > 10 ? a * 1.986 : 0,
            w > 10 ? w : 0.15,
            0.34,
            w > 10 ? 0.18 : d,
            mahogany,
            9,
          )
      }
    }
}
// Woven sheets with a curved underside. Stitched colours run from
// the ridge of each canopy all the way to its scalloped edge.
function canopy(m, a, b, d, h, depth, col, curve = 0.74) {
  const pt = (u, v) => [
    a + (b - a) * u,
    h - 0.18 * v - curve * sin(u * PI) + 0.14 * sin(v * PI),
    d + v * depth,
  ]
  for (let j = 0; j < 9; j++)
    for (let k = 0; k < 6; k++) {
      const u = j / 9,
        v = k / 6,
        U = (j + 1) / 9,
        V = (k + 1) / 6
      surface(m, pt(u, v), pt(U, v), pt(U, V), pt(u, V), j === 1 || j === 7 ? ivory : col)
      if (k === 0 || k === 5) {
        const A = pt(u, k === 0 ? v : V),
          B = pt(U, k === 0 ? v : V),
          C = pt((u + U) / 2, k === 0 ? v : V)
        C[1] -= j % 2 ? 0.197 : 0.405
        m.tri(m.f(...A), m.f(...B), m.f(...C), j % 2 ? col : gilt, 4)
      }
    }
}
function grower(m, x, z, h, angle, random) {
  local(m, x, h, z, angle)
  m.rect(0, 0.58, 0, 3.07, 1.16, 1.54, oak, 9)
  m.rect(0, 1.11, 0, 3.27, 0.15, 1.7, mahogany, 9)
  for (let a of [-1, 1]) {
    m.rect(a * 1.29, 1.46, 0, 0.137, 2.92, 0.147, oak, 9)
    m.rect(a * 1.31, 0.656, 0.81, 0.091, 1.05, 0.12, gilt)
  }
  canopy(m, -1.86, 1.86, -0.94, 3.26, 2.1, random() > 0.5 ? teal : vermilion, 0.28)
  for (let j = -1; j <= 1; j++) {
    m.rect(j * 0.93, 1.29, 0, 0.88, 0.2, 1.17, 0xb96639, 9)
    for (let s = 0; s < 5; s++)
      m.ball(
        j * 0.93 + 0.207 * cos(s * 2.5),
        1.47 + random() * 0.11,
        0.29 * sin(s * 2.51),
        0.188,
        0.215,
        0.193,
        [0xc12919, 0xc1cd39, 0xe19b31][j + 1],
        4,
      )
  }
}
// Freestanding arcades carry overhead canopies. Gaps align with the
// landing, the main junction and the lane leading up to the terraces.
function shadeWalk(m, i, random) {
  const town = towns[i]
  const dye = [0x147a72, 0xc04a2c, 0x8a2b24][i]
  for (const side of [-1, 1]) {
    const x = town.x + side * 27,
      z = town.z,
      y = land(x, z)
    local(m, x, y, z)
    const post = (u, v) => [u, land(x + u, z + v) - y + 6.88, v]
    for (let v of [-8.4, 9.1]) {
      const p = post(0, v)
      m.rect(0, p[1] / 2 - 1, v, 0.27, p[1] + 2, 0.27, mahogany, 9)
      m.cone(0, p[1] - 0.51, v, 0.241, 0.527, gilt, 7, 0.21)
      m.cone(0, p[1], v, 0.32, 0.79, teal, 6)
    }
    garland(m, post(0, -8.4), post(0, 9.1), 17, 1.68, dye, true)
    if (i !== 1 && side < 0) {
      const pole = post(0, -8.4).map((a, k) => a + [16, 1.64, 17.8][k])
      garland(m, post(0, -8.4), pole, 16, 0.97, vermilion, false)
      rope(m, pole, [pole[0], 0.11, pole[2]], 0.094, oak)
    }
  }
  if (!i) {
    // A two-storey open loggia above the western produce street.
    const x = town.x - 39,
      z = town.z + 0.5,
      h = land(x, z)
    local(m, x, h, z)
    for (let a of [-1, 1]) {
      for (let j = -1; j <= 1; j++) {
        const u = j * 5.73,
          v = a * 7.34
        m.rect(u, 2.64, v, 0.34, 7.92, 0.36, mahogany, 9)
        m.rect(u, 0.389, v, 0.66, 1.41, 0.69, 0x907455, 6)
        m.rect(u, 5.55, v, 0.61, 0.34, 0.71, gilt)
        for (const s of [-1, 1]) rope(m, [u, 4.31, v], [u + 1.49 * s, 6.13, v], 0.169, oak)
        rope(m, [u, 4.05, v], [u, 5.58, v - a * 1.76], 0.177, oak)
        lantern(m, u, 4.23, v - a * 0.84, 0.34, 0.81, 0xffac43, 7)
      }
      m.rect(0, 6.22, a * 7.34, 15.33, 0.37, 0.31, teal, 9)
    }
    for (let a = -1; a <= 1; a++) {
      m.rect(a * 5.73, 6.42, 0, 0.27, 0.23, 16.88, mahogany, 9)
      if (a < 1) canopy(m, a * 5.73, (a + 1) * 5.73, -7.91, 6.59, 15.83, a < 0 ? vermilion : 0xd28425, 0.6)
    }
    grower(m, x - 2.77, z + 7.81, h, PI + 0.06, random)
    grower(m, x + 2.91, z - 7.67, h, -0.08, random)
  }
}

// Latticework dome for the mountain armillary and a courtyard press
// for the market. The middle is kept separate from the stair head.
function terrace(m, i) {
  const deck = walks.find((a) => a.i === i && a.w === 12)
  local(m, deck.x, deck.y, deck.z + 0.4)
  for (let k = 0; k < 3; k++)
    m.cone(0, k * 0.206, 0, 2.27 - 0.21 * k, 0.216, k === 1 ? brass : slate, 12, 2.27 - 0.21 * k, 6)
  if (i === 2) {
    m.cone(0, 0.62, 0, 1.87, 0.074, teal, 12, 0)
    m.cone(0, 0.62, 0, 0.74, 1.14, 0xc1ab94, 8, 0.384, 6)
    m.ball(0, 3.37, 0, 0.613, 0.584, 0.626, 0xffd267, 10, 17)
    for (let i = 0; i < 3; i++) {
      const p = (a) => [1.953 * cos(a), 3.37 + 1.97 * sin(a) * cos(i * 1.096), 1.97 * sin(a) * sin(i * 1.096)]
      for (let j = 0; j < 24; j++)
        rope(m, p((j * PI) / 12), p(((j + 1) * PI) / 12), i === 0 ? 0.121 : 0.075, i === 1 ? teal : gilt)
      if (i !== 0) m.ball(...p(i * 1.6), 0.253, 0.259, 0.248, 0x5ed0d3, 6, 17)
    }
  } else {
    // A market well with a copper-tipped roof and two pulley wheels.
    m.cone(0, 0.63, 0, 1.73, 0.68, 0xc18b5a, 12, 1.86, 6)
    m.cone(0, 1.29, 0, 1.93, 0.147, lime, 12, 1.93)
    m.cone(0, 1.36, 0, 1.87, 0.04, 0x378b98, 12, 0, 22.25)
    for (const s of [-1, 1]) {
      m.rect(s * 1.47, 2.78, 0, 0.242, 4, 0.27, oak, 9)
      m.rod([s * 1.38, 3.28, 0], [s * 1.82, 3.28, 0], 0.52, brass, 9)
    }
    rope(m, [-1.91, 3.28, 0], [1.91, 3.28, 0], 0.167, mahogany)
    rope(m, [0.68, 1.5, 0], [0.68, 3.28, 0], 0.05, ivory)
    m.cone(0, 4.63, 0, 2.84, 1.729, 0x245a59, 8, 0.32, 30)
    m.cone(0, 6.35, 0, 0.45, 1.08, gilt, 8)
    garland(m, [-5.67, 1.94, 3.96], [0, 6.6, 0], 8, 0.77, teal, false)
    garland(m, [5.67, 1.94, 3.96], [0, 6.6, 0], 8, 0.77, vermilion, false)
  }
}
function seaWalk(m, random) {
  const { x, z } = towns[1]
  local(m, x, jettyY, z)
  for (let u of [-20, -9, 26, 48]) {
    const p = [u, 9.55, -63.66]
    m.cone(u, 0, -63.66, 0.174, 9.71, oak, 6, 0.099, 9)
    m.cone(u, 9.71, -63.66, 0.272, 0.6, gilt, 6)
    // Split lateen sails. Alternate dye strips catch the sea breeze.
    for (let j = 0; j < 7; j++) {
      const cut = (k, v) => [
        u + 0.14 + k * 0.89,
        9.37 - k * 0.87 - v * (6.48 - k * 0.86),
        -63.666 + 0.87 * sin((PI * k) / 7) * v,
      ]
      const start = m.v.length
      surface(
        m,
        cut(j, 0),
        cut(j, 1),
        cut(j + 1, 1),
        cut(j + 1, 0),
        j === 4 ? vermilion : u < 0 ? ivory : 0x33878e,
        23.125,
      )
      for (let k of [1, 2, 4]) m.v[start + k * 10 + 9] = 23.25
    }
    rope(m, p, [u + 6.68, 2.74, -63.66], 0.085, oak)
    rope(m, p, [u + 7, 0.27, -63.66], 0.039, iron)
    for (let j = 0; j < 3; j++) {
      const X = u + 1.19 + j * 0.884
      m.cone(X, 0.05, -63.14, 0.429, 0.751 + 0.55 * random(), 0x824226, 8, 0.388, 9)
      for (const y of [0.217, 0.71]) m.cone(X, y, -63.14, 0.448, 0.075, iron, 8, 0.44)
      m.cone(X, 0.819, -63.14, 0.392, 0.04, 0x956144, 8)
    }
  }
  // The outer lights run from the signal yard to the edge of the water.
  for (let a of [-1, 1]) {
    const u = 8 + a * 1.86
    for (const v of [-44, -59]) {
      m.rect(u, 2.22, v, 0.17, 5.57, 0.17, teal)
      lantern(m, u, 4.71, v, 0.381, 0.83, 0xffd281)
      m.cone(u, 5.54, v, 0.534, 0.397, brass)
    }
    garland(m, [u, 4.65, -44], [u, 4.65, -59], 13, 1.04, a < 0 ? vermilion : teal, true)
  }
}
// Distinct load-bearing structures around the common command socket.
function frame(m, i) {
  const { x, z, tint } = wards[i]
  local(m, x, land(x, z), z)
  const wood = i === 0 ? mahogany : i === 1 ? teal : blue
  m.cone(0, -1.77, 0, 2.61, 2.03, slate, 10, 2.31, 6)
  const start = m.v.length
  m.cone(0, 0.22, 0, 2.34, 0.187, gilt, 10, 2.34)
  m.cone(0, 0.394, 0, 2.34, 0.057, wood, 10, 0, 9)
  for (let s of [-1, 1]) {
    m.rect(s * 1.75, 2.21, 0.28, 0.313, 4.59, 0.37, wood, 9)
    m.rect(s * 1.75, 0.71, 0.28, 0.632, 0.75, 0.68, brass)
    rope(m, [s * 1.75, 2.89, 0.28], [s * 0.629, 4.25, 0.28], 0.139, gilt)
    m.cone(s * 1.75, 4.39, 0.28, 0.261, 0.85, gilt, 6)
    lantern(m, 2.188 * s, 3.24, 0.28, 0.255, 0.714, tint)
  }
  m.rect(0, 4.14, 0.28, 5.18, 0.311, 0.436, wood, 9)
  m.rect(0, 4.32, 0.28, 5.61, 0.13, 0.51, gilt)
  if (!i) {
    canopy(m, -2.43, 2.43, -2.23, 4.97, 4.47, 0xc44121, 0.401)
    for (let s of [-1, 1]) m.rect(s * 2.37, 4.82, 0, 0.18, 0.21, 4.81, mahogany)
  } else if (i === 1) {
    for (let s of [-1, 1]) {
      m.rect(s * 1.75, 5.1, 0.28, 0.19, 1.61, 0.213, teal)
      rope(m, [s * 1.75, 5.91, 0.28], [s * 1.75, 5.91, -2.61], 0.149, oak)
      rope(m, [s * 1.75, 4.29, 0.28], [s * 1.75, 5.91, -1.34], 0.11, brass)
    }
  } else {
    m.cone(0, 4.24, 0.28, 0.742, 1.329, slate, 8, 0.39, 26)
  }
  // The rings, posts, braces and awning travel with the raft. 30.5
  // reserves a local material band below the skeletal joint codes.
  if (!i) for (let j = start + 9; j < m.v.length; j += 10) m.v[j] = 30.5 + m.v[j] / 64
  // Small side console faces the pedestrian approach.
  m.cone(-0.53, 0.28, -1.59, 0.436, 0.759, iron, 7, 0.342)
  m.cone(-0.53, 1.033, -1.59, 0.51, 0.17, gilt, 8, 0.45)
  m.cone(-0.53, 1.204, -1.59, 0.441, 0.078, 0x81e6ec, 8, 0, 17)
}
export function promenade(m, i) {
  const t = towns[i],
    random = rng(367 + i)
  steps(m, i)
  if (i === 1) seaWalk(m, random)
  else terrace(m, i)
  frame(m, i)
  shadeWalk(m, i, random)

  for (const [u, v, r, h] of gardens[i]) bed(m, t.x + u, t.z + v, r, random, i, h)
}

// The only moving pieces are added to the existing live pass. Travel
// follows the fixed simulation clock and pauses with the world.
export function machinery(m, g, i) {
  const { x, z, tint } = wards[i]
  const t = g.tick / 20,
    active = g.relay?.town === i
  const f = active ? clamp((g.tick - g.relay.start) / 100) : 0
  const lift = f * f * (3 - 2 * f)
  const spin = active
    ? Math.min(2.5, (g.tick - g.relay.start) / 20) * 0.109 + Math.max(0, t - g.relay.start / 20 - 2.5) * 0.218
    : 0
  const h = land(x, z) + (i === 0 ? flotation(g) : 0)
  local(m, x, h, z)
  const color = active ? 0x71fff0 : 0xfee4a4
  const pulse = 1.59 + 0.097 * sin(t * 2) + 0.294 * lift
  if (i === 0) {
    // The pontoon rides the flood even if the console has gone under.
    const top = 0.711 + lift * 0.58
    m.rect(0, top, 0, 2.78, 0.25, 2.427, oak, 9)
    for (const a of [-1, 1]) {
      m.rod([-1.391, top - 0.13, a * 0.99], [1.391, top - 0.13, a * 0.99], 0.24, teal, 7, 26)
      m.rect(0, top + 0.14, a * 1.18, 2.761, 0.128, 0.11, color, 17)
      for (const s of [-1, 1]) rope(m, [a * 1.28, top, s * 0.916], [a * 1.28, 4.16, s * 0.916], 0.032, gilt)
    }
    const n = Math.ceil(raised(g) / 2)
    for (let k = 0; k < n; k++) {
      const X = ((k % 2) - 0.5) * 1.26,
        Y = top + 0.488 + 0.685 * (k >> 2),
        Z = (((k >> 1) % 2) - 0.5) * 1.037
      m.rect(X, Y, Z, 1.13, 0.65, 0.95, k % 3 ? 0xac6028 : 0xce933c, 9)
      for (let s of [-1, 1]) m.rect(X + s * 0.31, Y, Z, 0.075, 0.69, 0.986, mahogany, 9)
    }
  } else if (i === 1) {
    const cycle = 0.5 - 0.5 * cos(spin * 3.51)
    const Y = 1.151 + lift * (0.37 + 2.1 * cycle),
      Z = -0.33 - lift * cycle * 1.49
    for (const a of [-1, 1]) {
      m.rod([a * 1.47, 5.89, Z], [a * 1.94, 5.89, Z], 0.379, brass, 8)
      rope(m, [a * 1.74, 5.86, Z], [a * 1.01, Y + 0.39, Z], 0.038, iron)
    }
    m.rect(0, Y, Z, 2.143, 1.01, 1.49, 0x245970, 26)
    for (let k of [-1, 0, 1])
      m.rect(0.73 * k, Y, Z, 0.127, 1.11, 1.6, k === 0 ? color : gilt, k === 0 ? 17 : 0)
  } else {
    const height = 5.69 + lift * 1.61
    m.rect(0, (4.31 + height) / 2, 0.28, 0.214, height - 4.31, 0.236, gilt)
    m.rod([0, height, 0.36], [0, height, -0.79], 0.289, brass, 8)
    for (let k = 0; k < 6; k++) {
      const a = spin * 5 + (PI * k) / 3
      const pt = (r, off, depth) => [
        r * sin(a) + off * cos(a),
        height + r * cos(a) - off * sin(a),
        depth - 0.602,
      ]
      const size = 1.4 + lift * 0.947
      surface(
        m,
        pt(0.22, 0, 0),
        pt(0.65, 0.36, 0.19),
        pt(size, 0.598, 0.24),
        pt(size, -0.099, 0),
        k % 2 ? ivory : teal,
        4,
      )
      rope(m, pt(0.21, 0, 0), pt(size, -0.099, 0), 0.068, gilt)
    }
    m.ball(0, height, -0.788, 0.245, 0.245, 0.241, color, 6, 17)
  }
  // A suspended crystal, then a chain of warm lights into the square.
  const Y = pulse + (i === 0 ? 1.27 : i === 1 ? 0.98 : 0),
    Z = -1.781
  m.cone(0, Y - 0.431, Z, 0.016, 0.47, color, 5, 0.29, 17)
  m.cone(0, Y + 0.039, Z, 0.29, 0.39, tint, 5, 0, 17)
  for (let j = 0; j < 12; j++) {
    const ring = (a) => [0.614 * cos(a), Y + 0.615 * sin(a), Z + 0.13 * cos(a + spin * 4)]
    rope(m, ring((j * PI) / 6), ring(((j + 1) * PI) / 6), 0.036, active ? ivory : gilt)
  }
  if (!active) return
  for (let j = 0; j < 16; j++) {
    const a = j * 2.4 + t * 0.93,
      v = (j * 0.418 + t * 0.515) % 1
    m.ball(1.85 * sin(a), 0.599 + 3.81 * v, 1.84 * cos(a), 0.058, 0.095, 0.058, j % 2 ? color : gilt, 3, 17)
  }
  const to = towns[i]
  for (let j = 0; j < 14; j++) {
    const v = (j / 14 + t * 0.277) % 1
    if (v > lift) continue
    const rise = [19, 28.8, 17.81][i] + land(to.x, to.z) - h
    const p = (t) => [(to.x - x) * t, 4.31 + (rise - 4.31) * t + 3.05 * sin(PI * t), (to.z - z) * t]
    m.rod(p(v), p(v + 0.026), 0.043, color, 4, 17)
  }
}
