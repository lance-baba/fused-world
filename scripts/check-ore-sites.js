// Geometry only. Build the flood path and housing footprint for each seed.
// This does not simulate a player's route across all one hundred planets.
import assert from 'node:assert/strict'
import { trip, complete } from './first-night.js'
import { distance, nearbyObstacles, offset } from '../src/landing/surface.js'
import { escapeRoute } from '../src/landing/surge.js'
import { neighbourhood } from '../src/landing/households.js'
import { discover } from '../src/landing/forge.js'
let min = Infinity,
  max = 0,
  one = 0,
  maxKiln = 0
for (let seed = 1; seed <= 100; seed++) {
  const g = trip(seed, true),
    { site, map, p } = g,
    s = p.night
  complete(g, 'camp')
  const peak = s.tide.peak + 1.3,
    path = escapeRoute(site, map, s, s.visitor.n, peak)
  s.storm = { peak, path }
  s.district = neighbourhood(site, map, s)
  const m = discover(p, site, map)
  assert(m, 'missing forge on ' + seed)
  const { goal, forge } = m,
    r = site.radius
  assert(map.ore[goal.id] > 0 && !site.clear.has(goal.id))
  const range = 2 * r * Math.asin(distance(p.n, goal.n) / 2)
  min = Math.min(min, range)
  max = Math.max(max, range)
  maxKiln = Math.max(maxKiln, r * distance(goal.n, forge.n))
  if (map.ore[goal.id] === 1) one++
  assert(nearbyObstacles(site, map, goal.n).some((c) => c.id === goal.id && c.rock))
  const apron = offset(forge.n, forge.f, 0, 2.15, r)
  assert(site.sample(forge.n).ground >= r + 1)
  assert(Math.abs(site.sample(apron).ground - site.sample(forge.n).ground) < 0.67)
  for (const o of [...nearbyObstacles(site, map, forge.n), ...s.nodes]) {
    if (o !== forge && !s.cut[o.id]) assert(distance(o.n, forge.n) * r > o.r + 1.85)
  }
  for (const h of s.district.homes) assert(distance(h.lot.n, forge.n) * r > 4.2)
  for (const n of path) assert(distance(n, forge.n) * r > 2.85)
}
console.log(
  '100/100 deposits and dry hearths, metres',
  min.toFixed(1),
  max.toFixed(1),
  'small finds',
  one,
  'max reach to kiln',
  maxKiln.toFixed(1),
)
