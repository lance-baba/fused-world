import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session } from '../src/core/session.js'
import { create, advance, view, quote, plots, names, VERSION, FAMILY, LEGACY } from '../src/core/basin.js'
import { choose, mood, tickNeeds, corners } from '../src/core/mind.js'
import { visibleState, planOuting, assemble } from '../src/core/life.js'
import { encounters } from '../src/client/stories.js'
import { entries } from '../src/client/book.js'
import { people } from '../src/view/village.js'
import { shouldSave } from '../src/client/vault.js'
const example = () => JSON.parse(readFileSync('examples/p35/encounter.json'))
function idle() {
  const s = create(3)
  s.tick = 210
  s.water = 23
  s.wood = Array.from({ length: 16 }, (_, i) => i + 1)
  for (const m of s.minds) m.ready = 300
  Object.assign(s.minds[2], { ready: 0, quiet: 18, curiosity: 20, lonely: 12, wonder: 58, joy: 0, tired: 6 })
  return s
}
test('a single preference, a good mood or a long day can reverse a decision', () => {
  const s = idle(),
    m = s.minds[2]
  const original = structuredClone(s)
  assert.equal(choose(s, 2).kind, 'walk')
  assert.deepEqual(s, original)
  m.curiosity = 91
  assert.equal(choose(s, 2).kind, 'discover')
  m.curiosity = 20
  m.joy = 55
  assert.equal(choose(s, 2).kind, 'discover')
  m.tired = 92
  assert.equal(choose(s, 2).kind, 'rest')
  assert.equal(mood(m), '疲惫')
  s.jobs.push({ logs: [1], issued: 0 })
  assert.equal(choose(s, 2).kind, 'work')
})
test('nearby invitations respect hunger for company, distance and an existing commitment', () => {
  const s = idle(),
    m = s.minds[2],
    n = s.minds[3],
    q = s.people[3]
  Object.assign(m, { social: 97, lonely: 84 })
  Object.assign(n, { ready: 0, tired: 15, social: 28, lonely: 1 })
  assert.equal(choose(s, 2).kind, 'walk')
  n.lonely = 72
  assert.equal(choose(s, 2).kind, 'talk')
  q.load = 5
  assert.equal(choose(s, 2).kind, 'walk')
  q.load = 0
  q.z = 901
  assert.equal(choose(s, 2).kind, 'walk')
  q.z = 66
  n.tired = 84
  m.care = 18
  assert.notEqual(choose(s, 2).kind, 'listen')
  m.care = 82
  assert.equal(choose(s, 2).kind, 'listen')
})
test('removing a single memory changes a real decision from helping back to resting alone', () => {
  const run = Session.read(example())
  const {
    pair: [first, later],
    take,
  } = encounters(3, 1100)
  assert.deepEqual(take, example())
  assert.equal(run.actions.length, 0)
  assert.deepEqual(later.cast, [...first.cast].reverse())
  assert.equal(later.cause, first.id)
  const id = later.cast[0]
  let start = later.tick
  while (start > 0 && run.at(start - 1).life.pending.some((g) => g.outing?.cause === first.id)) start--
  const normal = run.at(start - 1),
    forgot = structuredClone(normal)
  assert.equal(forgot.minds[id].grateful.id, first.id)
  forgot.minds[id].grateful = null
  advance(normal)
  advance(forgot)
  const plan = (s) => s.life.pending.find((g) => g.cast[0] === id)
  assert.equal(plan(normal).type, 'listen')
  assert.equal(plan(forgot).type, 'rest')
  assert.deepEqual(normal.wood, forgot.wood)
  assert.equal(encounters(4, 3600), null)
})
test('a shared view is grounded in an earlier, completed walk to exactly that location', () => {
  const run = new Session(3)
  run.run(3600)
  const both = run.events.filter((e) => e.type === 'share')
  assert.ok(both.length)
  for (const e of both) {
    const earlier = run.events.find((a) => a.id === e.cause)
    assert.equal(earlier.type, 'discover')
    assert.ok(earlier.tick < e.tick)
    assert.deepEqual(earlier.spot, e.spot)
    assert.deepEqual(e.spot, corners[e.site].slice(1, 3))
    assert.equal(earlier.cast[0], e.cast[0])
    const s = run.at(e.tick)
    for (const i of e.cast) {
      assert.deepEqual([s.people[i].x, s.people[i].z], s.life.plans[i].point)
      assert.ok(s.minds[i].seen & (1 << e.site))
    }
    const then = run.at(earlier.tick)
    assert.ok(!entries(run.events, then, e.cast[0]).some((a) => a.id === e.id))
  }
})
test('flood anxiety persists and fades, idle residents vary, no private motives leak to the player', () => {
  const r = new Session(42)
  r.run(948, [{ type: 'build', plot: 0, tick: 15 }])
  assert.ok(r.events.some((e) => e.type === 'flood'))
  const s = r.state
  assert.equal(new Set(s.minds.map((m) => m.type)).size, 5)
  assert.equal(mood(s.minds[0]), '担心')
  assert.equal(view(s).minds, undefined)
  const small = visibleState(s)
  assert.equal(small.minds, undefined)
  assert.equal(small.life, undefined)
  assert.equal(small.feelings[0].mood, '担心')
  const worried = s.minds[0].worry
  s.level = 1
  for (s.tick = 1630; s.tick < 1820; s.tick++) tickNeeds(s)
  assert.ok(s.minds[0].worry > 0 && s.minds[0].worry < worried)
})
test('no double booking, stranded timber or invalid needs over four days of varied orders', () => {
  const r = new Session(82)
  const totals = {}
  for (let tick = 0; tick < 10000; tick++) {
    const s = r.state
    const plot = tick % 155 === 0 ? plots.findIndex((_, i) => !quote(s, i)) : -1
    const e = r.step(plot < 0 ? null : { type: 'build', plot })
    for (const a of e) totals[a.type] = (totals[a.type] || 0) + 1
    const busy = s.life.pending.flatMap((g) => g.cast)
    const sites = s.life.pending.filter((g) => g.outing).map((g) => g.outing.site)
    assert.equal(new Set(busy).size, busy.length)
    assert.equal(new Set(sites).size, sites.length)
    for (let i = 0; i < 24; i++) {
      const p = s.people[i],
        m = s.minds[i]
      if (p.gather) assert.equal(p.load, 0)
      assert.ok(
        [m.tired, m.joy, m.lonely, m.worry, m.wonder].every((x) => Number.isInteger(x) && x >= 0 && x <= 100),
      )
    }
  }
  assert.equal(r.state.jobs.length, 0)
  assert.equal(r.state.homes.length, 8)
  assert.equal(totals.deliver, r.events.filter((e) => e.type === 'order').flatMap((e) => e.logs).length)
  for (const kind of ['rest', 'talk', 'discover', 'share', 'listen', 'meal', 'gift', 'moveIn'])
    assert.ok(totals[kind] > 0, kind)
  assert.ok(r.state.minds.every((m) => m.turn > 0))
})
test('save handoffs preserve the river-1 and river-2 past even inside a delivery or reunion', () => {
  for (const version of [LEGACY, FAMILY]) {
    const old = new Session(42, version)
    old.run(324, [{ tick: 15, type: 'build', plot: 0 }])
    const raw = old.export(),
      r = Session.resume(raw)
    assert.equal(r.state.version, VERSION)
    assert.equal(r.state.aware, 324)
    assert.equal(r.at(323).minds, undefined)
    assert.equal(r.at(324).minds.length, 24)
    assert.deepEqual(r.events, raw.events)
    assert.deepEqual(r.state.people, old.state.people)
    r.run(1870)
    assert.deepEqual(Session.resume(r.export()).state, r.state)
    assert.throws(() => Session.read({ ...r.export(), aware: 1871 }))
  }
  const first = new Session(42, FAMILY, 90)
  first.run(450)
  const latest = Session.resume(first.export())
  assert.equal(latest.at(89).life, undefined)
  assert.ok(latest.at(90).life && !latest.at(90).minds)
  assert.ok(latest.at(450).minds)
  assert.throws(() => Session.read({ ...latest.export(), aware: 89 }))
})
test('poses stay finite, save and seek agree at action boundaries, edited motives are rejected', () => {
  const take = example(),
    r = Session.read(take)
  for (const tick of [1, 121, 296, 297, 304, 334, 370, 373, 600, 805, 806, 868, 900, 940, 1099]) {
    const fresh = new Session(3)
    fresh.run(tick)
    const s = r.at(tick)
    assert.deepEqual(s, fresh.state)
    assert.ok(people(s, tick / 10, true).v.every(Number.isFinite))
    const resumed = Session.resume(fresh.export())
    resumed.run(take.end)
    assert.deepEqual(resumed.state, r.state)
  }
  take.events.find((e) => e.reason === 'kindness').cause = '1.0'
  assert.throws(() => Session.read(take), /事件/)
})

test('an invitation names the other person and high water can cancel it before arrival', () => {
  const s = idle(),
    cast = [0, 3],
    events = []
  s.minds[0].reason = 'alone'
  assert.ok(planOuting(s, cast, { kind: 'talk', site: 0, reason: 'alone' }))
  assert.equal(s.life.plans[3].idle, '等' + names[0])
  assert.equal(s.life.plans[0].idle, '等' + names[3])
  s.life.plans[0].arrived = s.tick
  s.level = 3
  assemble(s, (e) => events.push(e))
  assert.equal(s.life.pending.length, 0)
  for (const i of cast) {
    assert.equal(s.life.plans[i], null)
    assert.equal(s.minds[i].reason, '')
    assert.equal(s.minds[i].last, null)
  }
  assert.deepEqual(events, [])
})
test('ambient saves coalesce without losing history or delaying an important event', () => {
  const ambient = { cast: [0, 1], site: 0 }
  assert.equal(shouldSave(74, [ambient]), false)
  assert.equal(shouldSave(75, [ambient]), true)
  assert.equal(shouldSave(150, []), true)
  for (const event of [
    { cast: [1, 2] },
    ...['order', 'reserve', 'flood', 'built'].map((type) => ({ type })),
  ]) {
    assert.equal(shouldSave(1, [ambient, event]), true)
  }
  const run = new Session(3)
  let save,
    last = 0
  while (run.state.tick < 1099) {
    const events = run.step()
    if (shouldSave(run.state.tick - last, events)) {
      save = run.export()
      last = run.state.tick
    }
    assert.ok(run.state.tick - last < 150)
  }
  const again = Session.resume(save)
  again.run(1099)
  assert.deepEqual(again.export(), run.export())
})
