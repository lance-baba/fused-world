// All routes start from the same fourth ingot. Only input samples advance time.
import { ironRun } from './first-iron.js'
import { wait } from './first-night.js'
import { action, walk, face } from './second-flood.js'
import { runUntil } from './first-wind.js'
import { nearbyAction } from '../src/landing/night.js'
import { limit, gridJob } from '../src/landing/grid.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function secondary(g, type) {
  const job = gridJob(g.p, true)
  if (job?.type !== type || job.reason) throw Error('cannot ' + type + ' ' + job?.type)
  const input = g.input
  wait(g, 1, { ...input, build: true })
  while (g.p.night.work) wait(g, 1, input)
  if (!g.p.events.slice(-4).some((e) => e.type === type)) throw Error('failed ' + type)
}
export function after(g, tick) {
  const d = tick - g.p.night.grid.age
  if (d < 0) throw Error('missed by ' + -d)
  wait(g, d, g.input)
}
export function homeView(g, r = 6.3, pitch = 0.22) {
  face(g, g.p.night.storm.haven.n, r, pitch)
}
export function gridRun(key) {
  const g = ironRun('stock'),
    s = g.p.night,
    v = s.vale,
    at = g.site.at
  g.upgrade(true, true, true, true)
  wait(g, 3, g.input)
  const q = s.grid,
    [saw, loom] = s.district.homes
  const summit = () => {
    walk(g, at(13.3, -10.6))
    walk(g, s.storm.haven.n, 2.04)
    homeView(g)
  }
  const trade = (o) => {
    walk(g, o.n, 1.65)
    face(g, o.lot.n, 4.42, 0.16)
  }
  if (key === 'rotor') return g
  action(g, 'armature')
  walk(g, at(5.6, -9))
  walk(g, at(4.99, -4.64))
  walk(g, at(5.04, -1.05))
  walk(g, at(2, 1))
  walk(g, s.nodes[0].n, 2.22)
  face(g, s.nodes[0].n, 4.1, 0.18)
  if (key === 'wire') return g
  action(g, 'cable')
  walk(g, at(2, 1))
  walk(g, at(5.04, -1.05))
  walk(g, at(4.99, -4.64))
  walk(g, v.edge)
  face(g, v.field.n, 5.84, 0.22)
  if (key === 'generator') return g
  action(g, 'dynamo')
  walk(g, v.door)
  face(g, v.barn.n, 5.3, 0.22)
  if (key === 'line') return g
  action(g, 'feeder')
  walk(g, at(7.2, -7.9))
  trade(saw)
  if (key === 'cell') return g
  action(g, 'battery')
  summit()
  if (key === 'switch') return g
  action(g, 'link')
  homeView(g)
  if (key === 'dusk') {
    wait(g, 380, g.input)
    return g
  }
  action(g, 'station')
  if (key === 'tower') {
    homeView(g, 7.97, -0.118)
    wait(g, 710, g.input)
    return g
  }
  if (!['bare', 'miss', 'wet', 'dark', 'fixed', 'mirror', 'manual'].includes(key)) {
    trade(saw)
    action(g, 'liftKit')
    if (key === 'basket') {
      walk(g, at(6.7, -9.8))
      face(g, v.door, 5.27, 0.1)
      wait(g, 67, g.input)
      return g
    }
    walk(g, at(13.3, -10.6))
    trade(loom)
    if (key === 'cloth') return g
    action(g, 'seal')
    summit()
  }
  runUntil(g, () => q.charge === limit(q) && q.night >= 0.8)
  homeView(g, 7.93, -0.115)
  if (key === 'watch' || key === 'bare') return g
  if (['miss', 'mirror'].includes(key)) {
    secondary(g, 'priority')
    secondary(g, 'priority')
  }
  if (key === 'wet' || key === 'fixed') secondary(g, 'priority')
  action(g, 'watch')
  if (['miss', 'wet', 'fixed', 'dark', 'manual', 'mirror'].includes(key)) {
    if (key === 'mirror') {
      trade(loom)
      after(g, q.eye + 110)
      action(g, 'mirror')
      runUntil(g, () => !q.mirror)
      action(g, 'mirror')
    }
    if (key === 'manual') {
      after(g, q.eye + 6 * 60)
      action(g, 'pedal')
      action(g, 'pedal')
      action(g, 'pedal')
      action(g, 'pedal')
    }
    if (key === 'dark') {
      after(g, q.eye + 17 * 60)
      return g
    }
    after(g, q.end + 16 * 60)
    if (key === 'fixed') {
      walk(g, at(13.3, -10.6))
      walk(g, at(7.2, -7.9))
      walk(g, v.door)
      action(g, 'resetLine')
    }
    return g
  }
  walk(g, at(13.3, -10.6))
  walk(g, s.tide.ridge.n, 1.81)
  face(g, s.tide.ridge.n, 4, 0.15)
  if (key === 'ridge') return g
  action(g, 'sampleSky')
  summit()
  homeView(g, 7.99, -0.162)
  if (key === 'read') return g
  after(g, q.eye + 4 * 60)
  if (key === 'calm') return g
  if (key === 'return') {
    after(g, q.end - 60)
    return g
  }
  if (key === 'shore') {
    after(g, q.end + 3 * 60)
    return g
  }
  if (['win', 'order', 'parcel', 'duty', 'relay'].includes(key)) {
    after(g, q.eye + 5 * 60)
    action(g, 'pedal')
    action(g, 'pedal')
  }
  after(g, q.end + 16 * 60)
  if (['order', 'parcel', 'duty', 'relay'].includes(key)) {
    trade(loom)
    if (key === 'order') return g
    action(g, 'supperLine')
    if (key === 'parcel') {
      wait(g, 480, g.input)
      return g
    }
    summit()
    secondary(g, 'priority')
    secondary(g, 'priority')
    action(g, 'watch')
    walk(g, at(13.3, -10.6))
    walk(g, s.tide.ridge.n, 1.81)
    action(g, 'sampleSky')
    summit()
    homeView(g, 7.99, -0.162)
    if (key === 'duty') {
      after(g, q.eye + 300)
      return g
    }
    after(g, q.end + 16 * 60)
  }
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p475/walks'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const g = gridRun(key),
      q = g.p.night.grid
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(g.export()) + '\n')
    console.log(
      key,
      g.p.tick,
      nearbyAction(g.p, g.map)?.type,
      q.charge,
      q.cargo,
      q.eye,
      q.end,
      q.history.at(-1),
    )
  }
}
