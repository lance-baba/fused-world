import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trip, complete, approach, use, wait } from '../scripts/first-night.js'
import { tideRun, hands } from '../scripts/first-tide.js'
import { motion } from '../src/landing/landmarks.js'
import { nearbyAction, lightAt, guide } from '../src/landing/night.js'
import { Journey } from '../src/landing/journey.js'
import { RISE, CREST, CLEAR, EBB } from '../src/landing/tide.js'
import { seedHouse, basketRise } from '../src/landing/seed-house.js'
import { horizon } from '../src/landing/horizon.js'
import { terrainBuilder } from '../src/land/art.js'
import { mul } from '../src/view/mesh.js'
const replay = (g, d = g.export()) => Journey.read(d, g.site, g.map, g.seed)
const until = (g, t) => wait(g, t - g.p.night.tide.age)
const count = (q) => q.stock + q.carrying + q.beds.length + q.lost

test('old films never start a flood, even after dawn. Continuing one starts a fresh local clock', () => {
  const g = trip()
  const take = JSON.parse(readFileSync('examples/p432/meet-camp.json'))
  const original = replay(g, take)
  assert.deepEqual(original.export(), take)
  assert.equal(original.p.night.tide, undefined)
  original.upgrade()
  assert.equal(original.export().tideAt, take.end)
  assert.equal(original.p.night.tide.age, 0)
  wait(original, RISE + 50)
  assert.deepEqual(replay(original).p, original.p)
  const d = original.export()
  assert.throws(() => replay(g, { ...d, tideAt: -1 }))
  assert.throws(() => replay(g, { ...d, version: 'verge-1' }))
  assert.throws(() => replay(g, { ...d, tideAt: d.end + 1 }))
})

test('100 coasts have connected low storage, a dry bed, and a silent clock before morning', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const g = trip(seed),
      q = g.p.night.tide
    assert(q, 'seed ' + seed)
    const high = g.site.sample(q.ridge.n, q.peak)
    assert(high.ground > Math.max(high.water, 100 + q.peak))
    const low = g.site.sample(q.store.n, q.peak)
    assert(low.ground > 100.3 && low.water - low.ground > 0.8)
    wait(g, 60)
    assert.equal(q.age, 0)
    assert.equal(q.level, 0)
  }
})
test('two independent physical clues before sleep, optional memory after a gift', () => {
  const g = trip(),
    q = g.p.night.tide
  hands(g, 'ridge', 'store')
  assert(q.rings && q.shell && !q.memory)
  assert(motion(g.site, g.p, 10, 6).v.every(Number.isFinite))
  assert(!g.p.night.choice)
  assert(!nearbyAction(g.p, g.map))
  assert.equal(q.stock, 3)
  const h = complete(trip(), 'camp')
  hands(h, 'visitor')
  wait(h, 255)
  assert(h.p.night.tide.memory)
  assert(!h.p.night.tide.rings && !h.p.night.tide.shell)
  assert.equal(h.p.events.filter((e) => e.type === 'memory').length, 1)
  assert.deepEqual(replay(h).p, h.p)
})
test('turning the winch spends once on completion. It accepts wood or the spare battery', () => {
  for (const route of ['camp', 'pod']) {
    const g = complete(trip(), route),
      s = g.p.night,
      q = s.tide
    if (route === 'pod') hands(g, 'log')
    hands(g, 'store')
    approach(g, 'winch')
    const original = s.cell + s.wood
    wait(g, 1, { use: true })
    wait(g, 82)
    assert(basketRise(g.site, s) > 0)
    const partial = replay(g)
    wait(g, 1, { x: 1 })
    assert(!q.lifted)
    assert.equal(s.cell + s.wood, original)
    assert.equal(basketRise(g.site, s), 0)
    wait(partial, 70)
    assert(partial.p.night.tide.lifted)
    assert.equal(partial.p.night.wood + partial.p.night.cell, original - 1)
    use(g)
    assert.equal(s.cell + s.wood, original - 1)
    until(g, CREST)
    assert(q.lifted && !q.wet)
    assert(basketRise(g.site, s) > q.level + 100 - g.site.sample(q.store.n).ground)
    assert(q.raft > 0)
    until(g, CLEAR)
    assert.equal(q.raft, 0)
    assert.equal(basketRise(g.site, s), 0)
    assert.equal(q.stock, 3)
    hands(g, 'store', 'ridge')
    assert.equal(count(q), 3)
    assert.deepEqual(replay(g).p, g.p)
  }
})
test('carrying and farming pay off without power, wood, waiting for a flood or meeting the visitor', () => {
  for (const seed of [42, 1, 2, 3, 4, 5, 6, 7]) {
    const g = complete(trip(seed), 'pod'),
      s = g.p.night,
      q = s.tide
    hands(g, 'store', 'store')
    assert.equal(guide(g.p).key, 'ridge')
    assert.equal(lightAt(s), 0)
    assert.equal(q.carrying, 1)
    assert.equal(count(q), 3)
    hands(g, 'ridge', 'ridge', 'store', 'ridge', 'store', 'ridge')
    assert.equal(q.beds.length, 3)
    assert(!s.flower && !s.wood && !s.cell)
    assert.equal(count(q), 3)
    wait(g, 1080)
    assert(seedHouse(g.site, s).v.every(Number.isFinite))
    hands(g, 'ridge', 'ridge', 'ridge')
    assert.equal(q.grain, 3)
    assert.notEqual(nearbyAction(g.p, g.map)?.type, 'reap')
    until(g, EBB)
    assert(!q.wet && g.p.events.some((e) => e.type === 'saved'))
    assert.equal(count(q), 3)
  }
})
test('missed warning leads to swimming, salt damage and a playable recovery after drainage', () => {
  const g = tideRun('swim'),
    s = g.p.night,
    q = s.tide
  assert(g.p.swim && q.wet && q.stock === 3)
  assert.equal(nearbyAction(g.p, g.map), null)
  assert.deepEqual(replay(g).p, g.p)
  until(g, CLEAR + 12)
  assert(g.p.grounded && !g.p.swim)
  assert.equal(q.level, 0)
  assert.match(nearbyAction(g.p, g.map).reason, /清水/)
  wait(g, 5, { use: true })
  assert(!s.work && q.stock === 3)
  hands(g, 'spring', 'store')
  assert.equal(s.water, 0)
  assert.equal(q.carrying, 1)
  assert.equal(q.lost, 2)
  assert.equal(q.stock, 0)
  hands(g, 'ridge', 'ridge')
  wait(g, 1100)
  hands(g, 'ridge')
  assert.equal(q.grain, 1)
  assert.equal(count(q), 3)
  assert.deepEqual(replay(g).p, g.p)
  const data = g.export()
  data.events.push({ tick: data.end, type: 'saved' })
  assert.throws(() => replay(g, data), /复算/)
})
test('a wave during a repair cancels it without consuming the cell', () => {
  const start = tideRun('pulley')
  while (!start.p.night.tide.wet) wait(start, 1)
  const wet = start.p.night.tide.age
  const g = tideRun('pulley')
  until(g, wet - 66)
  wait(g, 1, { use: true })
  assert.equal(g.p.night.work?.type, 'hoist')
  wait(g, 70)
  assert.equal(g.p.night.cell, 1)
  assert(!g.p.night.tide.lifted && g.p.night.tide.wet && !g.p.night.work)
  assert.equal(g.p.events.at(-1).type, 'cancel')
})
test('a stationary camera uploads one connected crest mesh throughout rising and falling water', () => {
  const g = tideRun('before'),
    q = g.p.night.tide,
    seen = []
  const draw = horizon(
    {
      set(k, m) {
        seen.push(k)
        assert(m.v.every(Number.isFinite))
      },
    },
    g.map,
    terrainBuilder()(g.map),
  )
  const eye = mul(g.p.n, 107)
  assert.equal(draw(eye, q)[1], 'tide')
  for (const t of [RISE + 2, CREST, EBB, CLEAR - 2]) {
    until(g, t)
    assert.equal(draw(eye, q)[1], 'surge')
  }
  until(g, CLEAR)
  assert.equal(draw(eye, q)[1], 'tide')
  assert.deepEqual(seen, ['headland', 'tide', 'surge'])
})
test('observation aid reports recorded actions only after replay, never guesses motivation', async () => {
  const { observations } = await import('../scripts/shore-notes.js')
  const take = tideRun('before').export()
  const report = observations(take)
  assert.match(report, /拆取物资/)
  assert.match(report, /修好绞盘/)
  assert.doesNotMatch(report, /背一袋种子/)
  take.events.pop()
  assert.throws(() => observations(take), /复算/)
})
