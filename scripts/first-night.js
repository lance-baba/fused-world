// Deterministic QA walks for both paths. Only use normal player controls.
// This is a test fixture, not an autonomous player's observation interface.
import { create } from '../src/land/world.js'
import { Journey, rest } from '../src/landing/journey.js'
import { landfall, distance, LARGE } from '../src/landing/surface.js'
import { bearing, nearbyAction } from '../src/landing/night.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function trip(seed = 42, wide = false) {
  const map = create(seed, 'survival')
  return new Journey(landfall(map, wide ? LARGE : 100), map, seed)
}
export function wait(g, n, extra = {}) {
  for (let i = 0; i < n; i++) g.advance({ ...rest(), ...extra })
}
export function approach(g, key) {
  const p = g.p,
    node = p.night.nodes.find((o) => o.key === key)
  for (let t = 0; t < 420; t++) {
    const a = bearing(p, node.n)
    const d = distance(p.n, node.n) * g.site.radius - node.r
    if (d < 0.95 && nearbyAction(p, g.map)?.target.key === key) {
      wait(g, 12, { yaw: a })
      if (nearbyAction(p, g.map)?.target.key === key) return
    }
    // Steer around the hull and shrubs when cutting across the meadow.
    let steer = 0
    for (const o of p.night.nodes) {
      if (o === node || (p.night.empty[o.key] && o.key !== 'bush')) continue
      const m = distance(p.n, o.n) * g.site.radius
      const angle = bearing(p, o.n) - a
      const forward = m * Math.cos(angle),
        across = m * Math.sin(angle)
      if (forward > 0 && forward < d + node.r && Math.abs(across) < o.r + 0.12 && m < o.r + 1.6)
        steer =
          -(Math.sign(across) || 1) *
          Math.min(
            1.45,
            Math.asin(Math.min(1, (o.r + 0.14) / m)) - Math.abs(Math.atan2(across, forward)) + 0.1,
          )
    }
    g.advance({ ...rest(), z: 1, yaw: a + steer })
  }
  throw Error('seed ' + g.seed + ' cannot approach ' + key + ' from ' + JSON.stringify(p.events.at(-1)))
}
export function use(g) {
  const near = nearbyAction(g.p, g.map)
  if (!near || near.reason) throw Error(g.seed + ' blocked ' + JSON.stringify(near))
  const yaw = bearing(g.p, near.target.n)
  g.advance({ ...rest(), use: true, yaw })
  while (g.p.night.work) g.advance({ ...rest(), yaw })
}
export function complete(g, route, before = () => {}) {
  for (const key of [
    'pod',
    'pod',
    'bush',
    'branch',
    ...(route === 'camp' ? ['log'] : []),
    'spring',
    route,
    ...(route === 'camp' ? ['camp'] : []),
    route,
  ]) {
    approach(g, key)
    before(g, nearbyAction(g.p, g.map).type)
    use(g)
  }
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p42'
  mkdirSync(dir, { recursive: true })
  for (const route of ['pod', 'camp']) {
    const g = complete(trip(), route, (g, type) => {
      writeFileSync(dir + '/before-' + route + '-' + type + '.json', JSON.stringify(g.export()) + '\n')
    })
    wait(g, 100, { yaw: g.input.yaw })
    writeFileSync(dir + '/' + route + '.json', JSON.stringify(g.export()) + '\n')
    console.log(
      route,
      g.p.events.filter((e) => e.type !== 'begin').map((e) => e.type + ' ' + e.tick),
    )
  }
}
