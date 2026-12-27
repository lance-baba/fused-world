// A single RGBA texture used by all three ports. RGB contains projected
// sun height, sky visibility at street level and local window/lantern light.
// Alpha packs four transparent botanical sprays. No runtime ray marching.
import { Mesh, rng, clamp } from '../src/view/mesh.js'
import { R, land, towns } from '../src/civil/land.js'
import { quarter } from '../src/civil/vista.js'
const { floor, ceil, min, max, cos, sin, sqrt, abs, round, hypot } = Math

function port(i, out) {
  const n = 256,
    mesh = new Mesh()
  quarter(mesh, i)
  const town = towns[i],
    base = land(town.x, town.z)
  const sun = new Float32Array(n * n).fill(-12)
  const surface = new Float32Array(n * n).fill(-12)
  const glow = new Float32Array(n * n)
  const { v } = mesh
  // Project a triangle either along sunlight onto the zero plane,
  // or straight down for the local horizon and sky visibility.
  function raster(j, slant, target) {
    const point = (k) => {
      const y = v[k + 1] - R - base
      return [
        127.5 + (v[k] - town.x - slant * y) / 0.625,
        127.5 + (-v[k + 2] - town.z + 0.42 * slant * y) / 0.625,
        y,
      ]
    }
    const [x, z, h] = point(j),
      [a, b, c] = point(j + 10),
      [d, e, f] = point(j + 20)
    const det = (a - x) * (e - z) - (b - z) * (d - x)
    if (abs(det) < 0.0001) return
    for (let u = max(0, ceil(min(x, a, d))); u <= min(n - 1, floor(max(x, a, d))); u++)
      for (let w = max(0, ceil(min(z, b, e))); w <= min(n - 1, floor(max(z, b, e))); w++) {
        const l = ((u - x) * (e - z) - (w - z) * (d - x)) / det
        const r = ((w - z) * (a - x) - (u - x) * (b - z)) / det
        if (l >= 0 && r >= 0 && l + r <= 1)
          target[w * n + u] = max(target[w * n + u], h + l * (c - h) + r * (f - h))
      }
  }
  for (let j = 0; j < v.length; j += 30) {
    const k = floor(v[j + 9])
    if (k === 19 || k === 27) continue
    raster(j, 1 / 0.88, sun)
    raster(j, 0, surface)
    if ((k === 31 || k === 17) && v[j + 6] > 0.74) {
      const x = (v[j] + v[j + 10] + v[j + 20]) / 3 - town.x
      const z = -(v[j + 2] + v[j + 12] + v[j + 22]) / 3 - town.z
      const height = v[j + 1] - R - land(x + town.x, z + town.z)
      if (height > 6) continue
      const u = 127.5 + x / 0.625,
        w = 127.5 + z / 0.625
      const rad = k === 17 ? 8 : 6
      for (let a = max(0, floor(u - rad)); a <= min(255, u + rad); a++)
        for (let b = max(0, floor(w - rad)); b <= min(255, w + rad); b++) {
          const intensity = max(0, 1 - ((a - u) ** 2 + (b - w) ** 2) / (rad * rad))
          glow[b * n + a] += intensity ** 3 * (k === 17 ? 0.071 : 0.31)
        }
    }
  }
  const directions = Array.from({ length: 12 }, (_, j) => [cos((j * Math.PI) / 6), sin((j * Math.PI) / 6)])
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const j = z * n + x,
        y = land(town.x + (x - 127.5) * 0.625, town.z + (z - 127.5) * 0.625) - base
      let open = 0
      for (const [a, b] of directions) {
        let slope = 0
        for (const s of [1, 2, 3, 5, 8, 12, 18, 24, 32]) {
          const u = x + round(a * s),
            w = z + round(b * s)
          if (u < 0 || u >= n || w < 0 || w >= n) break
          slope = max(slope, (surface[w * n + u] - y - 0.12) / (s * 0.625))
        }
        open += 1 - slope / sqrt(1 + slope * slope)
      }
      const p = 4 * (x + (i % 2) * n + (z + floor(i / 2) * n) * 512)
      out[p] = round(255 * clamp((sun[j] + 12) / 64))
      out[p + 1] = round((255 * open) / 12)
      out[p + 2] = round(255 * clamp(glow[j]))
    }
}
function spray(out, id) {
  const r = rng(12785 + id),
    fir = id >= 2
  const start = (id % 2) * 256 + floor(id / 2) * 256 * 512
  function leaf(x, y, a, h, w, tone, stem = false) {
    const dx = cos(a),
      dy = sin(a),
      mx = x + dx * h * 0.5,
      my = y + dy * h * 0.5
    const width = abs(dx * h * 0.5) + w + 1,
      height = abs(dy * h * 0.5) + w + 1
    for (let i = max(3, floor(mx - width)); i <= min(252, mx + width); i++)
      for (let j = max(3, floor(my - height)); j <= min(252, my + height); j++) {
        const u = ((i - x) * dx + (j - y) * dy) / h
        if (u < 0 || u > 1) continue
        const v = ((j - y) * dx - (i - x) * dy) / w
        const border = stem ? 1 - u * 0.66 : sin(u * 3.14159) ** 0.71
        const alpha = clamp(0.5 + w * (border - abs(v)))
        const k = 4 * (start + i + j * 512) + 3
        const value = stem ? tone : tone + u * 37 + v * 39 + (abs(v) < 0.126 ? 31 : 0)
        out[k] = max(out[k], min(255, alpha * value))
      }
  }
  leaf(127, 2, 1.58, 226, 3.8, 111, true)
  for (let i = 0; i < (fir ? 21 : 15); i++) {
    const v = i / (fir ? 21 : 15)
    const side = i % 2 ? 1 : -1
    const a = Math.PI * 0.5 - side * (0.57 + r() * 0.86)
    const h = (fir ? 109 - 81 * v : 67 + 41 * sin(v * 3.14) - 37 * v) * (0.77 + 0.28 * r())
    const y = 34 + v * 181
    leaf(127, y, a, h, 1.7, 128, true)
    for (let j = 0; j < (fir ? 26 : 8); j++) {
      const f = r(),
        x = 127 + h * f * cos(a),
        z = y + h * f * sin(a)
      const dir = a + (j % 2 ? 1 : -1) * (0.52 + r() * 0.84)
      if (fir) {
        leaf(x, z, dir, 9 + r() * 24, 1.21 + r() * 1.79, 114 + r() * 96)
      } else {
        const len = 12 + r() * 27
        leaf(x, z, dir, len, 1, 130, true)
        for (let q = 0; q < 4; q++) {
          const t = r()
          leaf(
            x + t * len * cos(dir),
            z + t * len * sin(dir),
            dir + (q % 2 ? 1 : -1) * (0.32 + r()),
            8 + r() * 11,
            2.1 + r() * 2.2,
            96 + r() * 108,
          )
        }
      }
    }
  }
}
export function garden() {
  const out = new Uint8Array(512 * 512 * 4)
  for (let i = 0; i < 3; i++) port(i, out)
  for (let i = 0; i < 4; i++) spray(out, i)
  return out
}
