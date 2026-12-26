import test from 'node:test'
import assert from 'node:assert/strict'
import { trip, wait } from '../scripts/first-night.js'
import { action, walk } from '../scripts/second-flood.js'
import { windRun, runUntil, switchDrive } from '../scripts/first-wind.js'
import { ironRun, axeFirst } from '../scripts/first-iron.js'
import { observations } from '../scripts/shore-notes.js'
import { Journey } from '../src/landing/journey.js'
import { nearbyAction } from '../src/landing/night.js'
import { airWindow, burn, packLimit, smithTasks, smithStop, smithJob } from '../src/landing/forge.js'
import { advanceWind } from '../src/landing/wind.js'
import { HZ } from '../src/landing/walk.js'

function resume(data) {
  const g = trip(data.seed, true)
  return Journey.read(data, g.site, g.map, g.seed)
}
function verify(g) {
  const copy = resume(g.export())
  assert.deepEqual(copy.p.night, g.p.night)
  assert.deepEqual(copy.export(), g.export())
  return copy
}
function cancel(g, build = false) {
  wait(g, 1, build ? { build: true } : { use: true })
  assert(g.p.night.work)
  wait(g, 13)
  wait(g, 1, { z: -0.7 })
  assert.equal(g.p.events.at(-1).type, 'cancel')
  wait(g, 12)
}
const near = (g) => nearbyAction(g.p, g.map)
const total = (m) => Object.values(m.taken).reduce((a, b) => a + b, 0)
test('iron handover happens once, preserving old wind plays and rejecting inconsistent dates', () => {
  const g = windRun('meal'),
    at = g.p.tick
  assert.equal(verify(g).p.night.smith, undefined)
  g.upgrade(true, true, true)
  wait(g, 3)
  g.upgrade(true, true, true)
  const data = g.export()
  assert.equal(data.version, 'iron-1')
  assert.equal(data.ironAt, at)
  assert.equal(data.events.filter((e) => e.type === 'ironTrail').length, 1)
  assert.equal(g.p.night.nodes.filter((o) => o.key === 'forge').length, 1)
  for (const ironAt of [null, undefined, -1, 1.5, data.windAt - 1, data.end + 1])
    assert.throws(() => resume({ ...data, ironAt }))
  assert.throws(() => resume({ ...data, version: 'wind-1' }))
  verify(g)
  const small = trip()
  small.upgrade(true, true, true)
  assert.equal(small.export().version, 'flood-1')
})
test('a fresh trip from orbit can use the same ordinary controls through a second bag of food', () => {
  const take = ironRun('done').export(),
    g = trip(42, true)
  g.upgrade(true, true, true)
  for (const cmd of take.track) {
    wait(g, cmd.tick - g.p.tick, g.input)
    wait(g, 1, cmd)
  }
  wait(g, take.end - g.p.tick, g.input)
  const { smith: m, wind: w } = g.p.night
  assert.equal(g.export().ironAt, 0)
  assert(m.installed && m.cog && m.edge && m.pick)
  assert.equal(w.ground, 2)
  assert.equal(w.taken + w.bags, w.ground)
  assert.equal(m.loads, 3)
  assert.equal(total(m), 2 * m.loads + m.ore)
  assert.equal(m.fuel, 2)
  assert.equal(g.p.events.filter((e) => e.type === 'bloom' && e.saved).length, 1)
  verify(g)
  assert.match(observations(take), /已采铁矿 6，背筐 0，开炉 3 次，烧木料 2/)
  take.events.find((e) => e.type === 'chip').amount = 5
  assert.throws(() => resume(take))
})
test('surveying is local, cancellable and leaves the original planet untouched', () => {
  const g = ironRun('vein'),
    m = g.p.night.smith,
    cell = m.goal.id
  assert.equal(near(g).type, 'prospect')
  cancel(g)
  assert.deepEqual(m.seen, {})
  action(g, 'prospect')
  cancel(g)
  assert.equal(m.ore, 0)
  action(g, 'chip')
  action(g, 'chip')
  assert.equal(g.map.ore[cell], 4)
  assert.equal(m.taken[cell], 2)
  assert.equal(m.ore, 2)
  assert.match(near(g).reason, /铁镐/)
  assert.notEqual(cell, m.goal.id)
  assert.equal(smithStop(g.p.night), 'forge')
  wait(g, 1, { use: true })
  assert.equal(g.p.night.work, null)
  verify(g)
})
test('lighting is atomic. The stove can finish unattended with no charcoal refund', () => {
  const g = ironRun('kiln'),
    s = g.p.night,
    m = s.smith
  cancel(g)
  assert.deepEqual([m.ore, m.loads, s.wood], [2, 0, 1])
  action(g, 'fireOre')
  assert.deepEqual([m.ore, m.remaining, s.wood], [0, burn, 0])
  wait(g, burn - 1, { z: -0.46 })
  assert(!m.hot)
  assert.equal(m.remaining, 1)
  wait(g, 1)
  assert(m.hot && !m.saved && !m.strokes)
  verify(g)
})
test('two distinct air windows, including a mid-stroke reload. Charcoal cannot pay for itself', () => {
  const g = ironRun('flame'),
    s = g.p.night,
    m = s.smith
  cancel(g)
  assert.equal(m.strokes, 0)
  assert.equal(airWindow(m), 1)
  wait(g, 1, { use: true })
  wait(g, 21)
  const copy = verify(g)
  wait(copy, smithTasks.stoke[1] - 22)
  assert.equal(copy.p.night.smith.strokes, 1)
  wait(g, smithTasks.stoke[1] - 22)
  assert.match(near(g).reason, /等第二次/)
  wait(g, 1, { use: true })
  assert(!s.work)
  wait(g, 1)
  runUntil(g, () => airWindow(m) === 2)
  action(g, 'stoke')
  runUntil(g, () => m.hot)
  assert(m.saved && m.strokes === 3)
  action(g, 'makePick')
  walk(g, m.goal.n, 1.72)
  action(g, 'dig')
  walk(g, m.forge.n, 2.13)
  action(g, 'fireOre')
  assert(m.reused && !m.saved)
  action(g, 'stoke')
  runUntil(g, () => airWindow(m) === 2)
  action(g, 'stoke')
  runUntil(g, () => m.hot)
  assert(!m.saved && m.hot)
  assert.equal(m.fuel, 1)
  verify(g)
})
test('each tool is a real choice. An axe-first trip can still earn the pick', () => {
  const g = ironRun('choice'),
    m = g.p.night.smith
  cancel(g, true)
  assert(m.hot && !m.edge)
  assert.equal(near(g).type, 'makePick')
  axeFirst(g)
  assert(m.edge && !m.pick && !m.hot)
  assert(!smithJob(g.p, g.map, true))
  assert.match(near(g).reason, /还差 2/)
  walk(g, m.goal.n, 1.77)
  action(g, 'prospect')
  action(g, 'chip')
  action(g, 'chip')
  walk(g, m.forge.n, 2.12)
  action(g, 'fireOre')
  runUntil(g, () => m.hot)
  action(g, 'makePick')
  assert(m.pick && m.edge)
  verify(g)
})
test('iron pick opens the hard core, keeps empty cuts empty and stops at basket capacity', () => {
  const g = ironRun('core'),
    m = g.p.night.smith
  const id = near(g).target.id,
    before = g.p.tick
  action(g, 'dig')
  assert.equal(g.p.tick - before, 76)
  assert.equal(m.taken[id], 4)
  assert.equal(m.ore, 2)
  assert.notEqual(near(g)?.type, 'dig')
  walk(g, m.goal.n, 1.79)
  action(g, 'prospect')
  action(g, 'dig')
  assert.equal(m.ore, packLimit)
  assert.match(near(g).reason, /背筐满/)
  assert.equal(total(m), packLimit + 2)
  verify(g)
})
test('iron axe shortens the job and takes exactly the timber in the tree', () => {
  const g = ironRun('tree'),
    s = g.p.night,
    tree = near(g).target
  const before = g.p.tick,
    wood = s.wood
  action(g, 'chop')
  assert.equal(g.p.tick - before, 54)
  assert.equal(s.wood - wood, tree.wood ?? g.map.timber[tree.id])
  verify(g)
})
test('replacement gear doubles useful work at identical wind. The sails and water balance do not change', () => {
  const g = ironRun('replace'),
    s = g.p.night
  assert.equal(smithStop(s), 'field')
  cancel(g)
  assert(!s.smith.installed)
  action(g, 'mountCog')
  assert(s.smith.installed)
  assert.notEqual(near(g)?.type, 'mountCog')
  verify(g)
  // Isolate the transmission on two identical snapshots.
  for (const load of ['mill', 'pump']) {
    const run = (installed) => {
      const snapshot = structuredClone(s)
      snapshot.smith.installed = installed
      const w = snapshot.wind
      if (load === 'mill') w.grinding = 2000
      else {
        snapshot.storm.salted = true
        w.lift = 0
      }
      const p = { night: snapshot, tick: g.p.tick }
      for (let i = 0; i < HZ; i++) {
        advanceWind(p, () => {})
        p.tick++
      }
      return w
    }
    const old = run(false),
      next = run(true)
    assert.equal(old.shaft, next.shaft)
    assert.equal(old.water, next.water)
    if (load === 'mill') assert.equal(2000 - next.grinding, 2 * (2000 - old.grinding))
    else assert.equal(next.lift, old.lift * 2)
  }
})
test('a geared mill still holds its place under folded sails', () => {
  const g = ironRun('mill'),
    s = g.p.night
  switchDrive(g, 'furl')
  const left = s.wind.grinding
  assert(left > 0)
  wait(g, HZ * 8)
  assert.equal(s.wind.grinding, left)
  switchDrive(g, 'unfurl')
  runUntil(g, () => s.wind.ground === 2)
  assert.equal(s.wind.taken + s.wind.bags, 2)
  verify(g)
})
test('fourth batch reaches the rack and every chip is accounted for across three outcrops', () => {
  const g = ironRun('stock'),
    s = g.p.night,
    m = s.smith
  assert.deepEqual([m.stock, m.loads, m.fuel, m.ore], [1, 4, 3, 1])
  assert.equal(total(m), m.ore + 2 * m.loads)
  for (const [i, n] of Object.entries(m.taken)) assert(n > 0 && n <= g.map.ore[i])
  assert.match(near(g).reason, /还差 1/)
  verify(g)
})
