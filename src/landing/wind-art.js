// A village-sized timber pump, stone quern and six individually patched
// sails. The frame stays in the plot mesh. Moving pieces share the prop pass.
import { local } from './hero.js'
import { distance } from './surface.js'
import { heading } from './walk.js'
const cedar = 0x653323,
  oak = 0xab572f,
  cut = 0xe49c52,
  sea = 0x166964,
  linen = 0xffedc1,
  ruby = 0xbf3e37,
  amber = 0xffba38,
  slate = 0x524853,
  stone = 0x9e8270,
  blue = 0x45cbd4
const cx = 1.27,
  cz = 0.53,
  hub = 2.73
const tau = Math.PI * 2
export function pumpFrame(m, w, rain) {
  if (!w?.pump) return
  const trim = rain ? 0x304e86 : sea
  m.rect(cx, 0.409, cz, 0.76, 0.32, 0.86, cedar)
  m.rect(cx, 0.594, cz, 0.824, 0.09, 0.96, cut)
  for (const side of [-1, 1]) {
    m.rod([cx + side * 0.291, 0.41, cz], [cx + side * 0.099, 1.38, cz], 0.072, oak)
    m.rect(cx + 0.047, 1.01, cz + side * 0.158, 0.412, 0.179, 0.085, trim)
    if (w.rotor) {
      m.rod([cx + side * 0.292, 0.55, cz - 0.21], [cx + side * 0.06, hub + 0.08, cz - 0.21], 0.069, oak, 6)
      m.rod([cx + side * 0.199, 1.48, cz - 0.212], [cx - side * 0.107, 2.13, cz - 0.212], 0.033, cut, 4)
    }
    m.rod([cx - 0.24, 0.802, cz + side * 0.094], [cx - 1.75, 0.53, cz + side * 0.094], 0.037, cut, 4)
  }
  m.rod([cx - 0.21, 0.745, cz], [cx - 1.749, 0.487, cz], 0.098, cedar, 4)
  m.cone(cx, 0.59, cz, 0.176, 0.651, trim, 8, 0.133)
  for (const h of [0.66, 1.19]) m.cone(cx, h, cz, 0.177, 0.051, amber, 8, 0.176)
  m.rod([cx, 0.994, cz], [cx - 0.384, 0.994, cz], 0.061, amber, 6)
  // Two small blue panes are a physical level gauge.
  m.rect(cx + 0.223, 0.91, cz + 0.179, 0.131, 0.408, 0.096, cedar)
  if (!w.rotor) return
  m.rod([cx, hub, cz - 0.33], [cx, hub, cz + 0.25], 0.102, cedar, 8)
  for (const h of [1.44, 2.474, 2.807]) m.rect(cx, h, cz - 0.195, h < 2 ? 0.55 : 0.403, 0.094, 0.224, trim)
  m.rect(cx, 2.536, cz - 0.195, 0.352, 0.036, 0.216, amber)
  m.cone(cx, hub + 0.119, cz - 0.2, 0.223, 0.229, trim, 6)
  m.ball(cx, hub + 0.349, cz - 0.2, 0.056, 0.097, 0.056, amber, 5)
  m.rect(0.938, 0.523, 1.233, 0.789, 0.416, 0.58, oak)
  m.rect(0.938, 0.723, 1.233, 0.85, 0.091, 0.636, cut)
  m.cone(0.951, 0.765, 1.24, 0.271, 0.127, slate, 10, 0.261)
  m.rect(0.127, 0.451, 1.425, 0.923, 0.143, 0.297, cedar)
  m.rect(0.127, 0.531, 1.425, 0.961, 0.051, 0.319, cut)
}
function fan(m, w, rain, job) {
  const folding = job?.type === 'furl' || job?.type === 'unfurl'
  const open = folding
    ? job.type === 'furl'
      ? 1 - job.elapsed / job.total
      : job.elapsed / job.total
    : w.folded
      ? 0
      : 1
  const dye = rain ? 0x435691 : sea
  const angle = w.shaft * 0.011
  for (let i = 0; i < 6; i++) {
    const a = angle + (i * tau) / 6,
      u = Math.sin(a),
      v = Math.cos(a)
    const at = (r, d, z = 0) => [cx + r * u + d * v, hub + r * v - d * u, cz + 0.245 + z]
    const sheet = (r, d, z) => m.f(...at(r, d * (0.117 + 0.883 * open), z * open))
    m.rod(at(0.054, 0), at(1.27, 0), 0.027, cut, 4)
    // Seamed panels billow towards the trailing edge and furl along the spar.
    const strips = [0.24, 0.48, 0.91, 1.013, 1.188, 1.234]
    for (let j = 0; j < 5; j++) {
      const lo = strips[j],
        hi = strips[j + 1],
        c = [dye, linen, amber, i % 2 ? ruby : dye, linen][j]
      const w1 = 0.12 + lo * 0.276,
        w2 = 0.12 + hi * 0.276
      m.quad(sheet(lo, 0, 0), sheet(lo, w1 * 0.58, 0.085), sheet(hi, w2 * 0.58, 0.085), sheet(hi, 0, 0), c)
      m.quad(
        sheet(lo, w1 * 0.58, 0.085),
        sheet(lo, w1, 0.05),
        sheet(hi, w2, 0.05),
        sheet(hi, w2 * 0.58, 0.085),
        c,
      )
    }
    if (open > 0.7)
      m.tri(
        sheet(0.586, 0.146, 0.089),
        sheet(0.826, 0.21, 0.089),
        sheet(0.737, 0.048, 0.047),
        i % 2 ? ruby : dye,
      )
  }
  m.ball(cx, hub, cz + 0.25, 0.223, 0.223, 0.136, dye, 8)
  m.ball(cx, hub, cz + 0.371, 0.145, 0.145, 0.093, amber, 7)
  m.ball(cx, hub, cz + 0.444, 0.072, 0.072, 0.045, cedar, 6)
}
function wheel(m, x, y, z, r, a, iron = false) {
  for (let j = 0; j < 8; j++) {
    const pt = (t) => [x + r * Math.cos(t), y + r * Math.sin(t), z]
    const t = a + (j * tau) / 8
    m.rod(pt(t), pt(t + tau / 8), r * 0.131, iron ? 0xaccede : cut, 4)
    if (iron)
      m.rod(pt(t), [x + (r + 0.066) * Math.cos(t), y + (r + 0.066) * Math.sin(t), z], 0.037, 0x38577a, 4)
    if (j % 2 === 0) m.rod([x, y, z], pt(t), r * 0.111, oak, 4)
  }
  m.ball(x, y, z, 0.061, 0.062, 0.06, amber, 5)
}
function roll(m, x, y, z) {
  m.rod([x - 0.27, y, z], [x + 0.27, y, z], 0.096, ruby, 7)
  for (const i of [-1, 1]) {
    m.rod([x + i * 0.16, y, z], [x + i * 0.208, y, z], 0.103, amber, 7)
    m.ball(x + i * 0.274, y, z, 0.022, 0.094, 0.094, linen, 6)
  }
}
function cargo(m, s) {
  const w = s.wind
  if (w.axle === -2 && !w.pump) wheel(m, 0.204, 1.22, 0.413, 0.213, 0.22)
  if (w.sail === -2 && !w.rotor) roll(m, 0, 1.51, 0.314)
  if (w.road) m.rect(-0.209, 1.072, 0.315, 0.199, 0.168, 0.14, linen)
}
export function windMotion(m, site, p) {
  const s = p.night,
    w = s.wind
  if (!w) return
  local(m, p.n, heading(p.n, p.f, p.angle), p.r)
  cargo(m, s)
  for (const a of s.district.homes) {
    const left = a.i ? w.sail : w.axle
    if (!left || left === -2 || distance(a.n, p.n) * site.radius > 23) continue
    local(m, a.n, a.f, site.sample(a.n).ground + a.lift)
    const h = left < 0 ? 0.024 * Math.sin(p.tick * 0.055) : 0
    if (a.i) roll(m, 0.415, 1.02 + h, -0.26)
    else wheel(m, 0.406, 1.076 + h, -0.267, 0.201, left < 0 ? 0 : p.tick * 0.035)
  }
  const o = s.vale.field
  const fitting = s.work?.type === 'fitPump' || s.work?.type === 'fitWind'
  if (!w.pump) {
    if (fitting) {
      local(m, o.n, o.f, site.sample(o.n).ground)
      const k = s.work.elapsed / s.work.total
      if (k > 0.1) m.rect(cx, 0.41, cz, 0.76, 0.32, 0.86, cedar)
      if (k > 0.25) m.rect(cx, 0.594, cz, 0.824, 0.09, 0.96, cut)
      for (const side of [-1, 1])
        if (k > (side === 1 ? 0.53 : 0.35))
          m.rod([cx + side * 0.291, 0.41, cz], [cx + side * 0.099, 1.38, cz], 0.072, oak)
      if (k > 0.75) m.cone(cx, 0.59, cz, 0.176, 0.651, sea, 8, 0.133)
    }
    return
  }
  const range = distance(p.n, o.n) * site.radius
  if (range > 96) return
  local(m, o.n, o.f, site.sample(o.n).ground)
  if (w.rotor) fan(m, w, site.identity.roof === 'bell', s.work)
  if (range > 36) return
  const hand = s.work?.type === 'crank' ? s.work.elapsed / s.work.total : 0
  const a = w.crankAngle
  for (let k = 0; k < w.water; k++)
    m.rect(cx + 0.224, 0.822 + 0.189 * k, cz + 0.236, 0.094, 0.129, 0.021, blue, 7)
  wheel(m, cx, 1.228, cz + 0.235, 0.271, a, s.smith?.installed)
  const pin = [cx + 0.27 * Math.cos(a), 1.228 + 0.27 * Math.sin(a), cz + 0.258]
  m.rod(pin, [pin[0], pin[1], pin[2] + 0.154], 0.043, cedar)
  m.rod(pin, [cx, 0.831 + 0.15 * Math.sin(a), cz + 0.273], 0.033, amber)
  if (w.turning || w.spill || hand) {
    m.rod([cx - 0.35, 0.977, cz], [cx - 0.35, 0.801, cz], 0.047, blue, 5, 7)
    m.rod([cx - 0.305, 0.823, cz], [cx - 1.76, 0.569, cz], 0.067, blue, 4, 7)
    for (let j = 0; j < 9; j++) {
      const q = (p.tick / 27 + j * 0.239) % 1
      m.ball(
        cx - 1.728 - q * 0.27,
        0.576 - 0.275 * q * q,
        cz + Math.sin(j * 2.4) * q * 0.218,
        0.036,
        0.045,
        0.034,
        j % 3 ? blue : linen,
        4,
        7,
      )
    }
  }
  if (!w.rotor) return
  m.cone(0.951, 0.879, 1.24, 0.268, 0.13, stone, 10, 0.25)
  m.ball(0.951, 1.009, 1.24, 0.26, 0.041, 0.252, stone, 8)
  const t = w.grinding ? (w.shaft + (w.extraTurns || 0)) * 0.031 : 0
  m.rod(
    [0.951 + 0.175 * Math.cos(t), 1, 1.24 + 0.175 * Math.sin(t)],
    [0.951 + 0.175 * Math.cos(t), 1.191, 1.24 + 0.175 * Math.sin(t)],
    0.032,
    cedar,
  )
  if (w.grinding) {
    m.cone(0.951, 1, 1.24, 0.079, 0.323, oak, 8, 0.227)
    m.ball(0.951, 1.304, 1.24, 0.21, 0.072, 0.21, amber, 6)
    if (!w.folded)
      for (let j = 0; j < 6; j++) {
        const r = ((w.shaft + (w.extraTurns || 0)) / 56 + j / 6) % 1
        m.ball(0.714 - r * 0.13, 0.917 - 0.29 * r * r, 1.372, 0.023, 0.028, 0.025, linen, 4)
      }
  }
  for (let j = 0; j < w.bags; j++) {
    const x = 0.411 - 0.299 * j
    m.ball(x, 0.724, 1.42, 0.143, 0.21, 0.135, linen, 6)
    m.cone(x, 0.852, 1.42, 0.048, 0.096, amber, 6, 0.091)
    m.rect(x, 0.74, 1.546, 0.19, 0.058, 0.014, ruby)
  }
}
