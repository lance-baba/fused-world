// QA / capture only. A normal second morning, then a player-picked site.
// No terrain, time, inventory or actor overrides.
import { trip, complete, approach, use, wait } from './first-night.js'
import { bearing, nearbyAction } from '../src/landing/night.js'
import { distance } from '../src/landing/surface.js'
import { CLEAR } from '../src/landing/tide.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
function walk(g, n, stop = 0.55) {
  const p = g.p
  for (let i = 0; i < 3000; i++) {
    const yaw = bearing(p, n)
    if (distance(p.n, n) * g.site.radius < stop) {
      wait(g, 15, { yaw })
      return
    }
    wait(g, 1, { yaw, z: 1, run: true })
  }
  throw Error('blocked ' + distance(p.n, n) * g.site.radius + ' ' + JSON.stringify(p.n))
}
function face(g, n, extra = {}) {
  wait(g, 16, { yaw: bearing(g.p, n), pitch: 0.34, range: 6.2, ...extra })
}
function interact(g, key) {
  approach(g, key)
  use(g)
}
export function valeRun(key = 'delivery', extra = null) {
  const g = complete(trip(42, true), 'pod'),
    s = g.p.night,
    v = s.vale
  const at = g.site.at
  interact(g, 'visitor')
  wait(g, 190)
  interact(g, 'log')
  interact(g, 'store')
  wait(g, CLEAR - s.tide.age)
  interact(g, 'spring')
  interact(g, 'store')
  interact(g, 'ridge')
  interact(g, 'ridge')
  wait(g, 1080)
  interact(g, 'ridge')
  if (extra) {
    g.upgrade(true, true, true, true, true, true)
    wait(g, 1, g.input)
    extra(g, 'shellChart')
  }
  walk(g, at(3, -1.4))
  face(g, at(-3, -2))
  if (key === 'survey') return g
  wait(g, 1, { yaw: g.input.yaw, build: true })
  if (key === 'preview') return g
  use(g)
  walk(g, at(2, -8))
  face(g, at(2, -15))
  if (key === 'soil') return g
  wait(g, 1, { yaw: g.input.yaw, build: true })
  use(g)
  if (key === 'sown') return g
  approach(g, 'barn')
  use(g)
  face(g, v.field.n, { range: 7.3, pitch: 0.41 })
  if (key === 'farm') return g
  if (['village', 'caravan', 'harvest'].includes(key)) {
    walk(g, at(-2.33, -6.14))
    face(g, at(0.45, -6.4), { pitch: 0.412, range: 5.9 })
  }
  for (let i = 0; i < 2200 && !v.stock; i++) {
    if (key === 'village' && v.growth === 1440) return g
    if (key === 'caravan' && v.worker?.phase === 'back' && distance(v.worker.n, v.edge) * g.site.radius > 1.7)
      return g
    wait(g, 1, g.input)
  }
  if (!v.stock) throw Error('no delivery ' + JSON.stringify(v))
  if (key === 'harvest') {
    wait(g, 50, g.input)
    return g
  }
  if (key === 'delivery') return g
  use(g)
  walk(g, v.lodge.n, v.lodge.r + 0.8)
  face(g, v.lodge.n)
  if (extra) extra(g, 'ropeCache')
  if (key === 'lodge') return g
  use(g)
  walk(g, v.mill.n, key === 'hills' ? 10 : v.mill.r + 0.8)
  if (key === 'hills') walk(g, at(80, -122))
  face(g, v.mill.n, { pitch: key === 'hills' ? -0.128 : -0.118, range: 7.99 })
  if (extra) extra(g, 'millCache')
  if (key === 'hills' || key === 'mill') return g
  use(g)
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p45/walks'
  mkdirSync(dir, { recursive: true })
  for (const k of process.argv.slice(3)) {
    const g = valeRun(k)
    writeFileSync(dir + '/' + k + '.json', JSON.stringify(g.export()) + '\n')
    console.log(k, g.p.tick, g.p.travel, nearbyAction(g.p, g.map)?.type, g.p.events.slice(-1))
  }
}
