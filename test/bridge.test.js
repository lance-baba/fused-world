import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Passage } from '../src/basin/trail.js'
import { Safe } from '../src/basin/safe.js'
import { line } from '../src/basin/line.js'
import {
  valley,
  step,
  begin,
  forecast,
  action,
  cell,
  check,
  build,
  interact,
  wall,
  walkEdge,
  floor,
  routes,
  ready,
  X,
  Z,
} from '../src/basin/world.js'
import { approach, walk, wait, defend, use, place, finish, cart, evacuate } from '../scripts/first-basin.js'

function predict(g) {
  const it = forecast(g)
  for (;;) {
    const k = it.next()
    if (k.done) return k.value
  }
}
test('A1 a write interruption, inaccessible storage and two damaged slots never reset a town', async (t) => {
  const values = new Map()
  let block = '',
    deny = false
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(k) {
        if (deny) throw Error('policy')
        return values.get(k) ?? null
      },
      setItem(k, v) {
        if (k === block || deny) throw Error('quota')
        values.set(k, v)
      },
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const vault = () => new Safe(42, false),
    a = vault(),
    b = approach()
  assert.equal(await a.write(b), false)
  assert.equal(await a.load(), null)
  assert(await a.write(b))
  let tick = b.g.tick
  wait(b, 22)
  block = a.key
  assert.equal(await a.write(b), false)
  assert.equal((await vault().load()).g.tick, tick)
  block = a.key + '.1'
  assert.equal(await a.write(b), false)
  block = ''
  assert(await a.write(b))
  assert.deepEqual((await vault().load()).g, b.g)
  values.set(a.key + '.1', 'bad')
  const backup = vault()
  assert.equal((await backup.load()).g.tick, tick)
  assert(backup.rescued)
  assert.equal(await backup.write(b), false)
  values.set(a.key + '.0', '{')
  await assert.rejects(vault().load())
  values.clear()
  const v = readFileSync('examples/p5/gates.json', 'utf8')
  values.set(a.legacy.key, v)
  deny = true
  await assert.rejects(vault().load())
  deny = false
  const old = vault(),
    prior = await old.load()
  assert.equal(prior.export().version, 'valley-1')
  assert(await old.write(prior))
  assert.equal(values.get(a.legacy.key), v)
  assert.equal((await vault().load()).export().version, 'valley-1')
})
test('A2 cross the previous day boundary, resume from a flooded checkpoint and verify every action', async () => {
  const b = new Passage()
  b.drive()
  for (const end of [5183999, 5184000, 5184001, 10368000]) {
    const game = await Passage.restore({ ...b.export(), end })
    assert.equal(game.g.tick, end)
    game.drive({ jump: true })
    const base = game.checkpoint()
    wait(game, 700)
    assert.deepEqual(Passage.resume(JSON.parse(JSON.stringify({ base, data: game.export() }))).g, game.g)
  }
  const t = approach()
  use(t, 'bell')
  wait(t, 1700)
  const base = t.checkpoint()
  wait(t, 861)
  const data = t.export()
  const play = Passage.resume(JSON.parse(JSON.stringify({ base, data })))
  assert.deepEqual(play.g, t.g)
  assert.equal(finish(play), finish(t))
  data.events[0].tick++
  await assert.rejects(Passage.restore(data))
})
test('A3 households reroute after a crossing is removed, no occupied steps or double booking', () => {
  const g = valley()
  Object.assign(g.p, { x: -19, z: 6 })
  const ramp = cell(-22, 8),
    home = cell(-22, 10)
  assert(build(g, home, 5, 2))
  assert(build(g, ramp, 4, 2))
  assert(!walkEdge(g, -22, 6, -22, 8))
  assert(build(g, ramp, 8))
  assert(build(g, ramp, 4, 0))
  assert(walkEdge(g, -22, 6, -22, 8))
  assert.equal(routes(g, g.people[0]).goal, home)
  const a = g.people[1]
  const i = routes(g, a).path.find((k) => !check({ ...g, p: { x: X(k) + 3, z: Z(k) } }, k, 2))
  assert(i)
  Object.assign(g.p, { x: X(i) + 3, z: Z(i) })
  assert(build(g, i, 2))
  for (const v of g.people) interact(g, { type: 'guide', id: v.home })
  for (let j = 0; j < 2000; j++) {
    if (j === 3) {
      assert(a.path.includes(i))
      assert(build(g, i, 8))
    }
    const h = g.people.map((v) => floor(g, v.x, v.z))
    step(g)
    for (const v of g.people) {
      assert(!wall(v.x, v.z))
      assert(Math.abs(floor(g, v.x, v.z) - h[v.home]) < 0.11)
    }
  }
  assert.equal(g.rescued.length, 1)
  assert(g.people.every((v) => v.save))
  assert.equal(new Set(g.people.map((v) => cell(v.x, v.z))).size, 3)
})
test('A4 straight, detour, backtrack and swimming under the bridge still lead to the bell', async () => {
  for (const yaw of [0, -0.04, Math.PI, 0.24]) {
    const b = new Passage()
    for (let j = 0; j < 1300; j++) {
      b.drive({ yaw, z: 1 })
      if (b.g.p.swim || action(b.g)?.type === 'bell' || (yaw === Math.PI && j > 40)) break
    }
    if (yaw === 0.24) {
      assert(b.g.p.swim)
      walk(b, 0, -20)
      assert(b.g.p.swim)
      assert(b.g.p.y < 1)
      walk(b, 0, -23)
      walk(b, -10, -23)
    }
    walk(b, -10, 0)
    assert(b.g.met)
    assert.equal(action(b.g).type, 'bell')
    assert.deepEqual((await Passage.restore(b.export())).g, b.g)
  }
})
test('B1–3 changing one release changes downstream risk. Forecast matches the committed simulation', () => {
  const scores = []
  for (const weather of [0, 1, 2])
    for (const mask of [0, 1, 2, 7]) {
      const g = valley()
      g.weather = weather
      g.cuts = [1, 2, 4].map((k) => !!(mask & k))
      const before = structuredClone(g),
        f = predict(g)
      assert.deepEqual(g, before)
      assert(begin(g))
      const peaks = [0, 0, 0]
      while (g.live) {
        step(g)
        if (g.tick % 6 === 0) {
          assert(g.depth.every((n) => Number.isFinite(n) && n >= 0))
          g.river.levels.forEach((n, i) => (peaks[i] = Math.max(peaks[i], n)))
        }
      }
      assert.deepEqual(
        g.result.stock.map((n, i) => (n ? -1 : i)).filter((n) => n !== -1),
        f.atRisk,
      )
      assert(peaks[0] !== peaks[1] && peaks[1] !== peaks[2])
      assert(g.river.pond >= 0 && g.river.pond <= 17.001)
      scores.push(g.result.score)
    }
  assert.deepEqual(scores, [2, 5, 3, 6, 4, 4, 3, 4, 0, 0, 1, 2])
})
test('B4 snapped 3-cell job charges only finished segments, rotates and refunds once', () => {
  const b = approach(),
    g = b.g
  walk(b, -10, 10)
  const row = line(g, cell(-6, 8), cell(-4, 12), 1, 3)
  assert.deepEqual(row.cells, [cell(-6, 8), cell(-6, 10), cell(-6, 12)])
  assert.equal(row.stone, 3)
  assert.equal(row.wood, 3)
  assert.equal(row.error, '')
  const first = row.cells[0]
  b.drive({ place: [first, 1, 3] })
  wait(b, 4)
  b.drive({ jump: true })
  wait(b)
  assert.equal(g.stone, 7)
  for (const i of row.cells) place(b, X(i), Z(i), 1, 3)
  assert.equal(g.wood, 6)
  assert.equal(g.stone, 4)
  for (const i of row.cells) place(b, X(i), Z(i), 8)
  assert(!build(g, first, 8))
  assert.equal(g.wood, 9)
  assert.equal(g.stone, 7)
  g.stone = 2
  assert(line(g, first, row.cells[2], 0, 0).error)
})
test('B6 race the second crest, dry wet seeds once, or guard the market for stone', async () => {
  const b = approach()
  use(b, 'bell')
  wait(b, 1900)
  cart(b)
  assert.equal(finish(b), 3)
  assert.equal(b.g.harvest, 'sown')
  assert.equal(b.g.wood, 12)
  assert.deepEqual((await Passage.restore(b.export())).g, b.g)
  const d = approach()
  use(d, 'bell')
  finish(d)
  assert.equal(d.g.harvest, 'wet')
  walk(d, -10, 6)
  walk(d, -18, 6)
  use(d, 'dry')
  assert.equal(d.g.wood, 10)
  assert.notEqual(action(d.g)?.type, 'dry')
  const a = approach()
  defend(a)
  use(a, 'bell')
  finish(a)
  assert.equal(a.g.harvest, 'market')
  assert.equal(a.g.stone, 3)
  const pre = await Passage.restore(a.export(), a.before)
  pre.drive({ weather: true })
  use(pre, 'bell')
  assert.equal(finish(pre), 4)
  assert.deepEqual((await Passage.restore(pre.export())).g, pre.g)
})
test('B6 carry up a constructed ramp; recover all three families and cargo even in backwater', () => {
  const b = approach()
  walk(b, -10, 6)
  place(b, -14, 6, 3)
  place(b, -16, 6, 4, 1)
  walk(b, -10, 3)
  walk(b, -18, 3)
  walk(b, -18, 6)
  use(b, 'carry')
  walk(b, -14, 6)
  use(b, 'drop')
  assert(check(b.g, cell(-14, 6), 8))
  assert(!predict(b.g).atRisk.includes(0))
  const a = approach()
  a.drive({ weather: true })
  a.drive({ weather: true })
  evacuate(a)
  use(a, 'bell')
  assert.equal(finish(a), 6)
})
test('B7 a real valve operation and subsequent road signals survive replay, four floods reach flight', async () => {
  const b = approach()
  defend(b)
  walk(b, -10, 10)
  walk(b, -8, 10)
  use(b, 'valve')
  walk(b, -10, 10)
  walk(b, -10, 0)
  use(b, 'bell')
  finish(b)
  const event = (k) => b.g.events.find((e) => e.type === k)
  assert.deepEqual(event('gate').detail.slice(0, 3), [false, true, 'west'])
  assert(event('road').tick > event('gate').tick)
  assert.deepEqual((await Passage.restore(b.export())).g, b.g)
  const final = await Passage.restore(JSON.parse(readFileSync('examples/p5b/flight.json')))
  assert(ready(final.g))
  assert.equal(final.g.stars, 24)
  assert.equal(final.g.aloft, 1)
})
