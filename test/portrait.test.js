import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { trip, wait, approach, complete, use } from '../scripts/first-night.js'
import { ensemble } from '../src/landing/hero.js'
import { identity } from '../src/landing/identity.js'
import { tailor } from '../src/landing/traveller.js'
import { Journey } from '../src/landing/journey.js'
import { TOUCHDOWN } from '../src/landing/flight.js'
import { sculpt } from '../src/landing/portrait.js'

const actors = [tailor(), tailor(1), tailor(1, identity(1))]
test('nose, orbit, cheek and mouth share the continuous front plane of each face', () => {
  for (const [role, rain] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    const face = sculpt(
      (_node, cols, rows, _kind, at) => {
        for (let j = 0; j <= rows; j++) {
          const row = Array.from({ length: cols + 1 }, (_, i) => at(i / cols, j / rows))
          for (const point of row) assert(point.every(Number.isFinite))
          assert(Math.hypot(...row[0].slice(0, 3).map((q, i) => q - row.at(-1)[i])) < 0.00002)
        }
      },
      null,
      0xeea579,
      role,
      rain,
    )
    assert(face(0, 0.087) < face(0.021, 0.087) - 0.015, 'nose')
    assert(face(0.044, 0.118) > face(0.044, 0.142) + 0.005, 'orbital depth')
    assert(face(0.057, 0.09) < face(0.057, 0.061) - 0.008, 'cheek')
    assert(face(0, 0.053) < face(0, 0.038) - 0.003, 'mouth')
  }
})
test('indexed face, hair and clothing stay within both earlier submission budgets', () => {
  const totals = []
  for (const a of actors) {
    let bytes = 0,
      triangles = 0
    const bending = new Set(),
      hair = new Set()
    for (const buffer of [a.mesh, a.shade]) {
      const { index, count, vertices } = buffer
      assert(index instanceof Uint16Array)
      assert.equal(index.byteLength % 4, 0)
      assert.equal(count % 3, 0)
      assert(index.length - count <= 1 && count <= index.length)
      assert(vertices.every(Number.isFinite))
      for (let i = 0; i < count; i++) assert(index[i] * 10 < vertices.length)
      for (let i = 9; i < vertices.length; i += 10) {
        const code = vertices[i] - 32,
          slot = Math.floor(code / 8)
        const kind = Math.floor(code) % 8,
          detail = code - Math.floor(code)
        if (kind === 0 && detail > 0) bending.add(slot)
        if (kind === 3 && detail > 0) hair.add(detail)
      }
      bytes += vertices.byteLength + index.byteLength
      triangles += count / 3
    }
    for (const { arm, elbow, hip, knee } of a.limbs) {
      assert(bending.has(arm.slot) && bending.has(hip.slot))
      assert.equal(elbow.slot, arm.slot + 1)
      assert.equal(knee.slot, hip.slot + 1)
    }
    assert.equal(bending.size, 4)
    assert(hair.size >= 6)
    totals.push({ bytes, triangles })
  }
  for (const [i, limit] of [
    [1, 38436],
    [2, 38694],
  ]) {
    assert(totals[0].triangles + totals[i].triangles <= limit)
    assert(totals[0].bytes + totals[i].bytes < 1300000)
  }
})
function pose(g) {
  const draw = ensemble({ set() {} }, g.site),
    u = new Float32Array(960)
  const matrix = (j) => new Matrix4().fromArray(u, 64 + j.slot * 16)
  return () => {
    draw(g.p, TOUCHDOWN + g.p.tick / 60, u, [], [], false)
    assert(u.every(Number.isFinite))
    return actors
      .slice(0, g.p.night.visitor ? 2 : 1)
      .flatMap((a) =>
        a.limbs.map(({ elbow }) =>
          new Vector3(0, -0.295, 0).applyMatrix4(matrix(elbow)).applyMatrix4(matrix(a.rig).invert()),
        ),
      )
  }
}
function interrupt(g, input, first, peak) {
  const hands = pose(g)
  let last = hands()
  for (let j = 0; j < 22; j++) {
    wait(g, 1, j === 0 || !input.jump ? input : {})
    if (!j && input.jump) assert(!g.p.grounded)
    assert(!g.p.night.work)
    const now = hands()
    const step = Math.max(...now.map((p, i) => p.distanceTo(last[i])))
    assert(step < (j ? peak : first), 'step ' + j + ' moved ' + step)
    if (j === 4) {
      const take = g.export()
      const copy = Journey.read(take, g.site, g.map, g.seed)
      assert.deepEqual(copy.export(), take)
      assert.deepEqual(pose(copy)(), now)
    }
    last = now
  }
  assert.equal(g.p.motion.release, null)
}
test('jumping or walking during the ear check and leaving the workbench has no one-frame arm reset', () => {
  for (const input of [{ jump: true }, { z: 1 }]) {
    const g = trip()
    wait(g, 502)
    interrupt(g, input, 0.021, 0.15)
  }
  const g = trip()
  approach(g, 'pod')
  use(g)
  approach(g, 'pod')
  wait(g, 1, { use: true })
  wait(g, 13)
  interrupt(g, { z: 1 }, 0.032, 0.125)
  assert(!g.p.night.axe)
})
test('both sides withdraw from a cancelled gift, without spending food or pinning a flower', () => {
  for (const [seed, route] of [
    [42, 'camp'],
    [1, 'pod'],
  ]) {
    for (const [stop, cmd] of [
      [40, { z: 1 }],
      [62, { z: 1 }],
      [62, { jump: true }],
    ]) {
      const g = complete(trip(seed), route)
      approach(g, 'visitor')
      wait(g, 1, { use: true })
      wait(g, stop - 1)
      interrupt(g, cmd, 0.073, 0.155)
      assert.equal(g.p.night.fruit + g.p.night.jam, 1)
      assert(!g.p.night.flower)
    }
  }
})
test('fast forwarding or reloading a greeting does not restart the resident wave', () => {
  for (const seed of [42, 1]) {
    const g = complete(trip(seed), 'camp')
    approach(g, 'visitor')
    use(g)
    const t = g.p.tick
    const hands = pose(g)
    for (let j = 0; j < 190; j++) {
      wait(g, 1)
      const now = hands()
      if (j === 44 || j === 178) {
        const again = Journey.read(g.export(), g.site, g.map, seed)
        assert.equal(again.p.motion.wave, t)
        assert.deepEqual(pose(again)(), now)
      }
    }
  }
})
