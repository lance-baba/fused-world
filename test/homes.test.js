import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trip, wait } from '../scripts/first-night.js'
import { drill, surgeRun, action, until, walk } from '../scripts/second-flood.js'
import { moveRun, enter, visit } from '../scripts/first-homes.js'
import { familyMemo, familyStop, woodCost } from '../src/landing/households.js'
import { HIGH2, END2 } from '../src/landing/surge.js'
import { nearbyAction } from '../src/landing/night.js'
import { Journey } from '../src/landing/journey.js'
import { step } from '../src/landing/walk.js'
import { distance } from '../src/landing/surface.js'
import { tailor, pairBatch } from '../src/landing/traveller.js'
function replay(g) {
  const data = JSON.parse(JSON.stringify(g.export()))
  const copy = Journey.read(data, g.site, g.map, g.seed)
  assert.deepEqual(copy.export(), g.export())
  assert.deepEqual(copy.p.night, g.p.night)
  return copy
}

test('the two new households start at handover, never by rewriting a past surge', () => {
  const old = surgeRun('signal')
  assert.equal(replay(old).p.night.district, undefined)
  const at = old.p.tick
  enter(old)
  old.upgrade(true)
  const data = old.export()
  assert.equal(data.districtAt, at)
  assert.equal(data.version, 'hearth-1')
  assert.equal(old.p.night.district.homes.length, 2)
  replay(old)
  for (const districtAt of [-1, 0.3, at + 9, null, data.surgeAt - 1])
    assert.throws(() => Journey.read({ ...data, districtAt }, old.site, old.map, old.seed))
  assert.throws(() => Journey.read({ ...data, version: 'surge-1' }, old.site, old.map, old.seed))
  const small = trip(42)
  small.upgrade(true)
  assert.equal(small.export().version, 'flood-1')
})

test('new landing opens two low houses when the first real delivery is made', () => {
  const source = drill(),
    g = trip(42, true)
  g.upgrade(true)
  for (const cmd of source.export().track) {
    wait(g, cmd.tick - g.p.tick, g.input)
    wait(g, 1, cmd)
  }
  wait(g, source.p.tick - g.p.tick, g.input)
  const s = g.p.night
  assert.equal(g.export().districtAt, 0)
  assert.equal(s.vale.stock, 2)
  assert.equal(s.district.homes.length, 2)
  assert.equal(nearbyAction(g.p, g.map).type, 'collect')
  assert(s.district.homes.every((a) => a.phase === 'home' && !a.cargo))
  replay(g)
})

test('interrupting packing does not dispatch a household, midway travel replays exactly', () => {
  const g = moveRun('pack'),
    s = g.p.night
  assert.equal(nearbyAction(g.p, g.map).type, 'packTools')
  wait(g, 1, { use: true })
  wait(g, 42)
  wait(g, 1, { z: 1 })
  const [a, b] = s.district.homes
  assert.equal(a.phase, 'home')
  assert.equal(a.helped, false)
  action(g, 'packTools')
  for (let i = 0; i < 270; i++) {
    const n = a.n
    wait(g, 1)
    assert(distance(n, a.n) * g.site.radius < 0.034)
  }
  assert(a.at > 0 && a.walk && a.helped)
  assert.equal(b.phase, 'home')
  assert.equal(woodCost(a), 0)
  const copy = replay(g)
  wait(copy, 1200)
  assert.equal(copy.p.night.district.homes[0].phase, 'safe')
  assert(!copy.p.night.storm.signal)
})

test('flag alone triggers different packing times and independent routes', () => {
  const g = enter(surgeRun('signal')),
    s = g.p.night,
    [a, b] = s.district.homes
  action(g, 'provision')
  wait(g, 13 * 60)
  assert.equal(a.phase, 'moving')
  assert.equal(b.phase, 'packing')
  assert.notDeepEqual(a.lot.n, b.lot.n)
  until(g, HIGH2)
  for (const home of [a, b]) {
    assert.equal(home.phase, 'safe')
    assert(home.cargo && !home.helped)
    assert.equal(woodCost(home), 1)
    assert.deepEqual(home.n, home.trail.at(-1))
  }
  assert.equal(s.storm.meals, 1)
  replay(g)
})

test('water can separate people from their tools, late rescue still works after the flood', () => {
  const g = moveRun('rescue'),
    s = g.p.night,
    [a, b] = s.district.homes
  assert.equal(familyStop(s), 'saw')
  assert.equal(nearbyAction(g.p, g.map).type, 'tow')
  action(g, 'tow')
  until(g, END2)
  assert.equal(a.phase, 'safe')
  assert.equal(b.phase, 'stuck')
  assert.equal(familyStop(s), 'loom')
  visit(g, b)
  action(g, 'leadHome')
  wait(g, 1600)
  assert(a.rescued && b.rescued)
  assert.equal(a.phase, 'safe')
  assert.equal(b.phase, 'safe')
  assert.equal(woodCost(a), 2)
  assert.equal(woodCost(b), 2)
  replay(g)
})

test('one meal pair supports both workshops, neither a reload nor a cancel can duplicate output', () => {
  const g = moveRun('build'),
    s = g.p.night
  const [a, b] = s.district.homes
  assert.equal(nearbyAction(g.p, g.map).type, 'joinery')
  wait(g, 1, { use: true })
  wait(g, 47)
  wait(g, 1, { z: 1 })
  assert.equal(s.wood, 0)
  assert.equal(s.vale.load, 'milling')
  assert.equal(s.district.meals, 0)
  action(g, 'joinery')
  assert.equal(s.wood, 2)
  assert.equal(s.district.meals, 1)
  assert.equal(s.vale.load, null)
  assert.equal(a.phase, 'settled')
  assert.notEqual(nearbyAction(g.p, g.map)?.type, 'joinery')
  replay(g)
  walk(g, g.site.at(13, -12))
  visit(g, b)
  action(g, 'weaving')
  wait(g, 10)
  assert(s.district.sling && s.district.finished)
  assert.equal(s.district.meals, 0)
  assert.equal(s.wood, 2)
  assert.equal(s.storm.status, 'return')
  assert.match(familyMemo(s), /木匠已安家/)
  const restored = replay(g)
  wait(restored, 3600)
  assert.equal(restored.p.night.storm.status, 'returned')
  assert.equal(restored.p.events.filter((e) => e.type === 'villageLit').length, 1)
  assert.equal(restored.p.night.wood, 2)
})

test('two distinct rigs share indexed uploads, alignment padding never becomes an extra triangle', () => {
  const [a, b] = [2, 3].map((i) => tailor(i))
  assert.notEqual(a.mesh.count, b.mesh.count)
  for (const key of ['mesh', 'shade']) {
    const pair = pairBatch(a[key], b[key])
    assert.equal(pair.count, a[key].count + b[key].count)
    assert.equal(pair.index.byteLength % 4, 0)
    assert.equal(pair.v.length, pair.count * 10)
    assert(pair.v.every(Number.isFinite))
    for (let i = 9; i < pair.v.length; i += 10) {
      const slot = Math.floor((pair.v[i] - 32) / 8)
      assert(slot >= 56 && slot < 112)
    }
  }
})

test('the sling helps a loaded runner after a reload without stacking with food or speeding up empty trips', () => {
  const g = replay(moveRun('home'))
  assert.equal(g.p.night.district.sling, true)
  for (const [sling, load, boost, expected] of [
    [true, null, 0, 6.35],
    [false, 'milling', 0, 6.35],
    [true, 'milling', 0, 7.45],
    [true, 'milling', 60, 8.15],
  ]) {
    const p = structuredClone(g.p)
    p.night.district.sling = sling
    Object.assign(p.night.vale, { load, boost })
    for (let i = 0; i < 20; i++) step(p, g.site, g.map, { x: 0, z: 1, run: true, jump: false, yaw: 0 })
    assert.equal(Math.hypot(p.vx, p.vz), expected)
  }
})

test('public saves replay ordinary inputs with exact freight, movement and workshop progress', () => {
  for (const key of ['pack', 'rescue', 'refuge', 'build', 'cloth', 'home']) {
    const g = moveRun(key)
    assert.deepEqual(JSON.parse(readFileSync('examples/p461/' + key + '.json', 'utf8')), g.export())
    replay(g)
  }
})

test('late supplies, water and split meals conserve household costs whichever job finishes first', async () => {
  const { finishFamily, familyAction } = await import('../src/landing/households.js')
  // Deliberately isolate the payment table from navigation and animation.
  const g = moveRun('build'),
    s = g.p.night,
    [a, b] = s.district.homes
  a.helped = false
  a.cargo = false
  assert.match(familyAction(g.p).reason, /2/)
  s.wood = 2
  s.water = 1
  s.vale.load = null
  assert(!familyAction(g.p).reason)
  finishFamily(s, { target: a })
  assert.equal(s.water, 0)
  assert.equal(s.wood, 2)
  b.helped = false
  s.vale.load = 'milling'
  finishFamily(s, { target: b })
  assert.equal(s.wood, 1)
  assert.equal(s.vale.load, null)
  assert.equal(s.vale.boost, 45 * 60)
  assert.equal(s.district.meals, 0)
  assert(s.district.shared)
})
