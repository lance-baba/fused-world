import test from 'node:test'
import assert from 'node:assert/strict'
import { trip, wait } from '../scripts/first-night.js'
import { action, walk } from '../scripts/second-flood.js'
import { ironRun } from '../scripts/first-iron.js'
import { gridRun, after, secondary } from '../scripts/first-grid.js'
import { observations } from '../scripts/shore-notes.js'
import { Journey } from '../src/landing/journey.js'
import { limit, gridStop } from '../src/landing/grid.js'
import { HZ } from '../src/landing/walk.js'

function resume(data) {
  const t = trip(data.seed, true)
  return Journey.read(data, t.site, t.map, t.seed)
}
function verify(t) {
  const copy = resume(JSON.parse(JSON.stringify(t.export())))
  assert.deepEqual(copy.p.night, t.p.night)
  assert.deepEqual(copy.export(), t.export())
  return copy
}
function audit(t) {
  const { grid: g, wind: w, vale: v } = t.p.night
  assert.equal(g.wind + g.manual, g.spent + g.charge)
  assert(g.charge >= 0 && g.charge <= limit(g))
  assert.equal(g.sent - g.arrived, Number(g.cargo > 0))
  assert.equal(w.taken + w.bags, w.ground)
  assert(w.bags >= 0 && w.bags <= 3)
  assert(v.stock >= 0 && v.stock <= 6 && v.stock % 2 === 0)
  assert.equal(
    g.sentMeals,
    g.history.filter((x) => x.relayed).length +
      Number(g.run && g.relayed) +
      Number(!!g.parcel) +
      Number(g.help),
  )
}
test('handover from a fourth ingot is opt-in, repeatable and strict about historical dates', () => {
  const t = ironRun('stock'),
    tick = t.p.tick
  assert.equal(t.export().version, 'iron-1')
  assert.equal(verify(t).p.night.grid, undefined)
  t.upgrade(true, true, true, true)
  wait(t, 3)
  t.upgrade(true, true, true, true)
  const data = t.export()
  assert.equal(data.version, 'grid-1')
  assert.equal(data.gridAt, tick)
  assert.equal(t.p.events.filter((e) => e.type === 'current').length, 1)
  assert.equal(gridStop(t.p.night), 'forge')
  verify(t)
  for (const gridAt of [undefined, 0.5, data.ironAt - 1, data.end + 1])
    assert.throws(() => resume({ ...data, gridAt }))
  assert.throws(() => resume({ ...data, version: 'iron-1' }))
  const small = trip()
  small.upgrade(true, true, true, true)
  assert.equal(small.export().version, 'flood-1')
})
test('walking away interrupts a winding without consuming the ingot', () => {
  const t = gridRun('rotor'),
    s = t.p.night
  wait(t, 16, { use: true })
  assert.equal(s.work.type, 'armature')
  wait(t, 1, { z: 0.8 })
  assert.equal(t.p.events.at(-1).type, 'cancel')
  wait(t, 8)
  assert(!s.grid.rotor && s.smith.stock === 1)
  action(t, 'armature')
  assert(s.grid.rotor && s.smith.stock === 0)
  assert.equal(gridStop(s), 'pod')
  verify(t)
})
test('a suspended basket retains its two sheaves across pause, reload and restart', () => {
  const t = gridRun('basket'),
    s = t.p.night
  assert.equal(s.vale.stock, 4)
  walk(t, s.vale.door)
  secondary(t, 'shuttleOff')
  const remaining = s.grid.cargo
  assert(remaining > 0)
  wait(t, 4 * HZ)
  assert.equal(s.grid.cargo, remaining)
  const next = verify(t)
  secondary(next, 'shuttleOn')
  wait(next, remaining + 1)
  const n = next.p.night
  assert.equal(n.grid.arrived, 1)
  assert(n.wind.grinding > 0)
  wait(next, HZ * 150)
  audit(next)
  assert.equal(n.wind.bags, 3)
  assert.equal(n.grid.cargo, 0)
  assert.equal(n.grid.sent, 2)
  assert.equal(n.vale.stock, 6)
})
test('one unprepared watch can lose power, save only grain or save only the pilot', () => {
  const dark = gridRun('dark'),
    d = dark.p.night
  assert(!d.grid.lit && !d.grid.charge && !d.grid.motor)
  assert.equal(dark.p.events.filter((e) => e.type === 'blackout').length, 1)
  assert(d.storm.evac && d.storm.stop)
  assert(d.storm.barnDepth > 1)
  audit(dark)
  verify(dark)
  const miss = gridRun('miss'),
    wet = gridRun('wet')
  const a = miss.p.night.grid.history[0],
    b = wet.p.night.grid.history[0]
  assert.equal(a.duration, b.duration)
  assert(!a.arrived && a.dry && a.signal === 0)
  assert(b.arrived && !b.dry && b.wet === 2)
  assert.equal(wet.p.night.vale.stock + wet.p.night.storm.wet, 6)
  assert.equal(gridStop(wet.p.night), 'barn')
  audit(miss)
  audit(wet)
})
test('repair alone cannot mint fresh food. Carry fresh water to wash the wet grain', () => {
  const t = gridRun('fixed'),
    s = t.p.night
  assert(!s.grid.fault && s.storm.wet === 2)
  walk(t, s.nodes.find((o) => o.key === 'spring').n, 1.9)
  action(t, 'water')
  walk(t, s.vale.door)
  action(t, 'rescueGrain')
  assert.equal(s.storm.wet, 0)
  assert.equal(s.vale.stock, 6)
  assert.equal(s.water, 0)
  audit(t)
})
test('the barn pump works while swimming, the mirror without power and the crank without a tarp', () => {
  const t = gridRun('bare'),
    s = t.p.night,
    q = s.grid
  secondary(t, 'priority')
  action(t, 'watch')
  walk(t, t.site.at(13.3, -10.6))
  walk(t, t.site.at(7.2, -7.9))
  walk(t, s.vale.door)
  after(t, q.eye + 2 * HZ)
  assert(t.p.swim)
  action(t, 'bail')
  after(t, q.eye + 16 * HZ)
  action(t, 'bail')
  after(t, q.end + 16 * HZ)
  for (const route of [t, gridRun('mirror'), gridRun('manual')]) {
    const r = route.p.night.grid
    audit(route)
    assert(!r.seal && r.history[0].arrived && r.history[0].dry)
  }
})
test('a reading saves energy, the harvester heads up the ridge, then returns to work', () => {
  const t = gridRun('calm'),
    s = t.p.night,
    q = s.grid
  assert(q.read && q.seal && s.storm.evac)
  assert.equal(s.wind.folded, false)
  const shaft = s.wind.shaft
  after(t, q.eye + 5 * HZ)
  assert.equal(s.wind.shaft, shaft)
  action(t, 'pedal')
  action(t, 'pedal')
  after(t, q.end - 1)
  assert(q.lit && q.signal === q.need && q.charge > 0)
  after(t, q.end + 31 * HZ)
  assert(!q.run && !s.storm.stop && !s.storm.evac)
  assert.equal(s.tide.level, 0)
  assert.equal(limit(q), 48 * HZ)
  assert(q.history[0].arrived && q.history[0].dry)
  audit(t)
  verify(t)
})
test('a bag of real food buys one shift. The next forecast determines how long the weaver can signal', () => {
  const t = gridRun('parcel'),
    s = t.p.night
  assert(s.grid.parcel > 0 && !s.grid.help)
  assert.equal(s.grid.sentMeals, 1)
  audit(t)
  const next = verify(t)
  wait(next, s.grid.parcel + 1)
  assert(next.p.night.grid.help)
  audit(next)
  const duty = gridRun('duty'),
    q = duty.p.night.grid
  assert(q.relayed && !q.help && !q.lit && q.mirror > 12 * HZ)
  assert.equal(duty.p.events.filter((e) => e.type === 'relay').length, 1)
  after(duty, q.end + 16 * HZ)
  assert(q.history[1].arrived && q.history[1].dry)
  assert.equal(q.rescues, 2)
  assert(q.history[1].duration > q.history[0].duration)
  audit(duty)
  verify(duty)
  assert.match(observations(duty.export()), /守夜 2　已测风 · 织娘接力　归港　仓干/)
})
test('fresh controls from orbit reach a second rescue. Falsified watch results cannot be re-imported', () => {
  const take = gridRun('relay').export(),
    t = trip(42, true)
  t.upgrade(true, true, true, true)
  for (const cmd of take.track) {
    wait(t, cmd.tick - t.p.tick, t.input)
    wait(t, 1, cmd)
  }
  wait(t, take.end - t.p.tick, t.input)
  assert.equal(t.export().gridAt, 0)
  assert.equal(t.p.night.grid.rescues, 2)
  assert.equal(t.p.night.grid.arrived, 2)
  // The forewoman must reach the field again before another trip can leave.
  assert.equal(t.p.night.vale.stock, 2)
  wait(t, 40 * HZ)
  assert.equal(t.p.night.grid.arrived, 3)
  assert.equal(t.p.night.wind.bags, 3)
  assert.equal(t.p.night.smith.stock, 0)
  audit(t)
  verify(t)
  take.events.find((e) => e.type === 'dawnGrid').arrived = false
  assert.throws(() => resume(take), /复算/)
})
test('continuous watches cap battery growth and leave no duplicate harvesters or negative energy', () => {
  const t = gridRun('win'),
    s = t.p.night,
    q = s.grid
  for (let i = 0; i < 5; i++) {
    action(t, 'watch')
    after(t, q.eye + 6 * HZ)
    action(t, 'pedal')
    action(t, 'pedal')
    after(t, q.end + 16 * HZ)
    const last = q.history.at(-1)
    assert(last.arrived && last.dry)
    audit(t)
  }
  assert.equal(q.rescues, 6)
  assert.equal(limit(q), 64 * HZ)
  wait(t, 16 * HZ)
  assert(!s.storm.stop && !s.storm.evac)
  verify(t)
})
