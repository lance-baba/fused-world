// Repeatable geographic checks, separate from the 10-world render sweep.
import assert from 'node:assert/strict'
import { trip, complete } from './first-night.js'
import { distance } from '../src/landing/surface.js'
const distances = { ridge: [], lodge: [], mill: [] }
for (let seed = 1; seed <= 100; seed++) {
  const g = trip(seed, true),
    s = g.p.night
  assert(s.tide && s.vale?.lodge && s.vale?.mill, 'seed ' + seed)
  for (const key of Object.keys(distances)) {
    const o = s.nodes.find((o) => o.key === key)
    const R = g.site.radius
    const metres = 2 * R * Math.asin(distance(g.site.n, o.n) / 2)
    distances[key].push(metres)
    assert(g.site.sample(o.n).ground > R + (key === 'ridge' ? s.tide.peak : 0))
  }
  complete(g, 'camp')
  assert(s.done && s.visitor, 'seed ' + seed)
}
for (const [key, d] of Object.entries(distances)) {
  console.log(key, d.length, 'worlds', Math.min(...d).toFixed(1), '-', Math.max(...d).toFixed(1), 'm')
}
