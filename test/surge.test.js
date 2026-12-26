import test from 'node:test'
import assert from 'node:assert/strict'
import { distance } from '../src/landing/surface.js'
import { Journey } from '../src/landing/journey.js'
import { nearbyAction } from '../src/landing/night.js'
import { defence, depth, secondLevel, RISE2, HIGH2, FALL2, END2, safeBarn } from '../src/landing/surge.js'
import { stormMemo, stormStop } from '../src/landing/surge-hud.js'
import { valeRun } from '../scripts/first-vale.js'
import { trip, wait, approach } from '../scripts/first-night.js'
import { walk, water, action, until, drill, surgeRun, toHaven, back } from '../scripts/second-flood.js'

function replay(g) {
  const data = JSON.parse(JSON.stringify(g.export()))
  const copy = Journey.read(data, g.site, g.map, g.seed)
  assert.deepEqual(copy.export(), g.export())
  assert.deepEqual(copy.p.night, g.p.night)
  return copy
}
test('P4.5 remains deterministic, upgrade starts at takeover and only after harvest', () => {
  const old = valeRun('delivery')
  const g = replay(old)
  assert.equal(g.export().version, 'vale-1')
  const at = g.p.tick
  g.upgrade()
  wait(g, 1)
  g.upgrade()
  assert.equal(g.export().surgeAt, at)
  assert.equal(g.export().version, 'surge-1')
  assert.equal(g.p.night.storm.age, 0)
  replay(g)
  for (const surgeAt of [-1, at + 5, 0.23, null])
    assert.throws(() => Journey.read({ ...g.export(), surgeAt }, g.site, g.map, g.seed))
  assert.throws(() => Journey.read({ ...g.export(), events: [] }, g.site, g.map, g.seed))
  const fresh = trip(42, true)
  fresh.upgrade()
  for (const cmd of old.export().track) {
    wait(fresh, cmd.tick - fresh.p.tick, fresh.input)
    wait(fresh, 1, cmd)
  }
  wait(fresh, at - fresh.p.tick, fresh.input)
  assert.equal(fresh.p.night.storm, undefined)
  wait(fresh, 1)
  assert.deepEqual(fresh.p.night.storm, g.p.night.storm)
  replay(fresh)
})
test('local crest follows connected sea and does not submerge a dry depression', () => {
  const { p, site } = drill(),
    s = p.night,
    f = s.storm
  assert.equal(f.peak, 4.5)
  assert(f.barnMax > 2.48 && f.barnMax < 2.5)
  assert(f.fieldMax > 1.3)
  assert.equal(
    depth(
      {
        sample() {
          return { ground: 102, water: 100 }
        },
      },
      p.n,
      4.5,
    ),
    0,
  )
  assert.equal(depth(site, f.haven.n, f.peak), 0)
  for (const [age, level] of [
    [RISE2, 0],
    [HIGH2, f.peak],
    [FALL2, f.peak],
    [END2, 0],
  ])
    assert.equal(secondLevel(age, f.peak), level)
  assert.equal(stormStop(s), 'barn')
  assert.match(defence(p).reason, /木料/)
})
test('construction uses a separate button, is interruptible and debits only on completion', () => {
  const g = surgeRun('timber'),
    s = g.p.night
  assert.equal(nearbyAction(g.p, g.map).type, 'collect')
  assert.equal(defence(g.p).type, 'shoreUp')
  wait(g, 1, { build: true })
  wait(g, 61)
  wait(g, 1, { z: 1 })
  assert.equal(s.storm.tier, 0)
  assert.equal(s.wood, 7)
  assert.equal(s.work, null)
  action(g, 'shoreUp')
  assert.equal(s.wood, 5)
  assert(!safeBarn(s.storm))
  action(g, 'jackUp')
  assert.equal(s.wood, 3)
  assert(safeBarn(s.storm))
  assert(!defence(g.p))
  replay(g)
})
test('same planted field and water, one tier loses grain, high warehouse and floating bed survive', () => {
  const low = surgeRun('overtop'),
    high = surgeRun('hold')
  const a = low.p.night,
    b = high.p.night
  assert.equal(a.tide.level, b.tide.level)
  assert(a.storm.breached && a.storm.salted && a.storm.cropLost)
  assert.equal(a.vale.stock, 0)
  assert.equal(a.storm.wet, 2)
  assert.equal(b.vale.stock, 2)
  assert(b.storm.lift > 1.3 && !b.storm.breached && !b.storm.salted)
  assert.notEqual(b.vale.planted, null)
  assert.equal(b.storm.status, 'adrift')
  until(high, END2)
  assert.equal(b.storm.lift, 0)
  assert.equal(b.tide.level, 0)
  assert.equal(b.vale.worker.phase, 'waiting')
  replay(high)
})
test('flag dispatches the resident, stores are eaten once at crest and farming resumes after the return walk', () => {
  const g = surgeRun('ready'),
    s = g.p.night,
    f = s.storm
  assert(f.signal && f.status === 'safe' && f.evac.travel > 15)
  assert.equal(f.stock, 2)
  assert.equal(s.vale.stock, 2)
  assert.equal(f.meals, 0)
  until(g, HIGH2)
  assert.equal(f.stock, 0)
  assert.equal(f.meals, 1)
  until(g, END2)
  assert.equal(f.status, 'return')
  wait(g, 3200)
  assert.equal(f.status, 'returned')
  assert.equal(f.evac, null)
  assert.equal(s.vale.stock, 4)
  assert.equal(s.vale.harvests, 3)
  assert.equal(s.vale.worker.phase, 'waiting')
  for (const type of ['swell', 'inland', 'ashore', 'supper', 'homeAgain', 'allClear'])
    assert.equal(g.p.events.filter((e) => e.type === type).length, 1, type)
  assert.match(stormMemo(s), /浮田/)
  replay(g)
})
test('swimming rescue, safe without food, drinking water unlocks the return', () => {
  const g = surgeRun('rope'),
    s = g.p.night,
    f = s.storm
  assert(g.p.swim && f.evac.lift > 1)
  assert(distance(g.p.n, f.evac.n) * g.site.radius > 1.6)
  assert.equal(stormStop(s), 'castaway')
  action(g, 'launch')
  assert(f.rescued)
  until(g, END2)
  assert.equal(f.status, 'safe')
  assert.equal(f.meals, 0)
  water(g)
  walk(g, s.vale.door)
  toHaven(g)
  action(g, 'comfort')
  wait(g, 1500)
  assert.equal(f.status, 'returned')
  assert.equal(s.water, 0)
  replay(g)
})
test('missed warning is recoverable by hand, one flask each for resident, grain, salt and replanting', () => {
  const g = surgeRun('after'),
    s = g.p.night,
    f = s.storm
  assert.equal(stormStop(s), 'spring')
  assert.match(stormMemo(s), /救回 2/)
  walk(g, s.vale.door)
  for (const act of ['comfort', 'rescueGrain', 'desalinate', 'irrigate']) {
    water(g)
    walk(g, ['comfort', 'rescueGrain'].includes(act) ? s.vale.door : g.site.at(1.4, -8.86))
    action(g, act)
    assert.equal(s.water, 0)
    wait(g, 45)
  }
  wait(g, 2240)
  assert.equal(f.status, 'returned')
  assert(!f.salted && !f.wet && f.recovered === 2)
  assert.equal(s.vale.stock, 4)
  assert.equal(stormStop(s), '')
  replay(g)
})

test('four bundles at risk can instead pay for one meal and leave a reclaimable pair', () => {
  for (const shift of [false, true]) {
    const g = drill(),
      s = g.p.night,
      f = s.storm,
      v = s.vale
    water(g)
    walk(g, g.site.at(1.4, -8.86))
    action(g, 'irrigate')
    walk(g, v.door)
    until(g, 44 * 60)
    assert.equal(v.stock, 4)
    if (shift) {
      action(g, 'collect')
      toHaven(g)
      action(g, 'provision')
      back(g)
      action(g, 'collect')
      toHaven(g)
      action(g, 'restock')
      assert.equal(f.stock, 4)
    }
    until(g, END2)
    assert.equal(v.stock + f.wet + f.lost + 2 * f.meals + f.stock, 4)
    if (shift) {
      assert.equal(f.meals, 1)
      action(g, 'reclaim')
      assert.equal(v.load, 'milling')
      assert.equal(f.stock, 0)
      assert.notEqual(nearbyAction(g.p, g.map)?.type, 'reclaim')
    } else {
      assert.equal(f.wet, 2)
      assert.equal(f.lost, 2)
    }
    replay(g)
  }
})
test('higher water upgrades the connected surface once, no rebuilding during the swell', async () => {
  const { horizon } = await import('../src/landing/horizon.js')
  const { terrainBuilder } = await import('../src/land/art.js')
  const { mul } = await import('../src/view/mesh.js')
  const g = drill(),
    q = g.p.night.tide,
    uploads = []
  const draw = horizon(
    {
      set(key, m) {
        uploads.push(key)
        assert(m.v.every(Number.isFinite))
      },
    },
    g.map,
    terrainBuilder()(g.map),
    g.site.radius,
  )
  const eye = mul(g.p.n, g.site.radius + 7)
  draw(eye, { peak: q.peak, level: q.peak })
  draw(eye, q)
  for (const age of [RISE2 + 2, HIGH2, FALL2, END2 - 2]) {
    until(g, age)
    assert.equal(draw(eye, q)[1], 'surge')
  }
  until(g, END2)
  assert.equal(draw(eye, q)[1], 'tide')
  assert.deepEqual(uploads, ['headland', 'tide', 'surge', 'surge'])
})
test('hand-harvest without a worker still opens a route from the actual visitor and accepts an empty flag', () => {
  const g = valeRun('sown'),
    s = g.p.night
  g.upgrade()
  wait(g, 1440)
  approach(g, 'field')
  action(g, 'bundle')
  assert.equal(s.storm, undefined)
  approach(g, 'barn')
  action(g, 'deliver')
  wait(g, 1)
  const f = s.storm
  assert(!s.vale.worker)
  assert.deepEqual(f.path[0], s.visitor.n)
  walk(g, g.site.at(3, -5.6))
  walk(g, g.site.at(2, 1))
  walk(g, s.visitor.n, 1.15)
  toHaven(g)
  action(g, 'beacon')
  until(g, HIGH2)
  assert.equal(f.status, 'safe')
  assert.equal(f.meals, 0)
  replay(g)
})
test('every public checkpoint replays in the game and offline notes only report completed actions', async () => {
  const { readFileSync } = await import('node:fs')
  const { observations } = await import('../scripts/shore-notes.js')
  const g = trip(42, true)
  for (const key of ['timber', 'floats', 'signal', 'rope', 'ready', 'after']) {
    const data = JSON.parse(readFileSync('examples/p46/' + key + '.json', 'utf8'))
    const copy = Journey.read(data, g.site, g.map, g.seed)
    assert.deepEqual(copy.export(), surgeRun(key).export())
    assert(copy.p.night.storm)
    if (key === 'ready') {
      assert.match(observations(data), /带粮升旗　[0-9.]+ 秒/)
      assert.match(observations(data), /解缆　没有记录/)
    }
  }
})
