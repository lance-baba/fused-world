import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { create } from '../src/land/world.js'
import { normals } from '../src/land/art.js'
import { face, surface, landfall, distance } from '../src/landing/surface.js'
import { Journey, rest } from '../src/landing/journey.js'
import { dot, unit } from '../src/view/mesh.js'
import { step, walker } from '../src/landing/walk.js'

const map = create(42, 'survival'),
  site = landfall(map)
const sample = JSON.parse(readFileSync('examples/p41/walk.json'))
test('every world vertex meets the rendered triangle and all twelve edges are continuous', () => {
  const height = surface(map)
  for (let i = 0; i < normals.length; i++)
    assert(Math.abs(height(unit(normals[i])).ground - 100 - map.height[i] / 10) < 0.00004)
  for (let axis = 0; axis < 3; axis++)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (let t = -0.9; t < 1; t += 0.05) {
          const pos = [a, b, t]
          pos.push(...pos.splice(0, axis))
          const other = pos.slice()
          other[(3 - axis) % 3] *= 1.00000001
          assert(Math.abs(height(unit(pos)).ground - height(unit(other)).ground) < 0.0001)
        }
})

test('100 generated coastlines, safe first steps and a reachable wreck on every seed', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s = create(seed, 'survival'),
      area = landfall(s),
      g = new Journey(area, s, seed)
    assert(g.p.r > 100.4)
    for (let i = 0; i < 60; i++) g.advance({ ...rest(), z: 1, run: true })
    assert(g.p.travel > 5 && !g.p.swim, 'landing ' + seed)
    assert.equal(g.p.found & 1, 1)
    assert(g.p.r >= area.sample(g.p.n).ground)
  }
})

test('the heading remains tangent and continuous through cube faces and both poles', () => {
  const flat = { ...map, timber: map.timber.map(() => 0), ore: map.ore.map(() => 0) }
  const area = {
    ...site,
    sample: () => ({ ground: 100, water: 0 }),
    obstacles: [],
    features: [],
    n: [1, 0, 0],
    f: [0, 1, 0],
  }
  const p = walker(area)
  const visited = new Set()
  let maxY = -1,
    minY = 1
  for (let t = 0; t < 6300; t++) {
    const old = p.f
    step(p, area, flat, { ...rest(), z: 1, run: true })
    assert(dot(old, p.f) > 0.99999)
    assert(Math.abs(dot(p.f, p.n)) < 1e-9)
    visited.add(face(p.n).index)
    maxY = Math.max(maxY, p.n[1])
    minY = Math.min(minY, p.n[1])
  }
  assert.equal(visited.size, 4)
  assert(maxY > 0.99999 && minY < -0.99999)
})
test('walk, sprint, brake and diagonal speed cap', () => {
  const g = new Journey(site, map, 42)
  for (let i = 0; i < 12; i++) g.advance({ ...rest(), z: 1 })
  assert(Math.abs(g.p.vz - 3.48) < 0.001)
  for (let i = 0; i < 14; i++) g.advance({ ...rest(), z: 1, x: 1, run: true })
  assert(Math.abs(Math.hypot(g.p.vx, g.p.vz) - 6.35) < 0.01)
  for (let i = 0; i < 12; i++) g.advance(rest())
  assert.equal(g.p.vz, 0)
  assert.equal(g.p.vx, 0)
})
test('jump has a finite arc, no mid-air double jump, early press is buffered and ledge grace expires', () => {
  const g = new Journey(site, map, 42),
    r = g.p.r
  let peak = 0
  for (let i = 0; i < 55; i++) {
    g.advance({ ...rest(), jump: i === 0 || i === 6 || i === 39 })
    peak = Math.max(peak, g.p.r - r)
  }
  assert(peak > 1.05 && peak < 1.26)
  assert.deepEqual(
    g.p.events.map((e) => e.type),
    ['jump', 'land', 'jump'],
  )
  for (const count of [2, 9]) {
    const p = walker(site)
    p.r += 2
    p.grounded = false
    p.grace = 6
    for (let i = 0; i < count; i++) step(p, site, map, rest())
    step(p, site, map, { ...rest(), jump: true })
    assert.equal(p.v > 0, count < 5)
  }
})
test('capsule stops forward movement and the same input can slide along its hull', () => {
  const g = new Journey(site, map, 42)
  const seek = Math.atan2(-2.45, 4.15)
  for (let i = 0; i < 80; i++) {
    g.advance({ ...rest(), z: 1, yaw: seek })
    assert(distance(g.p.n, site.features[0].n) * 100 >= 1.479)
  }
  for (let i = 0; i < 50; i++) g.advance({ ...rest(), x: 1 })
  assert(distance(g.p.n, site.features[0].n) * 100 > 2)
})
test('deep water floats the traveller, terrain and landings remain recoverable', () => {
  const g = new Journey(site, map, 42)
  for (let i = 0; i < 280; i++) g.advance({ ...rest(), z: 1, run: true })
  assert(g.p.swim)
  assert(Math.abs(g.p.r - site.sample(g.p.n).water + 0.76) < 0.001)
  for (let i = 0; i < 270; i++) g.advance({ ...rest(), z: -1, run: true, x: i > 90 ? -0.28 : 0 })
  assert(g.p.grounded)
})
test('walk journal replays a visit, takeoff and landing, detached from source and rejects invented events', () => {
  const copy = Journey.read(sample, site, map, 42)
  assert.deepEqual(copy.export(), sample)
  assert.deepEqual(
    copy.p.events.map((e) => e.type),
    ['discover', 'jump', 'land', 'discover'],
  )
  const fresh = Journey.read(copy.export(), site, map, 42)
  for (let i = 0; i < 60; i++) for (const g of [fresh, copy]) g.advance({ ...rest(), x: 1 })
  assert.deepEqual(fresh.p, copy.p)
  assert.throws(() => Journey.read({ ...sample, seed: 4 }, site, map, 42))
  assert.throws(() => Journey.read({ ...sample, end: Infinity }, site, map, 42))
  assert.throws(() => Journey.read({ ...sample, events: [] }, site, map, 42))
  const bad = structuredClone(sample)
  bad.track[0].x = NaN
  assert.throws(() => Journey.read(bad, site, map, 42))
})
