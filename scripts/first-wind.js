// Playback fixtures use only ordinary walking and action edges. In particular
// no state writes skip waiting for the two workshops or the harvest.
import { moveRun, visit } from './first-homes.js'
import { wait } from './first-night.js'
import { action, walk, face } from './second-flood.js'
import { nearbyAction } from '../src/landing/night.js'
import { windSwitch } from '../src/landing/wind.js'
import { stage } from '../src/landing/vale.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function runUntil(g, test, seconds = 65) {
  for (let i = 0; i < 60 * seconds; i++) {
    if (test()) return
    wait(g, 1, g.input)
  }
  throw Error('time limit ' + test)
}
export function switchDrive(g, type) {
  if (windSwitch(g.p)?.type !== type) throw Error('control unavailable ' + type)
  const input = g.input
  wait(g, 1, { ...input, build: true })
  while (g.p.night.work) wait(g, 1, input)
  if (g.p.events.at(-1).type !== type) throw Error('failed ' + type)
}
export function windRun(key) {
  const g = moveRun('home'),
    s = g.p.night,
    v = s.vale
  const [a, b] = s.district.homes
  g.upgrade(true, true)
  wait(g, 2)
  const w = s.wind
  visit(g, a)
  if (key === 'timber') return g
  action(g, 'orderAxle')
  if (key === 'saw') {
    face(g, a.n, 3.65, 0.11)
    wait(g, 136, g.input)
    return g
  }
  if (key !== 'hand') {
    visit(g, b)
    if (key === 'cloth') return g
    action(g, 'orderSail')
    if (key === 'loom') {
      face(g, b.n, 3.55, 0.12)
      wait(g, 148, g.input)
      return g
    }
    if (key === 'ready') {
      wait(g, 18 * 60, g.input)
      return g
    }
    action(g, 'helpSail')
    visit(g, a)
  }
  action(g, 'helpAxle')
  walk(g, g.site.at(13.3, -10.6))
  if (key === 'carry') {
    face(g, a.lot.n, 3.5, 0.15)
    return g
  }
  walk(g, g.site.at(1.4, -8.86))
  const view = () => face(g, v.field.n, 5.81, 0.135)
  view()
  if (key === 'install') return g
  if (key === 'hand') {
    action(g, 'fitPump')
    view()
    return g
  }
  action(g, 'fitWind')
  view()
  if (key === 'launch') {
    wait(g, 49, g.input)
    return g
  }
  runUntil(g, () => w.pumped === 1)
  if (key === 'flush') {
    wait(g, 39, g.input)
    return g
  }
  runUntil(g, () => w.pumped === 2)
  if (key === 'water') {
    wait(g, 102, g.input)
    return g
  }
  if (key === 'stream') {
    walk(g, g.site.at(-0.88, -9.44))
    face(g, v.field.n, 3.87, 0.32)
    wait(g, 27, g.input)
    return g
  }
  if (key === 'full') {
    runUntil(g, () => v.stock === 6, 180)
    walk(g, v.door)
    face(g, v.barn.n, 6.6, 0.24)
    return g
  }
  runUntil(g, () => stage(v) === 2)
  if (key === 'sprout') return g
  walk(g, g.site.at(-1.2, -7.37))
  face(g, v.field.n, 6.44, 0.24)
  runUntil(g, () => stage(v) === 3)
  if (key === 'gold') return g
  runUntil(g, () => v.worker.phase === 'cut')
  if (key === 'harvest') {
    wait(g, 59, g.input)
    return g
  }
  runUntil(g, () => v.stock >= 2)
  if (key === 'barn') {
    face(g, v.barn.n, 5.54, 0.22)
    return g
  }
  walk(g, v.door)
  action(g, 'collect')
  walk(g, v.edge)
  view()
  if (key === 'grind') return g
  action(g, 'grind')
  view()
  wait(g, 200, g.input)
  if (key === 'mill') return g
  if (key === 'stone') {
    walk(g, g.site.at(3.57, -9.35))
    face(g, v.field.n, 3.47, 0.31)
    wait(g, 125, g.input)
    return g
  }
  if (key === 'fold') {
    switchDrive(g, 'furl')
    return g
  }
  runUntil(g, () => !!w.bags)
  wait(g, 40, g.input)
  if (key === 'meal') return g
  action(g, 'provisions')
  view()
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p47/walks'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const g = windRun(key),
      s = g.p.night
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(g.export()) + '\n')
    console.log(key, g.p.tick, s.vale.stock, s.wind.pumped, nearbyAction(g.p, g.map)?.type)
  }
}
