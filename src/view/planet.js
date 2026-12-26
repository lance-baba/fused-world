import {
  TAU,
  PI,
  sin,
  cos,
  abs,
  hypot,
  clamp,
  mix,
  min,
  max,
  floor,
  unit,
  mul,
  rng,
  Mesh,
  surface,
  plus,
  dot,
} from './mesh.js'
import { river, plots, depot, woods } from '../core/basin.js'
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t))
function hash(i, j, k) {
  let h = Math.imul(i, 1013) ^ Math.imul(j, 17389) ^ Math.imul(k, 93587)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise([x, y, z], f) {
  x = x * f + 8.3
  y = y * f + 2.7
  z = z * f + 1.73
  const i = floor(x),
    j = floor(y),
    k = floor(z)
  const u = smooth(x - i),
    v = smooth(y - j),
    w = smooth(z - k)
  function line(b, c) {
    return hash(i, b, c) * (1 - u) + hash(i + 1, b, c) * u
  }
  return (
    (line(j, k) * (1 - v) + line(j + 1, k) * v) * (1 - w) +
    (line(j, k + 1) * (1 - v) + line(j + 1, k + 1) * v) * w
  )
}
// The high resolution patch and the world surface share one radial height function.
export function localHeight(x, z) {
  let dx = x - river(z),
    d = abs(dx),
    r = hypot(x, z)
  let land = 0.83 + 0.09 * sin(x * 0.5 + z * 0.31) + 0.09 * cos(z * 0.6) + smooth((x - 4) / 7) * 1.45
  if (x < 0) land -= 0.36 * smooth(-x / 3)
  land += smooth((r - 13) / 10) * (2 + 3 * sin(z * 0.45 + x * 0.18) ** 2)
  const bank = smooth((d - 1.35) / 1.9)
  return -0.62 + (land + 0.62) * bank - smooth((z - 15) / 9) * 6 - smooth((-z - 17) / 10) * 5
}
export function height(p) {
  const [x, y, z] = p
  const n = noise(p, 3.4) * 0.55 + noise(p, 7.5) * 0.28 + noise(p, 15) * 0.12 + noise(p, 30) * 0.05
  let h = (n - 0.51) * 58
  h = h < 0 ? h * 0.58 : h * 0.62 + max(0, h - 5) * 1.45
  if (y > 0.85) {
    const a = (100 * x) / y,
      b = (100 * z) / y,
      f = smooth((hypot(a, b) - 19) / 14)
    h = h * f + localHeight(a, b) * (1 - f)
  }
  return h
}
export const pos = (x, z, dy = 0) => surface(x, z, height(unit([x, 100, z])) + dy)
function color(p, h) {
  const n = noise(p, 14),
    v = noise(p, 44),
    b = n * 0.65 + v * 0.35
  let c =
    h < 0.14
      ? 0xf1d99b
      : h < 0.46
        ? 0xddc37c
        : h < 5
          ? mix(0x309876, 0xc7d95b, b)
          : h < 9
            ? mix(0x2d7763, 0x90b750, b)
            : h < 13
              ? mix(0x596674, 0xa0937d, b)
              : h < 16
                ? 0x95a6b1
                : 0xfff8de
  if (p[1] > 0.963) {
    const x = (p[0] * 100) / p[1],
      z = (p[2] * 100) / p[1]
    if (h > 0.25 && abs(x - river(z)) > 2.8 && z < 16) {
      c = mix(0x599742, 0xc1cf56, b)
    }
  }
  return mix(c, 0xffefae, v * 0.07)
}
export function world(close) {
  const ground = new Mesh(),
    sea = new Mesh(),
    trees = new Mesh(),
    clouds = new Mesh(),
    orbit = new Mesh()
  const rand = rng(124)
  const axes = [
    (a, b) => [a, 100, b],
    (a, b) => [a, -100, b],
    (a, b) => [100, a, b],
    (a, b) => [-100, a, b],
    (a, b) => [a, b, 100],
    (a, b) => [a, b, -100],
  ]
  for (const [f, axis] of axes.entries()) {
    if (close && f > 0) continue
    function patch(start, end, n, fine) {
      let prev = null
      for (let i = 0; i <= n; i++) {
        let row = []
        for (let j = 0; j <= n; j++) {
          let x = start + ((end - start) * i) / n,
            z = start + ((end - start) * j) / n
          if (fine) {
            if (i === 0 || i === n) z = Math.round(z / 4) * 4
            if (j === 0 || j === n) x = Math.round(x / 4) * 4
          }
          const p = unit(axis(x, z)),
            h = height(p)
          row.push({ p, h, t: mul(p, 100 + h) })
          if (!i || !j || (!fine && f === 0 && x > -24 && x <= 24 && z > -24 && z <= 24)) continue
          function face(a, b, c) {
            const av = (a.h + b.h + c.h) / 3
            const u = unit(plus(plus(a.p, b.p), c.p))
            if (max(a.h, b.h, c.h) > -0.55) ground.tri(a.t, b.t, c.t, color(u, av), 0, u)
            if (min(a.h, b.h, c.h) < 1.55 && !(f === 0 && fine && abs(z) < 18 && abs(x - river(z)) < 2)) {
              const tone = mix(0x154881, 0x37e8ce, smooth(1 + av / 6.8))
              sea.tri(mul(a.p, 100), mul(b.p, 100), mul(c.p, 100), tone, 1, u)
            }
          }
          face(prev[j - 1], prev[j], row[j])
          face(prev[j - 1], row[j], row[j - 1])
        }
        prev = row
      }
    }
    patch(-100, 100, 50, false)
    if (f === 0) patch(-24, 24, close ? 120 : 48, true)
  }
  for (let i = 0; i < 7600; i++) {
    const y = rand() * 2 - 1,
      a = TAU * rand(),
      r = Math.sqrt(1 - y * y),
      p = [r * sin(a), y, r * cos(a)]
    if (y > 0.971 || (close && y < 0.69)) continue
    const h = height(p)
    if (h < 1 || h > 11 || noise(p, 11) < 0.25) continue
    const s = 0.85 + rand() * 1.35
    trees.local(mul(p, 99 + h)).cone(0, 0, 0, s, 3.4 * s, mix(0x0f6754, 0x6eae3b, rand()), 5)
  }
  // Billowing clusters leave the inhabited cap clear.
  for (let i = 0; i < 40; i++) {
    let y = rand() * 1.8 - 0.95,
      a = rand() * TAU,
      r = Math.sqrt(1 - y * y)
    clouds.local(mul([r * sin(a), y, r * cos(a)], 115 + rand() * 6), rand() * 0.4)
    for (let j = -3; j <= 3; j++) {
      let s = (4 - abs(j) * 0.6) * (0.8 + rand() * 0.8)
      clouds.ball(j * 4, rand() * 2, rand() * 3, s * 1.72, s * 0.74, s, 0xfff9ec, 6, 3)
    }
  }
  orbit.f = (...x) => x
  for (let i = 0; i < 240; i++) {
    const point = (a) => [sin(a) * 163, -cos(a) * 79 + sin(a) * 29, cos(a) * 142]
    if (i % 4 !== 0) orbit.rod(point((i / 240) * TAU), point(((i + 1) / 240) * TAU), 0.13, 0xd3b785, 3, 6)
  }
  const moon = [126, 26, -48]
  orbit.local(moon).ball(0, 0, 0, 10, 10, 10, 0xffcb80, 10, 3)
  return { ground, sea, trees, clouds, orbit }
}
export function fields() {
  const m = new Mesh(),
    r = rng(12)
  const palette = [0x20765b, 0x427e45, 0x93b53f, 0xd79937, 0xea7851]
  for (let i = 0; i < 525; i++) {
    const a = TAU * r(),
      d = 14.2 + r() * 11,
      x = d * sin(a),
      z = d * cos(a)
    if (
      abs(x - river(z)) < 3 ||
      (x > 13 && abs(z) < 6) ||
      pos(x, z).reduce((s, t) => s + t * t, 0) < 10099 ||
      plots.some(([u, v]) => hypot(x - u, z - v) < 3)
    )
      continue
    const k = 0.56 + r() * 0.88
    m.local(pos(x, z, -0.28), a)
    const c = palette[floor(r() * 4.2)]
    m.cone(0, 0, 0, 0.17 * k, 2.5 * k, 0x75422e, 5, 0.09)
    if (i % 3) {
      m.cone(0, 0.9 * k, 0, 1.17 * k, 2.3 * k, c, 7, 0, 5)
      m.cone(0, 1.9 * k, 0, 0.86 * k, 2.15 * k, mix(c, 0xdbed60, 0.18), 7, 0, 5)
    } else {
      m.ball(0, 2.8 * k, 0, 1.38 * k, 1.55 * k, 1.24 * k, c, 6, 5)
      m.ball(0.8 * k, 2.4 * k, 0.1, 0.85 * k, 0.82 * k, 0.84 * k, mix(c, 0xffcb62, 0.25), 5, 5)
    }
  }
  for (let i = 0; i < 3500; i++) {
    const x = r() * 36 - 18,
      z = r() * 32 - 16,
      d = abs(x - river(z))
    if (d < 2.5 || abs(z) < 0.58 || abs(x - 2) < 0.5 || abs(abs(z) - 5.7) < 0.55) continue
    m.local(pos(x, z, -0.04), i)
    const s = 0.09 + r() * 0.22
    if (i % 17 === 1) m.ball(0, s, 0, 0.082, 0.08, 0.082, i % 3 ? 0xffeda4 : 0xff8863, 4, 5)
    else
      for (let j = 0; j < 2; j++)
        m.tri(
          m.f(-0.05, 0, 0),
          m.f(0.052, 0, 0),
          m.f(j * 0.3 - 0.1, s, 0),
          i % 2 ? 0xc2d955 : 0x7cb134,
          5,
          m.up,
        )
  }
  for (let i = 0; i < 95; i++) {
    const z = r() * 36 - 18,
      x = river(z) + (i % 2 ? -1 : 1) * (2 + r() * 0.65),
      s = r() * 0.45 + 0.15
    m.local(pos(x, z)).ball(0, 0, 0, s, 0.78 * s, 0.87 * s, i % 2 ? 0x90978b : 0x807b75)
  }
  return m
}
