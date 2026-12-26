// Fired clay, timber hoops and a cold-water tub. The furnace and its
// foundation share one static batch. Only tools, fire and air move.
import { local } from './hero.js'
import { distance, tangent } from './surface.js'
import { airWindow } from './forge.js'
const { cos, sin, PI } = Math
const oak = 0x884325,
  cut = 0xe7a960,
  rock = 0x574756,
  rust = 0xbf5031,
  iron = 0x32445b,
  steel = 0x97b6c9,
  gold = 0xfcb53d
export function kiln(m, built, rain) {
  const paint = rain ? 0x304e86 : 0x166964
  m.cone(0, -0.53, 0, 1.34, 0.58, 0x65505a, 12, 1.29)
  m.cone(0, 0.044, 0, 1.31, 0.106, 0xa68166, 12, 1.298)
  for (let j = 0; j < 11; j++) {
    const a = (j * 2 * PI) / 11
    m.ball(
      -0.29 + 0.66 * cos(a),
      0.216,
      0.23 + 0.66 * sin(a),
      0.224,
      0.177,
      0.192,
      j % 2 ? rock : 0x896654,
      5,
    )
  }
  for (let j = 0; j < 4; j++)
    m.rod(
      [0.64 + (j % 2) * 0.196, 0.247 + 0.18 * (j >> 1), 0.04],
      [0.64 + (j % 2) * 0.196, 0.247 + 0.18 * (j >> 1), 0.78],
      0.097,
      j % 2 ? cut : oak,
      6,
    )
  if (!built) {
    m.rod([0.62, 0.09, 0.44], [0.59, 1.67, 0.44], 0.044, oak)
    m.rect(0.379, 1.44, 0.45, 0.482, 0.308, 0.025, paint)
    m.rect(0.379, 1.44, 0.45, 0.082, 0.187, 0.032, gold)
    return
  }
  // Bell-shaped bloomery. The iron ribs follow the taper of the throat.
  const x = -0.31,
    z = 0.23
  const band = (y, r, h, c, t = r) => m.cone(x, y, z, r, h, c, 12, t)
  band(0.27, 0.661, 1.02, rust, 0.549)
  band(1.27, 0.563, 0.49, 0xcf6138, 0.311)
  band(1.75, 0.301, 0.625, 0x6e4641, 0.267)
  for (const [y, r] of [
    [0.321, 0.681],
    [1.047, 0.602],
    [1.275, 0.58],
    [1.71, 0.361],
    [2.29, 0.324],
  ]) {
    band(y, r, 0.091, iron)
    band(y + 0.083, r + 0.004, 0.026, cut)
  }
  for (let k = 0; k < 10; k++) {
    const a = (k * PI) / 5
    m.rod(
      [x + 0.565 * cos(a), 1.32, z + 0.565 * sin(a)],
      [x + 0.337 * cos(a), 1.728, z + 0.337 * sin(a)],
      0.023,
      iron,
      4,
    )
    m.ball(x + 0.599 * cos(a), 1.095, z + 0.599 * sin(a), 0.039, 0.038, 0.039, gold, 4)
  }
  band(2.395, 0.243, 0.012, 0x331e2a)
  for (const sign of [-1, 1]) {
    const dz = sign * 0.601
    m.rect(x, 0.687, z + dz, 0.557, 0.541, 0.137, iron)
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.568
      m.rod(
        [x + 0.311 * sin(a), 0.821 + 0.23 * cos(a), z + dz],
        [x + 0.391 * sin(a), 0.821 + 0.33 * cos(a), z + dz],
        0.082,
        i % 2 ? 0x985440 : 0xdc9455,
        4,
      )
    }
    m.rect(x, 0.452, z + sign * 0.668, 0.652, 0.069, 0.216, rock)
    m.rect(x, 0.71, z + sign * 0.676, 0.363, 0.396, 0.037, 0x381c25)
  }
  // Awning, painted valance and iron stock rack.
  for (const a of [-1, 1]) {
    m.rect(0.789, 0.962, 0.21 + a * 0.535, 0.108, 1.727, 0.097, oak)
    m.rect(0.789, 1.59, 0.21 + a * 0.535, 0.119, 0.104, 0.113, gold)
    m.rod([0.278, 1.992, 0.21 + a * 0.535], [1.284, 1.732, 0.21 + a * 0.535], 0.072, cut, 4)
  }
  m.quad(
    m.f(0.23, 2.024, -0.581),
    m.f(0.23, 2.024, 0.832),
    m.f(1.32, 1.745, 0.832),
    m.f(1.32, 1.745, -0.581),
    paint,
    0,
    m.up,
  )
  for (let j = 0; j < 6; j++) {
    const y = 0.21 + (j - 3) * 0.236
    m.rod([0.239, 2.039, y], [1.305, 1.763, y], 0.137, j % 2 ? paint : 0x238887, 4)
  }
  m.rect(1.293, 1.669, 0.09, 0.07, 0.106, 1.447, gold)
  m.rect(0.841, 1.705, -0.462, 0.751, 0.214, 0.059, paint)
  for (const k of [-1, 1]) {
    m.rod([0.84, 1.62, -0.514], [0.84 + 0.103 * k, 1.756, -0.514], 0.016, gold, 4)
    m.rod([0.84 + 0.103 * k, 1.756, -0.514], [0.84, 1.847, -0.514], 0.016, gold, 4)
  }
  m.rect(0.841, 1.598, -0.463, 0.755, 0.042, 0.062, cut)
  m.rect(0.771, 0.61, 0.416, 0.559, 0.12, 0.752, oak)
  // Block, anvil with tapered horn and a quench bucket.
  m.cone(0.269, 0.125, -0.805, 0.284, 0.486, oak, 9, 0.249)
  for (const h of [0.229, 0.522]) m.cone(0.269, h, -0.805, 0.286, 0.047, iron, 9, 0.28)
  m.rect(0.269, 0.65, -0.805, 0.396, 0.098, 0.265, iron)
  m.rect(0.269, 0.748, -0.805, 0.193, 0.2, 0.227, iron)
  m.rect(0.269, 0.863, -0.805, 0.516, 0.119, 0.252, iron)
  m.rect(0.269, 0.926, -0.805, 0.534, 0.031, 0.274, steel)
  m.rod([0.013, 0.852, -0.805], [-0.169, 0.89, -0.805], 0.064, steel, 6)
  m.cone(-0.74, 0.123, -0.694, 0.181, 0.377, oak, 9, 0.222)
  m.cone(-0.74, 0.387, -0.694, 0.22, 0.052, iron, 9, 0.222)
  m.cone(-0.74, 0.5, -0.694, 0.196, 0.01, 0x48b7c1, 9)
}
function shower(m, tick, x, y, z) {
  for (let j = 0; j < 9; j++) {
    const t = tick / (13 + j)
    if (t < 0 || t > 1) continue
    const a = j * 2.41
    const pos = (u) => [
      x + 0.67 * cos(a) * u,
      y + (1.03 + 0.34 * sin(3 * a)) * u - 1.35 * u * u,
      z + 0.55 * sin(a) * u,
    ]
    m.rod(pos(t), pos(t + 0.085), 0.013, j % 2 ? 0xffb327 : 0xffec98, 3, 7)
  }
}
export function smithMotion(m, site, p) {
  const s = p.night,
    v = s.smith,
    o = v.forge,
    job = s.work,
    t = p.tick / 60
  const hit = job ? job.elapsed - Math.round(job.total * (job.elapsed / job.total > 0.55 ? 0.75 : 0.25)) : -1
  if (hit >= 0 && hit < 22 && ['prospect', 'dig', 'chip'].includes(job.type)) {
    const n = job.target.n
    local(m, n, tangent(n, p.n), site.sample(n).ground)
    shower(m, hit, 0, 1.04, -0.762)
  }
  if (distance(o.n, p.n) * site.radius > 40) return
  local(m, o.n, o.f, site.sample(o.n).ground)
  if (!v.built) {
    if (job?.type === 'stackKiln') {
      const q = job.elapsed / job.total
      m.cone(-0.31, 0.239, 0.23, 0.671, 1.38 * q, rust, 10, 0.665 - 0.361 * q)
    }
    return
  }
  const pulse = job?.type === 'stoke' ? sin((PI * job.elapsed) / job.total) ** 2 : 0
  m.rod([0.32, 0.744, 0.021], [0.611, 0.805, -0.212], 0.093, iron, 6)
  m.ball(0.728, 0.796, -0.25, 0.245, 0.153 - 0.107 * pulse, 0.241, 0xa23925, 7)
  m.rod([0.443, 0.881, -0.07], [1.07, 1.055 - 0.23 * pulse, -0.457], 0.057, cut, 5)
  if (v.remaining || v.hot) {
    const active = airWindow(v) || pulse
    for (const sign of [-1, 1]) {
      m.rect(-0.31, 0.67, 0.23 + sign * 0.71, 0.371, 0.346, 0.03, active ? 0xbc360d : 0x591422, 7)
      for (let i = -2; i <= 2; i++) {
        const f = sin(9 * t + i * 1.56)
        m.ball(
          -0.31 + i * 0.086,
          0.507,
          0.23 + sign * 0.759,
          0.061,
          0.039,
          0.063,
          i % 2 ? 0x513033 : 0xf07126,
          5,
          7,
        )
        m.cone(
          -0.31 + i * 0.077,
          0.522,
          0.23 + sign * 0.733,
          0.064,
          0.19 + f * 0.076 + (active ? 0.131 : 0.015),
          active ? 0xfa7814 : 0xc43210,
          4,
          0.003,
          7,
        )
      }
      for (let i = -1; i <= 1; i++) {
        const h = 0.139 + 0.072 * sin(14 * t + 3 * i) + (active ? 0.13 : 0)
        m.cone(
          -0.31 + i * 0.109,
          0.541,
          0.23 + sign * 0.771,
          0.058,
          h,
          active ? 0xffd437 : 0xe55314,
          5,
          0.008,
          7,
        )
      }
    }
    if (v.remaining)
      for (let i = 0; i < 10; i++) {
        const u = (t * 0.83 + i * 0.31) % 1
        const a = t * 1.3 + i * 2.41
        m.ball(
          -0.31 + 0.196 * cos(a) + 0.47 * u * u,
          2.368 + u * (active ? 1.22 : 0.61),
          0.23 + 0.153 * sin(a),
          0.023,
          0.058,
          0.023,
          i % 2 ? gold : 0xff6522,
          4,
          7,
        )
      }
  }
  if (v.hot) {
    m.rect(0.273, 0.995, -0.805, 0.342, 0.105, 0.139, 0xff7617, 7)
    m.rect(0.273, 1.05, -0.805, 0.312, 0.012, 0.116, 0xffe759, 7)
    if (hit >= 0) shower(m, hit, 0.235, 1.064, -0.805)
  }
  for (let i = 0; i < Math.min(v.stock, 6); i++)
    m.rect(0.76, 0.723 + 0.102 * (i >> 1), 0.256 + 0.215 * (i % 2), 0.382, 0.098, 0.147, steel)
  if (v.saved)
    for (let i = 0; i < 4; i++) m.ball(0.608 + i * 0.117, 0.24, -0.455, 0.086, 0.073, 0.135, 0x302635, 5)
}
