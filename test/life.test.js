import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session } from '../src/core/session.js'
import { entries, memoryCamera } from '../src/client/book.js'
import { vault } from '../src/client/vault.js'
import { visibleState, kin, craft, members, familyOf } from '../src/core/life.js'
import { advance, LEGACY, VERSION } from '../src/core/basin.js'
const sample = (name) => JSON.parse(readFileSync('examples/' + name + '.json', 'utf8'))
const get = (type) => (e) => e.type === type && e.family === 0

test('eight households have distinct roles, real arrivals and no shared work loads', () => {
  const r = Session.read(sample('p3/move'))
  const s = r.state
  assert.equal(s.life.families.length, 8)
  for (let i = 0; i < 24; i++) {
    assert.ok(kin(i) && craft(i) && members(familyOf(i)).includes(i))
    assert.ok(s.life.people[i].work >= 0)
  }
  for (const e of r.events.filter((e) => e.cast)) {
    const at = r.at(e.tick),
      before = r.at(e.tick - 1)
    assert.ok(before.life.plans[e.late] && !before.life.plans[e.late].arrived)
    assert.equal(at.life.plans[e.late].arrived - at.life.plans[e.early].arrived, e.waiting)
    for (const i of e.cast) {
      const p = at.people[i]
      assert.deepEqual([p.x, p.z], at.life.plans[i].point)
      assert.equal(p.load, 0)
      assert.equal(p.hello, e.tick)
    }
    if (e.cause) assert.ok(r.events.some((q) => q.id === e.cause && q.tick < e.tick))
  }
  const empty = new Session(42, 'river-2')
  empty.run(4000)
  assert.ok(empty.events.some(get('meal')))
  assert.ok(
    !empty.events.some((e) => ['gift', 'haven', 'visit', 'return', 'settle', 'moveIn'].includes(e.type)),
  )
})
test('last time I waited for you changes the greeting, without changing the route', () => {
  const run = Session.read(sample('p3/move'))
  const meet = run.events.find(get('haven'))
  const { from, to, tick, remember } = meet.welcome
  const earlier = run.events.find(get('settle'))
  assert.equal(remember, earlier.tick)
  assert.deepEqual([from, to], [earlier.early, earlier.late])
  const normal = run.at(tick - 1),
    other = structuredClone(normal)
  other.life.waited = {}
  advance(normal)
  advance(other)
  assert.match(normal.people[from].kind, /招手/)
  assert.doesNotMatch(other.people[from].kind, /招手/)
  assert.deepEqual(
    normal.people.map((p) => [p.x, p.z]),
    other.people.map((p) => [p.x, p.z]),
  )
})
test('a flower, shelter and a later visit come from actual shared history', () => {
  const r = Session.read(sample('p3/move'))
  const gift = r.events.find(get('gift'))
  const house = r.events.find((e) => e.id === gift.cause)
  const [giver, helper] = gift.cast
  assert.ok(
    r.events.some(
      (e) =>
        e.type === 'deliver' && e.person === helper && e.plot === house.plot && house.logs.includes(e.log),
    ),
  )
  assert.equal(r.at(gift.tick - 1).life.families[gift.host].flowers, false)
  assert.equal(r.at(gift.tick).life.families[gift.host].flowers, true)
  const haven = r.events.find(get('haven'))
  assert.equal(haven.cast.at(-1), helper)
  assert.equal(haven.host, familyOf(helper))
  assert.equal(r.at(haven.tick).homes[haven.host], haven.plot)
  const flood = r.events.find(get('flood')),
    noFriend = r.at(flood.tick - 1)
  noFriend.life.ties = {}
  advance(noFriend)
  assert.equal(noFriend.life.families[0].shelter, -1)
  assert.deepEqual(noFriend.life.pending.find(get('haven')).cast, members(0))
  r.run(4600)
  const visit = r.events.find((e) => e.type === 'visit' && e.cast[0] === giver && e.cast[1] === helper)
  assert.ok(visit && visit.cause)
  assert.ok(r.events.some((e) => e.id === visit.cause && e.cast.includes(giver) && e.cast.includes(helper)))
})
test('one decision at the same flood forks the family history and preserves earlier facts', () => {
  const a = Session.read(sample('p3/move')),
    b = Session.read(sample('p3/return'))
  assert.deepEqual(a.at(1190), b.at(1190))
  assert.deepEqual(
    a.events.filter((e) => e.tick < 1190),
    b.events.filter((e) => e.tick < 1190),
  )
  assert.equal(a.state.life.families[0].roots, 0)
  assert.equal(a.state.life.families[0].moves, 1)
  assert.equal(b.state.life.families[0].moves, 0)
  assert.ok(a.events.some(get('moveIn')) && !a.events.some(get('return')))
  assert.ok(!b.events.some(get('moveIn')) && b.events.some(get('return')))
  assert.deepEqual([a.state.homes[0], b.state.homes[0]], [2, 0])
  assert.equal(a.state.life.families[0].shelter, -1)
  assert.equal(b.state.life.families[0].shelter, -1)
})
test('family pages and camera are read-only, bounded by the selected moment', () => {
  const r = Session.read(sample('p3/move'))
  for (const tick of [0, 120, 502, 509, 1155, 1550, 2100]) {
    const s = visibleState(r.at(tick))
    assert.equal(s.life, undefined)
    for (let i = 0; i < 24; i++) {
      const list = entries(r.events, s, i)
      assert.ok(list.every((e) => e.tick <= tick))
      for (const e of list) assert.ok(Object.values(memoryCamera(e, s, tick)).every(Number.isFinite))
    }
    assert.equal(entries(r.events, s, 2).some(get('gift')), tick >= 509)
  }
  const bad = r.export()
  bad.events.find(get('gift')).cast[1] = 17
  assert.throws(() => Session.read(bad), /事件/)
})
test('resume mid-gathering, mid-delivery and after moving reproduces uninterrupted play', () => {
  const source = Session.read(sample('p3/move'))
  for (const tick of [50, 100, 300, 498, 512, 599, 600, 947, 1020, 1151, 1201, 1508, 1510]) {
    const r = new Session(42, 'river-2')
    r.run(
      tick,
      source.actions.filter((a) => a.tick < tick),
    )
    const restored = Session.read(JSON.parse(JSON.stringify(r.export())))
    restored.run(
      source.state.tick,
      source.actions.filter((a) => a.tick >= tick),
    )
    assert.deepEqual(restored.export(), source.export())
    assert.deepEqual(restored.state, source.state)
  }
})
test('legacy archives keep their original rules and a live handoff starts a new chapter only once', () => {
  for (const name of ['river', 'p2/scout', 'p2/keeper']) {
    const old = sample(name)
    assert.equal(old.version, LEGACY)
    assert.deepEqual(Session.read(old).export(old.camera), old)
  }
  for (const tick of [0, 93, 600, 1031, 1700]) {
    const old = new Session(42, LEGACY)
    old.run(
      tick,
      sample('river').actions.filter((a) => a.tick < tick),
    )
    const s = Session.resume(old.export())
    assert.equal(s.state.version, VERSION)
    assert.deepEqual(s.events, old.events)
    assert.deepEqual(s.state.homes, old.state.homes)
    assert.deepEqual(entries(s.events, s.state, 0), [])
    if (tick) assert.equal(s.at(tick - 1).life, undefined)
    assert.ok(s.at(tick).life)
    s.run(tick + 1300)
    assert.deepEqual(Session.resume(s.export()).state, s.state)
    assert.throws(() => Session.read({ ...s.export(), since: tick + 1301 }))
  }
})
test('rotating saves retain a verified backup on damage, quota and interrupted pointer updates', () => {
  const legacy = JSON.stringify(sample('river')),
    k = 'tiny-planet.river-3'
  const map = new Map([['tiny-planet.river-1', legacy]])
  let blocked = ''
  const store = {
    getItem: (p) => map.get(p) ?? null,
    setItem(p, d) {
      if (p === blocked) throw Error('interrupted')
      map.set(p, d)
    },
  }
  const v = vault(store),
    restore = () => {
      const reader = vault(store)
      for (const { slot, data } of reader.candidates()) {
        try {
          const r = Session.resume(JSON.parse(data))
          reader.accept(slot)
          return [reader, r]
        } catch {}
      }
    }
  assert.equal([...v.candidates()][0].slot, 'legacy')
  v.write(JSON.stringify(sample('p3/return')))
  v.write(JSON.stringify(sample('p3/move')))
  assert.equal(restore()[1].state.homes[0], 2)
  map.set(k + '.b', '{"broken"')
  const [rescued, run] = restore()
  assert.equal(run.state.homes[0], 0)
  blocked = k + '.b'
  assert.throws(() => rescued.write('no room'))
  blocked = k
  assert.throws(() => rescued.write('partial'))
  assert.equal(restore()[1].state.homes[0], 0)
  assert.equal(map.get('tiny-planet.river-1'), legacy)
})
