import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { approach, defend, finish, place, walk, wait, use } from '../scripts/first-classic.js'
import { Passage } from '../src/basin/trail.js'
import { pick } from '../src/basin/scene.js'
import {
  valley,
  step,
  forecast,
  begin,
  cell,
  build,
  check,
  action,
  floor,
  flood,
  routes,
  interact,
  ready,
  Z,
  houses,
  dirs,
  wall,
} from '../src/basin/classic.js'
const sample = (name) => JSON.parse(readFileSync('examples/p5/' + name + '.json'))
function predict(g) {
  const it = forecast(g)
  let n
  do {
    n = it.next()
  } while (!n.done)
  return n.value.atRisk
}
test('P5 flood vs. gates use actual controls, including rollback and opening one gate', async () => {
  const b = approach(),
    g = b.g
  const snap = structuredClone(g)
  assert.deepEqual(predict(g), [0, 1, 2])
  assert.deepEqual(snap, g)
  defend(b)
  assert.deepEqual(predict(g), [])
  use(b, 'bell')
  const restored = await Passage.restore(b.export(), b.before)
  assert.equal(restored.g.live, false)
  assert.equal(finish(b), 6)
  walk(restored, -10, 10)
  walk(restored, -8, 10)
  use(restored, 'valve')
  assert.ok(predict(restored.g).length > 0)
  use(restored, 'valve')
  assert.deepEqual(predict(restored.g), [])
  for (const name of ['flood', 'dry']) {
    const v = await Passage.restore(sample(name))
    assert.equal(finish(v), name === 'dry' ? 6 : 0)
  }
})
test('P5 fourth crest and ascent, player can land, continue and export', async () => {
  const data = sample('flight'),
    b = await Passage.restore(data)
  assert.deepEqual(
    b.g.records.map((a) => a.score),
    [6, 6, 6, 6],
  )
  assert.ok(ready(b.g))
  assert.equal(b.g.aloft, 1)
  use(b, 'down')
  wait(b, 410)
  assert.equal(b.g.aloft, 0)
  assert.equal(b.g.p.y, 8)
  await assert.rejects(Passage.restore({ ...data, score: 23 }))
})
test('P5 flood field is bounded, a partial diversion and two cuts give different outcomes', () => {
  const g = valley()
  g.cuts[0] = true
  assert.ok(predict(g).length > 0)
  g.cuts[1] = true
  assert.deepEqual(predict(g), [])
  assert.ok(begin(g))
  for (let i = 0; i < 900; i++) {
    g.clock = i / 10
    flood(g)
    if (i % 18 === 0) assert.ok(g.depth.every((x) => x >= 0 && Number.isFinite(x)))
  }
})
test('P5 turning into a workshop, spending, digging and removing make no extra materials', () => {
  const b = approach(),
    g = b.g
  walk(b, -10, 6)
  walk(b, -18, 6)
  walk(b, -18, 10)
  use(b, 'supply')
  assert.equal(g.wood, 13)
  assert.notEqual(action(g)?.type, 'supply')
  walk(b, -18, 6)
  walk(b, -10, 6)
  const i = cell(-12, 8)
  b.drive({ place: [i, 0, 0] })
  b.drive({ jump: true })
  wait(b)
  assert.equal(g.structures[i], undefined)
  for (const k of [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11]) {
    const y = floor(g, -12, 8)
    place(b, -12, 8, k, 1)
    if (k === 7) assert.ok(floor(g, -12, 8) < y)
    place(b, -12, 8, 8)
  }
  assert.equal(g.stone, 7)
  assert.equal(g.wood, 13)
  for (const a of houses) {
    const [dx, dz] = dirs[a.r]
    for (let j = 0; j < 4; j += 0.12) assert.ok(!wall(a.x + j * dx, a.z + j * dz), a.name)
  }
})
test('P5 climb to a constructed deck carrying grain, survive in place', () => {
  const b = approach(),
    g = b.g
  walk(b, -10, 6)
  place(b, -14, 6, 3)
  place(b, -16, 6, 4, 1)
  walk(b, -10, 3)
  walk(b, -18, 3)
  walk(b, -18, 6)
  use(b, 'carry')
  walk(b, -14, 6)
  assert.ok(g.p.y >= 3.97)
  use(b, 'drop')
  assert.ok(check(g, cell(-14, 6), 8))
  assert.ok(!predict(g).includes(0))
})
test('P5 independent households find high ground and share no shelter', () => {
  const g = valley()
  Object.assign(g.p, { x: -19, z: 3 })
  assert.ok(build(g, cell(-20, 4), 5))
  for (const a of g.people) {
    assert.ok(routes(g, a))
    interact(g, { type: 'guide', id: a.home })
  }
  for (let i = 0; i < 2700; i++) step(g)
  assert.equal(g.rescued.length, 1)
  assert.equal(new Set(g.people.map((a) => cell(a.x, a.z))).size, 3)
  assert.ok(g.people.every((a) => a.save))
})
test('P5 tap picking, hard material limit, creative save isolation and malicious input rejection', async () => {
  const b = new Passage(42, true, true),
    g = b.g
  const i = pick(g, 6.42, 393, 852, 196, 449)
  assert.ok(i && Z(i) > g.p.z)
  place(b, -10, -34, 5)
  assert.equal(g.wood, 9)
  assert.equal((await Passage.restore(b.export())).g.creative, true)
  const b2 = new Passage(42, false, true)
  b2.g.stone = 0
  assert.ok(!build(b2.g, cell(-10, -34), 0))
  await assert.rejects(Passage.restore({ ...b.export(), track: [[0, 0, 0, NaN, 0, 0, 0, 0, 0]] }))
})
