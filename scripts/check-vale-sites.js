// Repeatable geographic checks, separate from the 10-world render sweep.
import assert from 'node:assert/strict'
import { trip, complete } from './first-night.js'
import { distance } from '../src/landing/surface.js'
import { escapeRoute, depth } from '../src/landing/surge.js'
import { padSite, boardingRoute } from '../src/landing/ark.js'
import { neighbourhood } from '../src/landing/households.js'
let minPad = Infinity,
  longest = 0,
  steepest = 0,
  crew = 0
let high = 0,
  pairs = 0,
  lots = 0,
  dry = 0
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
  const peak = s.tide.peak + 1.3,
    path = escapeRoute(g.site, g.map, s, s.visitor.n, peak)
  assert(path.length > 1, 'no refuge on ' + seed)
  if (!depth(g.site, path.at(-1), peak)) high++
  const village = neighbourhood(g.site, g.map, { ...s, storm: { path, peak } })
  if (village.homes.length === 2) pairs++
  assert.equal(village.homes.length, 2, 'missing home ' + seed)
  for (const a of village.homes) {
    lots++
    if (!depth(g.site, a.lot.n, peak)) dry++
    assert(depth(g.site, a.lot.n, peak) <= a.lot.rise)
    assert(depth(g.site, a.trail.at(-1), peak) <= a.lot.rise)
    for (let k = 1; k < a.trail.length; k++) {
      assert(distance(a.trail[k - 1], a.trail[k]) * g.site.radius < 1.27)
      assert(Math.abs(g.site.sample(a.trail[k]).ground - g.site.sample(a.trail[k - 1]).ground) <= 0.51)
    }
  }
  // Survey a future launch site with both households at the new doors.
  // This is a geometric check, not 100 full campaigns.
  const surveyed = {
    ...s,
    storm: { path, peak, haven: { key: 'haven', r: 1.35, n: path.at(-1) } },
    district: { homes: village.homes.map((h) => ({ ...h, n: h.trail.at(-1) })) },
  }
  const pad = padSite(surveyed, g.site, g.map)
  assert(pad.floor > 0, 'wet slipway on ' + seed)
  minPad = Math.min(minPad, pad.floor)
  for (const o of [s.visitor, ...surveyed.district.homes]) {
    const trail = boardingRoute(surveyed, g.site, g.map, o.n, pad)
    assert(distance(trail.at(-1), pad.n) * g.site.radius < 2.18, 'unreachable ramp on ' + seed)
    let length = 0
    for (let i = 1; i < trail.length; i++) {
      const step = distance(trail[i - 1], trail[i]) * g.site.radius
      assert(step < 1.1, 'unrouted transfer on ' + seed)
      length += step
      const dh = Math.abs(g.site.sample(trail[i - 1]).ground - g.site.sample(trail[i]).ground)
      assert(dh < 0.65, 'too steep on ' + seed)
      steepest = Math.max(steepest, dh)
    }
    assert(length < 40, 'long boarding walk on ' + seed)
    longest = Math.max(longest, length)
    crew++
  }
  for (let j = 1; j < path.length; j++) {
    assert(distance(path[j - 1], path[j]) * g.site.radius < 1.27)
    assert(Math.abs(g.site.sample(path[j]).ground - g.site.sample(path[j - 1]).ground) <= 0.51)
  }
}
for (const [key, d] of Object.entries(distances)) {
  console.log(key, d.length, 'worlds', Math.min(...d).toFixed(1), '-', Math.max(...d).toFixed(1), 'm')
}
console.log('100 resident escape routes,', high, 'on high ground,', 100 - high, 'floating')
console.log(pairs, 'pairs,', lots, 'lots,', dry, 'dry')
console.log(
  'Dry pads, minimum height',
  minPad,
  'crew routes',
  crew,
  'longest',
  longest,
  'max climb',
  steepest,
)
