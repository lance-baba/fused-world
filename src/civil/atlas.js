import { land, buildings } from './land.js'
import { clamp, rng } from '../view/mesh.js'
// R and G are elevation before/after excavation in the inner valley. B stores
// directional occlusion. Four independent botanical masks share the alpha plane.
export function field() {
  const n = 512,
    base = new Uint8Array(n * n * 4),
    y = new Float32Array(n * n),
    shade = new Float32Array(n * n)
  const { min, max, sin, cos, round, floor, ceil, hypot } = Math
  const encode = (h) => round(clamp((h + 20) * 3, 0, 255))
  for (let v = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      const x = (u - 255.5) * 1.5,
        z = (v - 255.5) * 1.5,
        i = u + v * n
      const h = land(x, z)
      y[i] = h
      base[i * 4] = encode(h)
      base[i * 4 + 1] = encode(x < 0 && z > 15 && z < 90 ? land(x, z, 1) : h)
    }
  shade.set(y)
  for (const b of buildings) {
    const h = land(b.x, b.z) + b.h + 1.6
    for (let v = floor((b.z - b.d) / 1.5) + 256; v < ceil((b.z + b.d) / 1.5) + 256; v++)
      for (let u = floor((b.x - b.w) / 1.5) + 256; u < ceil((b.x + b.w) / 1.5) + 256; u++)
        if (u >= 0 && u < n && v >= 0 && v < n) shade[u + v * n] = h
  }
  for (let v = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      const i = u + v * n
      let block = -50
      for (let j = 1; j < 79 && u + j < n && v - round(j * 0.42) >= 0; j += j < 12 ? 1 : 4) {
        const s = shade[i + j - round(j * 0.42) * n] - y[i] - j * 1.36
        block = max(block, s / (2 + j * 0.21))
      }
      base[4 * i + 2] = round(255 * (1 - 0.67 * clamp(0.42 + block * 0.7)))
    }
  const r = rng(865143)
  let ox = 0,
    oz = 0
  function dab(x, z, rad, b) {
    for (let a = max(1, floor(x - rad)); a <= min(254, x + rad); a++)
      for (let c = max(1, floor(z - rad)); c <= min(254, z + rad); c++) {
        let k = 4 * (ox + a + (oz + c) * n) + 3
        const mask = clamp(rad + 0.34 - hypot(a - x, c - z))
        base[k] = max(base[k], b * mask)
      }
  }
  function line(a, b, c, d, w, t) {
    const l = ceil(hypot(c - a, d - b))
    for (let j = 0; j <= l; j++) dab(a + ((c - a) * j) / l, b + ((d - b) * j) / l, w, t)
  }
  // Fir, open broadleaf canopy, bracken and a clump of meadow grass.
  line(128, 4, 128, 241, 2.2, 132)
  for (let j = 0; j < 98; j++) {
    const z = 40 + r() * 198,
      w = (246 - z) * (0.21 + 0.35 * r()) * (r() < 0.5 ? -1 : 1)
    line(128, z, 128 + w, z - 15, 1.1, 132)
    for (let i = 0; i < 22; i++) {
      const f = r(),
        x = 128 + w * f,
        h = z - 15 * f + r() * 8
      line(x, h, x + w * 0.09, h + 4 + r() * 9, 0.72 + r() * 0.9, 118 + r() * 133)
    }
  }
  ox = 256
  for (let i = 0; i < 22; i++) {
    const ang = r() * 6.283,
      dd = Math.sqrt(r()),
      x = 128 + Math.cos(ang) * dd * 87,
      z = 145 + Math.sin(ang) * dd * 76
    line(128, 6, 128, 69, 4, 126)
    line(128, 64, x, z, 1.8, 126)
    for (let j = 0; j < 57; j++) {
      const a = r() * 6.28,
        d = r() ** 0.5
      dab(x + d * cos(a) * 38, z + d * sin(a) * 34, 1 + r() * 3.8, 110 + r() * 100 + sin(a) * 35)
    }
  }
  ox = 0
  oz = 256
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.314 + 0.14 * r(),
      w = sin(a) * 117,
      h = cos(a) * 175 + 49
    for (let i = 0; i < 30; i++) {
      const f = i / 30,
        x = 128 + w * f,
        z = 8 + h * f - 32 * f * f
      line(x, z, 128 + w * (f + 0.034), 8 + h * (f + 0.034) - 32 * (f + 0.034) ** 2, 1.5, 212)
      for (let s of [-1, 1]) {
        const len = sin(f * 3.14) * (0.5 + r() * 0.5) * 19
        line(
          x,
          z,
          x + len * (cos(a) * s + sin(a) * 0.6),
          z + len * (cos(a) * 0.6 - sin(a) * s),
          1.4,
          147 + 95 * r(),
        )
      }
    }
  }
  ox = 256
  for (let i = 0; i < 142; i++) {
    const x = 32 + 192 * r(),
      z = 43 + r() * 195,
      dx = (x - 128) * 0.23 + r() * 16 - 8,
      b = 95 + r() * 152
    line(x, 3, x + dx * 0.3, z * 0.66, 1.8, b)
    line(x + dx * 0.3, z * 0.66, x + dx, z, 0.94, b)
  }
  const chain = [base]
  for (let s = n / 2; s; s >>= 1) {
    const p = chain.at(-1),
      next = new Uint8Array(s * s * 4)
    for (let i = 0; i < s * s; i++) {
      const j = (i + floor(i / s) * s) * 8
      for (let c = 0; c < 4; c++)
        next[4 * i + c] = (p[j + c] + p[j + c + 4] + p[j + c + s * 8] + p[j + c + s * 8 + 4] + 2) >> 2
    }
    chain.push(next)
  }
  return chain
}
