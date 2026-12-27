import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Journey } from '../src/landing/journey.js'
import { waitFor } from '../src/landing/watch.js'
import { extraJob } from '../src/landing/haven.js'
import { distance } from '../src/landing/surface.js'
import { nearbyAction } from '../src/landing/night.js'
import { act, arkRun, special, until } from '../scripts/first-ark.js'
import { havenRun } from '../scripts/first-haven.js'
import { walk, face } from '../scripts/second-flood.js'
import { trip, wait } from '../scripts/first-night.js'
import { observations } from '../scripts/shore-notes.js'
import { ironRun } from '../scripts/first-iron.js'
const modern = (t) => t.upgrade(true, true, true, true, true, true)
const file = (k) => JSON.parse(readFileSync('examples/p489/' + k + '.json'))
function read(data) {
  const t = trip(42, true)
  return Journey.read(data, t.site, t.map, 42)
}
function verify(t) {
  const data = t.export()
  assert.equal(data.version, 'haven-1')
  assert.deepEqual(read(data).export(), data)
}
test('4.8.1 late takeover survives 90 min, async reconstruction, invalid pages and premature upgrades', async () => {
  const t = arkRun('ready'),
    at = t.p.tick
  modern(t)
  wait(t, 90 * 3600 - at, t.input)
  const data = t.export(),
    progress = []
  assert.equal(data.havenAt, at)
  assert.equal(data.pages.length, 5)
  const r = await Journey.restore(data, t.site, t.map, 42, (n) => progress.push(n))
  assert(progress.length > 20)
  assert.deepEqual(r.export(), data)
  act(r, 'departure')
  assert(r.p.night.launch.moor)
  assert.equal(read(r.beforeDeparture()).p.night.launch.active, false)
  data.pages[0][1]++
  assert.throws(() => read(data))
  data.pages[0][1]--
  data.havenAt = data.arkAt - 1
  assert.throws(() => read(data))
})
test('4.8.2 stop waiting for the bellows, critical pressure and launch window', () => {
  const t = ironRun('blast')
  modern(t)
  wait(t, 1, t.input)
  assert.equal(waitFor(t.p), '橙火')
  let count = 0
  while (waitFor(t.p) && ++count < 1100) wait(t, 1, t.input)
  assert(count < 1100 && t.p.night.smith.remaining > 0)
  act(t, 'stoke')
  const g = read(file('storm'))
  assert.equal(waitFor(g.p), '末班')
  until(g, 41)
  assert.equal(waitFor(g.p), '')
  special(g, 'pumpDeck')
  assert.equal(waitFor(g.p), '末班')
  until(g, 50)
  assert.equal(waitFor(g.p), '')
})
test('4.8.3 cliff chart and both distant finds, no second pickup', () => {
  const t = havenRun('mill'),
    h = t.p.night.haven
  assert(h.chart && h.rope && h.heirloom)
  assert(!extraJob(t.p))
  assert.deepEqual(
    t.p.events.filter((e) => ['shellChart', 'ropeCache', 'millCache'].includes(e.type)).map((e) => e.type),
    ['shellChart', 'ropeCache', 'millCache'],
  )
  verify(t)
})
test('4.8.4 survey, abandon work without spending, place and reclaim both timber projects', () => {
  for (const key of ['cistern', 'winchPost']) {
    const t = read(file('plot')),
      s = t.p.night,
      h = s.haven,
      wood = s.wood
    if (key === 'winchPost') act(t, 'rotateLot', true)
    wait(t, 1, { ...t.input, use: true })
    wait(t, 1, { ...t.input, use: false, z: 1 })
    assert.equal(s.wood, wood)
    assert.equal(s.work, null)
    wait(t, 12, { ...t.input, z: 0 })
    act(t, key)
    assert.equal(s.wood, wood - 2)
    assert.equal(h.outpost.key, key)
    for (const home of s.district.homes) {
      for (const o of [home.old, home.lot]) assert(distance(h.outpost.n, o.n) * t.p.radius >= 3.05)
      for (const n of home.trail) assert(distance(h.outpost.n, n) * t.p.radius >= 1.77)
    }
    walk(t, h.outpost.n, 1.95)
    special(t, 'packLot')
    assert.equal(s.wood, wood)
    assert(!s.nodes.some((n) => n.key === key))
    verify(t)
  }
})
test('4.8.5 second heat is exclusive, tool or cog, never both', () => {
  const t = read(file('forge')),
    g = read(file('forge'))
  special(t, 'gearFirst')
  act(g, 'edgeAxe')
  const m = t.p.night.smith
  assert(m.cog && !m.edge && !m.hot)
  assert(!g.p.night.smith.cog && g.p.night.smith.edge)
  assert(!extraJob(t.p))
  walk(t, t.p.night.vale.edge)
  face(t, t.p.night.vale.field.n)
  act(t, 'mountCog')
  assert(m.installed && !m.edge)
  const drive = havenRun('drive')
  for (const count of [4, 0, 2]) {
    special(drive, 'reserve')
    assert.equal(drive.p.night.haven.reserve, count)
  }
  verify(drive)
  verify(t)
})
test('4.8.6 sealing consumes real grain, one bell gets three people moving after the flag', () => {
  const t = havenRun('seed'),
    s = t.p.night
  const stock = s.vale.stock
  act(t, 'seedCase')
  assert.equal(s.vale.stock, stock - 2)
  assert.equal(s.launch.seedSource, '仓麦两捆')
  assert.notEqual(nearbyAction(t.p, t.map)?.type, 'seedCase')
  const g = read(file('crew')),
    a = g.p.night.launch
  assert(a.people.every((c) => c.called && c.arrived && c.boarded))
  assert(g.p.events.some((e) => e.type === 'weaveCall'))
  assert(g.p.events.some((e) => e.type === 'carpentry'))
  assert(!g.p.events.some((e) => e.type === 'guideCrew'))
  assert.equal(a.result.saved.length, 3)
})
test('4.8.7 ignoring the warning blocks launch, pumping recovers but cannot erase damage', () => {
  const t = read(file('storm')),
    a = t.p.night.launch
  until(t, 51)
  assert(a.moor.blocked)
  assert.match(nearbyAction(t.p, t.map).reason, /摇柄/)
  special(t, 'pumpDeck')
  act(t, 'ignite')
  assert.equal(a.result.gear, '备用机进水')
  assert.equal(a.result.kind, 'seed')
  assert.equal(a.result.repairs, 1)
  verify(t)
})
test('4.8.8 priority berth calls an actual walker and protects early machinery', () => {
  const t = read(file('ready')),
    s = t.p.night,
    a = s.launch
  act(t, 'departure')
  walk(t, t.site.at(7.2, -7.9))
  walk(t, a.people[0].n, 1.94)
  special(t, 'firstSeat')
  assert.equal(a.priority, 0)
  assert(!a.people[0].boarded)
  walk(t, t.site.at(7.2, -7.9))
  walk(t, a.pad.n, 2.79)
  until(t, 29)
  assert.equal(a.people[0].seat, 0)
  act(t, 'ignite')
  assert.deepEqual(a.result.saved, ['采花人'])
  assert.equal(a.result.gear, '备用机完好')
  verify(t)
})
test('4.8.9 complete from fresh orbit, replay all five forks and retake both boats', () => {
  const data = file('crew'),
    t = trip(42, true)
  modern(t)
  let i = 0
  while (t.p.tick < data.end) t.advance(data.track[i]?.tick === t.p.tick ? data.track[i++] : t.input)
  assert.equal(t.p.night.launch.result?.kind, 'seed')
  assert.equal(t.export().havenAt, 0)
  verify(t)
  for (const g of [t, read(data)]) {
    assert.equal(g.decisions().length, 5)
    for (const { tick } of g.decisions()) {
      const r = read(g.forkAt(tick))
      assert.equal(r.p.tick, tick)
      assert(!r.p.night.launch?.result)
      wait(r, 2, r.input)
      verify(r)
    }
    assert.throws(() => g.forkAt(23))
    const again = read(g.beforeDeparture())
    act(again, 'tempest', true)
    assert(again.p.night.launch.extreme)
  }
  assert.match(JSON.stringify(observations(data)), /浮台抢修/)
})
