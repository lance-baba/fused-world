import { spray } from './woodland.js'
import { meadowMotion } from './camp.js'
import { Mesh, rng, TAU, mix, unit, clamp } from '../view/mesh.js'
import { local } from './hero.js'
import { tangent, add } from './surface.js'

const white = 0xfce5bb,
  red = 0xdd4821,
  dark = 0x193647,
  metal = 0x537180,
  amber = 0xffb530
function pod(m) {
  // Blunt re-entry shell with ceramic heatshield, docking collar and fins.
  m.cone(0, -0.46, 0, 1.48, 0.36, dark, 12, 1.59)
  m.cone(0, -0.1, 0, 1.59, 0.4, red, 12, 1.56)
  m.cone(0, 0.3, 0, 1.56, 1.66, white, 12, 0.98)
  m.cone(0, 1.65, 0, 1.115, 0.24, red, 12, 1.03)
  m.cone(0, 1.96, 0, 1, 0.34, metal, 12, 0.91)
  m.cone(0, 2.3, 0, 0.91, 0.08, dark, 12, 0.86)
  m.ball(0, 2.32, 0, 0.82, 0.18, 0.82, 0x647b84, 12)
  function disk(radius, z, color) {
    const edge = (i) => m.f(radius * Math.cos((i * TAU) / 16), 1.1 + radius * Math.sin((i * TAU) / 16), z)
    for (let i = 0; i < 16; i++) m.tri(m.f(0, 1.1, z), edge(i), edge(i + 1), color)
  }
  m.rod([0, 1.1, 1], [0, 1.1, 1.57], 0.64, dark, 16)
  disk(0.64, 1.57, dark)
  disk(0.558, 1.58, red)
  disk(0.504, 1.59, white)
  disk(0.47, 1.6, 0x123d4e)
  m.ball(-0.126, 1.23, 1.62, 0.192, 0.106, 0.027, 0x39869c, 9)
  m.ball(0.18, 1.24, 1.63, 0.047, 0.044, 0.031, 0x98d8d2, 6)
  for (let i = 0; i < 8; i++)
    m.ball(
      0.585 * Math.cos((i * TAU) / 8),
      1.1 + 0.585 * Math.sin((i * TAU) / 8),
      1.587,
      0.031,
      0.031,
      0.031,
      white,
      6,
    )
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      s = Math.sin(a),
      c = Math.cos(a)
    m.ball(1.57 * s, 0.1, 1.57 * c, 0.052, 0.059, 0.055, white, 4)
    if (i % 3 === 0) continue
    m.rod([0.98 * s, 1.99, 0.98 * c], [1.53 * s, 0.32, 1.53 * c], 0.046, metal, 5)
    if (i % 3 === 1) {
      m.rod([1.34 * s, 0.93, 1.34 * c], [1.94 * s, -0.31, 1.94 * c], 0.11, dark, 6)
      m.cone(1.94 * s, -0.42, 1.94 * c, 0.32, 0.15, red, 6, 0.2)
    }
  }
  // Ablative ceramic tiles, vent louvres, a brass hatch and folding ladder.
  const tile = mix(white, 0xc9d8da, 0.42)
  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24
    for (let j = 0; j < 4; j++) {
      const h = 0.316 + j * 0.338
      const corner = (dh, b) => {
        const r = 1.573 - (h + dh - 0.3) * 0.348
        return m.f(Math.sin(a + b) * r, h + dh, Math.cos(a + b) * r)
      }
      m.quad(
        corner(0, 0),
        corner(0, 0.257),
        corner(0.327, 0.257),
        corner(0.327, 0),
        mix(tile, 0x765b48, ((i * 7 + j * 13) % 17) * 0.009),
      )
    }
    const X = Math.sin(a),
      Z = Math.cos(a)
    m.rod([X * 1.039, 2.01, Z * 1.039], [X * 0.95, 2.24, Z * 0.95], 0.038, dark, 4)
  }
  for (let j = 0; j < 3; j++) {
    const y = 0.29 + j * 0.116
    m.rod([-0.32, y, 1.618], [0.32, y, 1.618], 0.034, metal, 6)
  }
  for (let s of [-1, 1]) {
    m.rod([s * 0.318, 0.116, 1.615], [s * 0.318, 0.64, 1.615], 0.028, dark, 6)
    m.rod([s * 0.58, 0.918, 1.628], [s * 0.58, 1.226, 1.628], 0.034, amber, 7)
  }
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    const rim = (b, r) => m.f(Math.sin(a + b) * r, 1.1 + Math.cos(a + b) * r, 1.611)
    m.quad(rim(0, 0.403), rim(0.197, 0.403), rim(0.197, 0.452), rim(0, 0.452), i % 4 ? metal : amber)
  }
  m.rod([-0.64, 2.28, 0], [-1.36, 3.55, 0.38], 0.044, dark, 5)
  m.ball(-1.36, 3.55, 0.38, 0.12, 0.12, 0.12, amber, 6, 7)
}

export function ruins(site) {
  const m = new Mesh(),
    r = rng(162)
  const [, arch, tower] = site.features.map((a) => a.n)
  local(m, arch, tangent(arch, site.f), Math.max(100, site.sample(arch).ground))
  // Eroded, staggered arch stones with split seams and lichen.
  for (let i = 0; i <= 14; i++) {
    const a = (Math.PI * i) / 14
    const x = 3.05 * Math.cos(a),
      y = 3.6 * Math.sin(a)
    const size = 0.82 + r() * 0.42
    const stone = mix(0x4a535c, 0xb2a187, r())
    const edge = (angle, rad, z) => m.f(Math.cos(angle) * rad, Math.sin(angle) * (rad + 0.59), z)
    const inset = 2.08 + r() * 0.12,
      outer = 3.77 + r() * 0.33
    const row = (rad, z) => [edge(a - 0.109, rad, z), edge(a + 0.109, rad, z)]
    const courses = [
      row(inset, -1),
      row(inset, 0.87),
      row(inset + 0.14, 1.05),
      row(outer - 0.14, 1.05),
      row(outer, 0.83),
      row(outer, -1),
    ]
    for (let j = 0; j < courses.length; j++) {
      const [p, q] = courses[j],
        [u, v] = courses[(j + 1) % courses.length]
      m.quad(p, q, v, u, j === 2 ? stone : mix(stone, dark, 0.23), 18, m.up)
      for (const sign of [0, 1])
        m.tri(
          courses[j][sign],
          courses[(j + 1) % courses.length][sign],
          edge(a + (sign === 1 ? 0.109 : -0.109), 3, 0),
          mix(stone, dark, 0.47),
          18,
          m.up,
        )
    }
    m.rod(edge(a - 0.108, 3.04, 1.062), edge(a + 0.108, 3.04, 1.062), 0.036, 0xb8935b, 5)
    if (i % 3 === 1)
      m.ball(...[3.03 * Math.cos(a), 3.62 * Math.sin(a), 1.051], 0.11, 0.118, 0.06, 0x6ce3dd, 6, 7)
    if (i === 0 || i === 14) m.cone(x, -3, 0, 1.51, 3.58, stone, 7, 1)
    if (y > 2.44) {
      for (let j = 0; j < 8; j++)
        spray(m, r, x + (r() - 0.5) * 0.8, y + size * 0.83, r() * 1.79 - 0.7, 0.38, 0x53943f, 7)
      for (let j = 0; j < 3; j++)
        m.rod([x, y + 0.75, 0.87], [x + r() * 0.4, y - 0.8 - r(), 0.87], 0.04, 0x3a7437, 4)
    }
  }
  for (let s of [-1, 1]) {
    m.cone(s * 3, 1, 1, 0.14, 2, 0x437571, 5, 0.2)
    m.ball(s * 3, 2.6, 1.18, 0.1, 0.27, 0.1, 0x79ffff, 5, 7)
  }
  m.cone(0, 1.87, 0.15, 0.01, 0.52, 0x32d5e4, 5, 0.27, 7)
  m.cone(0, 2.39, 0.15, 0.27, 0.6, 0x98f5df, 5, 0.01, 7)

  local(m, tower, tangent(tower, site.f), site.sample(tower).ground)
  for (let i = 0; i < 7; i++)
    m.cone(0, i - 1, 0, 1.65 - i * 0.116, 1, i % 2 ? 0xbe9167 : 0xe7bd85, 8, 1.48 - i * 0.116)
  for (let y of [1, 4, 6]) {
    m.cone(0, y - 0.12, 0, 1.69 - y * 0.08, 0.25, dark, 8, 1.6 - y * 0.08)
    m.cone(0, y + 0.12, 0, 1.58 - y * 0.08, 0.075, amber, 8, 1.6 - y * 0.08)
  }
  // Seaward watch gallery, individual stone courses and copper eaves.
  for (let j = 0; j < 13; j++) {
    const y = 0.43 * j + 0.07,
      r = 1.632 - y * 0.114
    m.cone(0, y, 0, r, 0.049, 0x927350, 12, r - 0.008, 18)
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5 * (j % 2)) * TAU) / 10
      m.rod(
        [Math.sin(a) * r, y, Math.cos(a) * r],
        [Math.sin(a) * (r - 0.049), y + 0.43, Math.cos(a) * (r - 0.049)],
        0.019,
        0x88735f,
        3,
      )
    }
  }
  m.cone(0, 5.65, 0, 1.23, 0.33, dark, 14, 1.86)
  m.cone(0, 5.98, 0, 1.86, 0.094, 0xc59a62, 14, 1.88)
  for (let i = 0; i < 20; i++) {
    const a = (i * TAU) / 20,
      post = (b, h) => [Math.sin(b) * 1.73, h, Math.cos(b) * 1.73]
    m.rod(post(a, 6.02), post(a, 6.86), 0.033, dark, 5)
    for (let h of [6.42, 6.85]) m.rod(post(a, h), post(a + TAU / 20, h), 0.032, h > 6.5 ? amber : metal, 4)
  }
  m.cone(0, 6.23, 0, 0.57, 1.7, 0x67fdef, 6, 0.44, 7)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    m.cone(0.83 * Math.cos(a), 6, 0.83 * Math.sin(a), 0.086, 2, dark, 6, 0.092)
  }
  m.cone(0, 7.9, 0, 1.62, 1.26, 0x21706e, 8, 0.12)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    m.rod([1.69 * Math.sin(a), 7.89, 1.69 * Math.cos(a)], [0, 9.28, 0], 0.047, 0xc09651, 5)
  }
  m.rod([0, 8, 0], [0, 10, 0], 0.062, amber, 6)
  m.tri(m.f(0, 10, 0), m.f(2.8, 9.4, 0.2), m.f(0, 9, 0), red)
  for (let y of [1.8, 3.1, 4.9]) m.rect(0, y, 1.6 - y * 0.116, 0.36, 0.66, 0.31, dark)

  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    m.rod(
      [1.7 * Math.sin(a), -0.45, 1.7 * Math.cos(a)],
      [1.31 * Math.sin(a), 2.75, 1.31 * Math.cos(a)],
      0.117,
      dark,
      5,
    )
    m.ball(1.44 * Math.sin(a), 1.15, 1.44 * Math.cos(a), 0.135, 0.14, 0.135, amber, 6)
  }
  for (let i = 0; i < 32; i++) {
    const p = site.at(-2.96 - r() * 1.7, 2.6 + r() * 7)
    local(m, p, tangent(p, site.f), site.sample(p).ground)
    const s = 0.09 + r() * 0.31
    m.ball(0, 0.02, 0, s, 0.49 * s, s * 1.2, i % 6 ? 0x51463e : red, 5)
  }
  const panel = site.at(-4, 1.1)
  local(m, panel, tangent(panel, site.f), site.sample(panel).ground, -0.28)
  m.rod([-0.66, -0.7, 0], [-0.66, 0.22, 0], 0.093, dark, 6)
  m.rod([0.66, -0.7, 0], [0.66, 0.22, 0], 0.093, dark, 6)
  m.rect(0, 0.22, 0, 2.5, 0.14, 1.6, dark)
  for (let x = -2; x <= 2; x++)
    for (let z = -1; z <= 1; z++) m.rect(x * 0.48, 0.3, z * 0.51, 0.43, 0.04, 0.46, 0x386291)
  return m
}

export function capsule(site, height) {
  const m = new Mesh(),
    n = site.features[0].n,
    f = tangent(n, site.f)
  const k = clamp(height / 36)
  const direction = unit(add(n, f, k * 0.17))
  local(m, direction, tangent(direction, f), site.sample(n).ground + 0.39 + height, -0.31 + k * 0.59)
  pod(m)
  if (height > 0) {
    for (let x of [-0.89, 0, 0.89]) {
      m.cone(x, -3.6, 0.1, 0.04, 3.5, 0xfa4721, 6, 0.49, 7)
      m.cone(x, -2.4, 0.1, 0.05, 2.3, 0xffd565, 6, 0.42, 7)
    }
  }
  return m
}

export function motion(site, p, t, age) {
  const m = new Mesh(),
    n = site.features[0].n,
    r = rng(47)
  local(m, n, tangent(n, site.f), site.sample(n).ground)
  if (p.night?.choice !== 'pod')
    for (let i = 0; i < 9; i++) {
      const k = (i * 0.135 + t * 0.28) % 1,
        s = 0.125 + 0.37 * k
      m.ball(
        -0.65 - k * k * 2 + Math.sin(i + t) * 0.17,
        2.66 + k * 4,
        0.2,
        s * (1 - k),
        s * 0.79 * (1 - k),
        s * (1 - k),
        mix(0x66594d, 0xc6c8bb, k),
        6,
        20,
      )
    }
  if (age < 1.1)
    for (let i = 0; i < 50; i++) {
      const a = r() * TAU,
        d = (1.4 + age * 4) * (0.6 + r() * 0.7),
        s = (1.1 - age) * 0.27
      m.ball(Math.cos(a) * d, Math.max(0, age * (r() * 7 - age * 7)), Math.sin(a) * d, s, s, s, 0xe0b079, 5)
    }
  local(m, p.n, p.f, p.r)
  for (let i = 0; i < 8; i++) {
    const a = t * 0.19 + i * 0.65,
      x = 14 * Math.cos(a) + i * 1.33,
      y = 5.62 + Math.sin(a) * 1.5 + i * 0.44,
      z = -18 - i * 0.84 + 4 * Math.sin(a)
    m.ball(x, y, z, 0.115, 0.087, 0.23, 0x374358, 5)
    for (let sign of [-1, 1]) {
      const tip = 0.24 * Math.sin(t * 5 + i)
      const a = m.f(x + sign * 0.32, y + 0.112 + tip * 0.48, z - 0.16)
      const b = m.f(x + sign * 0.36, y + 0.05 + tip * 0.48, z + 0.04)
      m.quad(m.f(x, y, z - 0.13), a, b, m.f(x, y, z + 0.13), 0xfff5d9, 0, p.n)
      m.tri(a, m.f(x + sign * 0.78, y + tip, z + 0.15), b, 0x43506b, 0, p.n)
    }
  }
  if (p.night) meadowMotion(m, site, p, t)
  if (p.swim) {
    const rr = 0.35 + ((t * 1.5) % 1)
    const ring = m.ring(0, 0.836, 0, rr, rr, 18)
    m.join(ring, m.ring(0, 0.836, 0, rr + 0.033, rr + 0.038, 18), 0xb6efff, 7)
  }
  return m
}
