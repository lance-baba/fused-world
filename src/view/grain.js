// A seamless, linear data texture. Channels store ridges at different scales,
// billow density and fine grain. Build once per context including the mip chain.
import { rng, clamp } from './mesh.js'
export function grain() {
  const rand = rng(40971),
    base = new Uint8Array(256 * 256 * 4)
  const f = Array.from({ length: 7 }, (_, i) => Float32Array.from({ length: 1 << (2 * i + 4) }, rand))
  function noise(x, y, i) {
    const n = 4 << i,
      r = f[i],
      mask = n - 1
    const a = x * n,
      b = y * n,
      X = Math.floor(a),
      Y = Math.floor(b),
      x0 = X & mask,
      x1 = (X + 1) & mask,
      y0 = (Y & mask) * n,
      y1 = ((Y + 1) & mask) * n
    const dx = a - X,
      dy = b - Y,
      u = dx * dx * (3 - 2 * dx),
      v = dy * dy * (3 - 2 * dy)
    return ((1 - u) * r[x0 + y0] + u * r[x1 + y0]) * (1 - v) + ((1 - u) * r[x0 + y1] + u * r[x1 + y1]) * v
  }
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      const x = i / 256,
        y = j / 256,
        o = (j * 256 + i) * 4
      const small = noise(x, y, 4) * 0.5 + noise(x, y, 5) * 0.3 + noise(x, y, 6) * 0.2
      const mid = noise(x, y, 2) * 0.45 + noise(x, y, 3) * 0.32 + small * 0.23
      const billow = noise(x, y, 0) * 0.42 + noise(x, y, 1) * 0.27 + mid * 0.31
      base[o] = 255 * mid
      base[o + 1] = 255 * small
      base[o + 2] = 255 * clamp(0.5 + 1.38 * (billow - 0.5))
      base[o + 3] = j < 128 ? 0 : 255 * rand()
    }
  twigs(base, rand)
  const chain = [base]
  for (let size = 128; size; size >>= 1) {
    const m = new Uint8Array(size * size * 4),
      prev = chain.at(-1)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        for (let c = 0; c < 4; c++) {
          const i = (y * size * 2 + x) * 8 + c
          m[(y * size + x) * 4 + c] =
            (prev[i] + prev[i + 4] + prev[i + 8 * size] + prev[i + 8 * size + 4] + 2) >> 2
        }
    chain.push(m)
  }
  return chain
}

// Two hand-shaped silhouettes in the top half of the alpha plane. The bottom
// half remains blue-sky speckle. No downloads, canvas or extra texture unit.
function twigs(bytes, r) {
  function stroke(x, y, X, Y, w, val) {
    const dx = X - x,
      dy = Y - y,
      d = Math.hypot(dx, dy) || 1
    for (let j = Math.max(0, Math.floor(Math.min(y, Y) - w)); j < Math.min(128, Math.max(y, Y) + w); j++)
      for (let i = Math.max(0, Math.floor(Math.min(x, X) - w)); i < Math.min(256, Math.max(x, X) + w); i++) {
        const a = ((i - x) * dx + (j - y) * dy) / (d * d),
          b = ((i - x) * dy - (j - y) * dx) / d
        if ((a - 0.5) ** 2 * 4 + (b * b) / (w * w) < 1) bytes[4 * (i + j * 256) + 3] = val
      }
  }
  for (let k = 0; k < 2; k++) {
    const mid = 64 + 128 * k
    stroke(mid, 2, mid, 122, 2, 138)
    for (let j = 0; j < 19; j++) {
      const y = j * 5 + 6,
        s = j % 2 ? 1 : -1,
        dx = s * (0.72 + r() * 0.31) * (1 - j * 0.026) * 52,
        dy = 11 + r() * 17
      stroke(mid, y, mid + dx, y + dy, 1, 166)
      for (let z = 0; z < 14; z++) {
        const t = z / 14,
          x = mid + t * dx,
          b = y + t * dy
        const a = k ? r() * 2.8 : r() * 1.4
        const l = 10 + r() * 14
        stroke(
          x,
          b,
          x + s * Math.cos(a) * l,
          b + Math.sin(a) * l,
          k ? 4.2 : 1.55,
          129 + Math.floor(r() * 126),
        )
      }
    }
    stroke(mid, 92, mid, 125, 1.4, 218)
  }
}
