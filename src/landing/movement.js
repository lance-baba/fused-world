// Visual follow-through runs on the same fixed steps as the input trail.
// No wall clock, GPU readback, or new save fields. Nothing here controls
// travel speed, spending, action completion or item ownership.
import { clamp } from '../view/mesh.js'
import { distance } from './surface.js'

export function follow(p, before, angle, origin) {
  const m = (p.motion ??= { gait: 0, dash: 0, turn: 0, water: 0, rest: 1, release: null, wave: null })
  const work = p.night?.work
  const speed = Math.hypot(p.vx, p.vz)
  const chase = (a, b, step) => a + clamp(b - a, -step, step)
  m.gait = chase(m.gait, clamp(speed / 2.88), 0.124)
  m.dash = chase(m.dash, clamp((speed - 3.48) / 2.87), 0.12)
  m.turn = chase(m.turn, clamp((p.angle - angle) / 0.27, -1, 1), 0.195)
  m.water = chase(m.water, +p.swim, 0.085)
  m.rest = chase(m.rest, work || !p.grounded ? 0 : 1 - clamp(speed / 2.88), 0.049)
  // A cancelled action releases immediately in the rules. Keep just the
  // contact phase of the previous task while the arms and knees recover.
  if (work || (m.release && p.tick >= m.release.until)) m.release = null
  else if (before && before.elapsed < before.total) {
    m.release = {
      type: before.type,
      phase: before.elapsed / before.total,
      angle,
      n: origin,
      until: p.tick + 14,
    }
  }
  // Start waving on the actual approach, even on a skipped render frame.
  if (p.night?.flower && p.night.visitor && !p.night.vale?.worker) {
    const gap = distance(p.n, p.night.visitor.n) * p.radius
    if (gap > 5.8) m.wave = null
    else if (gap < 4.6 && m.wave === null) m.wave = p.tick
  }
}
