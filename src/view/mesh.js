// Small, flat-shaded triangle batches. Local +Y is always up.
export const { sin, cos, PI, abs, sqrt, min, max, pow, hypot, floor } = Math,
  TAU = 2 * PI
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const rng = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export function rgb(n) {
  return [n >> 16, (n >> 8) & 255, n & 255]
}
export function mix(a, b, t) {
  a = rgb(a)
  b = rgb(b)
  return a.reduce((c, v, i) => (c << 8) | clamp(v + (b[i] - v) * t, 0, 255), 0)
}
export const plus = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]]
export const mul = (p, k) => [p[0] * k, p[1] * k, p[2] * k]
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const unit = (a) => mul(a, 1 / (hypot(...a) || 1))
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const surface = (x, z, h = 0) => mul(unit([x, 100, z]), 100 + h)
export function basis(up) {
  const right = unit(cross(up, abs(up[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1]))
  return [right, up, cross(right, up)]
}
export function frame(at, yaw = 0) {
  const [r, u, z] = basis(unit(at)),
    c = cos(yaw),
    s = sin(yaw)
  const x = plus(mul(r, c), mul(z, -s)),
    f = plus(mul(r, s), mul(z, c))
  return (a, b, d) => [
    at[0] + x[0] * a + u[0] * b + f[0] * d,
    at[1] + x[1] * a + u[1] * b + f[1] * d,
    at[2] + x[2] * a + u[2] * b + f[2] * d,
  ]
}
export class Mesh {
  constructor() {
    this.v = []
    this.f = (...p) => p
    this.up = [0, 1, 0]
  }
  local(p, a = 0) {
    this.f = frame(p, a)
    this.up = unit(p)
    return this
  }
  tri(a, b, c, color, k = 0, toward = null) {
    let n = unit(cross(sub(b, a), sub(c, a)))
    if (toward && dot(toward, n) < 0) n = mul(n, -1)
    const r = (color >> 16) / 255,
      g = ((color >> 8) & 255) / 255,
      l = (color & 255) / 255
    for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], r, g, l, k)
  }
  quad(a, b, c, d, color, k, toward) {
    this.tri(a, b, c, color, k, toward)
    this.tri(a, c, d, color, k, toward)
  }
  rect(x, y, z, w, h, d, c, k = 0) {
    let f = this.f,
      a = w / 2,
      b = d / 2,
      s = y - h / 2,
      t = y + h / 2
    const p = [f(x - a, s, z + b), f(x + a, s, z + b), f(x + a, s, z - b), f(x - a, s, z - b)]
    const q = [f(x - a, t, z + b), f(x + a, t, z + b), f(x + a, t, z - b), f(x - a, t, z - b)]
    this.quad(...q, c, k)
    this.quad(p[3], p[2], p[1], p[0], c, k)
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      this.quad(p[i], p[j], q[j], q[i], c, k)
    }
  }
  ring(x, y, z, rx, rz, n, off = 0) {
    const a = []
    for (let i = 0; i < n; i++) {
      let q = (i * TAU) / n + off
      a.push(this.f(x + sin(q) * rx, y, z + cos(q) * rz))
    }
    return a
  }
  join(a, b, c, k = 0) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      if (a[i] !== a[j]) this.tri(a[i], a[j], b[i], c, k)
      if (b[i] !== b[j]) this.tri(a[j], b[j], b[i], c, k)
    }
  }
  cone(x, y, z, r, h, c, n = 6, top = 0, k = 0) {
    this.join(
      this.ring(x, y, z, r, r, n),
      top ? this.ring(x, y + h, z, top, top, n) : Array(n).fill(this.f(x, y + h, z)),
      c,
      k,
    )
  }
  ball(x, y, z, w, h, d, c, n = 6, k = 0) {
    const a = this.ring(x, y - h * 0.29, z, w, d, n),
      b = this.ring(x, y + h * 0.44, z, w * 0.86, d * 0.86, n, 1.7 / n)
    this.join(Array(n).fill(this.f(x, y - h, z)), a, c, k)
    this.join(a, b, c, k)
    this.join(b, Array(n).fill(this.f(x, y + h, z)), c, k)
  }
  rod(a, b, r, c, n = 5, k = 0) {
    let p = this.f(...a),
      q = this.f(...b),
      [x, , z] = basis(unit(sub(q, p)))
    const ring = (pos) =>
      Array.from({ length: n }, (_, i) =>
        plus(pos, plus(mul(x, r * sin((TAU * i) / n)), mul(z, r * cos((TAU * i) / n)))),
      )
    this.join(ring(p), ring(q), c, k)
  }
}
