// Public action recordings use no position writes, time skips, or resource grants.
import { Passage } from '../src/basin/trail.js'
import { cell, action } from '../src/basin/world.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
export function walk(b, x, z) {
  const p = b.g.p
  for (let j = 0; j < 1200; j++) {
    const d = Math.hypot(x - p.x, z - p.z)
    if (d < 0.21) {
      wait(b, 21)
      return
    }
    b.drive({ yaw: Math.atan2(x - p.x, z - p.z), z: Math.min(1, d * 0.86), run: d > 1.42 })
  }
  throw Error('Blocked ' + [p.x, p.z, p.y] + ' going to ' + [x, z])
}
export function wait(b, t = 60) {
  for (let i = 0; i < t; i++) b.drive()
}
export function use(b, type) {
  assert.equal(action(b.g)?.type, type, JSON.stringify({ action: action(b.g), p: b.g.p, expected: type }))
  b.drive({ use: true })
  wait(b, 55)
}
export function place(b, x, z, k = 0, r = 0) {
  const i = cell(x, z)
  b.drive({ place: [i, k, r] })
  wait(b, 30)
  assert.equal(b.g.structures[i]?.k, k === 8 ? undefined : k, b.g.notice + ' ' + [x, z, k])
}
export function approach() {
  const b = new Passage()
  walk(b, -10, 0)
  return b
}
export function bank(b, side, sign = 1) {
  walk(b, side * 10, 0)
  walk(b, side * 10, 10 * sign)
  for (let j = 8; j <= 12; j += 2) place(b, side * 6, sign * j, j === 10 ? 1 : 0, 1)
  walk(b, side * 10, 0)
}
export function defend(b) {
  bank(b, -1)
  bank(b, 1)
  walk(b, -10, 0)
}
export function view(b) {
  b.drive({ yaw: 0.04, pitch: 0.29, range: 9.9 })
  wait(b, 20)
}
export function tideView(b) {
  use(b, 'bell')
  walk(b, -10, -18)
  view(b)
  while (b.g.clock < 48) b.drive()
}
export function finish(b) {
  while (b.g.live) b.drive()
  return b.g.result.score
}
export function cart(b, guide = true) {
  walk(b, -10, 6)
  if (guide) {
    walk(b, -20, 6)
    use(b, 'guide')
  }
  walk(b, -18, 6)
  use(b, 'carry')
  walk(b, -10, 6)
  walk(b, -10, -30)
  use(b, 'drop')
  walk(b, -10, 0)
}
export function evacuate(b) {
  cart(b)
  walk(b, -10, 14)
  walk(b, -12, 14)
  use(b, 'guide')
  walk(b, -14, 14)
  use(b, 'carry')
  walk(b, -10, 14)
  walk(b, -10, 30)
  use(b, 'drop')
  walk(b, -10, 0)
  walk(b, 10, 0)
  walk(b, 10, 4)
  walk(b, 18, 4)
  walk(b, 20, 6)
  use(b, 'guide')
  walk(b, 18, 6)
  use(b, 'carry')
  walk(b, 18, 4)
  walk(b, 10, 4)
  walk(b, 10, -30)
  use(b, 'drop')
  walk(b, 10, 0)
  walk(b, -10, 0)
}
export function campaign() {
  const b = approach(),
    g = b.g
  function advance() {
    use(b, 'bell')
    assert.equal(finish(b), 6)
    if (g.round < 3) use(b, 'bell')
  }
  defend(b)
  advance()
  walk(b, -10, 14)
  walk(b, -14, 14)
  walk(b, -14, 18)
  use(b, 'supply')
  walk(b, -14, 14)
  walk(b, -10, 14)
  walk(b, -10, 0)
  bank(b, -1, -1)
  bank(b, 1, -1)
  walk(b, -10, 0)
  advance()
  for (let n = 2; n <= 3; n++) {
    evacuate(b)
    advance()
  }
  walk(b, -10, 32)
  walk(b, 0, 38)
  use(b, 'fly')
  b.drive({ yaw: Math.PI, pitch: 0.72, range: 12 })
  wait(b, 401)
  return b
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = 'examples/p5b/'
  mkdirSync(folder, { recursive: true })
  async function save(name, b) {
    const data = b.export()
    const restored = await Passage.restore(data)
    assert.deepEqual(restored.g, b.g)
    writeFileSync(folder + name + '.json', JSON.stringify(data) + '\n')
  }
  await save('flight', campaign())
  // Four approach recordings for the onboarding regression. None patches pose.
  for (const [name, yaw] of [
    ['entry', 0],
    ['straight', -0.04],
    ['backtrack', Math.PI],
    ['swim', 0.24],
  ]) {
    const route = new Passage()
    for (let j = 0; j < 1300; j++) {
      route.drive(name === 'entry' ? { z: 1 } : { yaw, z: 1 })
      if (route.g.p.swim || action(route.g)?.type === 'bell' || (yaw === Math.PI && j > 40)) break
    }
    if (yaw === 0.24) {
      assert(route.g.p.swim)
      walk(route, 0, -20)
      walk(route, 0, -23)
      walk(route, -10, -23)
    }
    walk(route, -10, 0)
    assert(route.g.met)
    await save('route-' + name, route)
  }
  const crisis = approach()
  use(crisis, 'bell')
  wait(crisis, 1900)
  walk(crisis, -10, 6)
  crisis.drive({ yaw: -1.23, range: 5.2, pitch: 0.43 })
  assert(crisis.g.live && !crisis.g.cargo[0].lost)
  await save('second', crisis)
  walk(crisis, -18, 6)
  use(crisis, 'carry')
  walk(crisis, -10, 6)
  walk(crisis, -10, -30)
  use(crisis, 'drop')
  finish(crisis)
  assert.equal(crisis.g.harvest, 'sown')
  const rain = approach()
  rain.drive({ weather: true })
  rain.drive({ weather: true })
  await save('surge', rain)
  evacuate(rain)
  use(rain, 'bell')
  assert.equal(finish(rain), 6)
  await save('rescued', rain)
  const trip = approach()
  walk(trip, -10, 6)
  walk(trip, -18, 6)
  use(trip, 'carry')
  walk(trip, -14, 6)
  trip.drive({ yaw: 0.23, range: 4.65, pitch: 0.29 })
  await save('cart', trip)
  walk(trip, -10, 6)
  walk(trip, -10, -30)
  use(trip, 'drop')
  walk(trip, -10, 0)
  defend(trip)
  use(trip, 'bell')
  finish(trip)
  assert.equal(trip.g.harvest, 'sown')
  walk(trip, -10, -30)
  walk(trip, -12, -30)
  trip.drive({ yaw: -1.63, range: 5.4, pitch: 0.52 })
  await save('sown', trip)
  for (const protectedTown of [false, true]) {
    const b = approach()
    if (protectedTown) defend(b)
    view(b)
    if (protectedTown) await save('gates', b)
    await tideView(b)
    await save(protectedTown ? 'dry' : 'flood', b)
    console.log(protectedTown ? 'Twin gates' : 'Open shore', finish(b))
    assert.equal(b.g.result.score, protectedTown ? 6 : 2)
  }
}
