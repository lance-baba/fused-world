import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/core/session.js'
import { advance, view, quote, plots, create, VERSION } from '../src/core/basin.js'
const inputs = [
  { tick: 15, type: 'build', plot: 0 },
  { tick: 460, type: 'reserve' },
  { tick: 1090, type: 'build', plot: 2 },
]
function story() {
  const r = new Session(42)
  r.run(1750, inputs)
  return r
}
test('24 villagers, input projection and no mutation on rejected orders', () => {
  const s = create(42)
  const v = view(s)
  assert.equal(v.people.length, 24)
  assert.ok(!('seed' in v))
  v.people[0].x = 72
  assert.notEqual(s.people[0].x, 72)
  for (const a of [{ type: 'build', plot: 25 }, { type: 'cheat' }]) {
    const before = structuredClone(s)
    assert.throws(() => advance(s, a))
    assert.deepEqual(s, before)
  }
  advance(s, { type: 'build', plot: 0 })
  const b = structuredClone(s)
  assert.throws(() => advance(s, { type: 'build', plot: 1 }))
  assert.deepEqual(s, b)
})
test('harvest, haul, temporary flooding, relocation and water recovery', () => {
  const r = story(),
    e = r.events
  assert.deepEqual(r.state.homes, [2])
  assert.ok(e.some((a) => a.type === 'flood' && a.plot === 0))
  assert.ok(e.some((a) => a.type === 'built' && a.from === 0))
  assert.ok(!e.some((a) => a.type === 'cut' && a.tick > 460 && a.tree % 3 !== 2))
  assert.equal(r.state.level, 1)
  assert.ok(e.some((a) => a.type === 'deliver' && a.log > 0))
  for (const a of e.filter((a) => a.type === 'built')) {
    for (const id of a.logs) {
      assert.equal(e.filter((b) => b.type === 'deliver' && b.plot === a.plot && b.log === id).length, 1)
      if (id > 0)
        assert.deepEqual(
          e.filter((b) => b.log === id).map((b) => b.type),
          ['cut', 'store', 'deliver'],
        )
    }
  }
  assert.equal(new Set(e.map((a) => a.id)).size, e.length)
})
test('import recomputes the facts, rejects altered takes and bad clocks', () => {
  const take = story().export()
  assert.deepEqual(Session.read(take).export(), take)
  for (const bad of [
    { events: [] },
    { version: 'old' },
    { end: 101.5 },
    { actions: [...take.actions, inputs[0]] },
    { camera: [[0, 2]] },
  ])
    assert.throws(() => Session.read({ ...take, ...bad }))
})
test('independent worlds and stored seek points agree', () => {
  const r = story()
  for (const t of [0, 15, 16, 200, 460, 461, 599, 600, 947, 948, 1090, 1200, 1610, 1750]) {
    const w = new Session(42)
    w.run(
      t,
      inputs.filter((a) => a.tick < t),
    )
    assert.deepEqual(r.at(t), w.state)
  }
})
test('100 seeds replay through a full day including arbitrary placements', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const r = new Session(seed)
    for (let t = 0; t < 2450; t++) {
      const p = (seed + Math.floor(t / 240)) % plots.length
      r.step(t % 240 === 0 && !quote(r.state, p) ? { type: 'build', plot: p } : null)
    }
    const other = Session.read(r.export())
    assert.deepEqual(other.state, r.state)
    assert.deepEqual(other.at(1325), r.at(1325))
    assert.ok(r.state.wood.length >= 0 && r.state.water >= 0 && r.state.homes.length <= 8)
  }
})
test('even if the first homes are on the river, all eight households can resettle', () => {
  const r = new Session(42)
  for (let i = 0; i < 7200; i++) {
    const plot = plots.findIndex((_, id) => !quote(r.state, id))
    r.step(plot < 0 ? null : { type: 'build', plot })
  }
  assert.equal(r.state.homes.length, 8)
  assert.ok(r.state.homes.every((i) => plots[i][0] >= 0))
  assert.equal(new Set(r.state.homes).size, 8)
})
