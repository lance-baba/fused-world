import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Journey, rest } from '../src/landing/journey.js'
import { NIGHT, SUNSET, guide, lightAt, nearbyAction, warmSpot } from '../src/landing/night.js'
import { normals } from '../src/land/art.js'
import { distance, tangent } from '../src/landing/surface.js'
import { meadow, glowPoint } from '../src/landing/camp.js'
import { trip, complete, approach, wait, use } from '../scripts/first-night.js'

test('100 coasts allow both full supply walks via real player inputs without a time warp or rescue', () => {
  for (let i = 1; i <= 100; i++)
    for (const route of ['pod', 'camp']) {
      const g = complete(trip(i), route)
      const s = g.p.night
      assert(
        s.nodes.every((o) => g.site.sample(o.n).ground > 100.3),
        'dry stations ' + i,
      )
      assert(s.done && s.lit && s.axe)
      assert.equal(s.choice, route)
      assert.equal(s.wood + s.sail + s.water + s.plate + s.rescues, 0)
      assert.equal(s.cell, +(route === 'camp'))
      assert.equal(s.jam, +(route === 'camp'))
      assert.equal(s.fruit, +(route === 'pod'))
      assert.equal(s.warmth, 100)
      assert.equal(s.empty.bush, false)
      assert.equal(guide(g.p, 'camp'), undefined)
      assert.equal(g.p.events.filter((e) => e.type === 'dawn').length, 1)
    }
})
test('take requires contact, changes only on the final tick and walking away cancels it', () => {
  const g = trip()
  const s = g.p.night
  wait(g, 1, { use: true })
  assert(!s.work)
  approach(g, 'pod')
  wait(g, 1, { use: true })
  wait(g, s.work.total - 2)
  assert.equal(s.plate, 0)
  wait(g, 1, { x: -1 })
  assert(!s.work && !s.sail)
  assert.equal(g.p.events.at(-1).type, 'cancel')
  use(g)
  assert.equal(s.plate, 1)
  use(g)
  assert.equal(s.plate, 0)
  assert.equal(s.sail, 1)
  assert.equal(s.cell, 1)
  assert(nearbyAction(g.p, g.map).reason)
  wait(g, 100, { use: true })
  assert(!s.choice)
})
test('without supplies neither a log nor an empty stomach can be bypassed by pressing repeatedly', () => {
  const g = trip()
  const s = g.p.night
  approach(g, 'log')
  wait(g, 95, { use: true })
  assert(!s.wood)
  approach(g, 'pod')
  use(g)
  use(g)
  approach(g, 'branch')
  use(g)
  wait(g, 90, { use: true })
  assert.equal(s.wood, 1)
  approach(g, 'pod')
  use(g)
  wait(g, 500, { use: true })
  assert(!s.done && !s.work)
  assert.match(nearbyAction(g.p, g.map).reason, /装水/)
  approach(g, 'spring')
  use(g)
  approach(g, 'pod')
  assert.match(nearbyAction(g.p, g.map).reason, /星莓/)
  approach(g, 'bush')
  use(g)
  approach(g, 'pod')
  use(g)
  assert(s.done)
})
test('dusk, night and a soft rescue leave supplies intact and the very same shore winnable', () => {
  const g = trip()
  approach(g, 'pod')
  use(g)
  use(g)
  const s = g.p.night
  wait(g, SUNSET + 800 - g.p.tick)
  assert(lightAt(s) > 0 && lightAt(s) < 1)
  wait(g, NIGHT - g.p.tick)
  assert.equal(lightAt(s), 1)
  for (let i = 0; i < 5400 && !s.rescues; i++) g.advance(rest())
  assert.equal(s.rescues, 1)
  assert.equal(s.warmth, 100)
  assert(s.axe && s.cell && s.sail)
  assert(distance(g.p.n, g.site.n) < 0.001)
  for (const k of ['bush', 'spring', 'branch', 'pod', 'pod']) {
    approach(g, k)
    use(g)
  }
  assert(s.done)
  assert.equal(lightAt(s), 0)
  assert.equal(g.p.events.filter((e) => e.type === 'rescue').length, 1)
})
test('thermal radius works before bed, too', () => {
  const g = trip()
  for (const k of ['pod', 'pod', 'branch', 'pod']) {
    approach(g, k)
    use(g)
  }
  assert.equal(warmSpot(g.p.night).key, 'pod')
  wait(g, NIGHT + 6000)
  assert.equal(g.p.night.warmth, 100)
  assert.equal(g.p.night.rescues, 0)
})
test('log and standing tree yields are finite, tree removal never writes through to the lab', () => {
  const g = trip()
  approach(g, 'pod')
  use(g)
  use(g)
  const id = normals.findIndex(
    (n, i) =>
      !g.site.clear.has(i) && g.map.timber[i] > 0 && g.map.height[i] > 20 && distance(g.site.n, n) > 0.3,
  )
  const n = normals[id],
    s = g.p.night
  // Locate a real grove for this unit test, then use the collision and harvesting path.
  Object.assign(g.p, { n, f: tangent(n, g.site.f), r: g.site.sample(n).ground, zone: -1 })
  wait(g, 30)
  const before = g.map.timber.slice()
  assert.equal(nearbyAction(g.p, g.map)?.target.id, id)
  use(g)
  assert.equal(s.wood, before[id])
  assert.equal(s.cut[id], before[id])
  assert.deepEqual(g.map.timber, before)
  assert.notEqual(nearbyAction(g.p, g.map)?.target.id, id)
})
test('legacy walks load unchanged, live upgrades start their own clock and can save a half-built camp', () => {
  const g = trip(),
    old = JSON.parse(readFileSync('examples/p41/walk.json'))
  const from = (d) => Journey.read(d, g.site, g.map, 42)
  const player = from(old)
  assert.deepEqual(player.export(), old)
  player.upgrade()
  wait(player, 91)
  assert.equal(player.p.night.age, 91)
  assert.deepEqual(from(player.export()).p.night, player.p.night)
  complete(g, 'camp', (g) => {
    if (nearbyAction(g.p, g.map).type === 'sleep') return
    wait(g, 1, { use: true })
    wait(g, 21)
    const mid = from(g.export())
    assert.deepEqual(mid.p.night, g.p.night)
    assert(mid.p.night.work)
    // Return the player to the same station before a fresh action.
    wait(g, 1, { x: 0.29 })
  })
})
test('both endings replay exactly including sunrise, tampering with materials or tree events fails closed', () => {
  for (const key of ['camp', 'pod']) {
    const g = complete(trip(), key),
      data = g.export()
    const from = (d) => Journey.read(d, g.site, g.map, 42)
    assert.deepEqual(from(data).p, g.p)
    assert(meadow(g.site, g.p.night).v.every(Number.isFinite))
    assert(glowPoint(g.site, g.p.night).every(Number.isFinite))
    assert.throws(() => from({ ...data, nightAt: -12 }))
    assert.throws(() => from({ ...data, nightAt: undefined }))
    const bad = structuredClone(data)
    bad.events.find((e) => e.type === 'gather').amount = 99
    assert.throws(() => from(bad))
    const missing = structuredClone(data)
    missing.track.find((e) => e.use).use = false
    assert.throws(() => from(missing))
  }
})

test('saved examples can be loaded without a hidden inventory or any previous local save', () => {
  for (const name of ['camp', 'pod', 'build']) {
    const data = JSON.parse(readFileSync('examples/p42/' + name + '.json'))
    const g = trip(data.seed)
    const fresh = Journey.read(data, g.site, g.map, g.seed)
    assert.deepEqual(fresh.export(), data)
    if (name === 'build') {
      assert.equal(nearbyAction(fresh.p, g.map).type, 'pitch')
      assert.equal(fresh.p.night.wood, 3)
      assert.equal(fresh.p.night.choice, '')
      for (const key of ['camp', 'camp', 'camp']) {
        approach(fresh, key)
        use(fresh)
      }
    }
    assert(fresh.p.night.done)
    assert.equal(fresh.p.night.choice, name === 'pod' ? 'pod' : 'camp')
  }
})
test('standing still and gathering supplies do not upload the surrounding forest again', async () => {
  const { coast } = await import('../src/landing/coast.js')
  const { terrainBuilder } = await import('../src/land/art.js')
  const { mul } = await import('../src/view/mesh.js')
  let forest = 0
  const g = trip()
  approach(g, 'pod')
  const frame = coast(
    {
      set: (key) => {
        if (key.startsWith('wood')) forest++
      },
      drop: () => {},
    },
    g.site,
    g.map,
    terrainBuilder()(g.map),
  )
  const eye = mul(g.p.n, g.p.r + 5)
  const { Matrix4 } = await import('three/src/math/Matrix4.js')
  const vp = new Matrix4().makeScale(0.006, 0.006, 0.006).elements
  const sectors = frame(g.p, eye, vp).filter((key) => key.startsWith('wood'))
  assert(sectors.length > 0)
  assert.equal(forest, sectors.length + 1) // include the shared shadow batch
  const initial = forest
  use(g)
  frame(g.p, eye, vp)
  assert.equal(forest, initial)
  use(g)
  frame(g.p, eye, vp)
  assert.equal(forest, initial)
})
