// Keep only the projected triangles of permanent rocks and the broken hull.
// Small spatial cells avoid querying a whole canyon on every camera probe.
import { R } from './land.js'
const cell = (x) => Math.floor(x / 6)
const key = (i, j) => i * 1024 + j
export function ledges() {
  const cells = new Map()
  function collect(v, hull = false) {
    for (let i = 0; i < v.length; i += 30) {
      if (!hull && v[i + 9] !== 18) continue
      const x = v[i],
        z = -v[i + 2],
        y = v[i + 1] - R
      if (hull && z < 300) continue // crop rows packed alongside the wreck
      const a = v[i + 10] - x,
        b = -v[i + 12] - z,
        c = v[i + 20] - x,
        d = -v[i + 22] - z
      const det = a * d - b * c
      if (Math.abs(det) < 1e-6) continue
      const face = [
        x,
        z,
        d / det,
        -c / det,
        -b / det,
        a / det,
        y,
        v[i + 11] - v[i + 1],
        v[i + 21] - v[i + 1],
        hull,
      ]
      for (let u = cell(x + Math.min(0, a, c)); u <= cell(x + Math.max(0, a, c)); u++)
        for (let w = cell(z + Math.min(0, b, d)); w <= cell(z + Math.max(0, b, d)); w++) {
          const id = key(u, w)
          if (!cells.has(id)) cells.set(id, [])
          cells.get(id).push(face)
        }
    }
  }
  function surface(x, z, below, top) {
    const list = cells.get(key(cell(x), cell(z)))
    if (!list) return below
    for (const f of list) {
      const u = x - f[0],
        w = z - f[1],
        s = u * f[2] + w * f[3]
      if (s < 0 || s > 1) continue
      const t = u * f[4] + w * f[5]
      if (t < 0 || t + s > 1) continue
      const h = f[6] + s * f[7] + t * f[8]
      // High, open ribs allow walking underneath.
      if (h > below && (!f[9] || h <= top)) below = h
    }
    return below
  }
  return { collect, surface }
}
