import test from 'node:test'
import assert from 'node:assert/strict'
import { create, command, plan, water, tick, restore, check, truck, economy } from '../src/civil/sim.js'
import { edge, trips, land, sites, Stream, waterway, buildings } from '../src/civil/land.js'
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
  assert.ok(Math.abs((edge / 756) ** 2 - 10) < 1e-9)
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
  advance(g, 700, { z: 1 })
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

test('P6.5 | tenfold footprint, traversable outer seams, all four survey destinations persist', () => {
  const g = deploy()
  for (const d of [-768, 768])
    for (let u = -edge; u <= edge; u += 7) {
      assert.ok(Math.abs(land(d - 0.001, u) - land(d + 0.001, u)) < 0.06)
      assert.ok(Math.abs(land(u, d - 0.001) - land(u, d + 0.001)) < 0.06)
    }
  for (const p of trips) {
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) > 756)
    Object.assign(g.d, p)
    advance(g, 6, { x: 0.4, z: 0.9 })
    assert.ok(Number.isFinite(land(g.d.x, g.d.z)))
    assert.deepEqual(restore(JSON.stringify(g)).d, g.d)
  }
  command(g, 'fly')
  Object.assign(g.p, { x: 0, z: 742, y: land(0, 742), yaw: 0 })
  advance(g, 180, { z: 1, fly: true })
  assert.ok(g.p.z > 900)
  assert.deepEqual(restore(JSON.stringify(g)).p, g.p)
})
test('P6.5 | outlying sites and freight waypoints use the expanded play boundary', () => {
  const g = deploy()
  let j
  for (let x = 1000; x < 2000 && !j; x += 15)
    for (let z = -380; z < 420; z += 15) {
      const p = plan('solar', { x, z }, 1, { x: 960, z: 196 })
      if (!check(g, p)) {
        j = p
        break
      }
    }
  assert.ok(j)
  assert.ok(check(g, { ...j, x: edge + 1 }))
  assert.ok(check(g, { ...j, via: { x: edge + 1, z: 0 } }))
  assert.equal(command(g, 'build', j), '')
  advance(g, 420)
  const copy = restore(JSON.stringify(g))
  advance(copy, 1800)
  assert.equal(copy.works[0].x, j.x)
})
test('P6.5 | valley art must not rebalance the port or the first flood', () => {
  const g = deploy(1)
  advance(g, 5061)
  assert.deepEqual(g.report[0], { wave: 1, peak: 10.5, evac: 16, loss: 32 })
})

test('P6.5 | packed outer tiles match the reference vertex stream on all eight sectors', async () => {
  const { rimSector, rimBuilder } = await import('../src/civil/flora.js')
  const { Mesh } = await import('../src/view/mesh.js')
  const packed = rimBuilder()
  for (let i = 0; i < 9; i++)
    if (i !== 4) {
      const mesh = new Mesh()
      rimSector(mesh, i, 24)
      const actual = packed(i).v
      assert.equal(actual.length, mesh.v.length)
      assert.ok(actual.every((v, k) => v === Math.fround(mesh.v[k])))
    }
})

test('P6.6 | relief and field atlas are complete, deterministic and fit in 2.67 MiB', async () => {
  const { stone } = await import('../scripts/stone-civil.js')
  const { field } = await import('../src/civil/atlas.js')
  const tex = stone()
  assert.deepEqual(tex, stone())
  const layers = field(Buffer.from(tex).toString('base64'))
  assert.equal(layers.length, 2)
  for (const levels of layers) {
    assert.equal(levels.length, 10)
    for (let i = 0; i < 10; i++) assert.equal(levels[i].length, 4 * (512 >> i) ** 2)
  }
  assert.deepEqual(layers[1][0], tex)
  for (let c = 0; c < 4; c++) {
    let dark = 0,
      bright = 0
    for (let i = c; i < tex.length; i += 4) {
      if (tex[i] < 100) dark++
      if (tex[i] > 166) bright++
    }
    assert.ok(dark > 1000 && bright > 1000)
  }
})

test('P6.6 | central forest and shared soil normals stay tied to the gameplay height field', async () => {
  const { stand, soilPoint } = await import('../src/civil/flora.js')
  let count = 0
  for (const i of [5, 6, 9, 10])
    stand(i, (x, y, z, size) => {
      assert.equal(y, land(x, z))
      assert.ok(size >= 5 && size <= 16)
      count++
    })
  assert.ok(count > 3200 && count < 4000)
  for (const x of [-768, -384, -192, -60, 0, 6, 192, 384, 768])
    for (const z of [-768, -384, 0, 48, 384, 768]) {
      const p = soilPoint(x, z, 1)
      assert.ok(Math.abs(Math.hypot(...p.slice(3, 6)) - 1) < 1e-6 && p[4] > 0)
      assert.equal(p[1], 8192 + land(x, z, 1))
    }
})

test('P6.6 | old ridge saves land on the new slope, flyers keep their altitude', () => {
  const g = create()
  for (const [x, z, y] of [
    [72, 1656, 371.3717346191406],
    [288, 228, 109.06440734863281],
  ]) {
    Object.assign(g.p, { x, z, y, grounded: true })
    assert.equal(restore(JSON.stringify(g)).p.y, floor(g, x, z))
    g.p.grounded = false
    assert.equal(restore(JSON.stringify(g)).p.y, y)
  }
})

test('P6.6 | partial dam faces and their shadow hulls stay bounded even in the first lift', async () => {
  const { structures, hulls } = await import('../src/civil/works.js')
  const { Mesh } = await import('../src/view/mesh.js')
  for (const h of [0, 0.005, 5, 28, 44]) {
    const g = create()
    g.wall = { z: 144, h }
    let size = Infinity
    for (const build of [structures, hulls]) {
      const m = new Mesh()
      build(m, g)
      assert.ok(m.v.length > 0 && m.v.length < size)
      size = m.v.length
      for (let i = 0; i < m.v.length; i += 10) assert.ok(m.v[i + 2] > -200 && m.v[i + 2] < -95)
    }
  }
})
