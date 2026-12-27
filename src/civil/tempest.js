// All weather is derived from the 20 Hz simulation. Watching from another
// camera, rewinding a projection or reloading cannot generate another storm.
import { clamp, max, sin, cos, rng, PI } from '../view/mesh.js'
import { smooth, arch, at } from './land.js'
import { local, iron, brass } from './carpentry.js'
import { onset } from './sim.js'

const { abs, sqrt } = Math
const ease = (a, b, t) => smooth((t - a) / (b - a))
const pulse = (when, width, t) => 1 - ease(0, width, abs(t - when))
export function weather(g, steady = false) {
  const t = g.mine ? g.clock - onset(g) : -200
  const previous = g.report[0]
  const after = previous ? g.clock + 103 : t
  const pressure = ease(-54, -2, t) * (1 - ease(73, 97, t))
  const first = pulse(19, 22, t),
    second = pulse(61, 27, t)
  const rain = g.rain * (0.44 + 0.46 * first + 0.56 * second)
  const backlight = ease(77, 97, t) * (1 - ease(103, 131, t))
  const dawn = previous && g.clock < 28 ? 1 - ease(103, 131, after) : backlight
  const shadow = pressure * (0.73 + 0.27 * second - 0.24 * pulse(32, 10, t))
  const stain = max(previous ? previous.peak * (1 - ease(0, 31, g.clock)) : 0, g.peak)
  let bolt = 0,
    index = 0
  if (!steady && pressure > 0) {
    // No full-frame white flashes. Two brief discharges per crest with
    // a broad, weak illumination envelope for the cloud surrounding each.
    for (const at of [-5.2, 19.2, 46.4, 62.7]) {
      const distance = t - at
      bolt = ease(-0.21, 0, distance) * (1 - ease(0.03, 0.61, distance))
      if (bolt) break
      index++
    }
  }
  return { shadow, rain, bolt, index, stain, dawn, flow: max(0, g.flow - g.spill) }
}

function lightning(m, g, climate) {
  const { bolt, index } = climate
  if (!bolt) return
  const r = rng(g.wave * 197 + index * 11781)
  const X = [540, 130, -122, 393][index],
    Z = 1050 + 190 * r()
  // Broken channels have their own fixed tree for the whole discharge.
  function vein(x, y, z, n, w, slope) {
    for (let j = 0; j < n; j++) {
      const v = j / n
      const next = [x + slope + 51 * (r() - 0.5), y - 6 - 15 * r(), z + (r() - 0.5) * 37]
      const width = w * (1 - 0.75 * v) * (0.52 + 0.48 * bolt)
      m.quad(
        at(x - width, y, z),
        at(x + width, y, z),
        at(next[0] + width, next[1], next[2]),
        at(next[0] - width, next[1], next[2]),
        0xeeffff,
        21.5,
      )
      if (n === 31 && (j === 9 || j === 14 || j === 19)) vein(x, y, z, 8, 0.77, j === 14 ? -17 : 13)
      ;[x, y, z] = next
    }
  }
  vein(X, 519, Z, 31, 1.96, -2.3)
}

export function jetProfile(g) {
  if (!g.wall || g.wall.h < 0.1) return null
  const { h, z } = g.wall
  const height = max(0, h * 0.65 - g.level)
  const through = max(0, g.flow - g.spill)
  const strength = clamp(through / 8)
  // Mouth is at z + 4.5 m. Horizontal speed scales with discharge.
  const run = (9 + 7 * strength) * sqrt((2 * height) / 9.81)
  return { h, z, through, strength, height, run, impact: z + 4.5 - run, spill: clamp(g.spill / 9) }
}

// Cross sections thicken at the mouth and break up towards the pool. The
// longitudinal coordinate travels with the water rather than the camera.
function sheet(m, point, n, width, spilling = false) {
  let previous = []
  for (let j = 0; j <= n; j++) {
    const v = j / n,
      row = []
    for (let k = 0; k <= width; k++) {
      const u = k / width
      const p = point(v, u)
      row.push(p)
      if (j && k) {
        const at = m.v.length
        m.quad(previous[k - 1], previous[k], p, row[k - 1], 0, 21)

        let vtx = at + 6
        for (const s of [0, 1, 2, 0, 2, 3]) {
          m.v[vtx] = s < 2 ? (j - 1) / n : v
          m.v[vtx + 1] = s === 0 || s === 3 ? (k - 1) / width : u
          m.v[vtx + 2] = spilling ? 1 : 0
          vtx += 10
        }
      }
    }
    previous = row
  }
}

function waterworks(m, g, t, q) {
  if (!q) return
  const { z, h, through, height, strength, run, impact, spill } = q
  if (h >= 14) {
    // The yellow lower rail travels with the shutter. Split the panels
    // along the track so an open outlet never looks sealed.
    local(m, 0, h * 0.65, z + 17)
    const aperture = through > 0.05 ? 0.56 + 0.44 * strength : 0
    for (const s of [-1, 1]) {
      const x = s * 16,
        y = 8.4 * aperture
      m.rect(x, y, -12.64, 7.91, 7.9, 0.36, 0x556372, 26)
      for (let i = -2; i <= 2; i++) m.rect(x, y + i * 1.36, -12.91, 7.97, 0.29, 0.36, iron, 26)
      m.rect(x, y - 3.8, -12.99, 7.91, 0.53, 0.32, brass)
      for (const side of [-1, 1]) {
        m.rect(x + 4.31 * side, 4, -12.77, 0.61, 16.6, 1.1, iron, 26)
        m.rect(x + 4.31 * side, 4, -13.37, 0.2, 16.6, 0.14, brass)
        m.rect(
          x + 4.31 * side,
          12.47,
          -12.88,
          0.67,
          0.97,
          0.7,
          spill > 0.03 ? 0xff4b20 : through > 0.05 ? 0x48ffd8 : 0xffad2d,
          17,
        )
      }
    }
  }
  if (through > 0.05 && height > 0.16) {
    for (const s of [-1, 1]) {
      const phase = t * 2.95 + s * 3
      // Elliptical, widening twin jets from the actual gate mouths.
      sheet(
        m,
        (v, u) => {
          const a = u * PI * 2
          const fall = height + 1.1
          const r =
            (1.76 + strength * 2.08) * (1 + 0.52 * v * v) * (1 + 0.146 * sin(v * 24 - phase + 2 * a) * v)
          const speed = run + 3.9 * v * sin(a) * v
          const x = s * (16 - 3 * v) + cos(a) * r * 1.13 + 0.75 * v * v * cos(v * 17 - phase)
          const y =
            h * 0.65 -
            (1 - strength) * 1.23 * (1 - v) -
            fall * v * v +
            r * sin(a) * (0.71 - 0.28 * v) +
            v * v * 0.62 * sin(37 * a - phase * 1.64)
          return at(x, y, z + 4.5 - speed * v)
        },
        12,
        9,
      )
      // Weightless white flecks peel off the lower face, then fall on
      // ballistic arcs. Keep their number independent of screen size.
      for (let j = 0; j < 23; j++) {
        const v = (j * 0.38197 + t * (0.69 + 0.076 * (j % 5))) % 1
        const spread = 3 + v * 9
        const x = s * 13 + spread * cos(j * 7.38 + s)
        const y = g.level + v * (1 - v) * (14 + (j % 7) * 3) * (0.58 + strength)
        const D = impact - v * 11 + sin(j * 7.38 + s) * spread
        const r = (0.065 + sin(v * PI) * 0.146) * (0.72 + 0.88 * strength)
        m.tri(
          at(x - r, y, D),
          at(x + 0.33 * r, y + 2.87 * r, D - 0.28),
          at(x + r, y, D + 0.16),
          0xe1ffff,
          21.25,
        )
      }
    }
  }
  if (spill > 0 && h > g.level) {
    // Once storage is exhausted the surplus goes over the parapet,
    // including when the two controllable outlets are both shut.
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const mid = [10, 36, 64][i] * side
        const span = [10, 20, 24][i] * sqrt(spill)
        const speed = 9 + 13 * spill + 2 * sin(i * 32)
        sheet(
          m,
          (v, u) => {
            const surf = sin(u * 16 + v * 1.3 + side * i) + 0.43 * cos(u * 21 + t * 4.16 - v * 12.6)
            const x = mid + span * (u - 0.5) * (1 + 0.46 * v) + v * v * surf * 2
            const a = arch(x, z)
            const y = h + 1.65 - (h + 3.1 - g.level) * v * v + surf * (0.17 + 0.86 * v)
            return at(x, y, a - 3.9 - (9 + speed) * v + v * surf * 2.61)
          },
          9,
          6,
          true,
        )
      }
  }
}

// Do not cast opaque shadows from semi-aerated jets, spray or lightning.
export function stormEffects(m, g, t, climate, visible = true) {
  lightning(m, g, climate)
  if (visible) waterworks(m, g, t, jetProfile(g))
}
