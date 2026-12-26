import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { trip, wait, approach, complete, use } from '../scripts/first-night.js'
import { ensemble, gear } from '../src/landing/hero.js'
import { tailor } from '../src/landing/traveller.js'
import { Journey, closest } from '../src/landing/journey.js'
import { identity } from '../src/landing/identity.js'
import { ruins } from '../src/landing/landmarks.js'
import { blooms } from '../src/landing/woodland.js'
import { rng, Mesh } from '../src/view/mesh.js'
import { TOUCHDOWN } from '../src/landing/flight.js'

function fixture(g) {
  const u = new Float32Array(960)
  const draw = ensemble({ set() {} }, g.site)
  const matrix = (joint) => new Matrix4().fromArray(u, 64 + 16 * joint.slot)
  return {
    matrix,
    visible: (joint) => matrix(joint).determinant() > 0.01,
    frame() {
      const layers = []
      const props = draw(g.p, TOUCHDOWN + g.p.tick / 60, u, layers, [], false)
      assert(u.every(Number.isFinite) && props.v.every(Number.isFinite))
      return layers
    },
  }
}
const hero = tailor()
test('reaching the dressing and receiver uses the hand without covering the face or acquiring gear', () => {
  const g = trip()
  const { matrix, frame, visible } = fixture(g)
  let last,
    min = 1,
    max = 0
  for (let i = 0; i < 630; i++) {
    frame()
    const left = matrix(hero.limbs[0].elbow)
    const palm = new Vector3(0, -0.295, 0).applyMatrix4(left)
    if (last) assert(palm.distanceTo(last) < 0.06, 'hand jump ' + i)
    last = palm
    const local = matrix(hero.head).invert()
    const eyelid = new Vector3().setFromMatrixScale(matrix(hero.eyes[0])).y
    min = Math.min(min, eyelid)
    max = Math.max(max, eyelid)
    if (i === 81) {
      const contact = palm.clone().applyMatrix4(matrix(hero.limbs[1].elbow).invert())
      assert(contact.distanceTo(new Vector3(-0.036, -0.124, -0.052)) < 0.005)
    }
    if (i > 480 && i < 540) {
      const elbow = new Vector3().setFromMatrixPosition(left).applyMatrix4(local)
      assert(elbow.x < -0.21, 'elbow crossed cheek')
      assert(
        palm
          .clone()
          .applyMatrix4(local)
          .distanceTo(new Vector3(-0.157, 0.092, -0.038)) < 0.008,
      )
    }
    assert(!visible(hero.cargo))
    wait(g, 1)
  }
  assert(min < 0.1 && max > 0.95)
  assert.equal(g.p.travel, 0)
  assert.deepEqual(g.p.events, [])
})
test('salvage must commit before the sling bag appears and crafting never unequips it', () => {
  const g = trip()
  const { frame, visible } = fixture(g)
  approach(g, 'pod')
  wait(g, 1, { use: true })
  wait(g, 20)
  assert.equal(g.p.night.work.type, 'salvage')
  frame()
  assert(!visible(hero.cargo))
  wait(g, 1, { x: 1 })
  assert(!g.p.night.work)
  frame()
  assert(!visible(hero.cargo))
  for (let j = 0; j < 2; j++) {
    approach(g, 'pod')
    use(g)
    frame()
    assert(visible(hero.cargo))
    assert(!visible(hero.shelter) && !visible(hero.repair))
  }
  assert(g.p.night.axe)
})
test('load both morning outfits and close camera from inputs only, on both planet families', () => {
  for (const seed of [42, 1])
    for (const route of ['pod', 'camp']) {
      const g = complete(trip(seed), route)
      approach(g, 'visitor')
      wait(g, 40, { yaw: g.input.yaw, range: closest })
      const data = g.export()
      const saved = Journey.read(data, g.site, g.map, seed)
      assert.deepEqual(saved.export(), data)
      assert.equal(saved.input.range, closest)
      assert.deepEqual(gear(saved.p.night), { bag: true, roll: route === 'camp', lid: route === 'pod' })
      const { frame, visible } = fixture(saved)
      assert(frame().includes('gardener'))
      assert(visible(hero.cargo))
      assert.equal(visible(hero.shelter), route === 'camp')
      assert.equal(visible(hero.repair), route === 'pod')
      assert.deepEqual(saved.export(), data)
    }
})
test('home planet changes silhouettes of the resident, tower and flowers without changing the survivor', () => {
  const { site } = trip(42)
  const other = identity(1)
  const first = identity(42)
  assert.equal(site.identity, first)
  assert.equal(trip(1).site.identity, other)
  const flower = (id) => {
    const m = new Mesh().local([0, 100, 0])
    blooms(m, rng(7), 0.31, 0xff9955, id.petal)
    return m.v.filter((_, i) => i % 10 < 3)
  }
  assert.notDeepEqual(flower(first), flower(other))
  assert.notEqual(ruins(site).v.length, ruins({ ...site, identity: other }).v.length)
  assert.notEqual(tailor(1, first).mesh.v.length, tailor(1, other).mesh.v.length)
  assert.deepEqual(hero.mesh.v, tailor(0, other).mesh.v)
  for (const theme of [first, other]) {
    const resident = tailor(1, theme)
    for (const actor of [hero, resident]) {
      assert(actor.joints.length <= 28)
      for (const v of [actor.mesh.v, actor.shade.v]) {
        assert(v.every(Number.isFinite) && v.length % 30 === 0)
        for (let i = 9; i < v.length; i += 10) assert(actor.joints[Math.floor((v[i] - 32) / 8) % 28])
      }
    }
    // No more vertices submitted than the previous pair, including depth.
    assert([hero, resident].reduce((n, a) => n + (a.mesh.v.length + a.shade.v.length) / 30, 0) <= 41610)
  }
})
test('carried petals retain colour, size and normals on both routes after turns', () => {
  for (const [seed, route] of [
    [42, 'pod'],
    [1, 'camp'],
  ]) {
    const g = complete(trip(seed), route)
    approach(g, 'visitor')
    use(g)
    const draw = ensemble({ set() {} }, g.site)
    const u = new Float32Array(960)
    // The stem has two four-sided rings. The following eight five-sided
    // petals use four triangles per side. Ignore the axe and flower centre.
    let start
    for (const yaw of [0.2, 2.9, -1.1]) {
      wait(g, 12, { yaw, z: 1 })
      const props = draw(g.p, g.p.tick / 60, u, [], [], false).v
      const petals = props.slice(8 * 30, (8 + 8 * 5 * 4) * 30)
      const sample = []
      for (let i = 0; i < petals.length; i += 10) {
        const normal = new Vector3().fromArray(petals, i + 3)
        assert(Math.abs(normal.length() - 1) < 0.00001)
        assert.equal(Math.round(255 * petals[i + 6]), route === 'pod' ? 0xff : 0x6e)
        const p = new Vector3().fromArray(petals, i)
        sample.push(p.distanceTo(new Vector3().fromArray(petals, 0)))
      }
      assert(sample.length === 480)
      if (start) assert(sample.every((x, i) => Math.abs(x - start[i]) < 1e-5))
      start = sample
    }
  }
})
