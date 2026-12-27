// Local timber, canvas and copper fittings, using the same dynamic batch
// as the village props. No new textures, shaders, or draw calls.
import { local } from './hero.js'
import { distance } from './surface.js'
import { HZ } from './walk.js'
const oak = 0x8c4931,
  copper = 0xf3a943,
  iron = 0x234454,
  cloth = 0x24797d,
  cream = 0xffe8bc
export function drawHaven(m, p, site) {
  const s = p.night,
    h = s?.haven
  if (!h || s.launch?.result) return
  const t = p.tick / HZ
  const near = (o, d = 38) => o && distance(o.n, p.n) * site.radius < d
  const place = (o) => local(m, o.n, o.f || site.f, site.sample(o.n).ground)
  if (h.chart) {
    for (const [o, done, color] of [
      [s.vale.lodge, h.rope, 0xeb793e],
      [s.vale.mill, h.heirloom, copper],
    ]) {
      if (done || !near(o, 52)) continue
      place(o)
      const y = 4.9
      m.rod([0, 3, 0], [0, y, 0], 0.038, oak, 5)
      let a = m.f(0, y, 0),
        b = m.f(0, y - 0.75, 0)
      for (let j = 1; j <= 5; j++) {
        const z = Math.sin(t * 3 - j * 0.71) * 0.14,
          x = j * 0.27
        const c = m.f(x, y - (0.12 * j) / 5, z),
          d = m.f(x, y - 0.75 + (0.1 * j) / 5, z)
        m.tri(a, b, d, j === 2 ? cream : color, 0, o.n)
        m.tri(a, d, c, j === 2 ? cream : color, 0, o.n)
        a = c
        b = d
      }
    }
  }
  const a = s.launch
  if (a?.pad && near(a.pad, 54) && (a.moor || h.flag)) {
    const o = a.pad,
      u = a.moor
    local(m, o.n, o.f, site.radius + o.floor + a.lift)
    m.rod([-1.54, 0, 0.78], [-1.54, 3.13, 0.78], 0.055, oak, 6)
    if (h.flag) {
      m.rect(-1.94, 2.82, 0.78, 0.78, 0.53, 0.045, cloth)
      m.rect(-1.99, 2.82, 0.78, 0.12, 0.53, 0.06, cream)
    }
    if (u) {
      const c = u.blocked ? 0xff412f : u.limit - u.wear < 6 * HZ && a.age >= a.close ? 0xffaf30 : 0x71ffdf
      m.ball(-1.54, 2.29, 0.78, 0.174, 0.22, 0.174, c, 7, 7)
      const w = s.work?.type === 'pumpDeck' ? t * 8 : 0
      m.rod([-1.54, 1, 0.78], [-1.54 + Math.cos(w) * 0.33, 1 + Math.sin(w) * 0.33, 0.78], 0.07, copper, 6)
    }
  }
  const o = h.ghost || h.outpost
  if (!near(o, 46)) return
  place(o)
  if (h.ghost) {
    const c = o.reason ? 0xff6441 : 0xffda73
    for (const k of [-1, 1]) {
      for (const z of [-0.82, 0.82]) m.rod([k * 0.84, -0.21, z], [k * 0.84, 0.56, z], 0.046, c, 4, 7)
      m.rod([k * 0.84, 0.3, -0.82], [k * 0.84, 0.3, 0.82], 0.022, c, 4, 7)
      m.rod([-0.84, 0.3, k * 0.82], [0.84, 0.3, k * 0.82], 0.022, c, 4, 7)
    }
    m.cone(0, 0.56, 0, 0.17, 0.42, c, 6, 0.012, 7)
    return
  }
  for (const x of [-0.64, 0.64]) {
    m.rect(x, 0.61, 0, 0.18, 1.97, 0.21, oak)
    m.rect(x, 1.37, 0, 0.215, 0.125, 0.25, copper)
    m.rect(x, 0.16, 0, 0.29, 0.37, 0.31, iron)
  }
  for (let j = -3; j <= 3; j++) m.rect(0, 0.12, j * 0.212, 1.75, 0.16, 0.195, j % 2 ? 0xb46f41 : oak)
  if (o.key === 'cistern') {
    m.cone(0, 0.2, 0, 0.48, 0.67, cloth, 12, 0.59)
    for (const y of [0.27, 0.7, 0.89]) m.cone(0, y, 0, 0.5 + 0.145 * y, 0.046, copper, 12, 0.5 + 0.145 * y)
    m.cone(0, 0.93, 0, 0.57, 0.02, iron, 12, 0.57)
    const fraction = Math.min(1, h.dew / (30 * HZ))
    m.cone(0, 0.956, 0, 0.16 + 0.388 * fraction, 0.022, 0x73dfdd, 12, 0.16 + 0.388 * fraction, 7)
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.218,
        y = 1.51 + Math.abs(j) * 0.101
      m.rect(x, y, 0, 0.226, 0.089, 1.58, j % 2 ? cream : cloth)
      m.rect(x, y - 0.086, 0.77, 0.216, 0.18, 0.05, j % 2 ? cream : cloth)
    }
    for (let j = 0; j < 3; j++)
      m.ball(
        (j - 1) * 0.088,
        1.43 - ((t * 1.37 + 0.33 * j) % 1) * 0.46,
        0.12,
        0.026,
        0.05,
        0.026,
        0x78dced,
        4,
        7,
      )
  } else {
    const turn = (s.vale.worker?.travel || 0) * 1.61
    m.rod([-0.89, 1.1, 0], [0.96, 1.1, 0], 0.119, iron, 8)
    for (let j = -3; j <= 3; j++)
      m.rod([j * 0.123 - 0.052, 1.1, 0], [j * 0.123 + 0.052, 1.1, 0], 0.328, cream, 9)
    for (const x of [-0.49, 0.49]) m.rod([x - 0.046, 1.1, 0], [x + 0.046, 1.1, 0], 0.42, cloth, 10)
    for (let j = 0; j < 4; j++) {
      const angle = turn + (j * Math.PI) / 2
      m.rod([0.86, 1.1, 0], [0.86, 1.1 + 0.45 * Math.cos(angle), 0.45 * Math.sin(angle)], 0.048, copper, 5)
    }
    m.rect(0, 1.69, 0, 1.94, 0.14, 0.35, oak)
    m.rect(0, 1.85, 0, 0.22, 0.21, 0.24, 0xfec95b, 7)
  }
}
