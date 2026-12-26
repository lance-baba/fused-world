import { local } from './hero.js'
import { distance } from './surface.js'
const cedar = 0x6a3725,
  oak = 0xa9512a,
  plank = 0xd18b46,
  sun = 0xffc44f,
  ivory = 0xffe3ae,
  sea = 0x186865,
  berry = 0x9f364a

function fabrics(m, x, y, z) {
  for (let j = 0; j < 3; j++) {
    const yy = y + j * 0.083
    m.rect(x, yy, z, 0.51, 0.083, 0.35, [sea, ivory, berry][j])
    m.rect(x - 0.122, yy, z - 0.003, 0.042, 0.085, 0.36, sun)
  }
}
function tools(m, x, y, z) {
  m.rect(x, y + 0.046, z, 0.526, 0.24, 0.308, oak)
  for (const k of [-1, 1]) {
    m.rect(x + k * 0.177, y + 0.054, z, 0.036, 0.27, 0.321, cedar)
    m.rect(x + k * 0.22, y + 0.19, z, 0.044, 0.144, 0.081, plank)
  }
  m.rod([x - 0.24, y + 0.247, z], [x + 0.24, y + 0.247, z], 0.025, sun, 5)
  m.rod([x - 0.05, y + 0.13, z - 0.063], [x - 0.135, y + 0.301, z - 0.063], 0.026, plank, 5)
  m.rect(x - 0.135, y + 0.301, z - 0.063, 0.159, 0.063, 0.062, 0x36566c)
}
function awning(m, cloth, height) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -1.38 + i * 0.413
      const end = (d, k) => m.f(side * d, height - 0.47 * d - 0.115 * Math.sin(d * 2.34), z + k)
      const c = i === 1 || i === 4 ? ivory : cloth
      m.quad(end(0, 0), end(0.72, 0), end(0.72, 0.415), end(0, 0.415), c, 0, m.up)
      m.quad(end(0.72, 0), end(1.46, 0), end(1.46, 0.415), end(0.72, 0.415), c, 0, m.up)
      m.tri(end(1.46, 0), end(1.46, 0.415), m.f(side * 1.46, height - 0.815, z + 0.209), i % 2 ? sun : c)
    }
  }
  m.rod([0, height, -1.45], [0, height, 1.19], 0.067, cedar, 6)
  for (const k of [-1, 1]) m.rod([0, height, -1.36], [k * 1.46, height - 0.645, -1.36], 0.046, plank, 6)
}
function lamp(m, x, y, z, off) {
  m.rod([x, y + 0.12, z], [x, y + 0.38, z], 0.017, cedar, 4)
  m.ball(x, y, z, 0.139, 0.194, 0.131, off ? 0x6d4740 : 0xffb131, 7, off ? 0 : 7)
  for (const k of [-1, 1]) m.cone(x, y + k * 0.136, z, 0.111, 0.043, berry, 6, 0.108)
}
export function homesteads(m, site, s) {
  if (!s.district) return
  const rain = site.identity.roof === 'bell'
  for (const a of s.district.homes) {
    const dye = a.i ? (rain ? 0x57407c : berry) : rain ? 0x2f4870 : sea
    const low = a.phase === 'home' || a.phase === 'packing'
    const built = a.phase === 'settled'
    const o = low ? a.old : a.lot
    const rise = low ? 0 : a.lot.rise
    local(m, o.n, o.f, site.sample(o.n).ground + rise)
    if (rise) {
      for (const k of [-1, 1])
        for (const z of [-1.78, 0.71]) m.cone(k * 0.91, -rise - 0.69, z, 0.084, rise + 0.72, cedar, 6, 0.081)
      for (let j = 0; j < 6; j++)
        m.rect(0, -0.047, -1.84 + j * 0.414, 2.38, 0.112, 0.396, j % 2 ? oak : plank)
      for (let j = 0; j < Math.ceil(rise / 0.236); j++)
        m.rect(0, -0.123 - 0.236 * j, -2.17 - 0.222 * j, 1.21, 0.182, 0.304, plank)
    }
    if (!low && !built) {
      for (const k of [-1, 1]) {
        m.cone(k * 1.06, -0.42, -0.78, 0.068, 1.78, cedar, 6, 0.054)
        m.tri(m.f(k * 1.06, 1.24, -0.78), m.f(k * 1.06, 0.831, -0.78), m.f(k * 1.06 - 0.54, 1, -0.78), dye)
      }
      if (a.phase === 'safe' && a.cargo) (a.i ? fabrics : tools)(m, 0, 0.16, -0.66)
      continue
    }
    for (let i = 0; i < 7; i++) m.rect((i - 3) * 0.351, 0.102, -0.12, 0.341, 0.134, 2.08, i % 2 ? oak : plank)
    for (const k of [-1, 1]) {
      for (const z of [-1.06, 0.768]) {
        m.cone(k * 1.108, -0.62, z, 0.094, 2.8, cedar, 6, 0.079)
        for (const y of [0.22, 1.83]) m.cone(k * 1.108, y, z, 0.105, 0.067, sun, 6, 0.105)
      }
      m.rod([k * 1.13, 2.08, -1.28], [k * 1.13, 2.08, 1.01], 0.063, cedar, 5)
      m.rod([k * 1.108, 1.59, -1.06], [k * 0.695, 2.1, -1.06], 0.053, oak, 5)
      if (built)
        for (let j = 0; j < 4; j++)
          m.rect(k * 1.092, 0.41 + 0.443 * j, -0.071, 0.069, 0.436, 1.87, j % 2 ? oak : cedar)
    }
    awning(m, dye, 2.72)
    m.rect(0, 1.23, 0.823, 2.3, 2.088, 0.082, built ? oak : dye)
    if (built) {
      // Steps extend to the sloped ground, even on the downhill side.
      for (let j = 0; j < 4; j++)
        m.rect(-0.455, 0.087 - j * 0.166, -1.28 - j * 0.174, 0.926, 0.151, 0.251, j % 2 ? oak : plank)
      for (let k of [-1, 1]) {
        m.rod([k * 1.106, 0.1, -1.068], [k * 1.106, -1.08, -1.068], 0.112, cedar, 6)
        m.rod([k * 1.106, -0.039, -1.068], [k * 0.44, -0.74, -1.068], 0.054, oak, 5)
        m.rod([k * 1.14, 1.96, -0.85], [k * 1.14, 1.96, 0.734], 0.061, plank, 5)
        for (let j = 0; j < 3; j++) m.rect(k * 1.164, 0.431 + j * 0.508, -0.13, 0.038, 0.071, 1.763, plank)
      }
      m.cone(0.826, 0.116, -1.28, 0.146, 0.31, berry, 7, 0.211)
      for (let i = 0; i < 5; i++) {
        const x = 0.826 + Math.sin(i * 2.4) * 0.175,
          z = -1.28 + 0.142 * Math.cos(i * 2.4)
        m.rod([0.826, 0.374, -1.28], [x, 0.55 + 0.04 * i, z], 0.017, sea, 4)
        m.ball(x, 0.55 + 0.04 * i, z, 0.087, 0.109, 0.077, site.identity.flowers[i], 4)
      }
      const off = s.grid?.link && !s.grid.lit
      m.rect(0, 1.37, 0.753, 1.57, 0.755, 0.102, off ? 0x233b54 : 0xffbe55, off ? 0 : 7)
      for (let j = -2; j <= 2; j++) m.rect(j * 0.387, 1.37, 0.68, 0.047, 0.81, 0.056, cedar)
      m.rect(0, 1.33, 0.65, 1.61, 0.056, 0.06, cedar)
      lamp(m, -0.9, 1.703, -1.255, off)
      m.rect(0, 2.147, -1.289, 1.057, 0.313, 0.091, cedar)
      for (let i = -1; i <= 1; i++)
        m.rect(i * 0.257, 2.147, -1.345, 0.131, i ? 0.091 : 0.172, 0.025, i ? sun : ivory)
    }
    if (a.i) {
      for (const k of [-1, 1]) m.rect(k * 0.447, 0.87, -0.203, 0.056, 1.35, 0.064, cedar)
      for (let j = 0; j < 8; j++)
        m.rect((j - 3.5) * 0.099, 1.08, -0.206, 0.094, 0.81, 0.026, [ivory, berry, sun, dye][j % 4])
      m.rect(0, 1.5, -0.21, 1.038, 0.095, 0.082, plank)
      fabrics(m, 0.7, 0.227, -0.676)
    } else {
      for (const k of [-1, 1]) m.rect(k * 0.647, 0.419, -0.334, 0.134, 0.629, 0.415, cedar)
      m.rect(0, 0.754, -0.339, 1.88, 0.131, 0.55, plank)
      tools(m, -0.177, 0.899, -0.335)
      for (let j = 0; j < 3; j++)
        m.rod([0.61, 0.273, 0.447 - j * 0.254], [-0.85, 0.273, 0.447 - j * 0.254], 0.119, oak, 6)
    }
  }
}
export function familyMotion(m, site, p, t) {
  if (p.night.launch?.people) return
  const s = p.night
  if (!s.district) return
  for (const a of s.district.homes) {
    if (distance(p.n, a.n) * site.radius > 31.5) continue
    const y = site.sample(a.n).ground + a.lift
    local(m, a.n, a.f, y)
    if (a.phase === 'moving' && a.cargo)
      (a.i ? fabrics : tools)(m, 0, (a.i ? 1.079 : 1.182) + 0.021 * Math.sin(a.travel * 5.44), -0.391)
    if (a.lift && a.phase !== 'safe' && a.phase !== 'settled') {
      for (let j = -2; j <= 2; j++)
        m.rod([j * 0.255, -0.089, -0.779], [j * 0.255, -0.089, 0.779], 0.141, j % 2 ? oak : plank, 6)
      for (const k of [-1, 1]) m.rect(0, 0.012, k * 0.54, 1.29, 0.059, 0.075, cedar)
      if (a.phase === 'stuck') {
        m.rod([0.55, 0.015, 0.55], [0.55, 2.48, 0.55], 0.032, cedar, 5)
        m.tri(
          m.f(0.55, 2.4, 0.55),
          m.f(0.55, 1.99, 0.55),
          m.f(0.04, 2.19, 0.55 + 0.16 * Math.sin(t * 4)),
          0xff451d,
        )
      }
    }
    if (a.phase === 'settled') {
      const working = s.wind?.[a.i ? 'sail' : 'axle'] > 0
      const shift = Math.sin(t * (working ? 6 : 2.45) + a.i)
      if (a.i) m.rod([-0.283, 1.07, -0.384], [0.231, 1.07 + 0.086 * shift, -0.344], 0.081, berry, 7)
      else {
        m.rod([0.14, 0.944, -0.344], [0.14, 1.221 + 0.082 * shift, -0.31], 0.032, plank, 5)
        m.rect(0.14, 1.218 + 0.082 * shift, -0.31, 0.241, 0.097, 0.094, cedar)
      }
    }
  }
}
