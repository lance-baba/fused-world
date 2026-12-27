// Build-time height sculpt. The four periodic channels are two slopes,
// cavity occlusion, and a separate billowing noise field for clouds.
import { rng, clamp } from '../src/view/mesh.js'
const { floor, round, sqrt, abs, min, max } = Math
export function stone() {
  const r = rng(4613),
    n = 512
  const noise = Float32Array.from({ length: n * n }, () => r() - 0.5)
  function sample(x, y, s) {
    x *= s
    y *= s
    const i = floor(x),
      j = floor(y),
      mask = s - 1
    const u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v)
    const l = i & mask,
      h = (i + 1) & mask,
      t = (j & mask) * n,
      d = ((j + 1) & mask) * n
    return (
      (noise[t + l] * (1 - a) + noise[t + h] * a) * (1 - b) + (noise[d + l] * (1 - a) + noise[d + h] * a) * b
    )
  }
  // Tilted plates. Warp two independent joint networks before finding
  // the nearest fracture. Both hashes wrap so the border has no join.
  function plate(x, y, w, h) {
    x *= w
    y *= h
    let first = 100,
      second = 100,
      value = 0
    for (let j = floor(y) - 1; j <= floor(y) + 1; j++)
      for (let i = floor(x) - 1; i <= floor(x) + 1; i++) {
        const id = (i & (w - 1)) + n * (j & (h - 1))
        const a = x - i - 0.5 - noise[id] * 0.9,
          b = y - j - 0.5 - noise[id + 63] * 0.81
        const d = a * a + b * b
        if (d < first) {
          second = first
          first = d
          value = noise[id + 144] * 0.34 + a * noise[id + 184] * 0.61 + b * noise[id + 218] * 0.54
        } else second = min(second, d)
      }
    const edge = sqrt(second) - sqrt(first)
    return value - 0.32 * max(0, 1 - edge * 9) ** 2 - 0.081 * max(0, 1 - edge * 2)
  }
  const map = new Float32Array(n * n),
    out = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const u = (i % n) / n,
      v = floor(i / n) / n
    let dx = 0,
      dy = 0,
      f = 0,
      cloud = 0
    for (let s = 4; s <= 256; s *= 2) {
      const a = sample(u, v, s),
        b = sample(u + 0.39, v + 0.42, s)
      dx += (a * 0.42) / s
      dy += (b * 0.37) / s
      f += ((abs(a) - 0.19) * 1.9) / s ** 0.7
      cloud += ((0.17 - abs(b)) * 2.45) / s ** 0.56
    }
    const x = u + dx * 0.55,
      y = v + dy * 0.63
    map[i] = plate(x, y, 8, 4) + 0.31 * plate(x, y, 16, 32) + f + 0.042 * noise[i]
    out[i * 4 + 3] = round(255 * clamp(0.5 + cloud + sample(u, v, 4) * 0.43))
  }
  for (let i = 0; i < n * n; i++) {
    const tap = (x, y) => map[((i + x) & 511) + ((i + 512 * y) & (511 * 512))]
    const slope = (x, y) =>
      round(
        127.5 +
          125 * Math.tanh(6 * (tap(-x, -y) - tap(x, y)) + 1.75 * (tap(-3 * x, -3 * y) - tap(3 * x, 3 * y))),
      )
    out[i * 4] = slope(1, 0)
    out[i * 4 + 1] = slope(0, 1)
    let trough = 0
    for (const j of [2, 6, 16])
      trough += max(0, (tap(-j, 0) + tap(j, 0) + tap(0, -j) + tap(0, j)) * 0.25 - map[i])
    out[i * 4 + 2] = round(clamp(0.79 + map[i] * 0.36 - trough * 0.55) * 255)
  }
  return out
}
