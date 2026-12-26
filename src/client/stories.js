import { Session } from '../core/session.js'
import { memoryCamera } from './book.js'

// Pick the first reciprocated kindness after running this world with no
// construction, no player and no camera. There may be no such pair.
export function encounters(seed, end) {
  const r = new Session(seed)
  r.run(end)
  const second = r.events.find((e) => e.reason === 'kindness')
  const first = second && r.events.find((e) => e.id === second.cause)
  if (!first) return null
  const pair = [first, second]
  const camera = []
  for (const e of pair)
    for (const t of [Math.max(0, e.tick - 45), Math.min(end, e.tick + 67)]) {
      if (camera.length && camera.at(-1)[0] >= t) continue
      const v = memoryCamera(e, r.state, t)
      camera.push([t, v.zoom, 0.67, 0.62, v.yaw, v.tilt, v.x, v.z])
    }
  return { take: r.export(camera), pair }
}
