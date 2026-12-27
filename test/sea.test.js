import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey } from '../src/landing/journey.js'
import { distance } from '../src/landing/surface.js'
import { makeSea, activePort, seaFloor, beat, tile } from '../src/landing/shoal.js'
import { nearbyAction, secondaryAction } from '../src/landing/night.js'
import { extraJob } from '../src/landing/haven.js'
import { trip, wait } from '../scripts/first-night.js'
import { act, special, until } from '../scripts/first-ark.js'
import { seaRun, circuit } from '../scripts/first-sea.js'
import { havenRun } from '../scripts/first-haven.js'
import { walk, face } from '../scripts/second-flood.js'
const replay = (g) => Journey.read(g.export(), g.site, g.map, 42)
test('四个港口都有足够深的水、独立落脚点和二十位居民', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const { site, map } = trip(seed, true)
    const { ports } = makeSea(site, map)
    assert.equal(ports.length, 5, 'seed ' + seed)
    const towns = ports.slice(1)
    assert.equal(towns.flatMap((o) => o.houses).length, 27)
    assert.equal(new Set(towns.flatMap((o) => o.folk.map((c) => c.label))).size, 20)
    for (const o of towns) {
      for (const other of ports) if (o !== other) assert(distance(o.n, other.n) * site.radius > 40)
      for (const m of [o, o.jetty, ...o.houses])
        assert(site.sample(m.n).water, 'dry at ' + seed + ' port ' + o.id)
    }
  }
})
test('旧足迹保留旧海面，启用日不得早于接手', () => {
  const g = havenRun('plot')
  assert(!replay(g).p.night.sea)
  assert.throws(() => Journey.read({ ...g.export(), seaAt: -1 }, g.site, g.map, 42))
  g.seaAt = g.p.tick
  wait(g, 1, g.input)
  assert.equal(replay(g).p.night.sea.ports.length, 5)
})
test('不操舵也能靠岸。转向可以接三枚风种，飞行中途存档仍然一致', () => {
  const g = seaRun('departure')
  special(g, 'boardRay')
  const a = g.p.night.sea.passage
  for (const w of a.wisps) {
    const n = Math.ceil(a.total * w.time) - a.age
    wait(g, n, { ...g.input, x: w.side })
    assert.equal(w.caught, true)
  }
  assert.equal(replay(g).p.night.sea.passage.caught, 3)
  wait(g, a.total - a.age, {})
  assert.equal(g.p.night.vale.boost, 2700)
  assert.equal(activePort(g.p).id, 1)
  assert.equal(secondaryAction(g.p, g.map).type, 'returnRay')
  act(g, 'returnRay', true)
  wait(g, g.p.night.sea.passage.total, {})
  assert.equal(activePort(g.p).id, 0)
  assert.equal(extraJob(g.p).type, 'boardRay')
  assert.equal(replay(g).p.night.sea.here, 0)
})
test('公开输入走完四港，奖励只记一次，种子和返航位置能复算', () => {
  const g = seaRun('return'),
    s = g.p.night
  assert.equal(s.sea.here, 0)
  assert.deepEqual(
    g.p.events.filter((e) => e.type === 'answerSea').map((e) => e.island),
    [1, 2, 3, 4],
  )
  assert(s.haven.heirloom)
  const r = replay(g)
  assert.deepEqual(r.export(), g.export())
  assert.deepEqual(r.p.night.sea, s.sea)
  special(g, 'boardRay')
  wait(g, s.sea.passage.total, {})
  const o = activePort(g.p)
  assert.equal(o.visits, 2)
  assert.equal(o.done, true)
  const post = o.houses[0]
  const test = seaFloor(g.p, tile(o, post.x + 0.1, post.z), 0)
  assert(distance(post.n, test.n) * g.site.radius > post.r - 0.01)
  assert.equal(g.p.events.filter((e) => e.type === 'answerSea').length, 4)
})
test('居民运货、停步回应，幼鳐不会隔空获救', () => {
  const g = seaRun('city1'),
    o = activePort(g.p)
  const c = o.folk[0]
  walk(g, c.n, 1.25)
  face(g, c.n)
  const step = c.step
  wait(g, 22, g.input)
  assert.equal(c.step, step)
  assert.equal(nearbyAction(g.p, g.map)?.type, 'meetPilot')
  act(g, 'meetPilot')
  assert(o.met)
  walk(g, o.stops[0].n, 1.12)
  act(g, 'lureCalf')
  wait(g, 190, g.input)
  assert.equal(o.done, false)
})
test('错拍不会点灯，发光时才锁定时机', () => {
  const g = seaRun('city4'),
    o = activePort(g.p)
  walk(g, tile(o, 0, 2.5), 0.35)
  while (beat(g.p)) wait(g, 1, g.input)
  act(g, 'tuneBeacon')
  assert(!o.done)
  while (!beat(g.p)) wait(g, 1, g.input)
  act(g, 'tuneBeacon')
  assert(o.done)
})
test('鲸骨门外有连续的步行花径，吹螺团聚后也能返航', () => {
  const g = seaRun('reunion'),
    o = activePort(g.p)
  assert(o.song && o.done)
  assert(g.p.travel > 130)
  assert(!g.p.swim)
  assert(!g.p.events.some((e) => e.type === 'splash' && e.tick >= o.lit))
  assert.equal(replay(g).p.night.sea.ports[1].song, o.song)
  assert.equal(secondaryAction(g.p, g.map).type, 'returnRay')
  act(g, 'returnRay', true)
  wait(g, g.p.night.sea.passage.total, {})
  assert.equal(activePort(g.p).id, 0)
})
test('从旧船台出海再回家，陶锚与灯芯给急潮争取两段时间，但不能替人登船', () => {
  const g = havenRun('ready'),
    a = g.p.night.launch
  g.seaAt = g.p.tick
  wait(g, 1, g.input)
  const source = a.seedSource
  circuit(g)
  walk(g, g.site.at(0, 1))
  walk(g, a.pad.n, 2.79)
  face(g, a.pad.n)
  act(g, 'tempest', true)
  assert.equal(a.moor.bonus, 10)
  const limit = a.moor.limit
  until(g, a.late / 60 + 1)
  assert.equal(a.moor.limit, limit + 12 * 60)
  assert(!a.moor.blocked)
  act(g, 'ignite')
  wait(g, 750, g.input)
  assert.equal(a.result.fleet.length, 4)
  assert.equal(a.result.saved.length, 0)
  assert.equal(a.result.source, source)
  assert.deepEqual(replay(g).p.night.launch.result, a.result)
})
