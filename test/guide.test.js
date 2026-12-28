import assert from 'node:assert/strict'
import test from 'node:test'
import { create, voyage, colony, command, plan, restore, tick, water } from '../src/civil/sim.js'
import { floor, groves, lens, move } from '../src/civil/pilot.js'
import { chapter, direction, lessons } from '../src/civil/guide.js'
import { buildings, river, sites, land } from '../src/civil/land.js'
import { understory } from '../src/civil/canopy.js'
import { plot } from '../src/civil/district.js'
import { walk } from '../src/civil/rise.js'
import { capital, rehearsal } from '../scripts/metro-route.js'
import { platform } from '../src/civil/frontier.js'
import { Mesh } from '../src/view/mesh.js'
import { escarpment, remains } from '../src/civil/vista.js'
import { topOf } from '../src/civil/height.js'

const run = (g, n, v = {}) => {
  for (let i = 0; i < n; i++) tick(g, v)
}
function spawn(g, x, z) {
  Object.assign(g.p, { x, z, y: floor(g, x, z), yaw: 0, vx: 0, vz: 0, vy: 0, grounded: true, swim: false })
  return g.p
}
test('Guide | all lessons give directions without issuing orders or altering saves', () => {
  for (const g of [create(), voyage(), colony(), capital()]) {
    const before = JSON.stringify(g)
    for (const [k, entry] of Object.entries(lessons(chapter(g)))) {
      assert.ok(entry[0] && entry[1])
      assert.ok(direction(g, k).text, k)
    }
    assert.equal(JSON.stringify(g), before)
  }
  assert.equal(
    direction(colony(), 'drill', { drill: { wave: 1 }, desk: {}, tool: 'trains' }).target,
    'shipmentTrial',
  )
})
test('Guide | invalid siting, shipment and incomplete construction cannot pass as success', () => {
  const g = create(),
    step = (ctx) => direction(g, 'start', ctx)
  assert.equal(step().target, 'stick')
  command(g, 'fly')
  assert.equal(step().target, 'scan')
  command(g, 'scan')
  assert.match(step().target, /mine1/)
  command(g, 'mine', 1)
  assert.equal(step({ tool: 'list' }).target, 'dam,cut')
  assert.notEqual(step({ tool: 'dam', bad: true }).target, 'ok')
  assert.equal(command(g, 'build', plan('dam', sites[0], 1)), '')
  assert.ok(!step().done)
  for (let t = 0; g.job && t < 4000; t++) tick(g, null)
  assert.ok(step().done)
  const c = colony()
  assert.equal(direction(c, 'start', { tool: 'design', desk: { invalid: '占用' } }).target, 'cyclePlot')
  assert.equal(direction(c, 'start', { tool: 'design', desk: { kind: 'hub' } }).target, 'construct')
  assert.equal(
    direction(c, 'train', { drill: { wave: 1 }, tool: 'trains', desk: { trial: {} } }).target,
    'depart',
  )
})
test('Movement | walk, sprint, turn, single jump, land, exhaust, recover and re-engage', () => {
  const g = create(),
    p = g.p
  // An even surface avoids confusing the edge of a hill with the jump apex.
  spawn(g, 0, -90)
  const dry = () => -30
  const step = (v) => move(g, { x: 0, z: 0, ...v }, dry)
  step({ jump: true })
  assert.ok(p.vy > 6)
  const vy = p.vy
  step({ jump: true })
  assert.ok(p.vy < vy)
  for (let i = 0; i < 16; i++) step({})
  assert.ok(p.grounded && p.impact > 0)
  for (let i = 0; i < 8; i++) step({ x: 1 })
  assert.ok(p.vx > 4 && p.angle > 1)
  for (let i = 0; i < 6; i++) step({ x: 1, run: true })
  assert.ok(p.vx > 9)
  g.boost = 0.25
  for (let i = 0; i < 75; i++) step({ fly: true })
  assert.ok(g.boost > 25 && p.grounded)
  step({})
  step({ fly: true })
  assert.ok(p.vy > 0)
})
test('Movement | deep river, stroke, wading, exit, shallow bank and steep slope', () => {
  const g = create(),
    p = spawn(g, river(0) + 14, 0)
  run(g, 20, { x: 1 })
  assert.ok(p.swim && !p.grounded && p.immersion === 1 && p.step > 0)
  assert.equal(p.y, -0.8)
  const restored = restore(JSON.stringify(g))
  run(g, 80, { x: 1 })
  run(restored, 80, { x: 1 })
  assert.equal(restored.p.y, p.y)
  assert.ok(p.grounded && !p.swim && !p.immersion)
  for (let i = 0; i < 40; i++) {
    move(g, { x: 0, z: 0 }, () => floor(g, p.x, p.z) + 1)
    assert.equal(p.y, floor(g, p.x, p.z))
    assert.ok(p.grounded)
  }
  spawn(g, 384, -180)
  const start = p.y
  run(g, 50, { z: 1 })
  assert.ok(p.climb > 0.8 && p.y > start + 3 && p.grounded)
  run(g, 18)
  assert.equal(p.climb, 0)
})
test('Collision | trunks, cell boundaries, jet sweep, slide and cleared plots', () => {
  const grove = understory({}),
    m = {}
  grove.attach(m, 'test')
  const g = create(),
    p = spawn(g, -65.15, -120)
  groves.set(g, grove)
  m.root({ x: -64, y: p.y, z: p.z, h: 11 })
  assert.ok(grove.solid(-64.1, p.y, -120))
  assert.ok(!grove.solid(-64, p.y + 20, -120))
  p.vx = 29
  tick(g, { x: 1, fly: true })
  assert.ok(p.x < -64.45)
  const z = p.z
  run(g, 8, { x: 1, z: 1 })
  assert.ok(p.z > z + 0.5)
  grove.clear(() => true)
  assert.ok(!grove.solid(-64, p.y, -120))
})
test('Collision | old town roofs, close camera, greenhouses, panels and pump pipes', () => {
  const g = create(),
    b = buildings[0],
    p = spawn(g, b.x, b.z - b.d - 2)
  for (const house of buildings) assert.ok(floor(g, house.x, house.z) >= plot(house).base + house.h)
  assert.ok(floor(g, b.x, b.z) > land(b.x, b.z) + b.h)
  run(g, 30, { z: 1, run: true })
  assert.ok(p.z < b.z - b.d)
  p.yaw = Math.PI
  const near = lens(g)
  assert.ok(Math.hypot(...near.eye.map((e, i) => e - near.aim[i])) < 3)
  for (const [type, u, h] of [
    ['farm', 0, 8],
    ['pump', 4.5, 8],
    ['solar', 0, 3],
  ]) {
    g.works = [{ type, x: -66, z: -120 }]
    assert.ok(floor(g, -66 + u, -120) >= land(-66, -120) + h)
  }
})
test('Collision | developed district roofs track upgrades and the star gate has a passage', () => {
  // Use one tide stage for every landing. Advancing the economic clock
  // between probes would submerge several districts halfway through.
  const drill = rehearsal()
  assert.equal(drill.city.nodes.length, 240)
  for (const n of drill.city.nodes) {
    if (n.kind !== 'arch') assert.ok(floor(drill, n.x, n.z) >= platform(drill.city, n) + topOf(drill.city, n))
    assert.equal(walk(drill, n), '')
    for (let i = 0; i < 15; i++) move(drill, { x: 0, z: 0 }, water)
    assert.ok(drill.p.grounded && lens(drill).eye.every(Number.isFinite))
  }
  const g = capital(2),
    c = g.city
  const n = c.nodes.find((n) => n.kind === 'orbital')
  assert.equal(floor(g, n.x, n.z), platform(c, n) + topOf(c, n))
  const a = c.nodes.find((n) => n.kind === 'arch')
  assert.ok(floor(g, a.x, a.z) < platform(c, a) + 1)
  assert.ok(floor(g, a.x + 5 * Math.cos(0.31), a.z - 5 * Math.sin(0.31)) > platform(c, a) + 10)
})

test('Collision | basalt and hull surfaces use the visible mesh, without closing overhead openings', () => {
  const g = create(),
    index = understory({}),
    m = new Mesh(),
    wreck = new Mesh()
  escarpment(m)
  remains(wreck)
  index.collect(m.v)
  index.collect(wreck.v, true)
  groves.set(g, index)
  const top = floor(g, 60, 160)
  assert.ok(top > land(60, 160) + 5)
  spawn(g, 60, 160)
  g.p.y += 4
  run(g, 25)
  assert.equal(g.p.y, top)
  assert.ok(g.p.grounded)
  let span = false
  for (let x = 360; x < 440; x++) {
    const y = land(x, 375)
    const roof = index.surface(x, 375, y, Infinity)
    if (roof > y + 5 && index.surface(x, 375, y, y + 1.8) === y) {
      span = true
      break
    }
  }
  assert.ok(span)
  g.mine = { x: -186, z: 125 }
  assert.equal(floor(g, -186, 125), land(-186, 125) + 10.5)
})
test('Guide | actual zoom, site gates, research, city utilities and evacuation prerequisites', () => {
  const g = create()
  assert.match(direction(g, 'camera', {}, { turned: true }).text, /滚轮/)
  assert.ok(direction(g, 'camera', {}, { turned: true, zoomed: true }).done)
  const city = capital()
  assert.equal(
    direction(city, 'shifts', { tool: 'policy', desk: { mode: city.city.industry.policy } }).target,
    'mode-0,mode-1,mode-2',
  )
  assert.equal(direction(city, 'station', { tool: 'trains' }).target, 'services')
  assert.equal(direction(city, 'blocks', { tool: 'district' }).target, 'street')
  assert.ok(direction(city, 'gate').done)
  assert.ok(direction(city, 'monument', { tool: 'projects' }).done)
  assert.equal(direction(city, 'water', { tool: 'waterworks' }).target, 'model')
})

test('Movement | forgive a late ledge tap and an early landing tap, never a double jump or delayed jet', () => {
  function edge() {
    const g = create(),
      b = buildings[0]
    spawn(g, b.x + b.w + 0.2, b.z)
    tick(g, { x: 1, run: true })
    assert.ok(!g.p.grounded && g.p.vy < 0)
    return g
  }
  const late = edge()
  run(late, 2)
  tick(late, { jump: true })
  assert.ok(late.p.vy > 6)
  const speed = late.p.vy
  tick(late, { jump: true })
  assert.ok(late.p.vy < speed)
  const missed = edge()
  run(missed, 3)
  tick(missed, { jump: true })
  assert.ok(missed.p.vy < 0)
  run(missed, 26)
  assert.equal(missed.p.grounded, true)
  const jet = edge()
  tick(jet, { fly: true })
  assert.ok(!jet.p.grace)
  const drop = () => {
    const g = create()
    const p = spawn(g, -66, -90)
    p.grounded = false
    p.y += 0.2
    p.vy = -5
    tick(g, { jump: true })
    assert.ok(p.grounded)
    return g
  }
  const early = drop()
  tick(early)
  assert.ok(early.p.vy > 6 && !early.p.grounded)
  const cancelled = drop()
  command(cancelled, 'fly')
  command(cancelled, 'fly')
  tick(cancelled)
  assert.ok(cancelled.p.grounded)
})
