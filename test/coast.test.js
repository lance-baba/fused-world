import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { trip, complete, approach, wait } from '../scripts/first-night.js'
import { ensemble, footfall } from '../src/landing/hero.js'
import { tailor } from '../src/landing/traveller.js'
import { bounds, cap, inView } from '../src/landing/horizon.js'
import { flight, TOUCHDOWN } from '../src/landing/flight.js'
import { terrainBuilder } from '../src/land/art.js'
import { cross } from '../src/view/mesh.js'
import { bearing } from '../src/landing/night.js'
import { distance } from '../src/landing/surface.js'

test('planted target counters forward travel and the swinging heel clears the trail', () => {
  for (const run of [0, 1]) {
    const phasePerMetre = run ? 1.85 : 2.52
    const a = footfall(0.29, run),
      b = footfall(0.29 + phasePerMetre * 0.21, run)
    assert(Math.abs(a.forward - b.forward - 0.21) < 1e-8)
    assert.equal(a.lift, 0)
    const swing = footfall(3.87, run)
    assert(swing.lift > (run ? 0.3 : 0.13))
    const edge = footfall(2 * Math.PI - 1e-6, run)
    for (const k of ['lift', 'forward', 'roll']) assert(Math.abs(edge[k] - footfall(0, run)[k]) < 0.00001)
  }
})
test('both coasts pass food and flower from opposite palms, without changing the recorded outcome', () => {
  const u = new Float32Array(960)
  const roles = [tailor(), tailor(1)]
  function wrist(role, i) {
    const offset = 64 + 16 * roles[role].limbs[i].elbow.slot
    return new Vector3(0, -0.295, 0).applyMatrix4(new Matrix4().fromArray(u, offset))
  }
  for (const route of ['pod', 'camp']) {
    const g = complete(trip(), route),
      draw = ensemble({ set() {} }, g.site)
    approach(g, 'visitor')
    wait(g, 1, { use: true })
    let prev
    while (g.p.night.work) {
      const before = g.export(),
        frame = g.p.night.work.elapsed
      const props = draw(g.p, frame / 60, u, [], [], false)
      assert(props.v.every(Number.isFinite))
      assert.deepEqual(g.export(), before)
      assert(u.every(Number.isFinite))
      // Compare both knee centres in the moving skirt's coordinate
      // system with its tapered cross section, leaving room for the knee.
      const transform = (joint) => new Matrix4().fromArray(u, 64 + joint.slot * 16)
      const hem = transform(roles[1].hem).invert()
      for (const leg of roles[1].limbs) {
        const knee = new Vector3().setFromMatrixPosition(transform(leg.knee)).applyMatrix4(hem)
        const radius = 0.348 - 0.143 * ((knee.y + 0.454) / 0.552)
        const room = 0.82 * Math.sqrt(radius ** 2 - knee.x ** 2) + 0.01
        assert(Math.abs(knee.z) + 0.079 < room, 'knee through garment ' + frame)
      }
      const hands = [wrist(0, 1), wrist(1, 0), wrist(1, 1), wrist(0, 0)]
      if (prev) for (let i = 0; i < 4; i++) assert(hands[i].distanceTo(prev[i]) < 0.135, 'hand jump ' + frame)
      if (frame === 40 || frame === 66) {
        const [i, gap] = frame === 40 ? [0, 0.102] : [2, 0.072]
        assert(Math.abs(hands[i].distanceTo(hands[i + 1]) - gap) < 0.01)
      }
      prev = hands
      wait(g, 1)
    }
    assert.equal(g.p.night.flower, route === 'pod' ? 'gold' : 'blue')
  }
})
test('cap retains whole boundary triangles and the lens accepts wind displacement', () => {
  const source = new Float32Array(90)
  for (let i = 0; i < 90; i += 10) source[i + 2] = -90
  source[12] = 15
  source[72] = 30
  const v = cap(source, [0, 0, 1]).v
  assert.deepEqual(Array.from(v), [...source.slice(0, 30), ...source.slice(60)])
  const box = bounds(Float32Array.from([1.15, 0, 0, 0, 0, 0, 0, 0, 0, 0]))
  assert(inView(new Matrix4().elements, box))
  assert(!inView(new Matrix4().makeTranslation(2, 0, 0).elements, box))
})
test('portrait and wide conversation keep both faces framed, release on manual turn, and reuse static batches', () => {
  const previous = globalThis.document
  globalThis.document = { querySelector: () => ({ style: {} }) }
  try {
    const g = complete(trip(), 'camp'),
      land = terrainBuilder()(g.map)
    approach(g, 'visitor')
    const { p, site } = g
    const yaw = bearing(p, p.night.visitor.n)
    for (const [w, h] of [
      [393, 852],
      [1056, 604],
    ]) {
      const updates = [],
        metrics = {}
      let vp
      const dev = {
        set(k) {
          updates.push(k)
        },
        drop() {},
        draw(u) {
          vp = new Matrix4().fromArray(u)
          return {}
        },
      }
      const draw = flight(
        dev,
        site,
        g.map,
        land,
        { n: site.n, east: cross(site.f, site.n), zoom: 1 },
        metrics,
      )
      const frame = (i, yaw) => draw(p, { ...g.input, range: 4.65, yaw }, TOUCHDOWN, 10 + i / 30, w, h)
      for (let i = 0; i < 40; i++) frame(i, yaw)
      const pairEye = metrics.eye
      assert(metrics.range > 2.2 && metrics.range < 3.55)
      for (const [n, r] of [
        [p.n, p.r + 1.66],
        [p.night.visitor.n, site.sample(p.night.visitor.n).ground + 1.55],
      ]) {
        const face = new Vector3(...n).multiplyScalar(r).applyMatrix4(vp)
        assert(Math.abs(face.x) < 0.86 && Math.abs(face.y) < 0.85)
      }
      updates.length = 0
      for (let i = 40; i < 51; i++) frame(i, yaw)
      assert(distance(pairEye, metrics.eye) < 0.001)
      assert(updates.every((k) => k === 'life' || k === 'hero'))
      for (let i = 51; i < 112; i++) frame(i, yaw + 0.43)
      // Obstructions may shorten the boom. Its bearing must still follow the drag.
      assert(Math.cos(bearing(p, metrics.eye) - yaw - 0.43) < -0.9999)
      assert(metrics.range > 1.8)
    }
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})
