import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Journey } from '../src/landing/journey.js'
import { trip, wait } from '../scripts/first-night.js'
import { gridRun } from '../scripts/first-grid.js'
import { arkRun, act, until } from '../scripts/first-ark.js'
import { observations } from '../scripts/shore-notes.js'
import { nearbyAction, secondaryAction } from '../src/landing/night.js'
import { berths, windowAt, arkStop } from '../src/landing/ark.js'
import { HZ } from '../src/landing/walk.js'
import { trajectory, tracking } from '../src/landing/ark-art.js'
const read = (k) => JSON.parse(readFileSync('examples/p48/' + k + '.json'))
function resume(data) {
  const ref = trip(42, true)
  return Journey.read(data, ref.site, ref.map, ref.seed)
}
function audit(t) {
  const { wind: w, grid: g, launch: a } = t.p.night
  assert.equal(w.pumped + w.water, w.replenished + 2)
  assert.equal(w.taken + w.bags, w.ground)
  assert.equal(g.wind + g.manual, g.spent + g.charge)
  assert(g.charge >= 0 && w.bags >= 0 && w.water >= 0)
  assert.equal(
    a.food,
    t.p.events.filter((e) => e.type === 'stow').reduce((n, e) => n + e.amount, 0),
  )
  assert(a.food <= 3)
  if (a.people) {
    const seats = a.people.filter((c) => c.boarded).map((c) => c.seat)
    assert(seats.length <= berths(a))
    assert.equal(seats.length, new Set(seats).size)
    assert(a.people.every((c) => !c.boarded || (c.arrived && c.called)))
  }
}
test('grid recordings stay on the watch until the player takes over. The chart can be put away', () => {
  const old = gridRun('win').export(),
    g = resume(old)
  assert.equal(old.version, 'grid-1')
  assert.deepEqual(g.export(), old)
  assert(!g.p.night.launch)
  g.upgrade(true, true, true, true, true)
  wait(g, 1, g.input)
  assert.equal(g.export().arkAt, old.end)
  assert.equal(arkStop(g.p.night), 'ridge')
  const t = arkRun('route')
  act(t, 'standBy', true)
  assert(t.p.night.launch.paused)
  assert.equal(arkStop(t.p.night), undefined)
  act(t, 'resumeArk')
  assert.equal(arkStop(t.p.night), 'pod')
  assert.equal(t.p.night.nodes.filter((n) => n.key === 'pad').length, 1)
  assert.deepEqual(resume(t.export()).p.night, t.p.night)
})
test('all eight playable entries and both endings are ordinary inputs with conserved water, meals and electricity', () => {
  for (const key of ['ready', 'chart', 'pod', 'drive', 'weld', 'adrift', 'surge', 'fast', 'safe', 'lost']) {
    const take = read(key),
      t = resume(take)
    assert.deepEqual(t.export(), take)
    audit(t)
    if (key === 'weld') {
      assert(t.p.night.launch.weld > 0)
      wait(t, 9 * HZ, t.input)
      assert.equal(t.p.night.launch.weld, 0)
    }
    if (key === 'ready') {
      assert.equal(nearbyAction(t.p, t.map).type, 'departure')
      assert.equal(secondaryAction(t.p, t.map).type, 'tempest')
      wait(t, 1, { ...t.input, use: true })
      wait(t, 1, { ...t.input, use: false, jump: true })
      assert(!t.p.night.launch.active && !t.p.night.work)
    }
  }
})
test('a continuous fresh landing through the launch does not need an imported inventory. Forged results fail', () => {
  const take = read('safe'),
    t = trip(42, true)
  t.upgrade(true, true, true, true, true)
  for (const cmd of take.track) {
    wait(t, cmd.tick - t.p.tick, t.input)
    wait(t, 1, cmd)
  }
  wait(t, take.end - t.p.tick, t.input)
  assert.equal(t.export().arkAt, 0)
  assert.equal(t.p.night.launch.result.kind, 'seed')
  assert.equal(t.p.night.launch.food, 3)
  audit(t)
  assert.deepEqual(resume(t.export()).p.night, t.p.night)
  assert.match(observations(take), /把春天带走/)
  take.events.find((e) => e.type === 'ignite').saved.pop()
  assert.throws(() => resume(take), /复算/)
  take.arkAt = take.gridAt - 1
  assert.throws(() => resume(take), /版本/)
})
test('the first gap is a real choice. Every outcome counts only people aboard at ignition', () => {
  for (const [key, kind, passengers, slot] of [
    ['early', 'some', 1, 1],
    ['alone', 'alone', 0, 1],
    ['plain', 'all', 3, 2],
    ['late', 'seed', 3, 2],
    ['lost', 'lost', 0, 0],
  ]) {
    const t = key === 'lost' ? resume(read(key)) : arkRun(key),
      a = t.p.night.launch
    assert.equal(a.result.kind, kind)
    assert.equal(a.result.saved.length, passengers)
    assert.equal(a.result.window, slot)
    assert.equal(a.result.left.length, 3 - passengers)
    assert.equal(a.result.food + passengers, a.food)
    if (key === 'late') assert(t.p.events.some((e) => e.type === 'towCrew'))
    audit(t)
  }
})
test('call, arrival, boarding, and extension are distinct. A cancelled extension costs nothing', () => {
  const t = resume(read('surge')),
    s = t.p.night,
    a = s.launch
  assert.equal(windowAt(a), 0)
  assert.equal(a.people.filter((c) => c.boarded).length, 1)
  assert(a.people.every((c) => c.called && c.arrived))
  // With one ration, offering the wing seats would promise a rescue the pantry cannot fund.
  for (const food of [1, 2, 3]) {
    const launch = { ...a, food }
    const query = { ...t.p, night: { ...s, launch } }
    assert.equal(secondaryAction(query, t.map)?.type, food > 1 ? 'expand' : undefined)
    assert.equal(berths({ ...launch, expanded: true }), food)
  }
  const charge = s.grid.charge
  wait(t, 1, { ...t.input, build: true })
  wait(t, 1, { ...t.input, build: false, x: 1 })
  assert(!s.work && !a.expanded)
  assert.equal(s.grid.charge, charge)
  wait(t, 10, { ...t.input, x: 0 })
  act(t, 'expand', true)
  wait(t, 2, t.input)
  assert.equal(s.grid.charge, charge - 8 * HZ)
  assert.equal(a.people.filter((c) => c.boarded).length, 3)
  assert.equal(secondaryAction(t.p, t.map), undefined)
  audit(t)
})
test('sea rises without reversing. A missed window floods every summit. A restart restores the actual branch point', () => {
  const t = resume(read('fast')),
    s = t.p.night,
    a = s.launch
  until(t, a.deadline / HZ - 1)
  assert(nearbyAction(t.p, t.map).reason)
  let high = s.tide.level
  for (let i = 0; i < HZ; i++) {
    wait(t, 1, t.input)
    assert(s.tide.level >= high)
    high = s.tide.level
  }
  assert.equal(a.result.kind, 'lost')
  assert.equal(a.result.saved.length, 0)
  assert(t.map.height.every((h) => h < high * 10))
  assert.deepEqual(t.beforeDeparture(), read('ready'))
  const restart = resume(t.beforeDeparture())
  act(restart, 'departure')
  assert.equal(restart.p.night.launch.deadline, 115 * HZ)
  assert.equal(a.deadline, 76 * HZ)
  audit(restart)
})
test('a launch interrupted just before ignition can still use the second gap after landing', () => {
  const t = resume(read('ready'))
  act(t, 'tempest', true)
  until(t, 28)
  wait(t, 1, { ...t.input, use: true })
  wait(t, 103, { ...t.input, use: false })
  wait(t, 1, { ...t.input, jump: true })
  wait(t, 1, { ...t.input, jump: false })
  until(t, 32)
  assert(!t.p.night.launch.result)
  assert.equal(windowAt(t.p.night.launch), 0)
  assert.equal(secondaryAction(t.p, t.map).type, 'expand')
})
test('escape and camera remain finite in portrait and landscape, and the old planet stays below the ship', () => {
  const t = resume(read('fast'))
  act(t, 'ignite')
  const a = t.p.night.launch,
    events = t.p.events.length
  let prev = 0
  for (let i = 0; i < 13 * HZ; i++) {
    const path = trajectory(a, t.site)
    const radius = Math.hypot(...path.pos)
    assert(radius + 1e-7 >= prev)
    prev = radius
    for (const [w, h] of [
      [393, 852],
      [852, 393],
    ]) {
      const { eye, focus, up } = tracking(a, path, w, h)
      assert([...eye, ...focus, ...up].every(Number.isFinite))
      assert(Math.hypot(...eye) > t.site.radius)
    }
    wait(t, 1, t.input)
  }
  assert(prev > t.site.radius * 2)
  assert.equal(t.p.events.length, events)
  assert.deepEqual(resume(t.beforeDeparture()).export(), read('ready'))
})
