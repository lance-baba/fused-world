import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FrameClock, preferences, resolution, turn, inBetween, remember } from '../src/civil/display.js'
import { create, tick, command } from '../src/civil/sim.js'
import { lens } from '../src/civil/pilot.js'
import { at } from '../src/civil/land.js'
import { camera } from '../src/view/lens.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { direction } from '../src/civil/guide.js'

test('Display | 30, 60 and native refresh retain cadence across 60, 90, 120, 144 and 165 Hz', () => {
  const count = (hz, limit) => {
    let accepted = 0,
      old = 0,
      last = 0
    const clock = new FrameClock()
    for (let n = 1; n <= hz * 10; n++) {
      const ms = (n * 1000) / hz + 0.18 * Math.sin(n)
      if (clock.due(ms, limit)) accepted++
      if (ms - last >= 1000 / 31) {
        last = ms
        old++
      }
    }
    if (hz === 60) assert.equal(old, 300)
    return accepted
  }
  for (const hz of [60, 90, 120, 144, 165])
    for (const limit of [0, 30, 60])
      assert.ok(Math.abs(count(hz, limit) - 10 * (limit || hz)) <= 1, hz + '/' + limit)
})
test('Display | profiles, bad storage, fixed quality and load recovery', () => {
  assert.deepEqual(
    preferences({ limit: 75, quality: 'bad', reverse: 'yes', sensitivity: 1 }),
    preferences(null),
  )
  assert.equal(preferences(null, true).limit, 30)
  assert.equal(preferences({}).limit, 60)
  assert.deepEqual(resolution(2560, 1440, 2, 'high', 0.6, false), [2160, 1215])
  assert.deepEqual(resolution(2560, 1440, 2, 'low', 1, false), [768, 432])
  const clock = new FrameClock(),
    profile = preferences({})
  let now = 0
  const present = (hz, seconds) => {
    for (let i = 0; i < hz * seconds; i++) clock.present((now += 1000 / hz), profile)
  }
  present(60, 4)
  assert.ok(Math.abs(clock.fps - 60) < 0.1)
  assert.equal(clock.scale, 1)
  clock.pause()
  now += 90000
  present(60, 2)
  assert.equal(clock.scale, 1)
  present(23, 10)
  assert.equal(clock.scale, 0.58)
  present(60, 5)
  assert.ok(clock.scale > 0.58)
  clock.reset()
  profile.quality = 'normal'
  present(20, 9)
  assert.equal(clock.scale, 1)
})
test('Camera | portrait, widescreen and ultrawide keep feet visible and the body centered', () => {
  const g = create(),
    p = g.p
  for (const aspect of [393 / 852, 1, 16 / 10, 16 / 9, 21 / 9]) {
    const b = Math.max(0.375, Math.min(0.82, 0.515 / Math.sqrt(aspect))),
      a = b * aspect
    function point(y = 1, shoulder = false) {
      const { aim, eye } = lens(g, aspect, undefined, shoulder)
      const m = camera(new Matrix4().makePerspective(-a, a, b, -b, 1, 9400), eye, aim)
      const v = new Vector3(...at(p.x, p.y + y, p.z)).applyMatrix4(m)
      return [(1 + v.x) / 2, (1 - v.y) / 2]
    }
    for (const yaw of [0.406, 0, 0.86, 1.8, -2.4, Math.PI]) {
      p.yaw = yaw
      const [x, y] = point()
      assert.ok(Math.abs(x - 0.5) < 0.001)
      assert.ok(y > 0.48 && y < 0.78, 'body ' + [aspect, yaw, x, y])
      assert.ok(point(0)[1] < 0.97, 'feet ' + [aspect, yaw, point(0)])
    }
    p.yaw = 0.406
    assert.ok(point(1, true)[0] < 0.4)
  }
})
test('Controls | rightward mouse looks right. Touch drag, reverse, sensitivity and desktop first goal', () => {
  const prefs = preferences(null)
  assert.ok(turn(90, true, prefs) > 0)
  assert.ok(turn(90, false, prefs) < 0)
  assert.equal(turn(90, true, { ...prefs, reverse: true, sensitivity: 50 }), -turn(90, true, prefs) / 2)
  const g = create()
  const goal = () => direction(g, 'start', { desktop: true })
  assert.match(goal().text, /Tab/)
  assert.equal(goal().target, 'fly')
  assert.equal(command(g, 'fly'), '')
  assert.match(goal().text, /扫描/)
  assert.equal(command(g, 'scan'), '')
  assert.match(goal().text, /计时/)
  assert.equal(g.clock, 0)
})
test('Motion | intermediate poses smooth movement but never alter game ticks, look input or teleports', () => {
  const g = create(),
    prev = remember(g)
  tick(g, { z: 1 })
  g.p.yaw += 0.7
  const state = JSON.stringify(g)
  for (const f of [0, 0.3, 0.6, 0.9]) {
    const frame = inBetween(g, prev, f)
    assert.equal(frame.tick, prev.tick + f)
    assert.equal(frame.p.yaw, g.p.yaw)
    assert.equal(frame.p.x, prev.pose.x + (g.p.x - prev.pose.x) * f)
    assert.equal(frame.p.step, prev.pose.step + (g.p.step - prev.pose.step) * f)
  }
  assert.equal(JSON.stringify(g), state)
  command(g, 'fly')
  assert.equal(inBetween(g, prev, 0.5), g)
  const drone = remember(g)
  tick(g, { z: 1 })
  assert.notEqual(inBetween(g, drone, 0.5).d.z, g.d.z)
  g.d.x += 500
  assert.equal(inBetween(g, drone, 0.5), g)
})
