// Control-only fixtures for both outcomes. No game clock or inventory writes.
import { trip, complete, wait, use, approach } from './first-night.js'
import { bearing } from '../src/landing/night.js'
import { CREST, CLEAR } from '../src/landing/tide.js'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'

export function hands(g, ...keys) {
  for (const key of keys) {
    approach(g, key)
    use(g)
  }
  return g
}
export function tideRun(key) {
  const g = complete(trip(key === 'rain' ? 1 : 42), key === 'crop' ? 'pod' : 'camp')
  const q = g.p.night.tide
  const frame = (subject, range, pitch, yaw = 0, n = 60) =>
    wait(g, n, { yaw: bearing(g.p, q[subject].n) + yaw, pitch, range })
  if (key === 'dawn') {
    frame('store', 5, 0.22)
    return g
  }
  if (key === 'crop') {
    hands(g, 'store', 'store', 'ridge', 'ridge', 'store', 'ridge', 'store', 'ridge')
    frame('ridge', 4.2, 0.38, 0.29, 1200)
    return g
  }
  if (key === 'recovery') {
    wait(g, CLEAR + 5)
    hands(g, 'store', 'spring')
    approach(g, 'store')
    frame('store', 3.42, 0.28, -0.12)
    return g
  }
  if (key === 'swim') {
    hands(g, 'store')
    frame('store', 5.4, 0.26, 0.16, CREST + 60 - q.age)
    return g
  }
  hands(g, 'store')
  if (key === 'carry') {
    frame('store', 3.33, 0.28, 0.09)
    return g
  }
  approach(g, 'winch')
  if (key === 'pulley') {
    frame('winch', 3.9, 0.18, -0.09)
    return g
  }
  use(g)
  approach(g, 'ridge')
  wait(g, 30, { z: 1, yaw: -0.25 })
  wait(g, 48, { z: 1, yaw: -1.24 })
  wait(g, 10, { z: 1, yaw: bearing(g.p, q.store.n) })
  wait(g, 24)
  frame('store', 6.5, 0.42, 0.17, (key === 'before' ? 1550 : CREST + 140) - q.age)
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p44'
  mkdirSync(dir, { recursive: true })
  for (const key of ['dawn', 'carry', 'pulley', 'recovery', 'before', 'crest', 'crop', 'rain', 'swim']) {
    const g = tideRun(key)
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(g.export()) + '\n')
    console.log(key, g.p.tick, g.p.swim, g.p.night.tide.age)
  }
}
