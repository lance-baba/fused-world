import { land, buildings, towns } from './land.js'
import { stand } from './flora.js'
import { clamp, rng } from '../view/mesh.js'
// R and G are elevation before/after excavation in the inner valley. B stores
// directional occlusion. Four independent botanical masks share the alpha plane.
export function field(plates = PLATES, garden = GARDEN) {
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
  // Include the crowns in the sun-horizon sweep, leaving broken
  // patches of light between the trunks. No per-frame tree shadow pass.
  for (const sector of [5, 6, 9, 10])
    stand(sector, (x, h, z, size) => {
      const u = round(x / 1.5 + 255.5),
        v = round(z / 1.5 + 255.5)
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) {
          const i = u + a + (v + b) * n
          if (u + a < 0 || u + a >= n || v + b < 0 || v + b >= n) continue
          const crown = size * (0.76 - 0.082 * (a * a + b * b))
          shade[i] = max(shade[i], h + crown)
        }
    })
  for (const town of towns)
    for (const offset of [-44, -22, 22, 44]) {
      const x = town.x + offset,
        z = town.z - 6
      const u = round(x / 1.5 + 255.5),
        v = round(z / 1.5 + 255.5)
      const size = 5 + rng(67 + offset / 11)() * 10
      if (u < 5 || u >= n - 5 || v < 5 || v >= n - 5) continue
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const i = u + a + (v + b) * n
          const crown = size * (0.91 - (5 * (a * a + b * b)) / (size * size))
          shade[i] = max(shade[i], land(x, z) + crown)
        }
    }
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
  line(128, 4, 126, 85, 3.4, 109)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      rad = 42 + 44 * r()
    const x = 128 + cos(a) * rad,
      z = 154 + sin(a) * rad * 0.85
    const forkX = 124 + (x - 124) * 0.54,
      forkZ = 58 + (z - 58) * 0.52
    line(126, 46 + 22 * r(), forkX, forkZ, 1.82, 102)
    line(forkX, forkZ, x, z, 1.23, 116)
    for (let j = 0; j < 14; j++) {
      const dir = j * 2.4 + i,
        len = 33 * Math.sqrt(r()),
        u = x + len * cos(dir),
        v = z + len * sin(dir) * 0.73
      line(x, z, u, v, 0.9, 123)
      // Small sprays of individually angled leaves, dark within each
      // branch and brighter along the upper and sun-facing edges.
      const exposure = 136 + 52 * r() + 0.93 * (v - z) + 0.57 * (u - x)
      for (let k = 0; k < 36; k++) {
        const f = r() * 6.28,
          d = 14 * Math.sqrt(r()),
          px = u + cos(f) * d,
          py = v + sin(f) * d * 0.75
        line(
          px,
          py,
          px + cos(f) * 3,
          py + sin(f) * 4 - 1,
          0.8 + 0.75 * r(),
          clamp(exposure + 46 * r() + 2 * (py - v), 101, 255),
        )
      }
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
  const decode = (data) => {
    const raw = atob(data)
    if (raw.length !== base.length) throw Error('场景纹理尺寸错误')
    const stone = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) stone[i] = raw.charCodeAt(i)
    return mipmap(stone)
  }
  return [mipmap(base), decode(plates), decode(garden)]
}
export function mipmap(base) {
  const n = 512,
    { floor } = Math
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
