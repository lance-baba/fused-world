import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trip, complete, approach, use, wait } from '../scripts/first-night.js'
import { Journey } from '../src/landing/journey.js'
import { nearbyAction } from '../src/landing/night.js'
import { ensemble } from '../src/landing/hero.js'
import { distance } from '../src/landing/surface.js'
import { grain } from '../src/view/grain.js'
import { dot } from '../src/view/mesh.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'

test('both arrivals allow one unforced gift on 100 coasts, without spending the retained battery', () => {
  for (let i = 1; i <= 100; i++)
    for (const route of ['pod', 'camp']) {
      const g = trip(i),
        s = g.p.night
      assert(!s.visitor)
      complete(g, route)
      assert(s.visitor && g.site.sample(s.visitor.n).ground > 100.3)
      assert(distance(g.p.n, s.visitor.n) * 100 >= 1.48)
      wait(g, 100)
      assert(!s.flower)
      approach(g, 'visitor')
      assert.equal(nearbyAction(g.p, g.map).type, route === 'camp' ? 'preserve' : 'share')
      use(g)
      assert.equal(s.flower, route === 'camp' ? 'blue' : 'gold')
      assert.equal(s.fruit + s.jam, 0)
      assert.equal(s.cell, +(route === 'camp'))
      assert.equal(nearbyAction(g.p, g.map), null)
      wait(g, 181)
      assert.notEqual(nearbyAction(g.p, g.map)?.target.key, 'visitor')
      if (i === 42 && route === 'camp') assert.equal(nearbyAction(g.p, g.map)?.type, 'water')
    }
})
test('leave during exchange, reload a partial gift, finish and verify the record', () => {
  for (const route of ['pod', 'camp']) {
    const g = complete(trip(), route),
      s = g.p.night
    const replay = (d) => Journey.read(d, g.site, g.map, g.seed)
    approach(g, 'visitor')
    wait(g, 1, { use: true })
    wait(g, 61)
    const again = replay(g.export())
    assert.deepEqual(s, again.p.night)
    wait(g, 1, { jump: true })
    assert.equal(s.jam + s.fruit, 1)
    assert(!s.work && !s.flower)
    wait(again, 45)
    const result = again.export()
    assert.deepEqual(replay(result).p, again.p)
    assert(again.p.night.flower)
    assert.throws(() => replay({ ...result, meetingAt: result.end + 1 }))
    result.events.at(-1).type = 'share-for-free'
    assert.throws(() => replay(result))
  }
})
test('old dawn films remain unchanged until the instant of live continuation', () => {
  for (const route of ['pod', 'camp']) {
    const g = trip(),
      data = JSON.parse(readFileSync('examples/p42/' + route + '.json'))
    const replay = (d) => Journey.read(d, g.site, g.map, g.seed)
    const old = replay(data)
    assert.deepEqual(old.export(), data)
    assert(!old.p.night.visitor)
    old.upgrade()
    assert.equal(old.export().meetingAt, data.end)
    assert(old.p.night.visitor)
    assert.deepEqual(replay(old.export()).p, old.p)
    wait(old, 23)
    assert.deepEqual(replay(old.export()).p, old.p)
  }
})
test('body scale is measured on a curved floor and both palettes stay resident', () => {
  const g = trip()
  const u = new Float32Array(960),
    draws = []
  const batch = {}
  const draw = ensemble(
    {
      set(key, mesh) {
        assert(!batch[key])
        batch[key] = mesh.v
        assert(mesh.v.every(Number.isFinite))
        assert.equal(mesh.v.length % 30, 0)
      },
    },
    g.site,
  )
  const matrix = new Matrix4(),
    v = new Vector3()
  draw(g.p, 6, u, draws, [], false)
  const hero = batch.wanderer
  let crown = 0,
    head = 0,
    foot = 0
  for (let i = 0; i < hero.length; i += 10) {
    const slot = Math.floor((hero[i + 9] - 32) / 8)
    assert(slot >= 0 && slot < 28)
    const h =
      dot(
        v
          .fromArray(hero, i)
          .applyMatrix4(matrix.fromArray(u, 64 + slot * 16))
          .toArray(),
        g.p.n,
      ) - g.p.r
    if (slot === 2) head = Math.max(head, h)
    crown = Math.max(crown, h)
    foot = Math.min(foot, h)
  }
  assert(foot > -0.08 && foot < 0.04 && head > 1.72 && head < 1.94 && crown < 2.03)
  for (const action of [{ z: 1 }, { jump: true }, { x: -0.5 }]) {
    wait(g, 3, action)
    assert(draw(g.p, 7, u, [], [], false).v.every(Number.isFinite))
    assert(u.every(Number.isFinite))
  }
  const levels = grain()
  assert.equal(levels.length, 9)
  assert(levels.every((m, i) => m.length === 4 * (256 >> i) ** 2))
  assert.equal(levels[0][3], 0)
})
