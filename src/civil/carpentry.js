import { Mesh, cos, sin } from '../view/mesh.js'
import { at, up } from './land.js'
export const slate = 0x344552,
  iron = 0x152b38,
  ivory = 0xf3ebce,
  amber = 0xff9c24,
  teal = 0x227f80,
  brass = 0xd57831
// North maps to -Z. Restore winding for primitives defined in local space.
// Rods derive their own orientation from their already transformed endpoints.
function rect(x, y, z, w, h, d, c, k) {
  Mesh.prototype.rect.call(this, x, y, z, -w, h, d, c, k)
}
function ring(x, y, z, w, d, n, a = 0) {
  return Mesh.prototype.ring.call(this, x, y, z, -w, d, n, -a)
}
export function local(m, x, y, z, a = 0) {
  const c = cos(a),
    s = sin(a)
  m.f = (u, v, w) => at(x + c * u + s * w, y + v, z - s * u + c * w)
  m.up = up
  m.rect = rect
  m.ring = ring
}
// The two heights of each glass panel encode a continuous lantern profile.
export function lantern(m, x, y, z, r, h, c, n = 6) {
  const first = m.v.length
  m.cone(x, y, z, r, h, c, n, r * 0.87, 17)
  const middle = m.f(x, y + h * 0.5, z)[1]
  for (let j = first; j < m.v.length; j += 10) m.v[j + 9] += m.v[j + 1] < middle ? 0.25 : 0.75
}
