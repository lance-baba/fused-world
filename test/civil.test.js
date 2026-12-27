import test from 'node:test'
import assert from 'node:assert/strict'
import { create, command, plan, water, tick, restore, check, truck, economy } from '../src/civil/sim.js'
import { edge, land, sites, Stream, waterway, buildings } from '../src/civil/land.js'
import { floor } from '../src/civil/pilot.js'
const advance = (g, n, v = null) => {
  for (let i = 0; i < n; i++) tick(g, v)
}
function deploy(i = 0) {
  const g = create()
  assert.ok(command(g, 'mine', i))
  assert.ok(command(g, 'scan'))
  for (const a of ['fly', 'scan', 'mine']) assert.equal(command(g, a, i), '')
  return g
}
function build(g, type, pos = sites[0], size = 1, via = null) {
  assert.equal(command(g, 'build', plan(type, pos, size, via)), '')
}
test('P6.0 | sector edges, LRU disposal, no upload on barren ground', () => {
  assert.equal(edge * 2, 1512)
  const evicted = [],
    s = new Stream(
      {
        set() {},
        drop(id) {
          evicted.push(id)
        },
      },
      2,
    )
  for (const x of [-384, 0, 384])
    for (let z = -750; z < 750; z += 6) assert.ok(Math.abs(land(x - 0.001, z) - land(x + 0.001, z)) < 0.12)
  for (const id of ['a', 'b', 'a', 'c']) s.load(id, () => ({ v: [1] }))
  assert.deepEqual(evicted, ['b'])
  assert.equal(
    s.load('dry', () => ({ v: [] })),
    0,
  )
})
test('P6.1–2 | walking, hovering, bounded range, surveying leaves the pilot in place', () => {
  const g = create()
  assert.equal(buildings.length, 94)
  advance(g, 12, { z: 1, fly: true })
  assert.ok(g.p.y > 63 && g.boost < 100)
  const pos = { ...g.p }
  command(g, 'fly')
  advance(g, 400, { z: 1 })
  assert.deepEqual(g.p, pos)
  assert.equal(g.d.z, edge)
  assert.equal(g.clock, 0)
})
test('P6.3 | cost, placement, dispatch, flight path, pause, serialization and cancellation', () => {
  const g = deploy()
  assert.ok(check(g, plan('solar', { x: 0, z: 140 })))
  assert.ok(check(g, plan('farm', { x: 4450, z: 1 })))
  const j = plan('dam', sites[0])
  assert.equal(command(g, 'build', { ...j, cost: 0 }), '')
  assert.equal(g.job.cost, 76)
  assert.ok(command(g, 'build', j))
  advance(g, 120)
  assert.ok(truck(g).every(Number.isFinite))
  command(g, 'pause')
  const t = g.freight.t
  advance(g, 100)
  assert.equal(g.freight.t, t)
  command(g, 'pause')
  const copy = restore(JSON.stringify(g))
  advance(g, 700)
  advance(copy, 700)
  assert.deepEqual(copy, g)
  assert.ok(g.wall.h > 0 && g.wall.h < 44)
  command(g, 'cancel')
  assert.equal(g.wall, null)
  assert.throws(() => restore('{}'))
  const a = deploy(),
    b = deploy()
  build(a, 'dam')
  build(b, 'dam', sites[0], 1, { x: 420, z: -130 })
  advance(a, 900)
  advance(b, 900)
  assert.ok(a.job.done > b.job.done)
})
test('P6.3 | solar accelerates quarry, two buildings cannot stack, hydroponics feed port', () => {
  const g = deploy()
  build(g, 'solar', { x: 65, z: 67 })
  advance(g, 420)
  assert.equal(economy(g).power, 2)
  assert.ok(check(g, plan('farm', { x: 65, z: 67 })))
  build(g, 'farm', { x: 95, z: 70 })
  advance(g, 1000)
  assert.equal(economy(g).farms, 1)
  assert.ok(g.stores > 34)
})
test('P6.4 | same hydrograph: unprotected / dam / canal / fully open / overtopping', () => {
  const states = []
  for (const path of ['bare', 'dam', 'cut', 'open', 'spill']) {
    const g = deploy()
    if (path === 'cut') build(g, 'cut')
    else if (path !== 'bare') build(g, 'dam', sites[path === 'spill' ? 1 : 0], path === 'spill' ? 0 : 1)
    advance(g, 2800)
    if (path === 'open' || path === 'spill') command(g, 'gate')
    if (path === 'spill') command(g, 'gate')
    advance(g, 1510)
    if (path === 'cut') {
      assert.ok(g.lake > 3)
      assert.equal(water(g, -286, 48), g.lake)
      for (let x = -228; x < 0; x++) assert.ok(land(x, waterway(x), g.dig) < 0)
    }
    if (path === 'dam') {
      assert.equal(floor(g, 0, 161), 44)
      assert.ok(g.pool > g.level && g.flow > 0)
      assert.ok(water(g, 0, 200) > water(g, 0, 0))
    }
    advance(g, 751)
    states.push(g.report[0])
    assert.equal(g.wave, 2)
    if (path === 'cut') {
      assert.equal(g.dig, 1)
      assert.ok(g.lake > 1)
    }
  }
  const [bare, dam, cut, open, spill] = states
  assert.ok(bare.evac > 0 && bare.loss > 0)
  assert.equal(dam.evac + cut.evac, 0)
  assert.deepEqual(open, bare)
  assert.ok(spill.evac > 0)
  assert.ok(dam.peak !== cut.peak)
})
test('P6.4 | preserving the next warning and operating an existing system across three floods', () => {
  const g = deploy(1)
  build(g, 'dam')
  advance(g, 2400)
  build(g, 'cut')
  advance(g, 13000)
  assert.ok(g.report.length >= 3)
  assert.equal(g.works.length, 2)
  assert.ok(g.report.every((r) => r.evac === 0))
  assert.ok(g.stores > 32)
})
test('P6.4 | wet roads reduce automatic delivery, new waterways restore capacity', () => {
  const g = deploy()
  const [dry, blocked, ferry] = [0, 1, 2].map((i) => {
    const s = restore(JSON.stringify(g))
    s.pool = i ? 12 : 0
    s.lake = i === 2 ? 4 : 0
    tick(s, null)
    return s.stock
  })
  assert.ok(dry > blocked && ferry > blocked)
})
test('P6.4 | powered pump on high ground protects port while submerged lowlands shut down', () => {
  const a = deploy()
  build(a, 'pump', { x: 170, z: -152 })
  advance(a, 1000)
  build(a, 'solar', { x: 134, z: -157 })
  advance(a, 1000)
  const b = restore(JSON.stringify(a))
  b.works = []
  advance(a, 1350)
  advance(b, 1350)
  assert.ok(a.restore < b.restore)
})
