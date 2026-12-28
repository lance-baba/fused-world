import assert from 'node:assert/strict'
import { test } from 'node:test'
import { colony, command, restore, tick } from '../src/civil/sim.js'
import { patrol, projectFlood } from '../src/civil/watch.js'
import { compareWorks } from '../src/civil/rise.js'
import { execute, opening, rehearsal } from '../scripts/metro-route.js'

const city = (id = 0) => execute(colony(id), 'hub garden home wind mill lab 40')
const copy = (g) => JSON.parse(JSON.stringify(g))
const outcome = ({ wave, peak, off, moved, aid, kits, citizens }) => ({
  wave,
  peak,
  off,
  moved,
  aid,
  kits,
  citizens,
})
function verify(g, order) {
  const before = copy(g),
    track = projectFlood(g, order, true),
    real = copy(g)
  if (order) assert.equal(command(real, 'city', order), '')
  const last = track.frames.length - 1
  const points = [0, Math.floor(last / 3), track.crest, last - 1, last]
  const expected = new Map()
  const first = real.city.nodes.map(() => -1)
  for (let i = 0; i <= last; i++) {
    do {
      const frame = track.frames[i]
      if (real.tick < frame.tick) tick(real, null)
      for (const [j, n] of real.city.nodes.entries())
        if (n.wetNow && first[j] === -1) first[j] = real.tick - g.tick
      if (real.tick === frame.tick) break
    } while (true)
    assert.equal(real.level, track.frames[i].level)
    if (points.includes(i)) expected.set(i, copy(real))
  }
  assert.equal(real.wave, g.wave + 1)
  assert.deepEqual(outcome(track), outcome(real.report[0]))
  assert.deepEqual(Array.from(track.first), first)
  let cursor
  for (const j of [...points, 0, last]) {
    cursor = track.seek(j, cursor)
    assert.deepEqual(copy(cursor), expected.get(j))
    for (const [index, n] of cursor.city.nodes.entries()) {
      const elapsed = cursor.tick - g.tick
      const changes = track.intervals[index].filter((t) => elapsed >= t)
      assert.equal(Boolean(changes.length % 2), n.wetNow)
    }
  }
  assert.equal(track.frames[track.crest].level, Math.max(...track.frames.map((s) => s.level)))
  for (const i of [...points.reverse(), last, 0]) assert.deepEqual(copy(track.seek(i)), expected.get(i))
  assert.throws(() => track.seek(-1))
  assert.throws(() => track.seek(last + 1))
  assert.deepEqual(copy(g), before)
}
for (let id = 0; id < 3; id++) {
  test(
    'Patrol | planet ' + id + ' reverse seek matches live blocks, water, households and the relief bill',
    () => {
      const g = city(id),
        s = patrol(g),
        index = s.route[0]
      assert.equal(g.city.nodes[index].kind, 'home')
      const { raise, sites } = s.options(index)
      verify(g)
      verify(g, raise.order)
      for (const site of sites) {
        verify(g, site.order)
        const trial = compareWorks(g, site.order)
        const result = s.tryOrder(site)
        assert.deepEqual(trial.after.wet, result.wet)
        assert.ok(result.moved < s.base.moved)
        assert.deepEqual(trial.before.wet, s.base.wet)
      }
    },
  )
}
test('Patrol | tentative orders, cancellation, stale forecasts and double confirmation', () => {
  const g = city(),
    start = copy(g),
    s = patrol(g)
  const { raise, sites } = s.options(s.route[0])
  assert.equal(s.base.off, 3)
  assert.equal(s.base.moved, 10)
  assert.equal(s.tryOrder(raise).off, 2)
  assert.equal(s.tryOrder(sites[0]).off, 1)
  assert.equal(s.tryOrder(), s.base)
  assert.ok(s.confirm())
  assert.deepEqual(copy(g), start)
  s.tryOrder(raise)
  assert.equal(command(g, 'city', sites[0].order), '')
  assert.match(s.confirm(), /城况/)
  const next = patrol(g)
  next.tryOrder(raise)
  const cash = g.stock
  assert.equal(next.confirm(), '')
  assert.ok(next.confirm())
  assert.equal(g.stock, cash - 20)
  assert.equal(g.log.length, start.log.length + 2)
  assert.ok(restore(JSON.stringify(g)))
  assert.match(patrol(g).options(2).raise.reason, /高台/)
})
test('Patrol | no credits given for insufficient funds or blocked sites', () => {
  assert.ok(projectFlood(colony(0)).error)
  const g = opening(),
    s = patrol(g),
    before = copy(g)
  assert.deepEqual(s.route, [])
  assert.match(s.tryOrder(s.options(0).raise).error, /主控塔/)
  assert.match(s.tryOrder(s.options(1).raise).error, /石/)
  assert.match(s.tryOrder(s.options(1).sites[0]).error, /石/)
  assert.ok(s.confirm())
  assert.deepEqual(copy(g), before)
})
test('Patrol | active works and an in-progress flood keep original jobs and timing', () => {
  const g = execute(city(), 'dam')
  assert.ok(g.job)
  verify(g)
  const flooded = city(2)
  while (!flooded.city.flooded && flooded.wave === 1) tick(flooded, null)
  assert.ok(flooded.city.flooded)
  for (let k = 0; k < 9; k++) tick(flooded, null)
  verify(flooded)
  const s = patrol(flooded)
  assert.ok(s.base.first.includes(0))
  s.tryOrder(s.options(2).raise)
  tick(flooded, null)
  assert.match(s.confirm(), /城况/)
})
test('Patrol | 240-block rehearsal has no free parcels and raising still helps at unchanged peak count', () => {
  const g = rehearsal(),
    s = patrol(g)
  const { raise, sites } = s.options(s.route[0])
  assert.equal(sites.length, 0)
  const future = s.tryOrder(raise)
  assert.equal(s.base.off, future.off)
  assert.equal(future.moved, 124)
  assert.equal(s.base.moved, 130)
  verify(g, raise.order)
})
