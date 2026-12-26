// Three weathered sacks, two sides of a pulley and a nursery up the slope.
// Only the stepped changes (contents / harvest) rebuild this batch.
import { Mesh, clamp, rng, mix, unit, sub } from '../view/mesh.js'
import { local } from './hero.js'
import { tangent } from './surface.js'
import { CLEAR } from './tide.js'
import { spray } from './woodland.js'

const beam = 0x603723,
  wood = 0xb26034,
  rope = 0xe9bf77,
  salt = 0xf6ead0,
  gold = 0xffbd3b
const mark = (site, q) => site.radius + q.peak - site.sample(q.store.n).ground
export function basketRise(site, s) {
  const q = s.tide,
    job = s.work
  const t = q.lifted
    ? clamp((CLEAR - q.age) / 150)
    : job?.type === 'hoist'
      ? clamp((job.elapsed / job.total - 0.24) * 1.35)
      : 0
  return (mark(site, q) + 0.14) * t * t * (3 - 2 * t)
}
function house(m, q, h, palette) {
  const rain = palette.roof === 'bell'
  const eave = h + 1.83
  const copper = rain ? 0x344672 : 0xb53b26
  // White deposits from the previous high water sit below the floorboards.
  for (const x of [-0.62, 0.61, 1.75]) {
    for (const z of [-0.46, 0.46]) {
      m.cone(x, -1.12, z, 0.122, h + 1.12, 0x563f34, 8, 0.095)
      m.cone(x, h, z, 0.098, 1.84, wood, 8, 0.091)
      for (const [y, c, w] of [
        [h - 0.058, salt, 0.103],
        [h + 0.04, 0xe7d7be, 0.065],
        [eave - 0.26, rope, 0.13],
        [0.18, beam, 0.08],
      ])
        m.cone(x, y, z, 0.118, w, c, 8, 0.12)
    }
    m.rod([x, eave, -0.76], [x, eave, 0.76], 0.095, beam, 6)
  }
  for (const z of [-0.48, 0.48]) {
    m.rod([-0.88, eave, z], [2.02, eave, z], 0.105, beam, 8)
    m.rod([0.58, 0.16, z], [1.74, h + 0.46, z], 0.056, beam)
    m.rod([1.74, 0.16, z], [0.58, h + 0.46, z], 0.057, wood)
    for (let i = 0; i < 5; i++)
      m.rect(
        1.2,
        h + 0.42 + 0.162 * i,
        z,
        1.14,
        0.155,
        0.055,
        i % 2 ? palette.mantle : mix(palette.mantle, beam, 0.24),
      )
    m.rect(1.2, h + 0.32, z, 1.32, 0.09, 0.2, rope)
  }
  // Slightly flared tile courses, glazed edges and a ridge cap.
  const tile = (sign, x, u) =>
    m.f(x, eave + 0.74 * (1 - u) ** (rain ? 1.72 : 1.24) + 0.074 * (x - 0.56) ** 2, sign * u * 1.03)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = -0.98 + i * 0.22
      for (let j = 0; j < 4; j++) {
        const a = j / 4,
          b = a + 0.25
        m.quad(
          tile(sign, x, a),
          tile(sign, x + 0.22, a),
          tile(sign, x + 0.22, b),
          tile(sign, x, b),
          mix(copper, rain ? 0x3ebfbe : 0xffa44a, 0.09 * ((i + 2 * j) % 4) + j * 0.054),
          0,
          m.up,
        )
      }
      m.rod(
        [x, eave + 0.74 + 0.074 * (x - 0.56) ** 2, 0],
        [x, eave + 0.074 * (x - 0.56) ** 2, sign * 1.03],
        0.021,
        copper,
        4,
      )
      const y = eave + 0.074 * (x - 0.56) ** 2
      m.rod(
        [x, y, sign * 1.03],
        [x + 0.22, eave + 0.074 * (x + 0.22 - 0.56) ** 2, sign * 1.03],
        0.042,
        rope,
        5,
      )
    }
    const x = 0.56 + sign * 1.46
    m.ball(x, eave + 0.94, 0, 0.12, 0.14, 0.13, gold, 7)
    m.cone(x, eave + 1, 0, 0.083, rain ? 0.46 : 0.18, rope, 6)
  }
  for (let j = 0; j < 14; j++) {
    const ridge = (i) => [i, eave + 0.74 + 0.074 * (i - 0.56) ** 2, 0]
    const x = -0.98 + j * 0.22
    m.rod(ridge(x), ridge(x + 0.22), 0.068, beam, 6)
  }
  for (const x of [-0.62, 1.75]) {
    m.tri(m.f(x, eave, 0.78), m.f(x, eave + 0.78, 0), m.f(x, eave, -0.78), palette.mantle)
    for (const sign of [-1, 1]) m.rod([x, eave + 0.73, 0], [x, eave, sign * 0.84], 0.074, wood, 6)
    m.rod([x - 0.052, eave + 0.26, 0], [x + 0.052, eave + 0.26, 0], 0.17, rope, 8)
    m.ball(x, eave + 0.26, 0, 0.071, 0.13, 0.13, gold, 8, 7)
  }
  // Bound lift ropes and a different colour on the winding side.
  for (const x of [-0.46, 0.46]) {
    m.rod([x, 0.24, 0.067], [x, eave, 0.067], 0.024, rope)
    m.rod([x, eave - 0.12, 0.067], [1.17, 1.02, 0.07], 0.021, rope)
  }
  m.rod([0.59, 0.96, 0.19], [1.81, 0.96, 0.19], 0.118, beam, 8)
  for (let j = 0; j < 9; j++)
    m.rod([0.84 + j * 0.079, 0.96, 0.19], [0.91 + j * 0.079, 0.96, 0.19], 0.173, j % 2 ? rope : 0xc1904c, 10)
  const spoke = (i, r) => [
    1.29 + r * Math.sin((i * Math.PI) / 4),
    0.96 + r * Math.cos((i * Math.PI) / 4),
    0.56,
  ]
  for (let j = 0; j < 8; j++) {
    m.rod(spoke(j, 0.36), spoke(j + 1, 0.36), 0.054, q.lifted ? palette.band : gold, 6)
    if (!(j % 2)) m.rod(spoke(j, 0), spoke(j, 0.42), 0.037, wood)
  }
  m.rod([1.29, 0.96, 0.15], [1.29, 0.96, 0.64], 0.078, beam, 8)
  m.rod([1.29, 1.34, 0.56], [1.29, 1.34, 0.82], 0.048, rope)
  m.rect(0, 0.287, 0, 1.04, 0.1, 0.78, beam, 24)
  for (let j = 0; j < 3; j++)
    for (const z of [-0.395, 0.395])
      m.rect(0, 0.364 + j * 0.093, z, 1.06, 0.075, 0.046, j === 2 ? rope : wood, 24)
  for (let j = 0; j < q.stock; j++) {
    const x = (j - 1) * 0.308
    m.ball(x, 0.561, -0.055, 0.174, 0.298, 0.238, q.wet ? 0x755344 : 0xe5a245, 9, 24)
    m.cone(x, 0.762, -0.055, 0.046, 0.094, q.wet ? 0xa99c87 : rope, 7, 0.103, 24)
    m.cone(x, 0.74, -0.055, 0.081, 0.046, palette.band, 8, 0.069, 24)
    m.ball(x, 0.59, 0.142, 0.066, 0.083, 0.021, salt, 6, 24)
  }
  // Paired ear-of-grain pennants tie the store to the nursery.
  pennant(m, 1.75, eave - 0.18, 0.6, palette)
}
function pennant(m, x, y, z, palette) {
  m.rect(x, y - 0.39, z, 0.46, 0.82, 0.04, palette.mantle)
  for (const side of [-1, 1]) {
    m.rect(x + side * 0.213, y - 0.39, z + 0.024, 0.027, 0.83, 0.014, rope)
    m.tri(
      m.f(x, y - 0.8, z),
      m.f(x + side * 0.23, y - 0.8, z),
      m.f(x + side * 0.23, y - 1.01, z),
      palette.mantle,
    )
    for (let j = 0; j < 3; j++) {
      const a = y - 0.21 - j * 0.13
      m.rod([x, a - 0.12, z + 0.04], [x + side * 0.1, a, z + 0.045], 0.037, gold, 5)
    }
  }
  m.rod([x, y - 0.72, z + 0.04], [x, y - 0.136, z + 0.04], 0.021, rope)
  m.rod([x - 0.34, y, z], [x + 0.34, y, z], 0.042, wood)
}
function nursery(m, q, palette, site) {
  const r = rng(742)
  m.rect(0, -0.245, 0, 1.71, 1.08, 0.83, 0x55341d)
  for (const z of [-0.437, 0.437])
    for (let j = 0; j < 4; j++) m.rect(0, -0.23 - j * 0.17, z, 1.74, 0.16, 0.063, j % 2 ? beam : 0x83462b)
  for (const i of [-1, 1]) {
    m.rect(0, 0.11, i * 0.442, 1.87, 0.45, 0.074, wood)
    m.rect(i * 0.89, 0.11, 0, 0.064, 0.45, 0.91, beam)
    m.rect(0, 0.338, i * 0.442, 1.89, 0.042, 0.082, rope)
  }
  m.rod([-0.79, -0.49, -0.34], [-0.79, 2.02, -0.34], 0.056, beam)
  pennant(m, -0.79, 1.9, -0.27, palette)
  for (let i = 0; i < 5; i++) {
    const x = 0.29 * i - 0.51,
      z = 0.39 + 0.31 * r()
    const n = unit(m.f(x, 0, z))
    const y = site.sample(n).ground - Math.hypot(...m.f(x, 0, z)) + 0.026
    m.ball(x, y, z, 0.144, 0.092, 0.124, i % 2 ? salt : 0xf79c72, 9)
    for (let j = -2; j <= 2; j++)
      m.rod([x, y + 0.073, z - 0.074], [x + j * 0.044, y + 0.055, z + 0.094], 0.012, salt)
  }
  q.beds.forEach(({ ripe }, i) => {
    const x = (i - 1) * 0.51
    if (i < q.grain) {
      for (let j = -1; j <= 1; j++) m.cone(x + j * 0.08, 0.29, 0, 0.014, 0.18, rope, 4)
      return
    }
    spray(m, r, x, 0.44, 0, 0.22, 0x6cb43f, 9)
    if (ripe)
      for (let j = -1; j <= 1; j++) {
        const a = x + 0.146 * j,
          h = 0.99 + r() * 0.26
        m.rod([x, 0.29, 0], [a, h, 0], 0.021, 0xafb43e)
        for (let k = 0; k < 6; k++)
          m.ball(a + (k % 2 ? 0.034 : -0.034), h + 0.057 * k, 0, 0.06, 0.085, 0.055, k % 2 ? gold : rope, 5)
      }
  })
}
export function seedHouse(site, s) {
  const q = s.tide,
    m = new Mesh()
  const at = (n) => local(m, n, tangent(n, site.f), site.sample(n).ground)
  at(q.store.n)
  house(m, q, mark(site, q), site.identity)
  // After the first tide, detach the old basket and skiff lift channels.
  if (s.storm) for (let i = 9; i < m.v.length; i += 10) if (m.v[i] === 24) m.v[i] = 0
  local(m, q.ridge.n, tangent(q.ridge.n, sub(q.ridge.n, q.store.n)), site.sample(q.ridge.n).ground)
  nursery(m, q, site.identity, site)
  if (s.visitor && !s.storm) {
    at(s.visitor.n)
    for (let i = -3; i <= 3; i++)
      m.rod([i * 0.184, -0.108, -0.78], [i * 0.184, -0.108, 0.78], 0.11, i % 2 ? wood : beam, 7, 25)
    for (const z of [-0.54, 0.54]) m.rect(0, -0.014, z, 1.36, 0.038, 0.089, rope, 25)
  }
  return m
}
