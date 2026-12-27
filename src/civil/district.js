// Read from north to south. The two halves face the high street.
// Each letter assigns a particular site, leaving the simulated plots alone.
// A = alpine gable, B = boat shed, C = conservatory, F = foundry,
// I = vaulted inn, M = market, T = terrace house, W = sail mill,
// G = arcade, D = mountain shrine, S = drying loft.
import { towns, land, R, up } from './land.js'
import { rng, sin, cos, PI, mix } from '../view/mesh.js'
import { local, lantern, slate, iron, ivory, amber, teal, brass } from './carpentry.js'
import { tuft } from './flora.js'
const { min, max } = Math
const plans = [
  ['WACTFIA', 'TI..ACW', 'MCG.TIA', 'BFM.ICF', '.......', 'ITAFWTC'],
  ['C.TFACA', 'ATC.MFI', 'SM....T', 'T...GIM', 'FIA.CBF', 'BCBT.SB'],
  ['TACWAGA', '.DF.CT.', 'C.A.FA.', 'ATM.ACI', '.FA.TWA', 'AICAF.T'],
]
const styles = {
  A: 'chalet',
  B: 'boathouse',
  C: 'glasshouse',
  F: 'foundry',
  I: 'inn',
  M: 'market',
  T: 'terrace',
  W: 'windmill',
  G: 'gallery',
  S: 'loft',
  D: 'shrine',
}

// Basements extend to the downhill corners. At the tidal quay the high
// corner and the flood mark set the loading deck, independent of the tide.
export function plot(b) {
  const t = towns[b.town]
  const u = (b.x - t.x) / 16,
    v = (b.z - t.z) / 18
  const code = plans[b.town][(v > 0 ? 3 : 2) - v]?.[u + 3]
  const type = styles[code]
  if (!type) throw Error('No elevation for parcel ' + [b.x, b.z])
  const shore = b.town === 1 && v === -3
  const face = shore || v > 0 ? -1 : 1
  const y = land(b.x, b.z)
  let low = y,
    high = y
  for (const dx of [-b.w - 0.46, 0, b.w + 0.46])
    for (const dz of [-b.d - 0.56, 0, b.d + 0.56]) {
      const sample = land(b.x + dx, b.z + dz)
      low = min(low, sample)
      high = max(high, sample)
    }
  const base = shore ? max(7.8, high + 0.18) : max(y, high - 1.19)
  const yaw = (face === 1 ? 0 : PI) + (type === 'windmill' ? 0 : (b.roof - 0.5) * 0.113)
  return { type, u, v, face, base, foot: min(low - 1, base - 1.74), shore, yaw }
}
const ink = 0x162833,
  walnut = 0x58342a,
  oak = 0x96532b,
  gold = 0xedb565,
  copper = 0xa85d37
const plaster = 22.125,
  glass = 22.25
const palettes = [
  {
    walls: [0xf2d399, 0xd09052, 0xf3e0bb, 0xb85734],
    roofs: [0x286468, 0x8f4132, 0x353e54, 0x4c6658],
    dye: [0x108681, 0xaa3526, 0xd98631],
  },
  {
    walls: [0xeee3cb, 0x82b4b6, 0xefd4ad, 0xc65638],
    roofs: [0x175473, 0x176e7a, 0x93513a, 0x365d7b],
    dye: [0xc44030, 0x23618d, 0x289b90],
  },
  {
    walls: [0xcdab87, 0xe3ddbe, 0x986044, 0xc8b39e],
    roofs: [0x303d4b, 0x385962, 0x713c2c, 0x235053],
    dye: [0xb43827, 0x325578, 0xcf7525],
  },
]

// Slim pieces are in the short range batch. The wider silhouettes, posts,
// shopfronts, lamps and canvas remain visible from across the river.
function pane(m, corners, colour, kind = 31) {
  const start = m.v.length
  const [x, y, z] = corners[0],
    origin = m.f(0, y, 0)
  const f = m.f(x, y, z)
  m.quad(...corners.map((p) => m.f(...p)), colour, kind, [f[0] - origin[0], 0, f[2] - origin[2]])
  if (kind !== 31) return
  let n = start + 9
  for (const flag of [1, 2, 4, 1, 4, 3]) {
    m.v[n] += flag / 8
    n += 10
  }
}
function front(m, x, y, z, w, h, col, k = 9) {
  pane(
    m,
    [
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
    ],
    col,
    k,
  )
}
function side(m, x, y, z, w, h, col, k = 9) {
  pane(
    m,
    [
      [x, y - h / 2, z - w / 2],
      [x, y - h / 2, z + w / 2],
      [x, y + h / 2, z + w / 2],
      [x, y + h / 2, z - w / 2],
    ],
    col,
    k,
  )
}
function sheet(m, a, b, c, d, col, k, toward) {
  m.quad(m.f(...a), m.f(...b), m.f(...c), m.f(...d), col, k, toward)
}
function slope(m, x0, y0, x1, y1, z, d, c, k = 30) {
  sheet(m, [x0, y0, z - d], [x1, y1, z - d], [x1, y1, z + d], [x0, y0, z + d], c, k, up)
}
function roof(m, x, y, z, w, d, h, c, snow = false) {
  for (const a of [-1, 1]) {
    slope(m, x, y + h, x + a * w, y, z, d, c)
    if (snow) slope(m, x, y + h + 0.12, x + a * (w + 0.13), y + 0.062, z, d + 0.07, 0xe6eef3, 22.375)
    m.rect(x + a * w, y - 0.07, z, 0.16, 0.2, d * 2 + 0.1, walnut, 9)
    for (const s of [-1, 1]) m.rod([x, y + h, z + s * d], [x + a * w, y, z + s * d], 0.14, oak, 4, 9)
  }
  m.rect(x, y + h + 0.09, z, 0.27, 0.21, 2 * d + 0.35, snow ? ivory : copper)
}
function gable(m, x, y, z, w, d, h, col, k = plaster) {
  for (const s of [-1, 1]) {
    const end = z + s * d
    m.tri(m.f(x - w, y, end), m.f(x + w, y, end), m.f(x, y + h, end), col, k, [
      0,
      0,
      s * (m.f(0, 0, 1)[2] - m.f(0, 0, 0)[2]),
    ])
  }
}
// Hip roofs cover the terrace loggias. Narrow copper edge and a vent cap.
function hip(m, x, y, z, w, d, h, c) {
  const ring = (a, b, t) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([u, v]) => m.f(x + u * a, y + t, z + v * b))
  const low = ring(w, d, 0),
    high = ring(w * 0.47, d * 0.32, h)
  for (let j = 0; j < 4; j++) m.quad(low[j], low[(j + 1) % 4], high[(j + 1) % 4], high[j], c, 30, up)
  m.rect(x, y + h, z, w * 0.97, 0.18, d * 0.68, copper)
  m.rect(x, y - 0.08, z, 2 * w, 0.16, 2 * d, walnut, 9)
}
function line(m, a, b, r = 0.092, col = walnut, k = 9) {
  m.rod(a, b, r, col, 4, k)
}
function flag(m, x, y, z, w, h, c) {
  const p = (a, j) => m.f(x + a * w, y - h * j + 0.09 * sin(a * 6 + j * 1.2), z + 0.14 * sin(a * 4 + j * 0.9))
  for (let j = 0; j < 4; j++) {
    const a = j / 4,
      b = (j + 1) / 4
    m.quad(p(a, 0), p(b, 0), p(b, 0.85), p(a, 0.85), j === 2 ? ivory : c, 4)
    m.tri(p(a, 0.85), p(b, 0.85), p((a + b) * 0.5, 1), gold, 4)
  }
}
function hedge(m, x, y, z, len, r, scale = 1) {
  for (let i = 0; i < 6; i++) {
    const [a, b, c] = m.f(x + len * (i / 5 - 0.5), y, z + 0.13 * r())
    tuft(
      m,
      a,
      b - R,
      -c,
      scale * (1.31 + r()),
      scale * (0.53 + 0.64 * r()),
      2,
      mix(0x234a28, 0xa1b348, r()),
      r,
      2,
    )
  }
}
function rail(m, q, x, y, z, w) {
  m.rect(x, y + 1, z, w, 0.12, 0.13, oak, 9)
  for (const s of [-1, 1]) m.rect(x + s * (w * 0.5 - 0.08), y + 0.54, z, 0.16, 1.12, 0.16, walnut, 9)
  const n = Math.ceil(w / 1.5)
  for (let j = 0; j < n; j++) {
    const u = x - w * 0.5 + (w * j) / n,
      v = u + w / n
    line(q, [u, y + 0.16, z], [v, y + 0.92, z], 0.056)
    line(q, [v, y + 0.16, z], [u, y + 0.92, z], 0.056)
  }
}
function awning(m, q, x, y, z, w, d, c) {
  // A rolled edge and separately cut stripes follow a shallow catenary.
  const p = (a, b) => m.f(x + w * (a - 0.5), y - 0.54 * b - 0.177 * sin(b * PI), z + d * b)
  for (let j = 0; j < 9; j++) {
    const a = j / 9,
      b = (j + 1) / 9,
      col = j % 2 ? ivory : c
    for (let t = 0; t < 3; t++)
      m.quad(p(a, t / 3), p(b, t / 3), p(b, (t + 1) / 3), p(a, (t + 1) / 3), col, 4, up)
    front(m, x + w * ((a + b) / 2 - 0.5), y - 0.663, z + d, w / 9, 0.256, col, 4)
    const end = (u, v) => m.f(x + w * (u - 0.5), y - 0.79 - v, z + d)
    q.tri(end(a, 0), end(b, 0), end((a + b) * 0.5, 0.126), col, 4)
  }
  for (const s of [-1, 1]) {
    const u = x + s * (w * 0.5 - 0.13)
    line(q, [u, y - 0.54, z + d], [u, y - 1.58, z], 0.065, brass)
  }
}
function arc(m, x, bottom, z, r, h, colour, k = 9, n = 10) {
  const y = bottom + h - r
  front(m, x, (bottom + y) * 0.5, z, r * 2, y - bottom, colour, k)
  const p = (j) => m.f(x + r * cos((j * PI) / n), y + r * sin((j * PI) / n), z)
  const origin = m.f(x, y, 0),
    center = m.f(x, y, z)
  for (let j = 0; j < n; j++)
    m.tri(p(j), p(j + 1), center, colour, k, [center[0] - origin[0], 0, center[2] - origin[2]])
}
function arcade(m, x, y, z, r, h) {
  arc(m, x, y, z, r + 0.21, h + 0.21, oak)
  arc(m, x, y, z + 0.035, r, h, ink)
  arc(m, x, y + 0.11, z + 0.055, r * 0.86, h - 0.23, 0xebaa5e, 22.40625)
  for (const a of [-0.47, 0, 0.47])
    front(m, x + a * r, y + h * 0.51, z + 0.085, 0.084, h * (a === 0 ? 0.934 : 0.86), ink)
  for (const b of [0.28, 0.66]) front(m, x, y + h * b, z + 0.092, 1.87 * r, 0.117, ink)
}
function stack(m, x, z, h, r) {
  m.cone(x, h - 4.6, z, r * 1.49, 4.55, 0x954729, 9, r * 0.86, 6)
  for (let i = 0; i < 3; i++)
    m.cone(x, h - 0.38 - 0.77 * i, z, r * (i === 0 ? 1.27 : 1.11), 0.31, i === 0 ? iron : ivory, 9, r * 1.12)
  m.cone(x, h - 0.1, z, r * 0.77, 0.11, ink, 9, 0)
}
function piles(m, w, d, bottom) {
  for (let i = -1; i <= 1; i++)
    for (let s of [-1, 1]) {
      m.rect(i * w, bottom * 0.5, d * s, 0.48, -bottom + 0.36, 0.48, 0x574239, 9)
      m.rect(i * w, -0.64, d * s, 0.58, 0.26, 0.58, iron)
      if (i < 1) line(m, [i * w, -0.18, d * s], [(i + 1) * w, max(bottom, -5.85), d * s], 0.142, oak)
    }
  m.rect(0, 0.09, 0, w * 2 + 0.96, 0.49, d * 2 + 1.14, 0x956843, 9)
}

// A tender in slings, above the waterline, below the loading bay.
// Curved planks converge at both ends. Only the keel and gunwale span
// the full length; benches, ropes and fenders disappear at street LOD.
function tender(m, q, d, col) {
  const z = d + 2.53
  const step = (j, s, a) => {
    const u = j * 0.25 - 1,
      lift = u * u
    return [u * (2.43 + 0.39 * a), -2.38 + 0.61 * a + 0.433 * lift, z + s * (0.436 + 0.473 * a) * (1 - lift)]
  }
  for (let j = 0; j < 8; j++) {
    for (let s of [-1, 1]) {
      sheet(m, step(j, s, 0), step(j + 1, s, 0), step(j + 1, s, 0.8), step(j, s, 0.8), col, 9)
      sheet(m, step(j, s, 0.8), step(j + 1, s, 0.8), step(j + 1, s, 1), step(j, s, 1), ivory, 9)
    }
    sheet(m, step(j, -1, 0), step(j + 1, -1, 0), step(j + 1, 1, 0), step(j, 1, 0), walnut, 9, up)
  }
  for (const s of [-1, 1]) {
    const x = s * 1.58
    line(m, [x, 0.08, d + 0.14], [x, 0.08, z + 0.19], 0.152, walnut)
    line(m, [x, 0.12, z], [x, -2.39, z], 0.057, iron)
    for (let a of [-1, 1]) line(q, [x, -0.58, z], [x, -1.88, z + a * 0.658], 0.041, ivory)
    q.rect(s * 0.91, -1.834, z, 0.401, 0.091, 1.47, oak, 9)
  }
}
// Four sectors of safety paint on the oak wall and crossed oars.
function oars(q, w, d) {
  for (let s of [-1, 1]) {
    const x = s * (w + 0.207),
      z = d * 0.736
    const ring = (a) => [x, 2.24 + 0.56 * sin(a), z + 0.56 * cos(a)]
    for (let j = 0; j < 16; j++)
      line(q, ring((PI * j) / 8), ring((PI * (j + 1)) / 8), 0.125, j % 4 === 0 ? ivory : 0xcd4026)
    q.rect(x, 1.37, -0.44, 0.29, 0.18, d * 1.41, walnut, 9)
    for (const f of [-1, 1]) {
      line(q, [x, 0.81 + f * 0.31, -d * 0.81], [x, 0.81 - f * 0.31, d * 0.41], 0.061, gold)
      line(q, [x, 0.81 + f * 0.31, -d * 0.81], [x, 0.81 + f * 0.197, -d * 0.569], 0.143, f > 0 ? ivory : teal)
    }
  }
}

function finish(b) {
  const r = rng((b.x * 431771 + b.z * 8429) | 0)
  const choose = (a) => a[Math.floor(r() * a.length)]
  const palette = palettes[b.town]
  return { wall: choose(palette.walls), tile: choose(palette.roofs), cloth: choose(palette.dye), r }
}
// A building has its own stream. Choosing a new tenant never changes
// the appearance or location of its neighbours.
export function frontage(m, b, p = plot(b)) {
  const { type, base, foot, yaw, shore } = p
  const q = m.trim || m
  local(m, b.x, base, b.z, yaw)
  if (q !== m) local(q, b.x, base, b.z, yaw)
  const { w, d, town } = b,
    snow = town === 2,
    sea = town === 1
  const { wall, tile, cloth, r } = finish(b)
  const dark = sea ? 0x1a4660 : snow ? 0x523833 : walnut
  const glow = () => (r() < 0.31 ? mix(0x23465a, 0x7aaebe, r()) : mix(0xb86029, 0xffdb92, r()))
  const height = b.h
  const sill = foot - base
  if (shore) {
    piles(m, w, d + 0.32, min(sill, -6))
    if (p.u === -1 || p.u === 3) tender(m, q, d, p.u < 0 ? 0xcf4324 : teal)
    // A wooden loading apron, with mooring pins on both corners.
    m.rect(0, 0.159, d + 0.99, 2 * w + 1.12, 0.336, 1.29, oak, 9)
    for (const s of [-1, 1]) {
      m.rect(s * w, -0.49, d + 1.399, 0.296, 2.46, 0.296, walnut, 9)
      line(m, [s * w, -1.63, d + 0.156], [s * w, 0.031, d + 1.498], 0.14, walnut)
      q.cone(s * w, 0.711, d + 1.399, 0.27, 0.128, brass, 6, 0.245)
    }
  } else {
    m.rect(0, (sill + 0.37) * 0.5, 0, w * 2 + 0.37, 0.37 - sill, d * 2 + 0.34, snow ? 0x857972 : 0xa18b71, 6)
    m.rect(0, 0.38, 0, 2 * w + 0.55, 0.19, 2 * d + 0.53, dark, 9)
    if (sill < -2.4)
      for (const a of [-1, 0, 1])
        m.rect(-p.face * (w + 0.11), sill * 0.5, a * d * 0.87, 0.41, 0.42 - sill, 0.59, 0x7c6651, 6)
    // At the mouth of the port, bracken and a shorter stone wing
    // soften the junction between the high quay and the hillside.
    if (sea && p.v < 0 && sill < -3.43) {
      const bushes = rng(b.x * 991 - b.z * 862)
      const sign = p.u % 2 === 0 ? -1 : 1
      const X = sign * (w + 0.62)
      m.rect(X, (sill + 0.13) * 0.5, -d * 0.63, 1.34, 0.13 - sill, d * 0.71, 0x9a856f, 6)
      hedge(m, X, 0.09, -d * 0.65, 1.1, bushes, 1.52)
      for (let j = 0; j < 4; j++) {
        const [x, , z] = m.f(X, 0, -d + j * 1.49)
        tuft(
          m,
          x,
          land(x, -z) - 0.28,
          -z,
          2.17,
          1.36 + bushes() * 2.18,
          2,
          mix(0x234932, 0x92903d, bushes()),
          bushes,
          2,
        )
      }
    }
    // Recessed storage arcades on the exposed downhill face.
    if (sill < -3.43) {
      const span = w * 0.25
      for (let j of [-1, 1]) {
        const X = w * 0.489 * j,
          z = d + 0.23
        // The lower side of the harbour streets looks south.
        const far = sea && p.face === 1
        if (far) local(m, b.x, base, b.z, yaw + PI)
        arc(m, X, -3.67, z, span + 0.21, 3.45, 0x604736, 6, 6)
        arc(m, X, -3.62, z + 0.068, span, 3.17, ink, 9, 6)
        front(m, X, -2.28, z + 0.111, 1.67 * span, 2.15, 0x674435)
        if (far) local(m, b.x, base, b.z, yaw)
      }
    }
  }
  function light(x, y, z) {
    line(q, [x, y + 0.23, z], [x, y + 0.7, z], 0.033, ink)
    lantern(q, x, y - 0.26, z, 0.19, 0.52, 0xffb764)
    q.cone(x, y + 0.21, z, 0.245, 0.21, iron, 6, 0.058)
    q.cone(x, y - 0.37, z, 0.069, 0.11, iron, 6, 0.215)
  }
  function door(x, z = d, h = 2.72) {
    front(m, x, h / 2 + 0.32, z + 0.044, 1.84, h, dark)
    front(m, x, h / 2 + 0.29, z + 0.075, 1.48, h - 0.23, oak)
    front(m, x, h - 0.36, z + 0.099, 1.1, 0.72, 0xffc665, 31)
    q.rect(x + 0.44, 1.46, z + 0.15, 0.13, 0.31, 0.102, brass)
    q.rect(x, 0.18, z + 0.58, 2.41, 0.36, 1.32, 0x997659, 6)
    q.rect(x, 0.35, z + 0.37, 2.02, 0.16, 0.81, 0xe2b681, 6)
  }
  function window(x, y, z, width, h, s, shutters = false) {
    const t = s * (z + 0.071)
    front(m, x, y, t, width + 0.28, h + 0.29, dark)
    front(m, x, y, t + s * 0.043, width, h, glow(), 31)
    q.rect(x, y - h * 0.5 - 0.132, t + s * 0.1, width + 0.47, 0.139, 0.38, oak, 9)
    if (shutters)
      for (let a of [-1, 1]) {
        const X = x + (width / 2 + 0.407) * a
        front(q, X, y, t, 0.482, h + 0.32, cloth)
        for (const f of [-1, 1]) front(q, X, y + h * 0.344 * f, t + s * 0.025, 0.458, 0.079, gold)
      }
  }
  function ends(y, h, z = d, W = w) {
    for (const s of [-1, 1]) {
      const u = s * (W + 0.036)
      side(m, u, y, 0, z * 1.23, h + 0.24, dark)
      for (let a = -1; a <= 1; a++) side(m, u + s * 0.037, y, a * z * 0.382, z * 0.323, h, glow(), 31)
      side(q, u + s * 0.08, y - h * 0.5 - 0.17, 0, z * 1.34, 0.16, oak)
    }
  }
  function lintel(x, y, z, width) {
    m.rect(x, y, z + 0.4, width, 0.16, 0.98, dark, 9)
    for (let s of [-1, 1]) {
      const X = x + s * (width / 2 - 0.28)
      line(q, [X, y - 0.68, z], [X, y, z + 0.82], 0.081, brass)
    }
  }
  function trunk(h, col, k = plaster) {
    m.rect(0, (h + 0.32) * 0.5, 0, 2 * w, h - 0.32, 2 * d, col, k)
    for (let s of [-1, 1])
      for (let f of [-1, 1]) m.rect(s * (w - 0.036), h * 0.5, f * d, 0.24, h, 0.25, dark, 9)
  }
  // Ventilated loft for drying nets. A raised ridge, timber louvers,
  // slung cloth and a salt-white marking distinguish it from the hoists.
  if (type === 'loft') {
    const h = 5.78
    trunk(h, 0xad6844, 9)
    ends(2.11, 1.57)
    door(0)
    for (let s of [-1, 1]) {
      for (let j of [-1, 1]) window(j * w * 0.61, 2.03, d, w * 0.51, 1.42, s)
      const z = s * (d + 0.15)
      front(m, 0, 4.59, z, w * 1.81, 1.87, ink)
      for (let j = 0; j < 6; j++) front(m, 0, 3.74 + 0.33 * j, z + s * 0.06, w * 1.85, 0.164, 0xf3ce91)
      for (let j of [-1, 0, 1]) q.rect(j * w * 0.7, 4.57, z + s * 0.17, 0.16, 2.16, 0.22, walnut)
      m.rect(0, 3.47, s * (d + 0.25), w * 2 + 0.38, 0.29, 1.04, dark)
    }
    for (let s of [-1, 1]) {
      slope(m, s * (w + 0.72), h - 0.31, s * w * 0.35, h + 1.29, 0, d + 1.07, 0x92422b)
      for (let a of [-1, 1]) {
        let z = a * (d + 0.11)
        m.tri(
          m.f(s * (w + 0.66), h - 0.32, z),
          m.f(0, h - 0.32, z),
          m.f(s * w * 0.35, h + 1.29, z),
          walnut,
          9,
        )
        line(
          q,
          [s * (w + 0.72), h - 0.31, a * (d + 1.09)],
          [s * w * 0.35, h + 1.29, a * (d + 1.09)],
          0.148,
          ivory,
        )
      }
      side(m, s * w * 0.376, h + 1.69, 0, 1.77 * d, 0.69, 0xffb655, 31)
      m.rect(s * (w + 0.65), h - 0.31, 0, 0.22, 0.27, d * 2 + 2.31, ivory)
    }
    m.rect(0, h + 0.99, 0, w * 0.74, 2.37, d * 2 + 0.44, 0x355968, 9)
    roof(m, 0, h + 2.04, 0, w * 0.51, d + 0.77, 1.34, tile)
    gable(m, 0, h + 2, 0, w * 0.41, d + 0.24, 1.39, dark, 9)
    front(m, 0, h + 1.79, d + 0.28, w * 0.48, 0.912, amber, 31)
    for (let s of [-1, 1]) {
      const X = s * (w - 0.38)
      line(m, [X, 5.43, d], [X, 5.43, d + 1.87], 0.112, walnut)
      line(q, [X, 4.44, d], [X, 5.45, d + 1.63], 0.081, ink)
      flag(m, X - 0.71, 5.43, d + 1.61, 1.48, 3.31, s === 1 ? 0x9e321d : 0x245f91)
    }
    return
  }
  // The snow pass has one wayside hall. Two steep eaves step up to
  // the bell and the perforated sun window looks down the hill.
  if (type === 'shrine') {
    trunk(6.71, 0xcbb898, 6)
    ends(3.09, 3.43)
    const rise = 5.45
    gable(m, 0, 6.7, 0, w, d, rise, walnut, 9)
    roof(m, 0, 6.52, 0, w + 1.01, d + 1.13, rise + 0.86, slate, true)
    arc(m, 0, 0.42, d + 0.09, 1.66, 4.71, 0x6a3c2b)
    arc(m, 0, 0.51, d + 0.151, 1.39, 4.41, amber, 22.40625)
    door(0, d + 0.17, 3.43)
    for (const s of [-1, 1]) {
      const x = s * w * 0.81
      m.rect(x, 2.42, d + 0.31, 0.73, 5.83, 0.82, 0xa78465, 6)
      for (let j of [-1, 1]) {
        arc(m, x + j * 0.52, 4.74, d + 0.24, 0.421, 1.63, dark)
        arc(m, x + j * 0.52, 4.82, d + 0.29, 0.302, 1.42, 0x8bd1dc, 22.40625)
      }
      line(m, [0, 12.22, d + 0.27], [s * w, 6.61, d + 0.27], 0.146, brass)
      m.rect(s * 2.18, 2.43, d + 1.33, 0.291, 5.13, 0.29, walnut, 9)
      light(s * 1.64, 3.9, d + 1.72)
    }
    roof(m, 0, 4.71, d + 0.951, 2.92, 1.39, 1.48, teal, true)
    gable(m, 0, 4.71, d + 0.95, 2.47, 1.32, 1.27, dark, 9)
    for (let j = 0; j < 12; j++) {
      const pt = (i, r, z = 0) => [cos((PI * i) / 6) * r, 8.52 + sin((PI * i) / 6) * r, d + 0.39 + z]
      m.tri(
        m.f(...pt(j, 1.46)),
        m.f(...pt(j + 1, 1.46)),
        m.f(...pt(0, 0)),
        j % 2 ? 0x8ac5bf : 0xffce75,
        22.40625,
      )
      line(m, pt(j, 1.47), pt(j + 1, 1.47), 0.105, gold)
      line(q, pt(j, 1.43, 0.05), pt(j + 0.5, 0.46, 0.05), 0.069, iron)
      line(q, pt(j, 0.454, 0.04), pt(j + 1, 0.454, 0.04), 0.059, walnut)
    }
    m.cone(0, 10.28, -1.97, 1.56, 2.48, walnut, 8, 1.56, 9)
    m.cone(0, 12.59, -1.97, 2.08, 0.71, teal, 8, 1.3, 30)
    m.cone(0, 13.41, -1.97, 0.781, 1.36, brass, 8, 0.36)
    for (let j = 0; j < 6; j++)
      m.rect(1.101 * cos((j * PI) / 3), 14.14, -1.97 + 1.101 * sin((j * PI) / 3), 0.154, 2.17, 0.162, walnut)
    m.cone(0, 15.03, -1.97, 1.866, 4.46, teal, 8, 0, 30)
    m.ball(0, 19.47, -1.97, 0.243, 0.35, 0.243, brass, 6)
    return
  }
  // Double-height workshop. Two north-light monitors and an exterior flue.
  if (type === 'foundry') {
    const h = height > 8 ? 7.15 : 5.48
    trunk(h, sea ? 0x8a6450 : 0xa45532, 6)
    for (let a of [-1, 1]) {
      const x = (a * w) / 2,
        x0 = x - w * 0.5 - 0.18,
        x1 = x + w * 0.5 + 0.18,
        top = x + w * 0.286
      slope(m, x0, h + 0.084, top, h + 2.36, 0, d + 0.44, tile)
      slope(m, top, h + 2.36, x1, h + 0.084, 0, d + 0.44, 0x5d9eae, glass)
      for (let end of [-1, 1]) {
        const z = end * (d + 0.045)
        m.tri(m.f(x0, h - 0.11, z), m.f(x1, h - 0.11, z), m.f(top, h + 2.36, z), dark, 9)
        for (let j = 0; j < 3; j++)
          front(m, x - 0.79 + 0.82 * j, h + 0.42, z + end * 0.054, 0.68, 0.46 + j * 0.31, glow(), 31)
        line(m, [x0, h, end * (d + 0.44)], [top, h + 2.36, end * (d + 0.44)], 0.136, brass)
      }
      m.rect(top, h + 2.345, 0, 0.21, 0.17, 2 * d + 1, iron)
      for (let c = -3; c <= 3; c++) line(q, [top, h + 2.36, (c * d) / 3], [x1, h, (c * d) / 3], 0.055, iron)
    }
    ends(2.1, 2.48)
    const x = w * 0.62
    m.cone(x, h - 1, -1.7, 0.91, 4.88, 0x884330, 9, 0.71, 6)
    stack(m, x, -1.7, h + 8.15, 0.516)
    stack(m, -w * 0.57, -2.97, h + 4.1, 0.323)
    m.rect(0, h - 0.36, 0, 2 * w + 0.23, 0.19, 2 * d + 0.4, ink)
    for (const s of [-1, 1]) {
      front(m, -w * 0.31, 2.21, s * (d + 0.036), w * 0.99, 3.67, iron, 26)
      for (let j = -2; j <= 2; j++)
        front(m, -w * 0.31 + j * w * 0.15, 3.16, s * (d + 0.074), w * 0.109, 0.77, 0xfca044, 31)
      for (const a of [-1, 1])
        line(
          q,
          [-w * 0.31, 0.35, s * (d + 0.1)],
          [-w * 0.31 + a * 0.44 * w, 2.7, s * (d + 0.1)],
          0.081,
          copper,
        )
      window(w * 0.54, 2.91, d, 2.18, 1.37, s)
      if (h > 6) for (let j = -1; j <= 1; j++) window(j * w * 0.61, 5.45, d, w * 0.47, 1.07, s)
    }
    lintel(-w * 0.31, 4.16, d, w * 1.23)
    // The collector and elbow fittings stand clear of the brickwork.
    for (let a = 0; a < 2; a++) {
      const z = 1.2 * a - 2.8,
        u = -w - 0.55
      m.cone(u, 0.3, z, 0.48, 4.53, copper, 8, 0.48, 26)
      m.cone(u, 4.83, z, 0.48, 0.38, brass, 8, 0.21)
      line(q, [u, 5.13, z], [u, 5.61, z], 0.139, iron)
      line(q, [u, 5.61, z], [u + 0.84, 5.61, z], 0.139, iron)
      for (let j of [1.16, 4.18]) q.cone(u, j, z, 0.534, 0.116, iron, 8, 0.534)
    }
    return
  }
  // Stagger the upper floor and leave the wide bay open under the hoist.
  if (type === 'boathouse') {
    const h = 4.52 + b.roof * 1.31
    trunk(h, sea ? 0x476f80 : 0x955938, 9)
    oars(q, w, d)
    ends(2.56, 1.43)
    gable(m, 0, h, 0, w, d, 2.32, dark, 9)
    roof(m, 0, h, 0, w + 0.72, d + 0.85, 2.65, tile, snow)
    for (const s of [-1, 1]) {
      const z = s * (d + 0.066)
      front(m, 0, 2.17, z, w * 1.38, 3.82, ink, 26)
      for (let a of [-1, 1]) {
        const x = a * w * 0.31
        front(m, x, 2.13, z + 0.032 * s, w * 0.6, 3.57, oak)
        for (let n of [-1, 1])
          line(
            m,
            [x - 0.28 * w, 2.12 - 1.61 * n, z + 0.087 * s],
            [x + 0.28 * w, 2.12 + 1.61 * n, z + 0.087 * s],
            0.107,
            dark,
          )
        for (let j of [-1, 0, 1]) front(q, x + j * w * 0.184, 3.38, z + s * 0.17, 0.53, 0.48, 0xd38d40, 31)
      }
      for (let j = -1; j <= 1; j++) front(m, j * 1.39, h + 0.66, z, 1.18, 1.07, glow(), 31)
      m.rect(0, 4.17, z, w * 1.74, 0.17, 0.31, iron)
    }
    // Timber gantry with a stayed jib, pulleys and an iron hook.
    const x = -w + 0.35,
      z = d + 0.72
    m.rect(x, 4.21, z, 0.42, 8.42, 0.43, oak, 9)
    m.rect(x, 6.46, z + 1.28, 0.29, 0.32, 4.83, oak, 9)
    line(m, [x, 4.44, z], [x, 6.48, z + 2.01], 0.173, walnut)
    line(m, [x, 8.18, z], [x, 6.51, z + 3.58], 0.044, ink)
    line(m, [x, 8.18, z], [x, 5.08, z - 2.6], 0.044, ink)
    line(m, [x, 6.42, z + 3.42], [x, 2.47, z + 3.42], 0.048, ink)
    m.cone(x, 2.23, z + 3.42, 0.19, 0.34, brass, 6, 0.13)
    line(q, [x, 2.24, z + 3.42], [x + 0.22, 1.95, z + 3.42], 0.067, ink)
    line(q, [x + 0.22, 1.95, z + 3.42], [x + 0.38, 2.12, z + 3.42], 0.067, ink)
    flag(m, x, 8.26, z, 1.54, 0.89, cloth)
    if (!shore) m.rect(x, -0.46, z, 0.75, 1.86, 0.75, slate, 6)
    for (let a of [1, 2]) {
      const X = w - 0.3,
        Z = d + 0.18
      q.rect(X, a * 1.04 - 0.24, Z, 1.24, 1, 1.15, oak, 9)
      for (let f of [-1, 1]) q.rect(X + 0.45 * f, a * 1.04 - 0.24, Z, 0.09, 1.09, 1.2, dark)
    }
    return
  }
  // Glass ribs span an uneven stone plinth. Smaller side bay for the nursery.
  if (type === 'glasshouse') {
    const h = height > 8 ? 6.02 : 3.9
    trunk(h, sea ? 0xc0d9ce : 0xc39f77)
    ends(2.03, 2.11)
    if (h > 5) ends(4.74, 1.29)
    for (const s of [-1, 1]) {
      const z = s * (d + 0.06)
      for (const a of [-1, 1]) window(a * w * 0.58, 2.07, d, w * 0.62, 2.45, s)
      if (h > 5) for (let j = -2; j <= 2; j++) window(j * w * 0.359, 4.74, d, w * 0.302, 1.39, s)
      m.rect(0, h - 0.16, z, w * 2 + 0.73, 0.26, 0.32, teal)
      if (s < 0) window(0, 2, d, 1.82, 1.72, s)
    }
    door(0)
    lintel(0, 3.13, d, 2.73)
    const pos = (j, z, delta = 0) => [
      cos((PI * j) / 12) * (w + 0.29 + delta),
      h + sin((PI * j) / 12) * (w * 0.69 + delta),
      z,
    ]
    for (let i = 0; i < 12; i++) {
      const a = pos(i, 0),
        b = pos(i + 1, 0)
      slope(m, a[0], a[1], b[0], b[1], 0, d + 0.23, 0x5296a0, glass)
      for (const s of [-1, 1]) {
        const z = s * (d + 0.18)
        m.tri(m.f(...pos(i, z)), m.f(...pos(i + 1, z)), m.f(0, h, z), teal, glass)
        line(m, pos(i, z + s * 0.09), pos(i + 1, z + s * 0.09), 0.092, gold)
        if (i % 2 === 0) line(q, [0, h, z + s * 0.096], pos(i, z + s * 0.09), 0.073, teal)
      }
      for (let j = -2; j <= 2; j++)
        line(q, pos(i, (j * d) / 3, 0.016), pos(i + 1, (j * d) / 3, 0.016), 0.065, iron)
    }
    for (let i = 1; i < 12; i += 2) line(m, pos(i, -d - 0.35, 0.045), pos(i, d + 0.35, 0.045), 0.097, teal)
    m.rect(0, h + w * 0.69, 0, 0.63, 0.32, 2 * d + 1.26, brass)
    for (const s of [-1, 1]) {
      m.rect(w * 0.59 * s, 0.84, d + 0.597, w * 0.66, 0.81, 1.18, teal, 26)
      hedge(q, w * 0.59 * s, 1.22, d + 0.56, w * 0.58, r, 1.6)
    }
    return
  }

  if (type === 'market' || type === 'gallery') {
    const shop = type === 'market',
      h = shop ? 4.38 : 6.88
    trunk(h, shop ? mix(wall, ivory, 0.44) : wall)
    const width = (2 * w) / 3
    for (let s of [-1, 1]) {
      m.rect(0, 3.97, s * (d + 0.058), w * 2 + 0.49, 0.32, 0.44, dark, 9)
      for (let a = -1; a <= 1; a++) {
        if (s === 1 && a === 0) {
          arc(m, 0, 0.38, d + 0.074, width * 0.421, 3.38, dark)
          arc(m, 0, 0.49, d + 0.125, width * 0.368, 3.17, 0xedb764, 22.40625)
          door(0, d + 0.122, 2.58)
          for (const sign of [-1, 1]) {
            front(q, sign * 0.36, 1.23, d + 0.229, 0.54, 1.12, walnut)
            front(q, sign * 0.36, 1.23, d + 0.25, 0.42, 1.01, sea ? teal : 0x954723)
          }
          front(q, 0, 1.59, d + 0.27, 0.064, 2.21, brass)
        } else if (s === 1) arcade(m, a * width, 0.38, d + 0.074, width * 0.391, 3.29)
        else window(a * width, 1.99, d, width * 0.66, 2.3, s)
        if (!shop) window(a * width, 5.45, d, width * 0.54, 1.83, s, true)
      }
    }
    ends(1.97, 1.82)
    if (shop) {
      hip(m, 0, h, 0, w + 0.9, d + 0.76, 1.88, tile)
      m.rect(0, h + 2, 0, w * 0.79, 1.12, 2.06, walnut, 9)
      for (const s of [-1, 1]) {
        const x = s * (w + 0.44)
        q.rect(x, 1.06, 0, 0.92, 0.67, d * 1.21, 0x864025, 9)
        for (let j = -2; j <= 2; j++) {
          const [a, y, c] = m.f(x, 1.39, j * d * 0.228)
          tuft(q, a, y - R, -c, 1.18, 0.81 + r() * 0.79, 2, mix(0x335124, 0x779339, r()), r, 2)
        }
        for (let j of [-1, 1]) q.rect(x, 1.09, j * d * 0.53, 0.978, 0.712, 0.12, iron)
        // A brass bracket carries a seed-and-leaf sign above each corner.
        const X = s * (w - 0.41),
          Z = d + 3.16
        line(q, [X, 3.56, d + 0.23], [X, 3.56, Z + 0.45], 0.057, walnut)
        line(q, [X, 3.56, Z], [X, 3.011, Z], 0.041, iron)
        q.ball(X, 2.76, Z, 0.374, 0.394, 0.376, 0xe97521, 8)
        q.ball(X + 0.18, 3.135, Z, 0.228, 0.093, 0.187, 0x5d8a21, 5)
      }
      for (let a of [-1, 1]) front(m, 0, h + 2.21, a * 1.066, w * 0.64, 0.438, 0xffb764, 31)
      hip(m, 0, h + 2.49, 0, w * 0.55, 1.55, 0.9, tile)
      awning(m, q, 0, 3.92, d + 0.11, w * 2 + 0.66, 2.93, cloth === 0xd98631 ? 0x237975 : cloth)
      for (let s of [-1, 1]) {
        m.rect(s * (w - 0.14), (sill + 3.45) / 2, d + 2.75, 0.15, 3.45 - sill, 0.15, dark)
        light(s * (w - 0.98), 2.69, d + 2.47)
        m.rect(s * w * 0.49, 0.73, d + 1.35, w * 0.85, 1.04, 1.32, oak, 9)
        m.rect(s * w * 0.49, 1.21, d + 1.35, w * 0.9, 0.16, 1.5, dark, 9)
        front(m, s * w * 0.49, 0.819, d + 2.038, w * 0.76, 0.74, cloth, 4)
        for (let j of [-1, 0, 1]) {
          const x = s * w * 0.49 + j * w * 0.28
          q.rect(x, 1.406, d + 1.39, w * 0.273, 0.29, 1.19, 0xba8244, 9)
          for (let a = 0; a < 5; a++)
            q.ball(
              x + ((a % 3) - 1) * 0.343,
              1.57 + 0.14 * r(),
              d + 1.2 + 0.39 * (a % 2),
              0.2,
              0.232,
              0.197,
              [0xbc321e, 0xe99b20, 0x82a63d][j + 1],
              4,
            )
        }
      }
      m.rect(0, (sill + 0.22) / 2, d + 1.04, 2 * w + 0.35, 0.22 - sill, 2.5, 0xa29171, 6)
    } else {
      ends(5.48, 1.28)
      hip(m, 0, h, 0, w + 0.65, d + 0.64, 2.48, 0x275759)
      // A colonnade faces the square. It has a working-depth balcony.
      for (let a = 0; a < 4; a++) {
        const x = -w + a * width
        m.rect(x, (sill + 4) / 2, d + 1.46, 0.31, 4 - sill, 0.31, 0xdbbc83, 6)
        m.rect(x, 3.66, d + 1.46, 0.6, 0.37, 0.54, oak, 9)
        m.rect(x, 0.36, d + 1.46, 0.67, 1.24, 0.71, 0x8d7051, 6)
      }
      m.rect(0, 3.953, d + 0.91, w * 2 + 0.99, 0.33, 2.17, walnut, 9)
      m.rect(0, sill / 2, d + 0.88, w * 2 + 0.52, 0.36 - sill, 2.13, 0x937153, 6)
      q.rect(0, 0.2, d + 1.82, w * 1.96, 0.178, 0.53, 0xebc688, 6)
      for (const s of [-1, 1]) {
        light(s * width * 0.53, 2.98, d + 1.891)
        q.rect(s * width, 4.35, d + 1.51, width * 0.81, 0.58, 0.68, dark, 9)
        hedge(q, s * width, 4.59, d + 1.58, width * 0.68, r)
      }
      rail(m, q, 0, 4.11, d + 1.86, 2 * w + 0.33)
      for (let j of [-1, 1]) flag(m, j * w - 0.48, 5.27, d + 1.988, 0.97, 2.48, cloth)
    }
    return
  }
  if (type === 'terrace') {
    const h = 4.04,
      sign = b.roof > 0.48 ? -1 : 1
    trunk(h, wall)
    ends(2.16, 2.06)
    const X = sign * w * 0.33,
      W = w * 0.65,
      D = d * 0.74
    const high = height > 8 ? 10.45 : 7.41
    m.rect(0, h, 0, 2 * w + 0.57, 0.34, 2 * d + 0.66, dark, 9)
    m.rect(X, (h + high) / 2, -d * 0.2, W * 2, high - h, 2 * D, sea ? 0xf1deb0 : wall, plaster)
    for (const s of [-1, 1]) {
      for (let a of [-1, 1]) window(a * w * 0.59, 2.06, d, w * 0.497, 1.6, s, true)
      for (let v = 5.8; v < high; v += 3.21) {
        for (let a of [-1, 1]) {
          const z = s * D - d * 0.2
          front(m, X + a * W * 0.433, v, z + s * 0.049, W * 0.745, 1.94, glow(), 31)
        }
        for (let a = -1; a <= 1; a++)
          side(m, X + s * (W + 0.055), v, a * D * 0.532 - d * 0.2, D * 0.44, 1.66, glow(), 31)
      }
      m.rect(s * w, 4.49, 0, 0.22, 1.08, d * 2 + 0.33, wall, plaster)
      m.rect(s * w, 5.05, 0, 0.34, 0.12, d * 2 + 0.46, oak)
    }
    door(0)
    awning(m, q, 0, 3.35, d, 2.86, 1.54, cloth)
    hip(m, X, high, -d * 0.2, W + 0.78, D + 0.88, 1.91, tile)
    rail(m, q, 0, 4.17, d, 2 * w)
    rail(m, q, 0, 4.17, -d, 2 * w)
    const tx = -sign * w * 0.674
    for (let s of [-1, 1]) {
      m.rect(tx, 4.38, s * 2.33, w * 0.47, 0.53, 1.31, 0x89432b)
      hedge(q, tx, 4.63, s * 2.33, w * 0.39, r)
      for (const z of [-2.75, 2.75]) m.rect(tx + s * w * 0.229, 5.57, z, 0.13, 2.88, 0.13, dark)
    }
    for (let c = -3; c <= 3; c++) m.rect(tx, 7, c * 0.933, w * 0.709, 0.16, 0.27, oak, 9)
    for (const s of [-1, 1]) m.rect(tx + s * w * 0.23, 6.87, 0, 0.18, 0.175, 6.2, dark)
    hedge(m, tx, 6.95, 1.47, w * 0.55, r, 0.9)
    return
  }
  if (type === 'windmill') {
    const h = 8.97 + 2.66 * b.roof
    trunk(3.86, 0xab8765, 6)
    hip(m, 0, 3.72, 0, w + 0.41, d + 0.44, 1.51, tile)
    m.cone(0, 3.67, 0, 3.54, h - 3.61, ivory, 12, 2.47, plaster)
    m.cone(0, h, 0, 3.28, 3.28, tile, 12, 0.11, 30)
    for (let j of [5.2, h - 0.26]) m.cone(0, j, 0, j < 6 ? 3.63 : 2.98, 0.27, dark, 12, j < 6 ? 3.63 : 3)
    ends(2.07, 1.46)
    door(0)
    for (let s of [-1, 1]) window(s * w * 0.61, 2, d, w * 0.36, 1.51, 1, true)
    for (let j = 0; j < 8; j++) {
      const angle = (j * PI) / 4
      const point = (a, y) => [(3.17 - 0.157 * y) * sin(a), y + 5.51, (3.17 - 0.157 * y) * cos(a)]
      pane(
        m,
        [
          point(angle - 0.163, 0.15),
          point(angle + 0.163, 0.15),
          point(angle + 0.163, 1.67),
          point(angle - 0.163, 1.67),
        ],
        0xfaa948,
      )
    }
    const z = d + 0.93,
      pivot = h - 0.88
    m.rod([0, pivot, 2], [0, pivot, z + 0.33], 0.392, brass, 10)
    const start = m.v.length
    for (let i = 0; i < 4; i++) {
      const a = (PI * (i + 0.24)) / 2
      const pt = (u, v) => [cos(a) * u + sin(a) * v, pivot - sin(a) * u + cos(a) * v, z]
      line(m, pt(0, 0), pt(0, 5.77), 0.09, dark, 27.25)
      line(m, pt(1.35, 5.49), pt(0.53, 0.98), 0.057, walnut, 27.25)
      for (let j = 0; j < 6; j++) {
        const v = 1.09 + j * 0.732,
          u = 0.55 + j * 0.133
        sheet(m, pt(0, v), pt(u, v), pt(u + 0.13, v + 0.7), pt(0, v + 0.7), j === 4 ? cloth : ivory, 27.5)
        line(m, pt(-0.076, v), pt(u + 0.09, v), 0.048, oak, 27.25)
      }
    }
    // Pack the axle centre in XY and the face direction in Z. One
    // rotation in the vertex shader animates the whole sail assembly.
    const hub = m.f(0, pivot, z)
    for (let i = start; i < m.v.length; i += 10) {
      m.v[i + 3] = hub[0]
      m.v[i + 4] = hub[1]
      m.v[i + 5] = -p.face
    }
    return
  }
  if (type !== 'chalet') throw Error('Unsupported frontage ' + type)
  // A high timber gable, an offset bakehouse and deep eaves. On the
  // pass, snow lies on the upper surfaces, with dark fascia underneath.
  const W = w * (height > 8 ? 0.79 : 0.711),
    X = (b.roof > 0.5 ? 1 : -1) * (w - W)
  const h = height > 8 ? 7.8 : 4.96
  const rise = snow ? W * 1.43 : W * 0.92
  trunk(3.48, wall, 6)
  m.rect(X, (h + 3.41) / 2, 0, 2 * W, h - 3.12, 2 * d + 0.15, wall, plaster)
  gable(m, X, h, 0, W, d + 0.073, rise, wall)
  roof(m, X, h - 0.36, 0, W + 0.89, d + 1.16, rise + 0.97, tile, snow)
  const a = X < 0 ? 1 : -1,
    edge1 = X + W * a
  // Timber dormer cut across the slope. Some short roofs instead have
  // a row of snow stops, keeping broad planes between the lit attic bays.
  if (snow && b.roof > 0.27) {
    const dir = -a,
      Z = 0.94,
      Y = h + rise * 0.34,
      off = X + dir * W * 0.841
    const at = (t, v, z) => [off + dir * t, Y + v, Z + z]
    m.rect(off - dir * 0.98, Y + 0.35, Z, 2.07, 1.78, 2.33, walnut, 9)
    side(m, off + dir * 0.096, Y + 0.36, Z, 1.83, 1.19, 0xffb55b, 31)
    for (let s of [-1, 1]) {
      sheet(
        m,
        at(-2.31, 2.28, 0),
        at(0.44, 2.28, 0),
        at(0.44, 1.18, 1.41 * s),
        at(-2.31, 1.18, 1.41 * s),
        0xe2edf2,
        22.375,
        up,
      )
      line(q, at(0.44, 2.28, 0), at(0.44, 1.18, 1.41 * s), 0.134, walnut)
      q.rect(...at(0.12, 0.34, s * 1.046), 0.12, 1.83, 0.16, oak, 9)
    }
    m.tri(
      m.f(...at(0.072, 1.17, -1.18)),
      m.f(...at(0.072, 1.17, 1.18)),
      m.f(...at(0.072, 2.27, 0)),
      walnut,
      9,
    )
    q.rect(...at(0.26, -0.331, 0), 0.52, 0.14, 2.44, ivory)
  } else if (snow) {
    for (let s of [-1, 1]) {
      const x = X + s * (W + 0.35)
      q.rect(x, h + 0.686, 0, 0.14, 0.176, 2 * d + 0.73, 0x633d2e, 9)
      for (let j = -2; j <= 2; j++) q.rect(x, h + 0.42, j * d * 0.467, 0.135, 0.72, 0.147, iron)
    }
  }
  slope(m, edge1, 4.82, a * (w + 0.56), 3.31, 0, d + 0.61, snow ? 0xe6edf6 : tile, snow ? 22.375 : 30)
  m.rect(a * (w + 0.42), 3.37, 0, 0.23, 0.23, 2 * d + 1.37, walnut)
  door(X)
  for (let s of [-1, 1]) {
    const z = s * (d + 0.181)
    for (let j of [-1, 1]) {
      window(X + W * 0.644 * j, 1.918, d, W * 0.415, 1.53, s, true)
      m.rect(X + j * W, h * 0.5, z, 0.189, h, 0.2, walnut)
      line(m, [X, h + rise - 0.033, z], [X + W * j, h, z], 0.144, walnut)
      line(q, [X + j * W, h, z], [X + j * W * 0.38, h + rise * 0.59, z], 0.099, dark)
    }
    m.rect(X, h, z, W * 2, 0.223, 0.26, walnut)
    m.rect(X, 3.46, z, W * 2, 0.288, 0.32, oak)
    if (h > 6) {
      for (let j of [-1, 0, 1]) window(X + W * 0.6 * j, 5.36, d + 0.08, W * 0.45, 1.98, s)
      m.rect(X, 4.03, z + s * 0.627, W * 2 + 0.41, 0.24, 1.67, dark, 9)
      rail(m, q, X, 4.13, z + s * 1.34, W * 2 + 0.28)
    }
    for (let j of [-1, 1]) front(m, X + j * 0.61, h + rise * 0.348, z + 0.14 * s, 0.991, 1.54, glow(), 31)
    m.rect(X, h + rise * 0.459, z, 0.173, rise * 0.931, 0.241, walnut)
  }
  ends(1.98, 1.41)
  lintel(X, 3.29, d, 2.62)
  light(X + 1.17, 2.58, d + 0.61)
  stack(m, X - a * 0.44 * W, -1.66, h + rise + 0.75, 0.418)
}

// Only skyline geometry survives the 392 m transition. Keep the same plan,
// slope, palette, roof axis and direction of the setback on both sides.
export function silhouette(m, b) {
  const { type, base, foot, yaw, shore } = plot(b)
  const { w, d, town, h, roof: seed } = b
  const { wall, tile } = finish(b)
  const bottom = shore ? -0.26 : foot - base
  local(m, b.x, base, b.z, yaw)
  if (shore) {
    for (const s of [-1, 1]) m.rect(s * w * 0.93, bottom / 2 - 4.22, 0, 0.52, 8.45, d * 1.16, walnut, 9)
  }
  const block = (top, col = wall) =>
    m.rect(0, (bottom + top) / 2, 0, 2 * w, top - bottom, 2 * d, col, plaster)
  const ridge = (x, y, W, rise, t, col) => {
    gable(m, x, y, 0, W, d, rise, col)
    for (const s of [-1, 1]) slope(m, x, y + rise, x + s * (W + 0.53), y, 0, d + 0.76, t)
  }
  if (type === 'windmill') {
    const H = 8.97 + 2.66 * seed
    block(4.29, 0xa78c67)
    m.cone(0, 4.28, 0, 3.55, H - 4.27, ivory, 7, 2.47)
    m.cone(0, H, 0, 3.28, 3.28, tile, 7)
    return
  }
  if (type === 'chalet') {
    const W = w * (h > 8 ? 0.79 : 0.711),
      X = (seed > 0.5 ? 1 : -1) * (w - W)
    const H = h > 8 ? 7.8 : 4.96
    block(3.53)
    m.rect(X, (H + 3.47) / 2, 0, 2 * W, H - 3.46, 2 * d, wall)
    ridge(X, H, W, W * (town === 2 ? 1.43 : 0.92) + 0.61, town === 2 ? 0xe6eef3 : tile, wall)
    return
  }
  if (type === 'foundry') {
    const H = h > 8 ? 7.15 : 5.48
    block(H, 0x91492e)
    for (const s of [-1, 1]) {
      const x = (s * w) / 2,
        top = x + w * 0.286
      slope(m, x - w * 0.5 - 0.18, H, top, H + 2.36, 0, d + 0.44, tile)
      slope(m, top, H + 2.36, x + w * 0.5 + 0.18, H, 0, d + 0.44, 0x5d9eae)
      for (const a of [-1, 1])
        m.tri(m.f(x - w * 0.5, H, a * d), m.f(x + w * 0.5, H, a * d), m.f(top, H + 2.36, a * d), walnut, 9)
    }
    m.cone(w * 0.62, H, -1.7, 0.88, 8.15, 0x884330, 4, 0.49)
    return
  }
  if (type === 'boathouse' || type === 'shrine') {
    const chapel = type === 'shrine',
      H = chapel ? 6.71 : 4.52 + seed * 1.31
    block(H, chapel ? 0xcbb898 : town === 1 ? 0x476f80 : 0x955938)
    ridge(0, H, w, chapel ? 6.08 : 2.65, chapel ? 0xe6eef3 : tile, walnut)
    if (chapel) m.cone(0, 10.78, -1.97, 1.95, 8.64, teal, 6)
    return
  }
  if (type === 'glasshouse') {
    const H = h > 8 ? 6.02 : 3.9
    block(H, town === 1 ? 0xc0d9ce : 0xc39f77)
    for (let j = 0; j < 4; j++) {
      const pt = (a) => [(w + 0.29) * cos((PI * a) / 4), H + w * 0.69 * sin((PI * a) / 4)]
      const a = pt(j),
        b = pt(j + 1)
      slope(m, ...a, ...b, 0, d + 0.23, 0x5296a0, glass)
      for (let s of [-1, 1]) m.tri(m.f(...a, s * d), m.f(...b, s * d), m.f(0, H, s * d), teal, glass)
    }
    return
  }
  if (type === 'loft') {
    block(6.29, 0xad6844)
    m.rect(0, 6.93, 0, w * 0.74, 1.81, d * 2 + 0.44, 0x355968)
    ridge(0, 7.82, w * 0.48, 1.34, tile, walnut)
    return
  }
  if (type === 'inn') {
    block(h + 0.87, mix(0x966244, 0xf3d09c, seed))
    const t = seed < 0.18 ? 0x764330 : seed < 0.72 ? 0x3c4754 : 0x385353
    for (let s of [-1, 1]) {
      const x = s * (w + 1.04),
        z = s * (d + 1.29)
      sheet(m, [-x, h + 0.87, z], [x, h + 0.87, z], [x, h + 3.59, 0], [-x, h + 3.59, 0], t, 30, up)
      m.tri(m.f(x, h + 0.87, z), m.f(x, h + 0.87, -z), m.f(x, h + 3.59, 0), oak, 9)
    }
    return
  }
  if (type === 'terrace') {
    const X = (seed > 0.48 ? -1 : 1) * w * 0.33,
      H = h > 8 ? 10.45 : 7.41
    block(4.04)
    m.rect(X, (4 + H) / 2, -d * 0.2, w * 1.3, H - 4, d * 1.48, town === 1 ? 0xf1deb0 : wall)
    hip(m, X, H, -d * 0.2, w * 0.65 + 0.78, d * 0.74 + 0.88, 1.91, tile)
    return
  }
  const shop = type === 'market',
    H = shop ? 4.38 : 6.88
  block(H)
  hip(m, 0, H, 0, w + 0.75, d + 0.71, shop ? 2.68 : 2.48, shop ? tile : 0x275759)
}
