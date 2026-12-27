import { cell, X, Z, check, designs } from './world.js'
import * as classic from './classic.js'
// A gesture proposes work, never commits it. Every segment still uses
// the regular timed job and is revalidated on the simulation tick.
export function line(g, from, to, k, r) {
  const a = from ?? to,
    dx = X(to) - X(a),
    dz = Z(to) - Z(a),
    vertical = Math.abs(dz) >= Math.abs(dx)
  const n = 1 + (k === 8 ? 0 : Math.min(6, Math.abs(vertical ? dz : dx) / 2))
  const cells = Array.from({ length: n }, (_, j) =>
    cell(X(a) + (vertical ? 0 : 2 * j * Math.sign(dx)), Z(a) + (vertical ? 2 * j * Math.sign(dz) : 0)),
  )
  const wood = n * designs[k][1],
    stone = n * designs[k][2]
  const checkCell = g.river ? check : classic.check
  let error = ''
  for (const i of cells) {
    error = checkCell(g, i, k, r)
    if (error) break
  }
  if (!error && k !== 8 && Object.keys(g.structures).length + n > 120) error = '位置不足'
  if (!g.creative && (wood > g.wood || stone > g.stone)) error = '材料不足'
  return { i: cells[0], k, r, error, cells, wood, stone }
}
