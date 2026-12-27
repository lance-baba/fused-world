// The cable anchors are physical points on the same curved terrain as the
// farms. Freeze the supports in the village batches. Move only the loads.
import { local } from './hero.js'
import { distance, tangent, add } from './surface.js'
import { Mesh, unit, plus, mul, sub, clamp, cross } from '../view/mesh.js'
import { crossing, limit, supperTrip } from './grid.js'
const { sin, cos, PI } = Math,
  tau = 2 * PI
const brass = 0xe7973a,
  rust = 0xc04f2d,
  oak = 0x773521,
  pine = 0x4d2f2c,
  cream = 0xffe9b7,
  teal = 0x157271,
  blue = 0x334762,
  iron = 0x293649,
  copper = 0xe7873d,
  torch = 0xffbb37,
  ice = 0x62e7ed,
  red = 0xde4c36
const mix = (a, b, t) => plus(mul(a, 1 - t), mul(b, t))
const up = (site, o) => site.sample(o.n).ground + (o.rise || 0)
const basis = (site, o) => local(new Mesh(), o.n, o.f, up(site, o)).f
function ends(site, s) {
  const v = s.vale
  return [basis(site, v.field)(-1.27, 3.83, -0.22), basis(site, v.barn)(1.33, 4.51, -1.07)]
}
function cablePoint(a, b, t) {
  const point = mix(a, b, t)
  return add(point, unit(point), -4 * t * (1 - t) * Math.min(0.65, 0.046 * distance(a, b)))
}
function cable(m, a, b) {
  const save = m.f
  m.f = (...v) => v
  let prev = a
  for (let j = 1; j <= 6; j++) {
    const q = cablePoint(a, b, j / 6)
    m.rod(prev, q, 0.022, iron, 3)
    prev = q
  }
  m.f = save
}
function mast(m, x, z, h) {
  m.cone(x, -0.37, z, 0.085, h + 0.37, oak, 6, 0.057)
  m.rect(x, h - 0.27, z, 0.63, 0.084, 0.084, pine)
  for (const i of [-1, 1]) m.cone(x + i * 0.214, h - 0.22, z, 0.044, 0.132, cream, 5, 0.039)
  m.cone(x, h - 0.08, z, 0.085, 0.118, teal, 5, 0.091)
  m.ball(x, h + 0.046, z, 0.08, 0.067, 0.08, brass, 5)
}
export function gridField(m, s) {
  if (!s.grid?.generator) return
  // Copper windings sit on a painted beam below the patched sails.
  m.rect(-0.881, 0.73, 0.49, 0.95, 0.183, 0.72, oak)
  for (const i of [-1, 1]) {
    m.rod([-0.88 + i * 0.399, 0.655, 0.49], [-0.88 + i * 0.399, 1.15, 0.49], 0.141, teal, 6)
    m.cone(-0.88 + i * 0.337, 1.257, 0.528, 0.062, 0.127, cream, 5, 0.061)
  }
  for (let i = -4; i <= 4; i++)
    m.rod(
      [-0.88 + i * 0.081, 1.037, 0.49],
      [-0.802 + i * 0.081, 1.037, 0.49],
      0.236,
      i % 2 ? copper : rust,
      8,
    )
  m.rod([-0.442, 1.037, 0.49], [1.27, 1.22, 0.49], 0.047, iron, 5)
  mast(m, -1.27, -0.22, 3.83)
  m.rod([-1.27, 1.79, -0.22], [-1.185, 1.312, 0.52], 0.033, iron, 4)
}
export function gridBarn(m, s, site) {
  const g = s.grid
  if (!g?.barn) return
  mast(m, 1.33, -1.07, 4.51)
  cable(m, ...ends(site, s))
  const lift = s.storm.tier * 1.18
  m.rect(0.91, 0.8 + lift, -1.206, 0.693, 0.746, 0.38, teal)
  m.rect(0.91, 1.18 + lift, -1.206, 0.747, 0.072, 0.428, brass)
  m.rod([0.949, 0.587 + lift, -1.363], [1.47, 0.477 + lift, -1.416], 0.085, iron, 7)
  m.rod([1.47, 0.477 + lift, -1.416], [1.47, -0.22, -1.416], 0.085, blue, 7)
  if (g.seal) {
    for (let k = -3; k <= 3; k++)
      m.rod([k * 0.424, 2.12 + lift, -1.08], [k * 0.424, 1.86 + lift, -1.84], 0.295, k % 2 ? teal : cream, 4)
  }
}
// Cable supports double as waypoints for the weaver's dinner satchel.
function mounts(site, s) {
  const [field, barn] = ends(site, s),
    nodes = [field, barn],
    path = s.storm.path
  for (let j = 6; j < path.length - 4; j += 8) {
    const n = path[j]
    nodes.push(local(new Mesh(), n, tangent(n, path[j + 1]), site.sample(n).ground).f(-0.77, 3.62, 0.03))
  }
  nodes.push(
    basis(site, s.storm.haven)(0, 3.39, 0.726),
    basis(site, s.district.homes[1].lot)(0, 2.731, -0.06),
  )
  return nodes
}
function supperBag(m, site, s) {
  const g = s.grid
  if (!g.parcel && !g.help) return
  const pts = mounts(site, s)
  const pos = (1 - g.parcel / supperTrip) * (pts.length - 1)
  const index = Math.min(pts.length - 2, Math.floor(pos)),
    a = pts[index],
    b = pts[index + 1]
  const pt = cablePoint(a, b, pos - index),
    n = unit(pt)
  local(m, n, tangent(n, sub(b, a)), Math.hypot(...pt))
  m.rod([0, 0, 0], [0, -0.45, 0], 0.024, cream, 4)
  m.ball(0, -0.54, 0, 0.18, 0.24, 0.17, brass, 6)
  m.rect(0, -0.56, 0, 0.334, 0.087, 0.316, teal)
  m.ball(0, -0.38, 0, 0.09, 0.073, 0.087, torch, 6, 7)
}
export function gridHarbour(m, site, s) {
  const g = s.grid
  if (!g?.battery) return
  const h = s.storm.haven
  local(m, h.n, h.f, up(site, h))
  // Wire from the store to the hill. Insulators follow the old escape route.
  if (g.link) {
    const path = s.storm.path
    let a = ends(site, s)[1]
    for (let j = 6; j < path.length - 4; j += 8) {
      const n = path[j]
      local(m, n, tangent(n, path[j + 1]), site.sample(n).ground)
      mast(m, -0.77, 0.03, 3.62)
      const b = m.f(-0.77, 3.62, 0.03)
      cable(m, a, b)
      a = b
    }
    local(m, h.n, h.f, up(site, h))
    const point = m.f(0, 3.39, 0.726)
    cable(m, a, point)
    m.cone(0, 2.83, 0.726, 0.107, 0.66, teal, 7, 0.086)
    for (const { lot } of s.district.homes) cable(m, point, basis(site, lot)(0, 2.731, -0.06))
  }
  // Rack, switch lever and ceramic jars, mounted on the front edge.
  m.rect(-0.894, 0.536, -0.321, 0.819, 0.936, 0.503, oak)
  m.rect(-0.894, 0.616, -0.588, 0.731, 0.629, 0.079, blue)
  for (let i = 0; i < 3; i++) {
    const x = -1.165 + 0.266 * i
    m.cone(x, 1.011, -0.31, 0.11, 0.337, teal, 6, 0.135)
    m.cone(x, 1.35, -0.31, 0.105, 0.109, cream, 6, 0.063)
    m.cone(x, 1.454, -0.31, 0.056, 0.068, brass, 5, 0.053)
  }
  m.rod([-1.165, 1.496, -0.31], [-0.637, 1.496, -0.31], 0.025, copper, 5)
  if (!g.station) return
  const x = 0,
    z = 0.726
  for (const k of [-1, 1]) m.rod([k * 0.833, 2.54, z], [k * 0.169, 3.892, z], 0.066, pine, 5)
  m.cone(x, 3.267, z, 0.28, 0.606, teal, 8, 0.272)
  m.cone(x, 3.734, z, 0.351, 0.213, brass, 8, 0.62)
  m.cone(x, 3.938, z, 0.652, 0.095, blue, 8, 0.625)
  for (let i = 0; i < 6; i++)
    m.rod(
      [0.43 * cos((i * tau) / 6), 4, z + 0.43 * sin((i * tau) / 6)],
      [0.43 * cos((i * tau) / 6), 4.74, z + 0.43 * sin((i * tau) / 6)],
      0.039,
      iron,
      4,
    )
  m.cone(x, 4.718, z, 0.645, 0.113, brass, 8, 0.557)
  m.cone(x, 4.822, z, 0.565, 0.418, rust, 8, 0.106)
  m.cone(x, 5.22, z, 0.072, 0.597, iron, 6, 0.029)
  const ridge = s.tide.ridge
  local(m, ridge.n, tangent(ridge.n, site.n), up(site, ridge))
  mast(m, 0, 0, 3.17)
  m.rect(0, 1.817, -0.074, 0.577, 0.76, 0.09, teal)
  for (let i = 0; i < 4; i++) m.rect(-0.083, 1.619 + 0.127 * i, -0.124, 0.25 - i * 0.032, 0.033, 0.02, cream)
}
function basket(m, s, site) {
  const g = s.grid
  if (!g.lift) return
  const [field, store] = ends(site, s)
  const t = g.cargo ? 1 - g.cargo / (g.tripTime || crossing) : g.back ? g.back / crossing : 0
  const pt = cablePoint(store, field, t),
    n = unit(pt)

  // Use the line direction at the endpoint too, where the derivative of
  // the height curve vanishes.
  local(m, n, tangent(n, sub(field, store)), Math.hypot(...pt))
  const y = -0.95 + 0.046 * sin(t * PI * 4)
  for (const k of [-1, 1]) {
    m.rod([0, 0, 0], [k * 0.32, y + 0.15, 0], 0.023, cream, 4)
    m.rect(0, y, k * 0.226, 0.788, 0.306, 0.052, oak)
    m.rect(0, y + 0.15, k * 0.226, 0.824, 0.066, 0.079, brass)
    if (g.cargo) m.ball(k * 0.169, y + 0.147, 0, 0.175, 0.327, 0.214, 0xf5bd4e, 6)
  }
  m.rect(0, y - 0.168, 0, 0.803, 0.069, 0.484, pine)
  m.rod([-0.102, 0, 0], [0.102, 0, 0], 0.098, iron, 6)
}
// A mail skiff carried by stitched silk. In the eye of the storm its pilot
// circles, then banks toward the ridge or back out to sea according to light.
function skiff(m, s, site) {
  const g = s.grid,
    h = s.storm.haven
  if (!g.run || g.age < g.eye - 12 * 60) return
  const u = (g.age - g.eye) / (g.end - g.eye),
    arrival = clamp((g.age - g.end + 5 * 60) / (9 * 60))
  const found = g.signal >= g.need
  const exit = clamp((g.age - g.end) / (12 * 60))
  const x = -5.1 + sin(tau * u) * 2.47 * (1 - arrival) + (found ? 1.3 * arrival : -22 * exit)
  const y = 5.3 + 0.692 * cos(3 * PI * u) * (1 - arrival) - arrival * (found ? 2.79 : 0) + 7 * exit ** 3
  const z =
    4.11 + 1.82 * cos(PI * u) + Math.max(-u, 0) * 42 + (found ? 1.68 * arrival : 18 * exit) + 24 * exit ** 4
  const side0 = cross(h.f, h.n),
    ahead = unit(plus(mul(h.f, 0.684), mul(side0, 0.729))),
    base = local(new Mesh(), h.n, ahead, up(site, h)).f(x, y, z),
    n = unit(base),
    side = cross(ahead, h.n)
  const dir = unit(plus(mul(side, cos(tau * u) * 1.7), mul(ahead, 0.74 + sin(u * PI))))
  local(m, n, tangent(n, dir), Math.hypot(...base), 0.146 * sin(u * tau))
  const cloth = [0xd96539, 0x1e898c, 0x6373b0][(g.watch - 1) % 3]
  // Individual curved gores, a keel, sail rigging, tail and navigation lamps.
  const profile = [
    [-1.77, 0.11],
    [-1.47, 0.597],
    [-0.77, 0.884],
    [0.123, 0.944],
    [1.12, 0.73],
    [1.77, 0.284],
    [1.917, 0.076],
  ]
  for (let i = 0; i < 12; i++) {
    const pt = (j, k) => {
      const [d, r] = profile[j],
        a = (tau * k) / 12
      return m.f(r * cos(a), 1.48 + 0.87 * r * sin(a), d)
    }
    for (let j = 0; j < 6; j++)
      m.quad(
        pt(j, i),
        pt(j, i + 1),
        pt(j + 1, i + 1),
        pt(j + 1, i),
        j === 1 || j === 4 ? brass : i % 3 === 0 ? cloth : cream,
        (j === 2 || j === 3) && i % 3 !== 0 ? 7 : 0,
        [
          ...plus(
            mul(cross(tangent(n, dir), n), cos(((i + 0.5) * tau) / 12)),
            mul(n, sin(((i + 0.5) * tau) / 12)),
          ),
        ],
      )
  }
  m.ball(0, 0, 0, 0.442, 0.339, 1.349, oak, 8)
  m.rect(0, 0.113, 0, 0.773, 0.14, 1.967, teal)
  for (const k of [-1, 1]) {
    for (const a of [-1, 1])
      m.rod([k * 0.304, 0.151, a * 0.831], [k * 0.555, 1.25, a * 1.127], 0.023, cream, 4)
    m.ball(k * 0.395, 0.133, -0.83, 0.089, 0.102, 0.106, k === 1 ? red : ice, 5, 7)
    m.tri(
      m.f(k * 0.277, 0.047, 0.421),
      m.f(k * 1.462, 0.321, 0.911),
      m.f(k * 0.23, 0.192, -0.911),
      cloth,
      0,
      n,
    )
  }
  m.tri(m.f(0, 0.022, 0.82), m.f(0, 0.752, 1.971), m.f(0, -0.102, 1.476), cloth)
  m.ball(0, -0.033, -1.237, 0.139, 0.157, 0.164, torch, 6, 7)
}
function vane(m, x, y, z, t) {
  for (let i = 0; i < 3; i++) {
    const a = t + (i * tau) / 3,
      tip = [x + 0.436 * cos(a), y, z + 0.436 * sin(a)]
    m.rod([x, y, z], tip, 0.024, cream, 4)
    m.ball(...tip, 0.087, 0.087, 0.097, i ? brass : red, 5)
  }
}
export function utilityMotion(m, site, p) {
  const s = p.night,
    g = s.grid,
    t = p.tick / 60
  if (!g?.generator) return
  const v = s.vale,
    h = s.storm.haven
  const reachable = (o) => distance(p.n, o.n) * site.radius < 58
  if (reachable(v.field)) {
    local(m, v.field.n, v.field.f, up(site, v.field))
    m.rod([-1.365, 1.037, 0.49], [-1.28, 1.037, 0.49], 0.159, iron, 7)
    const a = s.wind.shaft * 0.029
    m.rod(
      [-1.403, 1.037, 0.49],
      [-1.403, 1.037 + 0.159 * cos(a), 0.49 + 0.159 * sin(a)],
      0.033,
      g.powered ? ice : brass,
      4,
      7,
    )
    if (g.lift) basket(m, s, site)
  }
  if (g.barn && reachable(v.barn)) {
    local(m, v.barn.n, v.barn.f, up(site, v.barn))
    const y = 1.04 + s.storm.tier * 1.18
    m.ball(0.91, y, -1.442, 0.095, 0.084, 0.046, g.fault ? red : g.drain || g.hand ? ice : brass, 5, 7)
    if (g.drain || g.hand)
      for (let i = 0; i < 7; i++) {
        const q = (i / 7 + t * 2) % 1
        m.ball(
          1.472,
          0.53 + s.storm.tier * 1.18 + 0.28 * q - 0.81 * q * q,
          -1.472 - q * 0.63,
          0.065,
          0.086,
          0.092,
          ice,
          4,
          7,
        )
      }
  }
  if (!g.battery || !reachable(h)) return
  local(m, h.n, h.f, up(site, h) + s.storm.dock)
  for (let j = 0; j < 8; j++) {
    const on = g.charge * 8 > j * limit(g)
    m.rect(-1.185 + 0.083 * j, 0.72, -0.635, 0.048, 0.244, 0.028, on ? (j < 2 ? red : ice) : iron, on ? 7 : 0)
  }
  const a = g.mode * 0.78 - 0.78
  m.rod([-0.894, 0.47, -0.649], [-0.894 + 0.18 * sin(a), 0.47 + 0.144 * cos(a), -0.792], 0.039, brass, 5)
  m.ball(-0.894 + 0.18 * sin(a), 0.47 + 0.144 * cos(a), -0.792, 0.06, 0.058, 0.058, red, 5)
  supperBag(m, site, s)
  if (!g.station) return
  vane(m, 0, 5.66, 0.726, s.wind.shaft * 0.018)
  m.cone(0, 4.022, 0.726, 0.361, 0.695, g.beam ? 0xffcd62 : iron, 10, 0.351, g.beam ? 7 : 0)
  if (g.beam) {
    const t0 = t * 0.95
    for (let i = 0; i < 2; i++) {
      const a = t0 + i * PI
      m.ball(0.421 * cos(a), 4.393, 0.726 + 0.421 * sin(a), 0.145, 0.224, 0.145, cream, 6, 7)
    }
  }
  if (g.run) {
    for (let j = 0; j < 8; j++) {
      const on = g.signal * 8 > j * g.need
      m.rect(-0.616 + 0.176 * j, 1.874, -0.574, 0.135, 0.08, 0.073, on ? ice : iron, on ? 7 : 0)
    }
    if (g.mirror) {
      const o = s.district.homes[1].lot
      local(m, o.n, o.f, up(site, o))
      m.ball(0.35, 2.84, -0.74, 0.302, 0.34, 0.112, ice, 8, 7)
    }
    skiff(m, s, site)
    if (g.sky > 0.1) {
      local(m, p.n, p.f, p.r)
      for (let i = 0; i < 76 * g.sky; i++) {
        const y = 7.4 * (1 - ((t * 1.48 + i * 0.373) % 1)),
          x = 6.48 * sin(1.72 * i) + y * 0.159,
          z = 6.13 * cos(2.34 * i)
        m.tri(m.f(x, y, z), m.f(x + 0.035, y + 0.186, z), m.f(x + 0.017, y, z + 0.012), 0x6996b6, 7)
      }
    }
  }
  const ridge = s.tide.ridge
  local(m, ridge.n, tangent(ridge.n, site.n), up(site, ridge))
  vane(m, 0, 3.23, 0, s.wind.shaft * 0.018)
  const pressure = g.run ? clamp(1 - (g.eye - g.age) / 2400) : 0
  m.rod([0.08, 1.59, -0.15], [0.08, 1.62 + 0.482 * pressure, -0.15], 0.058, pressure > 0.7 ? red : ice, 4, 7)
}
// A fixed three-light budget. The original camp light is still in slot 0.
export function gridLights(u, p, site) {
  const s = p.night,
    g = s.grid
  u.fill(0, 1856)
  if (!g?.link || !g.night) return
  const h = s.storm.haven
  u.set([...basis(site, h)(0, 1.64, -0.67), g.lit ? 1.04 : 0.035], 1856)
  for (const a of s.district.homes) {
    u.set([...basis(site, a.lot)(-0.19, 1.28, -1.07), g.lit ? 1 : 0.02], 1860 + 4 * a.i)
  }
}
