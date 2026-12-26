import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trip, wait } from '../scripts/first-night.js'
import { walk, action } from '../scripts/second-flood.js'
import { visit, moveRun } from '../scripts/first-homes.js'
import { windRun, runUntil, switchDrive } from '../scripts/first-wind.js'
import { Journey } from '../src/landing/journey.js'
import { nearbyAction } from '../src/landing/night.js'
import { fieldJob, advanceWind, capacity, rationTime } from '../src/landing/wind.js'
import { stage } from '../src/landing/vale.js'
import { step, HZ } from '../src/landing/walk.js'
import { observations } from '../scripts/shore-notes.js'
const record = (k) => JSON.parse(readFileSync('examples/p47/' + k + '.json', 'utf8'))
function resume(data) {
  const g = trip(data.seed, true)
  return Journey.read(data, g.site, g.map, g.seed)
}
function replay(g) {
  const copy = resume(g.export())
  assert.deepEqual(g.export(), copy.export())
  assert.deepEqual(g.p.night, copy.p.night)
  return copy
}
function cancel(g) {
  wait(g, 1, { use: true })
  assert(g.p.night.work)
  wait(g, 22)
  wait(g, 1, { z: -1 })
  assert.equal(g.p.events.at(-1).type, 'cancel')
  wait(g, 10)
}
test('archived homes stay unchanged until handover, version and activation tick are checked', () => {
  const g = moveRun('home'),
    at = g.p.tick
  assert.equal(g.export().version, 'hearth-1')
  assert.equal(replay(g).p.night.wind, undefined)
  g.upgrade(true, true)
  wait(g, 3)
  g.upgrade(true, true)
  const data = g.export()
  assert.equal(data.version, 'wind-1')
  assert.equal(data.windAt, at)
  assert.equal(data.events.filter((e) => e.type === 'spark').length, 1)
  for (const windAt of [null, undefined, -1, 1.2, data.districtAt - 1, data.end + 1])
    assert.throws(() => resume({ ...data, windAt }))
  assert.throws(() => resume({ ...data, version: 'hearth-1' }))
  const altered = structuredClone(data)
  altered.events.at(-1).type = 'fitWind'
  assert.throws(() => resume(altered))
  replay(g)
  const small = trip()
  small.upgrade(true, true)
  assert.equal(small.export().version, 'flood-1')
})
test('fresh planet can reach the wind pump with the same ordinary inputs from touchdown', () => {
  const old = record('install')
  const g = trip(42, true)
  g.upgrade(true, true)
  for (const cmd of old.track) {
    wait(g, cmd.tick - g.p.tick, g.input)
    wait(g, 1, cmd)
  }
  wait(g, old.end - g.p.tick, g.input)
  assert.equal(g.export().windAt, 0)
  assert.equal(nearbyAction(g.p, g.map).type, 'fitWind')
  action(g, 'fitWind')
  assert(g.p.night.wind.rotor)
  replay(g)
})
test('a cancelled timber order spends nothing, both shops can finish unattended', () => {
  const g = resume(record('timber')),
    s = g.p.night,
    wood = s.wood
  cancel(g)
  assert.equal(s.wood, wood)
  assert.equal(s.wind.axle, 0)
  action(g, 'orderAxle')
  assert.equal(s.wood, wood - 1)
  visit(g, s.district.homes[1])
  action(g, 'orderSail')
  assert(s.wind.axle > 0 && s.wind.sail > 0)
  wait(g, 18 * HZ)
  assert.equal(s.wind.sail, -1)
  assert.equal(s.wind.axle, -1)
  action(g, 'takeSail')
  visit(g, s.district.homes[0])
  action(g, 'takeAxle')
  assert.equal(s.wood, wood - 1)
  assert(!nearbyAction(g.p, g.map)?.type?.startsWith('take'))
  replay(g)
})
test('hand pump uses two measured draws to flush and plant, later accepts a sail without resetting water', () => {
  const g = resume(record('hand')),
    s = g.p.night,
    w = s.wind
  assert(s.storm.salted)
  cancel(g)
  assert.equal(w.water, 2)
  action(g, 'crank')
  assert.equal(w.water, 1)
  assert(!s.storm.salted)
  assert.equal(stage(s.vale), 0)
  action(g, 'crank')
  assert.equal(w.water, 0)
  assert.equal(stage(s.vale), 1)
  walk(g, g.site.at(13.3, -10.6))
  visit(g, s.district.homes[1])
  action(g, 'orderSail')
  action(g, 'helpSail')
  walk(g, g.site.at(13.3, -10.6))
  walk(g, g.site.at(1.4, -8.86))
  action(g, 'rig')
  assert(w.rotor && w.pump)
  assert.equal(2 + w.replenished - w.pumped, w.water)
  assert.equal(w.pumped, 2)
  replay(g)
})
test('automatic watering and a real worker fill exactly six slots, stop, and resume after collection', () => {
  const g = resume(record('install')),
    s = g.p.night,
    v = s.vale,
    w = s.wind
  cancel(g)
  assert(!w.pump && !w.rotor)
  assert.equal(fieldJob(s), 'fitWind')
  action(g, 'fitWind')
  runUntil(g, () => v.stock === 6, 180)
  assert.equal(w.pumped, 4)
  assert.equal(v.worker.phase, 'waiting')
  wait(g, 90 * HZ)
  assert.equal(v.stock, 6)
  assert.equal(w.pumped, 4)
  assert.equal(w.water, 2)
  assert.equal(w.replenished, 4)
  walk(g, v.door)
  action(g, 'collect')
  assert.equal(v.stock, 4)
  runUntil(g, () => v.stock === 6)
  assert.equal(w.pumped, 5)
  assert.equal(v.load, 'milling')
  assert.equal(g.p.events.filter((e) => e.type === 'watered').length, 4)
  replay(g)
})
test('milling borrows the shaft, furling and resuming keep both jobs and the two sheaves intact', () => {
  const g = resume(record('grind')),
    s = g.p.night,
    v = s.vale,
    w = s.wind
  cancel(g)
  assert.equal(v.load, 'milling')
  assert.equal(w.grinding, 0)
  action(g, 'grind')
  const water = w.pumped
  assert.equal(v.load, null)
  wait(g, 120)
  switchDrive(g, 'furl')
  const { shaft, lift, grinding } = w
  assert(grinding > 0)
  wait(g, 30 * HZ)
  assert.deepEqual([w.shaft, w.lift, w.grinding, w.pumped, w.bags], [shaft, lift, grinding, water, 0])
  const copy = replay(g),
    after = copy.p.night.wind
  switchDrive(copy, 'unfurl')
  runUntil(copy, () => !!after.bags)
  assert.equal(after.pumped, water)
  assert.equal(after.ground, 1)
  assert.equal(after.bags, 1)
  runUntil(copy, () => after.pumped === water + 1)
  assert.equal(after.ground, 1)
  assert.equal(after.bags, after.ground - after.taken)
  replay(copy)
})
test('packed flour lasts while standing or walking. Existing food takes precedence and cannot stack', () => {
  const g = resume(record('meal')),
    s = g.p.night,
    w = s.wind
  cancel(g)
  assert.equal(w.bags, 1)
  action(g, 'provisions')
  assert.equal(w.bags, 0)
  assert.equal(w.road, rationTime)
  wait(g, 12 * HZ)
  wait(g, 10, { x: 1 })
  assert.equal(w.road, rationTime)
  wait(g, 13, { x: -1, run: true })
  assert.equal(w.road, rationTime - 13)
  replay(g)
  const p = structuredClone(g.p)
  p.night.vale.boost = HZ
  for (let i = 0; i < 25; i++) step(p, g.site, g.map, { x: 1, z: 0, run: true, yaw: 0 })
  assert.equal(p.night.wind.road, w.road)
  assert.equal(Math.hypot(p.vx, p.vz), 8.15)
})
test('water is reserved for grain already on a back, flour cannot overfill its rack', () => {
  const g = resume(record('grind')),
    s = g.p.night,
    v = s.vale,
    w = s.wind
  // Isolate each last-slot boundary without running the harvest animation.
  v.stock = 4
  v.load = 'fresh'
  for (let i = 0; i < 12 * HZ; i++) advanceWind(g.p, () => {})
  assert.equal(w.pumped, 2)
  v.load = null
  v.worker.phase = 'back'
  for (let i = 0; i < 12 * HZ; i++) advanceWind(g.p, () => {})
  assert.equal(w.pumped, 2)
  v.load = 'milling'
  w.bags = capacity
  assert.notEqual(fieldJob(s), 'grind')
  w.bags = capacity - 1
  assert.equal(fieldJob(s), 'grind')
})
test('all seven public starts reproduce from player input and record both water and grain yields', () => {
  for (const k of ['timber', 'ready', 'hand', 'install', 'grind', 'meal', 'full']) {
    const data = record(k)
    assert.deepEqual(windRun(k).export(), data)
    const s = resume(data).p.night
    assert.equal(s.wind.water, 2 + s.wind.replenished - s.wind.pumped)
    assert.equal(s.wind.bags, s.wind.ground - s.wind.taken)
  }
  assert.match(observations(record('meal')), /干粮磨好 1，取走 0，剩余 1/)
})

test('four batches and twenty simulated minutes at capacity keep the racks, well and barn balanced', () => {
  const g = resume(record('full'))
  const { vale: v, wind: w } = g.p.night
  for (let i = 0; i < 4; i++) {
    if (i === 3) action(g, 'provisions')
    runUntil(g, () => v.stock >= 2)
    walk(g, v.door)
    action(g, 'collect')
    walk(g, v.edge)
    action(g, 'grind')
    runUntil(g, () => !w.grinding)
    assert.equal(w.bags, Math.min(i + 1, capacity))
  }
  runUntil(g, () => v.stock === 6, 180)
  const snapshot = [v.stock, v.harvests, w.ground, w.bags, w.pumped, w.road]
  wait(g, 20 * 60 * HZ)
  assert.deepEqual([v.stock, v.harvests, w.ground, w.bags, w.pumped, w.road], snapshot)
  assert.equal(w.pumped, 8)
  assert.equal(w.water, 2)
  assert.equal(w.replenished, w.pumped)
  assert.equal(w.ground, 4)
  assert.equal(w.taken, 1)
  assert.equal(w.bags, 3)
  assert(w.road > 0)
  walk(g, v.door)
  action(g, 'collect')
  walk(g, v.edge)
  assert.notEqual(fieldJob(g.p.night), 'grind')
  assert.equal(v.load, 'milling')
  replay(g)
})
