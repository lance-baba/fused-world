// A preview and a confirmation are separate inputs. Keep the same contract
// for a human tapping the card and a local player tapping a visible marker.
import { plots, quote, risk, wet, place, cost } from '../core/basin.js'
import { pos } from '../view/planet.js'
export function markerPoint(project, x, z, h, height) {
  const p = project(pos(x, z, h))
  return p.shown && p.y >= 104 && p.y <= height - 97 ? p : null
}
export function offer(state, id) {
  const msg = quote(state, id)
  const canMove = state.homes.some(risk) && !risk(id)
  const moved = canMove && (wet(state) || state.homes.length === 8)
  return { name: place(id), wood: cost(id), water: 2, warning: risk(id), msg, canMove, moved }
}
export function visibleHouses(project, s, w, h) {
  return s.homes.flatMap((id) => {
    const q = project(pos(...plots[id], 1.85))
    if (!q.shown || q.x < 18 || q.x > w - 18 || q.y < 103 || q.y > h - 100) return []
    return [{ id, q, wet: risk(id) && wet(s) }]
  })
}
export function building(state, id, move = false) {
  const { msg, canMove, moved } = offer(state, id)
  if (msg || (move && (!canMove || moved))) throw Error(msg || '当前不能迁居')
  return { type: 'build', plot: id, move }
}
