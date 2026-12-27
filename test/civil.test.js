import test from 'node:test'
import { forecast, scenarios, issue, continuation } from '../src/civil/outlook.js'
import { weather, jetProfile, stormEffects } from '../src/civil/tempest.js'
import { Mesh } from '../src/view/mesh.js'
import { boats, passage } from '../src/civil/cutter.js'
import assert from 'node:assert/strict'
import { create, command, plan, water, tick, restore, check, truck, economy } from '../src/civil/sim.js'
import { fixture, online, raised, station, jettyY, flotation, wards } from '../src/civil/ward.js'
import { resident } from '../src/civil/crowd.js'
import {
  towns,
  blocked,
  edge,
  trips,
  land,
  sites,
  Stream,
  waterway,
  buildings,
  R,
} from '../src/civil/land.js'
import { floor, lens } from '../src/civil/pilot.js'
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

test('P6.7 | ground, relief, street lighting and branches fit in 4 MiB including mipmaps', async () => {
  const { stone } = await import('../scripts/stone-civil.js')
  const { field } = await import('../src/civil/atlas.js')
  const tex = stone()
  assert.deepEqual(tex, stone())
  const { garden } = await import('../scripts/garden-civil.js')
  const tile = garden()
  assert.deepEqual(tile, garden())
  const layers = field(Buffer.from(tex).toString('base64'), Buffer.from(tile).toString('base64'))
  assert.equal(layers.length, 3)
  assert.ok(layers.flat().reduce((n, bytes) => n + bytes.byteLength, 0) <= 4 * 1024 * 1024)
  assert.deepEqual(layers[2][0], tile)
  for (let i = 0; i < 4; i++) {
    let projected = 0,
      sheltered = 0,
      lamps = 0,
      leaves = 0
    for (let j = 0; j < 65536; j++) {
      const p = 4 * ((i % 2) * 256 + (j % 256) + 512 * (Math.floor(i / 2) * 256 + Math.floor(j / 256)))
      if (tile[p] > 50) projected++
      if (tile[p + 1] < 185) sheltered++
      if (tile[p + 2] > 20) lamps++
      if (tile[p + 3] > 94) leaves++
    }
    if (i < 3) assert.ok(projected > 500 && sheltered > 400 && lamps > 40)
    assert.ok(leaves > 1000 && leaves < 48000)
  }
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

test('P6.7 | local branches are stable, bounded and absent on high passes', async () => {
  const { branchTree, understory } = await import('../src/civil/canopy.js')
  const { R } = await import('../src/civil/land.js')
  const tree = { x: 0, y: 6, z: 0, h: 9, c: 0xba6326, fir: false, street: true }
  for (const root of [tree, { ...tree, fir: true, street: false }]) {
    const vertices = branchTree(root)
    assert.deepEqual(vertices, branchTree(root))
    assert.ok(vertices.every(Number.isFinite))
    const kinds = new Set()
    for (let j = 9; j < vertices.length; j += 10) kinds.add(Math.floor(vertices[j]))
    assert.deepEqual(kinds, new Set([7, 20]))
  }
  let uploads = 0,
    triangles = 0
  const local = understory({
    set(key, m) {
      assert.equal(key, 'branches')
      triangles = m.v.length / 30
      uploads++
    },
  })
  const m = {}
  local.attach(m, 'ground0')
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) m.root({ ...tree, x: i * 8, z: j * 8 })
  const duplicate = {}
  local.attach(duplicate, 'ground0')
  assert.equal(duplicate.root, undefined)
  const u = new Float32Array(1868)
  function render(eye, drone = false) {
    const main = [],
      depth = []
    local.draw(eye, drone, u, main, depth)
    assert.deepEqual(main, depth)
    assert.equal(u[1856] > 0, main.length > 0)
    return main
  }
  assert.deepEqual(render([0, R + 6, 0]), ['branches'])
  assert.ok(triangles > 4000 && triangles <= 5600)
  assert.ok(u[1856] > 0 && u[1856] < 26)
  assert.deepEqual(render([1, R + 7, -1]), ['branches'])
  assert.deepEqual(render([1, R + 7, -1], true), [])
  assert.deepEqual(render([0, R + 90, 0]), [])
  assert.equal(uploads, 1)
  assert.deepEqual(render([0, R + 6, 0]), ['branches'])
  assert.equal(uploads, 2)
})

test('P6.7 | street draw ranges retain visible houses and merge the cheapest gaps', async () => {
  const { streetSpans } = await import('../src/civil/render.js')
  const parts = [18, 6, 30, 33, 12, 9, 30].map((count, box) => ({ count, box }))
  let end = 0
  for (const p of parts) {
    p.first = end
    end += p.count
  }
  assert.deepEqual(
    streetSpans('town', parts, () => false),
    [],
  )
  assert.deepEqual(
    streetSpans('town', parts, () => true),
    [{ key: 'town', first: 0, count: end }],
  )
  assert.deepEqual(
    streetSpans('town', parts, (index) => index % 2 === 0, 2),
    [
      { key: 'town', first: 0, count: 54 },
      { key: 'town', first: 87, count: 51 },
    ],
  )
})

test('P6.7 | indexed scenery reproduces the exact GPU stream across every street span', async () => {
  const { Mesh } = await import('../src/view/mesh.js')
  const { quarter } = await import('../src/civil/vista.js')
  const { indexedScenery } = await import('../src/civil/batch.js')
  for (let i = 0; i < 3; i++) {
    const m = new Mesh()
    m.trim = new Mesh()
    const stops = []
    quarter(m, i, () => stops.push([m.v.length / 10, m.trim.v.length / 10]))
    stops.push([m.v.length / 10, m.trim.v.length / 10])
    for (const [j, source] of [m, m.trim].entries()) {
      const { v, index, count } = indexedScenery(source)
      assert.equal(count, source.v.length / 10)
      assert.ok(v.byteLength + index.byteLength < source.v.length * 4)
      const raw = new Uint32Array(new Float32Array(source.v).buffer)
      const result = new Uint32Array(v.buffer, v.byteOffset, v.length)
      let first = 0
      for (const stop of stops) {
        for (; first < stop[j]; first++)
          for (let c = 0; c < 10; c++) {
            if (result[index[first] * 10 + c] !== raw[first * 10 + c])
              assert.fail('changed street vertex ' + first)
          }
      }
      assert.equal(first, count)
    }
  }
  const large = { v: { length: 65538 * 10 } }
  assert.equal(indexedScenery(large), large)
})

test('P6.8 | neighbouring parcels have different profiles and quay decks clear the bank', async () => {
  const { plot } = await import('../src/civil/district.js')
  const { towns } = await import('../src/civil/land.js')
  const plans = buildings.map(plot)
  assert.equal(new Set(plans.map((p) => p.type)).size, 11)
  assert.equal(plans.filter((p) => p.shore).length, 6)
  for (const [i, b] of buildings.entries()) {
    const p = plans[i]
    assert.deepEqual(p, plot({ ...b }))
    assert.ok(Number.isInteger(p.u) && Number.isInteger(p.v))
    assert.equal(b.x, towns[b.town].x + p.u * 16)
    assert.equal(b.z, towns[b.town].z + p.v * 18)
    assert.ok(p.base >= land(b.x, b.z))
    assert.equal(p.shore, b.town === 1 && p.v === -3)
    for (const dx of [-b.w, 0, b.w])
      for (const dz of [-b.d, 0, b.d]) {
        const ground = land(b.x + dx, b.z + dz)
        assert.ok(p.foot <= ground, 'floating foundation ' + i)
        if (p.shore) assert.ok(p.base > ground && p.base >= 7.8, 'quay roof or deck buried ' + i)
      }
    for (let j = 0; j < i; j++) {
      if (buildings[j].town !== b.town) continue
      const other = plans[j]
      const distance = Math.abs(other.u - p.u) + Math.abs(other.v - p.v)
      assert.ok(distance > 0)
      if (distance === 1) assert.notEqual(p.type, other.type, 'repeated facade ' + i + ' / ' + j)
    }
  }
  for (const [i, signature] of ['windmill', 'loft', 'shrine'].entries()) {
    const types = new Set(plans.filter((_, j) => buildings[j].town === i).map((p) => p.type))
    assert.ok(types.size >= 8 && types.has(signature))
  }
})

test('P6.8 | roofs survive the 392 m changeover and the three landmarks retain their profiles', async () => {
  const { Mesh } = await import('../src/view/mesh.js')
  const { quarter, distant } = await import('../src/civil/vista.js')
  const { plot, silhouette } = await import('../src/civil/district.js')
  const { square } = await import('../src/civil/square.js')
  const { R } = await import('../src/civil/land.js')
  function top(a, from = 0) {
    let h = -Infinity
    for (let i = from + 1; i < a.length; i += 10) h = Math.max(h, a[i])
    return h - R
  }
  for (let i = 0; i < 3; i++) {
    const full = new Mesh(),
      low = new Mesh()
    full.trim = new Mesh()
    const row = buildings.filter((b) => b.town === i)
    let index = 0,
      start = 0
    quarter(full, i, () => {
      const b = row[index++],
        p = plot(b)
      const model = new Mesh()
      silhouette(model, b)
      assert.ok(model.v.length > 0 && model.v.every(Number.isFinite))
      assert.ok(Math.abs(top(full.v, start) - top(model.v)) < 1.5, 'skyline jump at ' + [i, p.u, p.v])
      if (p.type === 'windmill') {
        let panels = 0
        for (let j = start; j < full.v.length; j += 10) {
          if (full.v[j + 9] !== 27.5) continue
          panels++
          assert.equal(full.v[j + 3], b.x)
          assert.equal(full.v[j + 5], -p.face)
          const reach = Math.hypot(full.v[j] - b.x, full.v[j + 1] - full.v[j + 4])
          assert.ok(reach < 6 && full.v[j + 4] - R - reach > p.base + 2)
        }
        assert.ok(panels > 0)
      }
      start = full.v.length
    })
    assert.equal(index, row.length)
    distant(low, i)
    assert.ok(low.v.length / 30 < 1800)
    assert.ok([full, full.trim, low].every((m) => m.v.length && m.v.every(Number.isFinite)))
    const hub = new Mesh(),
      far = new Mesh()
    square(hub, i)
    square(far, i, true)
    assert.ok(Math.abs(top(hub.v) - top(far.v)) < 0.05)
    assert.ok(hub.v.some((v, j) => j % 10 === 9 && v === [22.5625, 22.4375, 22.25][i]))
  }
})

function surveyTown(g, i) {
  if (!g.drone) assert.equal(command(g, 'fly'), '')
  Object.assign(g.d, towns[i], { range: 114 })
  assert.equal(station(g), i)
}

test('P6.9 | personal drop or remote dispatch, exactly one core, safe saves and no submerged landing', () => {
  for (let i = 0; i < 3; i++) {
    const g = create()
    assert.ok(command(g, 'relay', i))
    assert.ok(command(g, 'land'))
    surveyTown(g, i)
    assert.ok(command(g, 'relay', (i + 1) % 3))
    assert.equal(command(g, 'land'), '')
    assert.equal(station(g), -1)
    advance(g, 28, {})
    assert.equal(station(g), i)
    assert.equal(command(g, 'relay', i), '')
    advance(g, 99)
    assert.equal(online(g, i), false)
    const resume = restore(JSON.stringify(g))
    advance(resume, 1)
    assert.ok(online(resume, i))
    surveyTown(resume, (i + 1) % 3)
    assert.ok(command(resume, 'relay', (i + 1) % 3))
    assert.equal(resume.relay.town, i)
    assert.equal(resume.clock, 0)
    for (const invalid of [{ town: -1 }, { start: 150 }, { output: -1 }, { start: 3.5 }]) {
      assert.throws(() => restore(JSON.stringify({ ...g, relay: { ...g.relay, ...invalid } })))
    }
  }
  const g = deploy()
  surveyTown(g, 0)
  advance(g, 4230)
  const p = { ...g.p }
  assert.ok(command(g, 'land'))
  assert.deepEqual(g.p, p)
  assert.equal(command(g, 'relay', 0), '')
})
test('P6.9 | grain is loaded over time, never credited twice and protection resets at the next crest cycle', () => {
  const g = deploy(),
    control = deploy()
  surveyTown(g, 0)
  command(g, 'relay', 0)
  advance(g, 159)
  assert.equal(raised(g), 0)
  advance(g, 1)
  assert.equal(raised(g), 1)
  const resume = restore(JSON.stringify(g))
  advance(g, 4910)
  advance(resume, 4910)
  advance(control, 5070)
  assert.deepEqual(g, resume)
  assert.deepEqual(g.report[0], { ...control.report[0], partner: 0, loss: 16, saved: 16 })
  assert.equal(g.stores, control.stores + 16)
  assert.equal(raised(g), 0)
  assert.equal(command(g, 'relay', 0), '')
  const late = deploy()
  advance(late, 4990)
  surveyTown(late, 0)
  command(late, 'relay', 0)
  advance(late, 80)
  assert.equal(late.report[0].saved, 0)
  assert.equal(late.report[0].loss, control.report[0].loss)
})
test('P6.9 | ropeway moves the same loads faster, restores supply and wind keeps generating during rain', () => {
  const base = deploy(),
    cargo = deploy(),
    wind = deploy()
  for (const [i, g] of [base, cargo, wind].entries()) {
    if (i) {
      surveyTown(g, i)
      assert.equal(command(g, 'relay', i), '')
    }
    advance(g, 100)
    g.pool = 9
    g.stock = 80
    build(g, 'dam')
    advance(g, 1)
  }
  assert.ok(Math.abs(cargo.freight.t / base.freight.t - 1.5) < 1e-9)
  assert.ok(cargo.stock > base.stock)
  assert.equal(economy(wind).power - economy(base).power, 1.25)
  advance(cargo, 3100)
  advance(wind, 3100)
  advance(base, 3100)
  assert.equal(wind.rain, 1)
  assert.ok(economy(wind).power >= 2.25)
  assert.equal(cargo.relay.output, 76)
  const stored = restore(JSON.stringify(wind))
  for (const g of [stored, cargo, wind, base]) advance(g, 1900)
  assert.deepEqual(stored, wind)
  assert.equal(cargo.report[0].output, 76)
  assert.ok(wind.report[0].output > 300)
  assert.equal(economy(wind).power, economy(base).power)
})
test('P6.9 | walking without boost connects both stairheads and the ocean pier in both directions', () => {
  for (let i = 0; i < 3; i++) {
    const t = towns[i],
      g = create(),
      quay = i === 1
    const x = t.x + (quay ? 8 : 0),
      z = t.z + (quay ? -32 : 9.5)
    Object.assign(g.p, { x, z, y: floor(g, x, z), yaw: 0 })
    const n = quay ? 124 : 47
    advance(g, n, { z: quay ? -1 : 1 })
    assert.ok(Math.abs(g.p.z - z) > n * 0.23)
    if (quay) assert.equal(g.p.y, jettyY)
    else assert.ok(g.p.y > land(x, z) + 1)
    advance(g, n + 2, { z: quay ? 1 : -1 })
    assert.ok(Math.abs(g.p.z - z) < 0.5)
    assert.ok(!g.p.swim && g.boost === 100)
  }
})
test('P6.9 | all eighteen pedestrian paths avoid solid objects and stay on the walkable surface', () => {
  const g = create()
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 6; j++) {
      let prev
      for (g.tick = 0; g.tick < 4100; g.tick += 2) {
        const p = resident(g, i, j)
        assert.ok(!blocked(p.x, p.z) && !fixture(p.x, p.z))
        if (prev) {
          assert.ok(Math.hypot(p.x - prev.x, p.z - prev.z) < 0.16)
          assert.ok(Math.abs(p.y - prev.y) < 0.28)
        }
        prev = p
      }
    }
})
test('P6.9 | both ports move above the double crest on first and maximum storms and return continuously', () => {
  for (const wave of [1, 7]) {
    const g = deploy()
    g.wave = wave
    const prev = []
    for (let n = 0; n < 5300 && g.wave <= wave + 1; n += 4) {
      for (let k = 0; k < 12; k++) {
        const a = resident(g, k < 6 ? 0 : 1, k % 6)
        assert.ok(a.y >= water(g, a.x, a.z), 'wet path ' + k + ' on tick ' + g.tick)
        const b = prev[k]
        if (b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.56)
        prev[k] = a
      }
      advance(g, 4)
    }
    assert.equal(g.wave, wave + 1)
  }
})

test('P6.9 | the roof, grain and pontoon rise together even at maximum water', async () => {
  const { Mesh } = await import('../src/view/mesh.js')
  const { R } = await import('../src/civil/land.js')
  const { machinery, promenade } = await import('../src/civil/promenade.js')
  const g = deploy()
  surveyTown(g, 0)
  command(g, 'relay', 0)
  advance(g, 1100)
  const m = new Mesh()
  promenade(m, 0)
  const deck = land(wards[0].x, wards[0].z)
  // Every vertex in the red awning must use the floating material code.
  let corners = 0
  for (let j = 0; j < m.v.length; j += 10)
    if (m.v[j + 9] >= 30.5 && m.v[j + 9] < 31) {
      assert.ok([0, 4, 6, 9, 17, 17.25, 17.75].includes((m.v[j + 9] - 30.5) * 64))
      if (m.v[j + 1] > R + deck + 4.5) corners++
    }
  assert.ok(corners > 100)
  const live = []
  for (const level of [0, 10.5, 18]) {
    g.level = level
    const a = new Mesh()
    machinery(a, g, 0)
    const y = a.v[1] - R
    assert.ok(y > level)
    live.push(y - flotation(g))
  }
  assert.ok(live.every((y) => Math.abs(y - live[0]) < 1e-5))
})

test('P6.10 | one unmined outlook, three complete branches and no deployment on return', () => {
  const g = create(),
    saved = JSON.stringify(g)
  const cases = scenarios(g)
  assert.equal(cases.length, 3)
  const [bare, dam, cut] = cases.map((o) => forecast(g, o))
  assert.equal(JSON.stringify(g), saved)
  assert.ok(issue(g, cases[1]))
  assert.equal(JSON.stringify(g), saved)
  assert.deepEqual(
    [bare, dam, cut].map((p) => [p.report.peak, p.report.evac, p.report.loss]),
    [
      [10.5, 16, 32],
      [3.4, 0, 0],
      [2.5, 0, 0],
    ],
  )
  assert.ok(dam.road && !cut.road && cut.frames[cut.second].lake > 3)
  assert.ok(bare.frames[bare.first].level > 6 && bare.frames[bare.second].level > 10)
  assert.ok(bare.frames[bare.first + 11].level < bare.frames[bare.first].level)
  assert.equal(bare.frames[0].works.length, 0)
  assert.equal(dam.frames[0].job.done, 0)
  assert.equal(dam.frames[dam.second].works.length, 1)
  assert.equal(dam.frames[dam.second].report.length, 0)
  assert.equal(dam.frames[dam.second].tick, cut.frames[cut.second].tick)
  assert.deepEqual(lens(bare.frames[bare.second], 1, 10), lens(dam.frames[dam.second], 1, 10))
})
test('P6.10 | actual commands reproduce the whole projected report, including placed works, relays and later waves', () => {
  for (const town of [0, 1, 2]) {
    const g = deploy(town % 2)
    surveyTown(g, town)
    assert.equal(command(g, 'relay', town), '')
    advance(g, 1797)
    const project =
      town === 0
        ? plan('dam', sites[1], 0)
        : town === 1
          ? plan('dam', sites[0], 2, { x: -96, z: 71 })
          : plan('cut', sites[2], 0)
    const choice = scenarios(g, project)[1]
    const before = JSON.stringify(g)
    const path = forecast(g, choice)
    assert.equal(JSON.stringify(g), before)
    assert.equal(issue(g, choice), '')
    assert.deepEqual(g.job, project)
    for (const point of path.frames) {
      advance(g, point.tick - g.tick)
      for (const key of [
        'gate',
        'level',
        'lake',
        'pool',
        'stock',
        'charge',
        'stores',
        'evac',
        'relay',
        'wall',
        'job',
        'freight',
        'works',
      ])
        assert.deepEqual(point[key], g[key], key)
    }
    advance(g, path.end - g.tick)
    assert.deepEqual(g.report[0], path.report)
    assert.equal(g.wave, 2)
    advance(g, 2185)
    const stage = restore(JSON.stringify(g))
    const view = forecast(stage, scenarios(stage)[1])
    assert.equal(issue(g, scenarios(g)[1]), '')
    advance(g, view.end - g.tick)
    assert.deepEqual(view.report, g.report[0])
  }
})
test('P6.10 | paused freight, spot resume, and last partial second can be inspected safely', () => {
  const g = deploy()
  build(g, 'dam')
  advance(g, 100)
  assert.ok(g.freight)
  assert.equal(command(g, 'pause'), '')
  const [idle, start] = scenarios(g)
  const still = forecast(g, idle)
  const resumed = forecast(g, start)
  assert.equal(still.frames.at(-1).job.done, 0)
  assert.ok(resumed.frames.at(-1).wall)
  assert.ok(g.pause)
  assert.equal(issue(g, start), '')
  advance(g, resumed.end - g.tick - 2)
  const close = forecast(g, scenarios(g)[g.gate])
  assert.equal(close.frames.length, 1)
  assert.equal(close.second, 0)
  advance(g, 2)
  assert.deepEqual(g.report[0], close.report)
})
test('P6.10 | a full reservoir with sealed outlets spills over the crest only', () => {
  const g = deploy(1)
  build(g, 'dam', sites[1], 0)
  advance(g, 2760)
  const before = JSON.stringify(g)
  for (const option of scenarios(g)) {
    const view = forecast(g, option)
    assert.equal(JSON.stringify(g), before)
    const copy = restore(before)
    assert.equal(issue(copy, option), '')
    assert.equal(copy.gate, option.gate)
    advance(copy, view.end - copy.tick)
    assert.deepEqual(copy.report[0], view.report)
    if (option.gate === 2) {
      assert.ok(view.spill > 0 && view.firstSpill !== null)
      const crest = view.frames[view.second]
      assert.equal(weather(crest).flow, 0)
      assert.ok(crest.spill > 0)
      const mesh = new Mesh()
      stormEffects(mesh, crest, crest.tick / 20, weather(crest))
      let points = 0
      for (let i = 9; i < mesh.v.length; i += 10) {
        if (mesh.v[i] === 21) {
          points++
          assert.equal(mesh.v[i - 1], 1)
        }
        assert.notEqual(mesh.v[i], 21.25)
      }
      assert.ok(points > 0)
      assert.ok(mesh.v.every(Number.isFinite))
    }
  }
  const regular = forecast(g, scenarios(g)[0])
  const q = jetProfile(regular.frames[regular.first])
  assert.ok(q.through > 0 && q.impact < q.z)
  assert.equal(q.spill, 0)
})
test('P6.10 | weather is reproducible, follows both pulses, supports steady mode and carries the high water line across reset', () => {
  const g = deploy()
  const at = (n) => {
    advance(g, n - g.tick)
    return weather(g)
  }
  assert.equal(at(800).shadow, 0)
  const wall = at(2840)
  assert.ok(wall.shadow > 0 && wall.rain > 0)
  const first = at(3384)
  assert.ok(first.bolt > 0.9)
  assert.equal(weather(g, true).bolt, 0)
  const save = JSON.stringify(g)
  assert.deepEqual(weather(restore(save)), first)
  const a = new Mesh(),
    b = new Mesh()
  stormEffects(a, g, g.tick / 20, first)
  stormEffects(b, restore(save), g.tick / 20, first)
  assert.ok(a.v.length > 0)
  assert.deepEqual(a.v, b.v)
  assert.equal(JSON.stringify(g), save)
  const lull = at(3640)
  const peak = at(4220)
  assert.ok(lull.rain < first.rain && first.rain < peak.rain && peak.shadow > first.shadow)
  const dry = at(5040),
    newWave = at(5061)
  assert.equal(dry.rain, 0)
  assert.equal(dry.shadow, 0)
  assert.ok(dry.dawn > 0.99 && newWave.dawn > 0.99 && newWave.stain > 10)
  assert.equal(at(5720).stain, 0)
})

test('P6.10 | patrol clears the bridge and the two hulls stay over navigable water at minimum stage', () => {
  const g = deploy(1)
  g.lake = 3
  g.rain = 1
  for (const west of [false, true]) {
    let last
    for (let tick = 0; tick <= 1260; tick += 3) {
      g.tick = tick
      const { x, z, yaw, water } = passage(g, west)
      if (last) assert.ok(Math.hypot(last.x - x, last.z - z) < 0.94)
      last = { x, z }
      for (const u of [-2, 0, 2])
        for (const w of [-6, 0, 6]) {
          const a = x + Math.cos(yaw) * u + Math.sin(yaw) * w
          const b = z - Math.sin(yaw) * u + Math.cos(yaw) * w
          assert.ok(b > -92)
          assert.ok(land(a, b, west ? 1 : 0) < water - 1)
        }
    }
  }
  const draw = (eye, visible) => {
    const m = new Mesh()
    boats(m, g, g.tick / 20, eye, () => visible)
    return m.v
  }
  const { x, z } = passage(g)
  const near = draw([x, R + 5, -z], true)
  assert.ok(near.length > draw([x, R + 208, -z], true).length)
  assert.equal(draw([x, R + 5, -z], false).length, 0)
  assert.equal(draw([x, R + 1008, -z], true).length, 0)
  assert.ok(near.every(Number.isFinite))
  assert.deepEqual(draw([x, R + 5, -z], true), near)
})

test('P6.10 | the next crest inherits the lake and remaining stores without a second build order', () => {
  for (const [i, choice] of scenarios(create()).entries()) {
    const g = deploy(1)
    const now = forecast(g, choice)
    const frozen = JSON.stringify(now.nextState)
    const later = continuation(now)
    assert.equal(JSON.stringify(now.nextState), frozen)
    assert.equal(later.frames[0].wave, 2)
    assert.equal(later.frames[0].tick, now.end)
    assert.equal(later.frames[0].stores, now.nextState.stores)
    assert.equal(later.frames[0].log.filter((c) => c[1] === 'build').length, i === 0 ? 0 : 1)
    assert.equal(issue(g, choice), '')
    advance(g, later.end - g.tick)
    assert.deepEqual(g.report[0], later.report)
    assert.equal(later.priorLoss + later.report.loss, [42, 0, 32][i])
    assert.equal(later.report.peak, [11.8, 3.4, 8.5][i])
    if (i === 2) {
      assert.ok(later.frames[0].lake > 0)
      assert.equal(later.frames[later.second].level, Math.max(...later.frames.map((f) => f.level)))
      assert.ok(later.second > 205)
    }
  }
})

test('P6.10 | the headworks span the canal, carry the pilot and signal the exact tick the basin fills', async () => {
  const { divideX, headworks } = await import('../src/civil/lock.js')
  const { basinFill, basinLimit } = await import('../src/civil/sim.js')
  const { waterMesh } = await import('../src/civil/works.js')
  const g = deploy(1)
  const cut = forecast(g, scenarios(create())[2])
  const lake = continuation(cut)
  const flow = cut.frames[cut.second]
  const full = lake.frames[lake.second]
  const z = waterway(divideX)
  assert.equal(cut.lakeFull, null)
  assert.equal(lake.lakeFull, 9200)
  assert.equal(basinFill(g), 0)
  assert.ok(flow.channel > 0 && basinFill(flow) > 0 && basinFill(flow) < 0.5)
  assert.equal(full.retained, basinLimit(full.works.find((w) => w.type === 'cut')))
  assert.equal(basinFill(full), 1)
  assert.equal(full.channel, 0)
  const almost = structuredClone(cut.nextState)
  advance(almost, lake.lakeFull - 1 - almost.tick)
  assert.ok(basinFill(almost) < 1)
  tick(almost, null)
  assert.equal(basinFill(almost), 1)

  const deck = floor(full, divideX, z)
  assert.ok(floor(g, divideX, z) < deck)
  assert.ok(deck > full.level && deck > full.lake)
  for (const frame of [flow, full]) {
    const surface = new Mesh()
    waterMesh(surface, frame)
    const ramp = surface.v.slice(-60)
    for (let i = 0; i < ramp.length; i += 10) {
      const x = ramp[i]
      assert.equal(Math.abs(x - divideX), 3)
      assert.equal(ramp[i + 1], R + water(frame, x, z))
      assert.ok(floor(frame, x, z) > ramp[i + 1] - R)
    }
    const pilot = structuredClone(frame)
    pilot.drone = false
    Object.assign(pilot.p, { x: divideX, z, y: deck + 1, vy: 0, vx: 0, vz: 0 })
    advance(pilot, 30, {})
    assert.ok(pilot.p.grounded && !pilot.p.swim)
    assert.equal(pilot.p.y, deck)
  }
  const station = new Mesh(), silhouette = new Mesh()
  headworks(station)
  headworks(silhouette, true)
  assert.ok(station.v.every(Number.isFinite) && silhouette.v.every(Number.isFinite))
  assert.ok(silhouette.v.length < station.v.length / 2)
  assert.equal(station.v.filter((n, i) => i % 10 === 9 && n === 21.375).length, 4 * 6)
  assert.equal(silhouette.v.filter((n, i) => i % 10 === 9 && n === 21.375).length, 0)
})

test('P6.10 | cached heights match direct terrain queries as pumps, flood stage and excavation change', () => {
  const g = deploy(1)
  const homes = buildings.filter((w) => !w.town)
  build(g, 'cut')
  const crop = { type: 'farm', x: -132, z: waterway(-132) }
  const panel = { type: 'solar', x: 134, z: -157 }
  const pump = { type: 'pump', x: 170, z: -152 }
  // Deliberately place a test probe inside the cut, then move the same
  // object to dry ground. A stale height survives neither change.
  g.works.push(crop, panel, pump)
  const dry = (w) => Number(land(w.x, w.z, g.dig) >= water(g, w.x, w.z))
  const seen = new Set()
  for (let i = 0; i < 10100; i++) {
    if (i === 4260) Object.assign(crop, { x: 168, z: -167 })
    const e = economy(g)
    assert.equal(e.farms, dry(crop))
    assert.equal(e.panels, dry(panel))
    assert.equal(e.pumps, dry(pump))
    seen.add(e.farms)
    const wave = g.wave
    tick(g, null)
    if (wave === g.wave) {
      const stage = g.level - (g.charge > 0 ? 2.3 * e.pumps : 0)
      assert.equal(g.evac, homes.filter((h) => land(h.x, h.z) < stage).length)
    }
  }
  assert.equal(seen.size, 2)
  assert.equal(g.dig, 1)
})
