import { sin, cos, PI, TAU, mix } from '../view/mesh.js'
import { at, land, deck, arch, waterway, up, bowl, river } from './land.js'
import { local, slate, iron, ivory, amber, brass, teal, rail, dome } from './vista.js'
import { truck, route, water, logistics } from './sim.js'
const cyan = 0x75faff,
  stone = 0xb4afa3
const { abs, atan2, max, min } = Math
export function waterMesh(m, g) {
  const patch = (x, z, u, v, y) => m.quad(at(x, y, z), at(u, y, z), at(u, y, v), at(x, y, v), 0x208ba1, 1, up)
  // Independent water bodies. Keep the disconnected bowl dry until the diversion is open.
  patch(-4200, -4200, 4200, -81, g.level)
  patch(-4200, 177, 4200, 4200, g.level)
  patch(-4200, -81, -441, 177, g.level)
  patch(-154, -81, 4200, 177, g.level)
  patch(-441, -81, -154, 177, g.lake)
  if (g.wall && g.pool > g.level)
    for (let x = -110; x < 110; x += 5) {
      const p = (u, z) => at(u, g.pool, z)
      m.quad(
        p(x, arch(x, g.wall.z)),
        p(x + 5, arch(x + 5, g.wall.z)),
        p(x + 5, 420),
        p(x, 420),
        0x228e98,
        1,
        up,
      )
    }
}
function dam(m, { z, h }, distant) {
  for (let i = -14; i <= 14; i++) {
    const x = i * 8,
      theta = Math.atan((34 * x) / 116 ** 2)
    local(m, x, 0, arch(x, z), theta)
    const col = mix(stone, 0xb9b79d, ((i + 14) % 3) * 0.18)
    m.rect(0, (h - 8) / 2, 0, 8.45, h + 8, 11, col, 26)
    // Keep the exact crest, apron, five control houses, gate piers and
    // illuminated arch from the other end of the valley. Recesses,
    // fasteners and the second row of rails are subpixel there.
    if (distant) {
      const foot = (x, y, z) => m.f(x, y, z)
      m.quad(
        foot(-4.14, -3, -12.5),
        foot(4.14, -3, -12.5),
        foot(4.14, h, -5.6),
        foot(-4.14, h, -5.6),
        col,
        26,
      )
      m.rect(0, h - 1, -0.4, 8.5, 2, 13.4, slate)
      m.rect(0, h + 0.68, -5.6, 8.5, 0.6, 0.5, ivory)
      m.rect(0, h - 1.1, -7.15, 7.93, 0.49, 0.31, amber, 17)
      if (i % 5 === 0) {
        m.rect(0, h + 2, 1.4, 6, 6, 5, ivory)
        m.rect(0, h + 5.3, 1, 7.5, 0.81, 6.5, brass)
        m.rod([0, h + 5, 1], [0, h + 11, 1], 0.24, iron, 4)
      }
      continue
    }
    m.rect(0, h - 4.2, -5.75, 8.35, 0.62, 0.57, brass)
    m.rect(0, 1, -9, 7.98, 4, 9, stone)
    // The sloping downstream apron follows the arc. Keep contraction
    // joints thin so they read as individual concrete pours.
    const face = (x, y, offset = 0) => m.f(x, y, -5.6 - (6.9 * (h - y)) / (h + 3) - offset)
    m.quad(face(-4.14, -3), face(4.14, -3), face(4.14, h), face(-4.14, h), col, 26)

    // The former joint boxes sat behind the entire apron. Paint the
    // seams onto its actual incline, using two triangles per strip.
    for (let y = 4; y < h - 1; y += 9) {
      const l = (x, d) => face(x, y + d, 0.036)
      m.quad(l(-4.09, -0.079), l(4.09, -0.079), l(4.09, 0.079), l(-4.09, 0.079), 0x85796c, 26)
    }
    m.rod([0, -3, -12.94], [0, h, -6.04], 0.32, 0x756e64, 4, 26)

    m.rect(0, h - 2, -6.4, 8.44, 2.38, 1.17, 0x776857, 26)
    m.rect(0, h - 4, -6.49, 6.8, 0.44, 0.78, 0xb8a37d)
    for (let j = 0; j < 4; j++) {
      const glass = (u, v) => m.f(1.64 * j - 2.43 + 0.59 * u, h - 2 + 0.48 * v, -7.04)
      m.quad(glass(-1, -1), glass(1, -1), glass(1, 1), glass(-1, 1), 0x253339, 26)
    }
    if (Math.abs(i) > 4) {
      const s = Math.sign(i)
      if (abs(i) === 6 || abs(i) === 10) {
        const p = (x, y, d) => m.f(s * x, y, d)
        for (const side of [-1, 1]) {
          const a = side * 2.3,
            b = side * 3.6 + 9
          m.quad(p(a, h, -7), p(b, -3, -18), p(b, -3, -12), p(a, h, -5), 0x78726d, 26)
        }
        m.quad(p(-2.3, h, -7), p(2.3, h, -7), p(12.6, -3, -18), p(5.4, -3, -18), 0xc3bcad, 26, [0, 0.25, 1])
        m.rect(0, h + 0.65, -4, 6, 1.4, 8, 0x97866f, 26)
      }
    }

    m.rect(0, h - 1, -0.4, 8.5, 2, 13.4, slate)
    for (const d of [-1, 1]) {
      m.rect(0, h + 0.68, d * 5.6, 8.5, 0.6, 0.5, ivory)
      m.rect(0, h + 0.23, d * 5.65, 0.55, 1.4, 0.48, slate)
    }
    m.rect(0, h - 1.1, -7.15, 7.93, 0.49, 0.31, amber, 17)
    if (i % 5 === 0) {
      m.rect(0, h + 2, 1.4, 6, 6, 5, ivory)
      m.rect(0, h + 4, -1.3, 6.2, 2, 0.6, iron)
      m.rect(0, h + 5.3, 1, 7.5, 0.81, 6.5, brass)
      m.rod([0, h + 5, 1], [0, h + 11, 1], 0.24, iron)
      m.ball(0, h + 11, 1, 0.46, 0.46, 0.46, amber, 5, 17)
    }
  }
  local(m, 0, h, z + 17)
  for (const s of [-1, 1]) {
    for (const i of [3]) {
      m.rect(i * s * 8, -h * 0.5, -7, 4.5, h, 6, 0x978873, 26)
      m.rect(i * s * 8, -h * 0.5, -10.1, 1.2, h, 0.6, amber)
      m.rect(i * s * 8, 1, -6, 7.4, 4, 8.6, stone)
    }
    m.rect(16 * s, -h * 0.35, -8, 11, 10, 7, slate, 26)
    m.rect(16 * s, -h * 0.35, -11.8, 8, 8, 1.4, iron)
    m.rect(16 * s, -h * 0.35 + 5, -11, 12, 1, 4, ivory)
    for (const x of [8, 16, 32]) {
      m.rod([x * s, 2, 1], [x * s, 2, -5], 2.21, teal, 8)
      m.rod([x * s, 2, -5], [x * s, 2, -6], 1.64, slate, 8)
    }
    if (h > 27) {
      m.rect(53 * s, 5, 0, 2, 11, 2, brass)
      m.rect(51 * s, 10, 0, 13, 1, 2, amber)
      m.rect(55 * s, 9, 0, 4, 3, 2.6, brass)
      m.rod([45 * s, 10, 0], [45 * s, 5, 0], 0.085, slate, 3)
    }
  }
  if (h < 28) return
  const pt = (i, r, d) => [cos((PI * i) / 32) * r, sin((PI * i) / 32) * r, d]
  for (let i = 0; i < 32; i++) {
    m.rod(pt(i, 34, 0), pt(i + 1, 34, 0), 2.7, iron, 6)
    m.rod(pt(i, 34, -2.21), pt(i + 1, 34, -2.21), 2.27, i % 3 ? 0xff8212 : 0xff9c22, 5, 17)
    if (distant) continue
    m.rod(pt(i, 31, -4.56), pt(i, 36.52, -4.56), 0.24, iron, 4)
    m.rod(pt(i, 36.54, 0), pt(i + 1, 36.54, 0), 0.34, slate, 5)
    m.rod(pt(i, 34, -1.6), pt(i + 1, 34, -1.6), 0.92, 0xffb62c, 5, 17)
    m.rod(pt(i, 31, -1.4), pt(i + 1, 31, -1.4), 0.33, amber, 4, 17)
    if (i % 2 === 0) m.rod(pt(i, 31, 0), pt(i, 37, 0), 0.41, stone, 4)
  }
  m.ball(0, 34, 0, 3, 3, 3, amber, 8, 17)
}
function crane(m, x, y, z) {
  local(m, x, y, z)
  m.rect(0, 0, 0, 5, 3, 6, slate)
  for (const s of [-1, 1]) m.rod([s * 1.7, 1, 0], [0, 23, 0], 0.57, amber)
  m.rect(4, 16, 0, 27, 1.3, 1.5, amber)
  m.rect(-7, 15, 0, 4, 4, 3, slate)
  m.rod([0, 23, 0], [17, 16, 0], 0.16, iron)
  m.rod([12, 15.7, 0], [12, 7.5, 0], 0.12, iron)
  m.rect(12, 7, 0, 2, 1, 2, brass)
}
// Broad shadow hulls keep the cost of permanent construction independent
// of the number of railings, service gates and collector panels.
export function hulls(m, g) {
  if (g.wall) {
    const { h, z } = g.wall
    for (let i = -14; i <= 14; i++) {
      local(m, i * 8, 0, arch(i * 8, z), Math.atan((34 * i * 8) / 116 ** 2))
      m.rect(0, (h - 8) / 2, 0, 8.45, h + 8, 11, stone)
    }
    if (h >= 28) {
      local(m, 0, h, z + 17)
      const p = (a) => [34 * cos(a), 34 * sin(a), 0]
      for (let i = 0; i < 20; i++) m.rod(p((i * PI) / 20), p(((i + 1) * PI) / 20), 2.7, iron, 4)
    }
  }
  for (const w of g.works) {
    if (w.type === 'cut' || w.type === 'dam') continue
    const y = deck(w.x, w.z, land(w.x, w.z))
    local(m, w.x, y, w.z)
    m.cone(0, -4, 0, 11, w.type === 'farm' ? 11 : 6, slate, 8, 9)
  }
  if (g.mine || g.job || g.works.some((w) => w.type === 'cut')) {
    structures(m, {
      mine: g.mine,
      job: g.job,
      works: g.works.filter((w) => w.type === 'cut'),
      craneHeight: g.wall?.h,
    })
  }
}
export function structures(m, g, distant = false) {
  if (g.wall) dam(m, g.wall, distant)
  if (g.mine) {
    const { x, z } = g.mine
    const y = land(x, z)
    local(m, x, y, z)
    for (let i = 0; i < 4; i++)
      m.cone(0, -4 + i * 2, 0, 16 - i * 2, 2.4, i % 2 ? iron : stone, 10, 15 - i * 2)
    m.rect(0, 6, 0, 13, 7, 10, slate)
    m.rect(0, 8, 0, 13.2, 1, 10.2, amber, 17)
    crane(m, x, y + 9, z)
  }
  if (g.job) {
    const { x, z, type } = g.job
    crane(
      m,
      x + 18,
      max(land(x + 18, z), type === 'dam' ? g.wall?.h || g.craneHeight || 0 : 4),
      type === 'dam' ? z + 16 : z,
    )
  }
  for (const w of g.works) {
    const { x, z, type } = w,
      y = deck(x, z, land(x, z))
    if (type === 'cut') {
      for (let a = -222; a < -34; a += 9) {
        local(m, a, 0, waterway(a), -Math.atan(0.31 * cos(a / 42)))
        for (const b of [-1, 1]) {
          m.rect(0, 1, 13.3 * b, 10, 10, 2, stone, 26)
          m.rect(0, 6, 13.3 * b, 10, 0.52, 2.2, brass)
        }
      }
      local(m, -62, 5, waterway(-62))
      m.rect(0, 5, 0, 6, 2, 30, slate)
      for (let j = -1; j <= 1; j++) m.rect(0, 0, j * 12, 4, 14, 2, stone)
    } else if (type === 'farm') {
      local(m, x, y, z)
      m.cone(0, -5, 0, 11, 6, slate, 10, 11)
      m.cone(0, 1, 0, 11, 5, teal, 10, 8, 26)
      m.cone(0, 6, 0, 8, 2.5, 0x7ce1cc, 10, 0, 26)
      for (let a = 0; a < TAU - 0.01; a += TAU / 10) {
        const p = [8 * cos(a), 6, 8 * sin(a)]
        m.rod([11 * cos(a), 1, 11 * sin(a)], p, 0.18, ivory, 3)
        m.rod(p, [0, 8.5, 0], 0.18, ivory, 3)
      }
    } else if (type !== 'dam') {
      local(m, x, y, z)
      m.cone(0, -6, 0, 13, 7, slate, 8, 11)
      if (type === 'solar')
        for (let a = -1; a <= 1; a++)
          for (let b = -2; b <= 2; b++) {
            m.rect(b * 3, 2, a * 5, 2.88, 2, 1, iron)
            m.rect(b * 3, 3, a * 5, 2.88, 0.4, 4.6, 0x325693, 26)
          }
      else
        for (const b of [-1, 1]) {
          m.cone(b * 4.5, 1, 0, 4, 7, ivory, 10, 4)
          m.cone(b * 4.5, 7, 0, 4.2, 1.5, teal, 10, 4.2)
          m.rod([b * 4.5, 9, 0], [b * 4.5, 9, -9], 1.1, brass, 7)
        }
    }
  }
}
export function effects(m, g, v, t) {
  if (logistics(g).rail)
    for (let i = 0; i < 5; i++) {
      const u = 0.5 + 0.479 * sin(t * 0.073) + i * 0.005
      const [x, y, z] = rail(u),
        [a, , b] = rail(u + 0.001)
      local(m, x, y, z, atan2(a - x, b - z))
      m.rect(0, 2, 0, 3.7, 3.6, 2.84, i ? ivory : amber)
      m.rect(0, 2.4, 0, 3.8, 1.42, 2.93, iron)
      m.rect(0, 3.7, 0, 3.26, 0.44, 2.9, 0xc99649)
      if (!i) m.ball(0, 1.9, -1.6, 1.91, 1.75, 2.6, amber, 7)
      for (let s of [-1, 1]) {
        m.rect(1.91 * s, 2.39, 0, 0.08, 1.48, 0.16, ivory)
        if (!i) m.ball(s * 0.92, 1.57, -3.25, 0.36, 0.36, 0.35, 0xffda94, 5, 17)
      }
    }
  const boat = logistics(g).ferry
  const z = boat ? 48 + sin(t * 0.12) * 28 : -236 + cos(t * 0.14) * 101
  local(m, boat ? -288 + cos(t * 0.12) * 48 : river(z), boat ? g.lake : g.level, z, boat ? -t * 0.12 : 0)
  m.rect(0, 0.5, 0, 5, 2.4, 14, slate)
  m.rect(0, 2, -1, 4, 2, 6, ivory)
  m.rect(0, 3.2, -1, 5, 0.52, 7, brass)
  if (g.wall && g.flow > 0.2) {
    const { z, h } = g.wall
    local(m, 0, 0, z + 17)
    for (const s of [-1, 1]) {
      const jet = (u) => [
        s * (16 - u * 4),
        h * (g.spill > 0.1 ? 1 : 0.65) * (1 - u * u) + g.level * u * u,
        -9 - u * 33,
      ]
      for (let j = 0; j < 10; j++)
        m.rod(
          jet(j / 10),
          jet((j + 1) / 10),
          min(3.32, 1.16 + g.flow * 0.54),
          j % 2 ? 0xb9f5f7 : 0xe1fffe,
          6,
          21,
        )
      for (let i = 0; i < 13; i++) {
        const u = (t * 0.95 + i * 0.269) % 1
        const f = (t * 0.79 + i * 0.091) % 1,
          p = jet(f)
        m.ball(p[0] + 3 * sin(i * 8.2), p[1], p[2] - 2, 0.88, 1.3, 1.39, 0xdaf5ee, 4, 21)
        m.ball(
          s * 12 + sin(i * 11) * 6,
          g.level + u * (1 - u) * (6 + (i % 5)),
          -42 - u * 9 + cos(i) * 4,
          2 + u * 2,
          1.4,
          3.3,
          ivory,
          4,
          21,
        )
      }
    }
  }
  if (g.channel > 0.25)
    for (let i = 0; i < 19; i++) {
      const x = -33 - ((t * 16 + i * 10) % 190)
      local(m, x, x < -154 ? g.lake : g.level, waterway(x))
      m.rect(0, 0.18, sin(i * 72) * 7, 3, 0.26, 0.6, 0xe1ffff, 21)
    }
  if (g.freight) {
    const [x, z] = truck(g),
      y = max(land(x, z), g.wall?.h || 0) + 22 + 10 * sin(g.freight.t * PI)
    local(m, x, y, z)
    m.rect(0, 0, 0, 8, 4, 6, brass)
    m.rect(0, 3, 0, 11, 2, 7, ivory)
    for (const s of [-1, 1]) m.cone(s * 5, 1, 0, 1.45, 2, cyan, 7, 1.7, 17)
  }
  if (g.drone && g.mine && (v.preview || g.job)) {
    const j = v.preview || g.job
    const { p } = route(g, j)
    for (let i = 1; i < p.length; i++)
      for (let k = 0; k < 24; k++) {
        const f = (k + ((t * 3) % 1)) / 24,
          x = p[i - 1].x * (1 - f) + p[i].x * f,
          z = p[i - 1].z * (1 - f) + p[i].z * f
        local(m, x, land(x, z) + 6, z)
        m.rect(0, 0, 0, 1.7, 1.7, 1.7, cyan, 17)
      }
    if (v.preview) {
      for (let i = 0; i <= 32; i++) {
        const x =
          j.type === 'dam' ? i * 7 - 112 : j.type === 'cut' ? i * 6 - 222 : j.x + 11 * cos((i * PI) / 16)
        const z =
          j.type === 'dam' ? arch(x, j.z) : j.type === 'cut' ? waterway(x) : j.z + 11 * sin((i * PI) / 16)
        const y = land(x, z, g.dig)
        if (j.h && y >= j.h) continue
        local(m, x, j.h ? (j.h + y) / 2 : y + 3, z)
        m.rect(0, 0, 0, j.h ? 6 : 2, j.h ? j.h - y : 3, 2, v.invalid ? 0xff4725 : cyan, 17)
      }
    }
  }
}
// Trace the maximum storage contour on the same triangles the survey camera sees.
export function contour(m, j) {
  const dam = j.type === 'dam',
    h = dam ? j.h : 6 + j.size * 3
  local(m, 0, 0, 0)
  const point = (x, z) => [x, land(x, z, dam ? 0 : 1), z]
  function trace(a, b, c) {
    const p = []
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      if (u[1] < h === v[1] < h) continue
      const f = (h - u[1]) / (v[1] - u[1])
      p.push([u[0] + (v[0] - u[0]) * f, h + 1.6, u[2] + (v[2] - u[2]) * f])
    }
    if (p.length !== 2) return
    const [x, , z] = p[0]
    if (dam ? z < arch(x, j.z) : bowl(x, z) > 1.22) return
    m.rod(p[0], p[1], 0.82, cyan, 3, 17)
  }
  const left = dam ? -108 : -432,
    right = dam ? 108 : -150
  for (let x = left; x < right; x += 6)
    for (let z = dam ? 138 : -78; z < (dam ? 408 : 174); z += 6) {
      const a = point(x, z),
        b = point(x + 6, z),
        c = point(x, z + 6),
        d = point(x + 6, z + 6)
      trace(a, b, c)
      trace(d, b, c)
    }
}
