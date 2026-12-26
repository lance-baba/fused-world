import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { grid, COUNT, SIDE, nearby, FLOOR, CEILING, shoreline } from '../src/land/globe.js'
import { DAY, advance, create, seaAt, wet, dryCount } from '../src/land/world.js'
import { Expedition } from '../src/land/record.js'
import { terrainBuilder, waterBuilder, atmosphere } from '../src/land/art.js'
import { survey, shots } from '../studio/land.js'
const load = (f) => JSON.parse(readFileSync(f, 'utf8'))
const take = load('examples/p40/planet.json')

test('whole planet has no boundary or duplicate corner, every edge has two charts', () => {
  const edges = new Map()
  for (let i = 0; i < grid.quads.length; i += 4) {
    for (let j = 0; j < 4; j++) {
      const a = grid.quads[i + j],
        b = grid.quads[i + ((j + 1) % 4)]
      assert(nearby(a).includes(b) && nearby(b).includes(a))
      const id = Math.min(a, b) * COUNT + Math.max(a, b)
      edges.set(id, (edges.get(id) || 0) + 1)
    }
  }
  assert.equal(edges.size, 12 * SIDE ** 2)
  assert([...edges.values()].every((n) => n === 2))
  assert.equal(COUNT - edges.size + 6 * SIDE ** 2, 2)
  let corners = 0
  for (let i = 0; i < COUNT; i++) {
    const degree = nearby(i).length
    if (degree === 3) corners++
    else assert.equal(degree, 4)
  }
  assert.equal(corners, 8)
})

test('a closed basin stays dry below sea level; a real breach and repair change the same basin', () => {
  const s = create(42, 'sandbox')
  const center = grid.quads[(20 * SIDE + 20) * 4]
  const rim = nearby(center)
  s.height.fill(-16)
  for (const i of rim) s.height[i] = 20
  s.ocean = COUNT - 1
  Object.assign(s, shoreline(s.height, grid.links, s.ocean))
  assert.equal(wet(s, center), false)
  const dry = dryCount(s)
  advance(s, { type: 'lower', id: rim[0] })
  assert.equal(wet(s, center), true)
  assert.equal(dryCount(s), dry - 2)
  advance(s, { type: 'raise', id: rim[0] })
  assert.equal(wet(s, center), false)
  assert.equal(dryCount(s), dry)
})

// A separate, deliberately simple flood fill is the reference, including
// cube seams and equal-height saddles. It does not read the spill array.
function reference(s, level) {
  const sea = new Uint8Array(COUNT)
  const q = [s.ocean]
  sea[s.ocean] = 1
  for (let i = 0; i < q.length; i++) {
    for (let k = q[i] * 4; k < q[i] * 4 + 4; k++) {
      const j = grid.links[k]
      if (j >= 0 && !sea[j] && s.height[j] <= level) {
        sea[j] = 1
        q.push(j)
      }
    }
  }
  assert.equal(q.length, s.submerged[level - FLOOR])
  for (let i = 0; i < COUNT; i++) if (s.spill[i] <= level !== !!sea[i]) assert.fail('water mismatch ' + i)
}
test('100 planets agree with independent flood fill, offer safe setup, return to lower water, then lose all dry ground', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = create(seed, 'sandbox')
    assert(s.timber[s.probe] > 0 && !wet(s, s.probe))
    assert(s.height[s.ocean] < 0)
    reference(s, 0)
    reference(s, seaAt(seed, 420))
    advance(s, { type: 'raise', id: s.probe })
    reference(s, 20)
    assert(seaAt(seed, 420) > seaAt(seed, DAY))
    assert.equal(seaAt(seed, 20 * DAY), CEILING)
    assert.equal(s.submerged[CEILING - FLOOR], COUNT)
  }
})

test('human and pilot obey identical constraints; rejected inputs cannot mutate resources or time', () => {
  for (const source of ['human', 'pilot']) {
    const e = new Expedition(42, 'survival')
    const before = structuredClone(e.state)
    for (const cmd of [
      { type: 'raise', id: 2 },
      { type: 'take', mode: 'sandbox' },
      { type: 'mark' },
      { type: 'hop', edge: -1 },
      { type: 'hop', edge: 4 },
      { type: 'grant' },
      {},
    ]) {
      assert.throws(() => e.step(cmd, source))
      assert.deepEqual(e.state, before)
    }
    const i = e.state.probe,
      n = e.state.timber[i]
    e.step({ type: 'take' }, source)
    assert.equal(e.state.wood + e.state.timber[i], n)
    e.step({ type: 'mark' }, source)
    assert.equal(e.state.wood + e.state.timber[i] + 1, n)
    e.run(420)
    assert.throws(() => e.step({ type: 'take' }, source))
    assert.equal(e.observe().here.timber, 0)
    assert.throws(() => e.step({ type: 'mark' }, source))
  }
})
test('observation is a detached local copy without global coordinates, history or forecasts', () => {
  const e = new Expedition(42, 'survival')
  const seen = e.observe()
  assert.deepEqual(Object.keys(seen).sort(), ['adjacent', 'gauge', 'here', 'mode', 'sea', 'turn', 'wood'])
  assert(seen.adjacent.length <= 4)
  for (const site of [...seen.adjacent, seen.here])
    assert.deepEqual(Object.keys(site).sort(), ['height', 'marked', 'ore', 'timber', 'wet'])
  seen.here.height = 999
  seen.adjacent.length = 0
  assert.notDeepEqual(e.observe(), seen)
})
test('branch before tide, same weather, no shared arrays and cause points back to the deployed gauge', () => {
  const e = new Expedition(42, 'sandbox')
  e.step({ type: 'take' })
  e.step({ type: 'mark' })
  e.run(760)
  const left = e.fork(40),
    right = e.fork(40)
  left.step({ type: 'raise', id: left.state.probe })
  assert.notEqual(left.state.height[left.state.probe], right.state.height[right.state.probe])
  left.run(420)
  right.run(420)
  assert.equal(left.state.sea, right.state.sea)
  assert(!left.state.marker.wet && right.state.marker.wet)
  assert.deepEqual(e.fork(760).export(), e.export())
  assert.deepEqual(Expedition.read(left.export()).state, left.state)
  assert.deepEqual(
    e.events.filter((x) => x.cause).map((x) => x.cause),
    ['1.0', '1.0'],
  )
  assert.throws(() => e.fork(761))
})
test('tampered stories, invalid seeds, incompatible versions, ordering and legacy records rejected', () => {
  const edit = (f) => {
    const d = structuredClone(take)
    f(d)
    assert.throws(() => Expedition.read(d))
  }
  edit((d) => (d.seed = 0))
  edit((d) => (d.end = 1e10))
  edit((d) => (d.version = 'tide-2'))
  edit((d) => (d.actions[1].tick = 0))
  edit((d) => d.events[0].cell++)
  edit((d) => (d.actions[0].cmd.type = 'raise'))
  edit((d) => (d.actions[0].source = 'director'))
  assert.throws(() => Expedition.read(load('examples/river.json')))
})
test('isolated observation worker, historical journal and evidence-based production cuts agree', async () => {
  assert.deepEqual(await survey(42), take)
  assert.deepEqual(shots(take), load('examples/p40/shots.json'))
  const at = Expedition.read(take)
  for (const e of take.events.filter((x) => x.type === 'covered' || x.type === 'exposed')) {
    assert.equal(at.fork(e.tick).state.marker.wet, e.type === 'covered')
    assert.equal(at.fork(e.tick - 1).state.marker.wet, e.type === 'exposed')
  }
})
test('GPU geometry and packed core buffers stay in budget on default and dense worlds', () => {
  const limits = load('plan.json').opening
  const water = waterBuilder()
  const sky = Object.values(atmosphere()).reduce((n, m) => n + m.v.length / 30, 0)
  for (const seed of [21, 42, 0xffffffff]) {
    const s = create(seed, 'survival')
    const bytes = [...Object.values(grid), ...Object.values(s)].reduce((n, x) => n + (x?.byteLength || 0), 0)
    assert(bytes <= limits.maxCoreBytes)
    const g = terrainBuilder()(s)
    for (const level of [0, 9, 34, CEILING]) {
      const { trees, cast } = g.vegetation(level)
      const tris =
        sky + (trees.v.length + cast.v.length + g.ground.v.length * 2 + water(s, level).v.length) / 30
      assert(tris < limits.maxTriangles, seed + ' ' + tris)
    }
  }
})

test('incremental terrain and vegetation buffers equal a clean rebuild after edits across a seam', () => {
  const s = create(42, 'sandbox')
  const build = terrainBuilder()
  build(s)
  advance(s, { type: 'take' })
  assert.equal(build(s).dirty, false)
  for (const cmd of [
    { type: 'lower', id: 0 },
    { type: 'raise', id: s.probe },
  ]) {
    advance(s, cmd)
    build(s)
  }
  const hot = build(s),
    cold = terrainBuilder()(s)
  assert.deepEqual(hot.ground.v, cold.ground.v)
  for (const level of [0, 31, 180]) assert.deepEqual(hot.vegetation(level), cold.vegetation(level))
})

test('offline camera can seek backwards, preserves evidence and uses simulation time', async () => {
  const { reel } = await import('../src/land/reel.js')
  let time = 0
  const studio = reel({
    set() {},
    draw(t) {
      time = t
    },
    metrics: {},
  })
  studio.load(take)
  const flood = studio.shoot(420, '210.1')
  assert(flood.wet)
  assert.equal(time, 42)
  assert(!studio.shoot(50, '10.0').wet)
  assert.equal(time, 5)
  assert.deepEqual(studio.shoot(420, '210.1'), flood)
  assert.throws(() => studio.shoot(12, 'unknown'))
  assert.throws(() => studio.shoot(901, '10.0'))
})
