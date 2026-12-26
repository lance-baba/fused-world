import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trip, wait, use, approach, complete } from '../scripts/first-night.js'
import { valeRun } from '../scripts/first-vale.js'
import { Journey } from '../src/landing/journey.js'
import { distance, LARGE, nearbyObstacles } from '../src/landing/surface.js'
import { nearbyAction, bearing } from '../src/landing/night.js'
import { stage, valeReason, valeAction } from '../src/landing/vale.js'
import { grid, COUNT } from '../src/land/globe.js'
import { normals } from '../src/land/art.js'
import { mul } from '../src/view/mesh.js'
import { corners, panel, trianglePoint } from '../src/landing/grove.js'

const replay = (g, data = g.export()) => Journey.read(data, g.site, g.map, g.seed)
test('ten times reference area, original gait, no retroactive scale change or grant in a P4.4 film', () => {
  const old = trip(),
    g = trip(42, true)
  assert(Math.abs((g.p.radius / old.p.radius) ** 2 - 10) < 1e-10)
  wait(old, 27, { z: 1, run: true })
  wait(g, 27, { z: 1, run: true })
  assert(Math.abs(g.p.travel - old.p.travel) < 0.13)
  const data = JSON.parse(readFileSync('examples/p44/dawn.json'))
  const past = replay(g, data)
  assert.equal(past.site.radius, 100)
  assert(!past.p.night.vale)
  assert.deepEqual(past.export(), data)
  assert.deepEqual(replay(old, g.export()).export(), g.export())
  assert.throws(() => past.advance({ ...past.input, build: true }))
})
test('all six faces share collision planes, subdivided grass, including the seam corners', () => {
  const g = trip(42, true)
  for (let k = 0; k < grid.quads.length; k += 4 * 67) {
    const c = corners(g.map, g.site, k)
    for (let i = 0; i < 9; i++) {
      const p = trianglePoint(panel(c, i), 0.31, 0.62),
        n = mul(p, 1 / Math.hypot(...p))
      assert(Math.abs(g.site.sample(n).ground - Math.hypot(...p)) < 0.0001)
    }
  }
  for (let i = 0; i < COUNT; i += 13)
    assert(Math.abs(g.site.sample(normals[i]).ground - LARGE - g.map.height[i] / 10) < 0.0001)
})
test('added trunks survive crossing a chart and cache eviction; felling one yields exactly its timber', () => {
  const g = valeRun('survey')
  const p = g.p,
    s = p.night,
    site = g.site
  const o = nearbyObstacles(site, g.map, p.n).find(
    (o) => o.id >= COUNT && o.wood && distance(o.n, p.n) * LARGE < 7,
  )
  assert(o)
  for (let k = 0; k < grid.quads.length; k += 48) site.groves.cell(k)
  assert.deepEqual(
    nearbyObstacles(site, g.map, p.n).find((q) => q.id === o.id),
    o,
  )
  for (let i = 0; i < 190 && nearbyAction(p, g.map)?.type !== 'chop'; i++)
    wait(g, 1, { z: 1, yaw: bearing(p, o.n) })
  const tree = nearbyAction(p, g.map)?.target
  assert(tree?.id >= COUNT)
  const before = s.wood
  use(g)
  assert.equal(s.wood, before + tree.wood)
  assert.equal(s.cut[tree.id], tree.wood)
  assert.notEqual(nearbyAction(p, g.map)?.target.id, tree.id)
  assert.deepEqual(replay(g).p.night.cut, s.cut)
})
test('an occupied site, cancellation and changing the plan cannot charge twice or leave a ghost collider', () => {
  const g = valeRun('survey'),
    p = g.p,
    s = p.night,
    v = s.vale
  const yaw = g.input.yaw
  wait(g, 1, { build: true, yaw: bearing(p, s.nodes[0].n) })
  assert(nearbyAction(p, g.map).reason)
  wait(g, 1, { yaw: g.input.yaw, use: true })
  assert(!s.work)
  wait(g, 1, { yaw, use: true })
  assert.equal(s.work.type, 'raise')
  wait(g, 45, { yaw })
  wait(g, 1, { yaw, z: 1 })
  assert(!s.work && !v.barn && v.plan)
  assert.equal(s.wood, 2)
  wait(g, 15, { yaw })
  use(g)
  assert.equal(s.wood, 0)
  const barn = v.barn
  approach(g, 'barn')
  use(g)
  wait(g, 1)
  assert.equal(s.wood, 2)
  assert(!s.nodes.includes(barn) && !p.colliders.includes(barn))
  assert.deepEqual(replay(g).export(), g.export())
})
test('manual harvest, repeated irrigation, and actual deliveries conserve seed, water and warehouse stock', () => {
  const g = valeRun('sown'),
    p = g.p,
    s = p.night,
    v = s.vale
  assert.equal(s.tide.grain - v.spent, 0)
  assert.equal(s.tide.lost, 2)
  assert.equal(stage(v), 1)
  wait(g, 720)
  assert.equal(stage(v), 2)
  wait(g, 720)
  assert.equal(stage(v), 3)
  approach(g, 'field')
  use(g)
  assert.equal(v.load, 'fresh')
  assert.equal(stage(v), 0)
  assert(nearbyAction(p, g.map).reason)
  approach(g, 'barn')
  use(g)
  assert.equal(v.stock, 2)
  approach(g, 'spring')
  use(g)
  assert.equal(s.water, 1)
  approach(g, 'field')
  use(g)
  assert.equal(s.water, 0)
  assert.equal(stage(v), 1)
  assert.deepEqual(replay(g).p.night.vale, v)
})
test('the original neighbour walks to work, bends, carries and deposits in order, even across a save', () => {
  const g = valeRun('farm'),
    v = g.p.night.vale
  assert.equal(v.worker.phase, 'joining')
  const seen = new Set()
  for (let i = 0; i < 2600 && !v.stock; i++) {
    const w = v.worker,
      n = w.n
    seen.add(w.phase)
    if (w.phase === 'back') assert.equal(stage(v), 0)
    wait(g, 1)
    assert(distance(n, w.n) * LARGE <= 0.028)
    assert(g.site.sample(w.n).ground > LARGE)
  }
  assert.deepEqual([...seen], ['joining', 'waiting', 'out', 'cut', 'back'])
  assert.equal(v.stock, 2)
  wait(g, 2000)
  assert.equal(v.stock, 2)
  assert.equal(g.p.events.filter((e) => e.type === 'millReady').length, 1)
  assert.deepEqual(replay(g).p.night.vale, v)
  const moving = valeRun('caravan'),
    copy = replay(moving)
  wait(moving, 250)
  wait(copy, 250)
  assert.deepEqual(moving.p.night.vale, copy.p.night.vale)
})
test('the distant mill needs a real delivery; the dose expires, and replays do not trust edited events', () => {
  const g = valeRun('bread'),
    s = g.p.night,
    v = s.vale
  assert(g.p.travel > 180)
  assert.equal(v.spent, 1)
  assert.equal(v.harvests, 1)
  assert.equal(v.stock, 0)
  assert.equal(s.wood, 4)
  assert.equal(v.hauled, true)
  assert.equal(valeAction(s, 'lodge'), undefined)
  assert.equal(v.baked, 1)
  assert.equal(v.boost, 5400)
  assert(valeReason(s, 'bake'))
  const take = g.export()
  assert.deepEqual(replay(g, take).p.night.vale, v)
  take.events.at(-1).type = 'haul'
  assert.throws(() => replay(g, take))
  wait(g, 5401)
  assert.equal(v.boost, 0)
})
test('wide worlds keep a dry nursery, two separated destinations and short first-night approaches', () => {
  for (const seed of [1, 4, 13, 33, 42, 52, 57, 61, 83, 95, 97]) {
    const g = trip(seed, true),
      s = g.p.night,
      v = s.vale
    assert(v?.mill && v.lodge)
    assert(g.site.sample(s.tide.ridge.n).ground > LARGE + s.tide.peak)
    assert(distance(v.mill.n, v.lodge.n) * LARGE > 6)
    assert(s.nodes.slice(0, 6).every((o) => distance(o.n, g.site.n) * LARGE < 16))
    complete(g, 'pod')
    assert(s.done)
  }
})

test('reserve the last two slots for sheaves in transit, both in person and with a helper', () => {
  for (const source of ['fresh', 'back']) {
    const s = {
      water: 1,
      vale: {
        stock: 4,
        load: source === 'fresh' ? 'fresh' : null,
        worker: source === 'back' ? { phase: 'back' } : null,
      },
    }
    assert.match(valeReason(s, 'irrigate'), /仓满/)
    s.vale.stock -= 2
    assert.equal(valeReason(s, 'irrigate'), '')
  }
})
test('a second route hoists all the seed and spends the cell, without changing the distance to camp', () => {
  const g = complete(trip(42, true), 'camp')
  const s = g.p.night
  for (const key of ['store', 'winch']) {
    approach(g, key)
    use(g)
  }
  wait(g, 7000)
  assert.equal(s.cell, 0)
  assert(s.tide.lifted && !s.tide.wet)
  assert.equal(s.tide.stock, 3)
  assert.equal(s.tide.lost, 0)
  assert.equal(replay(g).p.night.tide.stock, 3)
})

test('all bundled stops reproduce from the ordinary controls and can be loaded on the default shore', () => {
  for (const key of ['survey', 'soil', 'village', 'delivery', 'mill']) {
    const g = valeRun(key)
    const saved = JSON.parse(readFileSync('examples/p45/' + key + '.json', 'utf8'))
    assert.deepEqual(saved, g.export())
    assert.deepEqual(replay(g, saved).p.night.vale, g.p.night.vale)
  }
})

test('an untouched landing keeps the exact position, odometer and gait at rest', () => {
  const g = trip(42, true)
  const n = [...g.p.n]
  wait(g, 600)
  assert.deepEqual(g.p.n, n)
  assert.equal(g.p.travel, 0)
  assert.equal(g.p.stride, 0)
})
