import test from 'node:test'
import assert from 'node:assert/strict'
import { colony, create, command, tick, plan, restore } from '../src/civil/sim.js'
import { R, sites } from '../src/civil/land.js'
import { floor, lens } from '../src/civil/pilot.js'
import { topOf } from '../src/civil/skyline.js'
import {
  frameDistrict,
  aimCity,
  compareWorks,
  readCities,
  blueprints,
  jumpCity,
  walk,
} from '../src/civil/rise.js'
import {
  stars,
  keepLegacy,
  candidates,
  canPlace,
  network,
  plots,
  platform,
  snap,
  discoveries,
  phase,
  residents,
  need,
  linkEnds,
  homeKey,
  launchNeed,
  rangeOf,
  plotPrice,
} from '../src/civil/frontier.js'
import { forecast } from '../src/civil/outlook.js'

const sec = (g, n = 1) => {
  for (let i = 0; i < n * 20; i++) tick(g, null)
}
const issue = (g, op, arg = {}) => command(g, 'city', { op, ...arg })
const at = (g, kind, q, r = 0) => issue(g, 'build', { kind, q, r })
const clone = (g) => restore(JSON.stringify(g))
function wait(g, task) {
  for (let s = 0; s <= 800; s++) {
    const message = task()
    if (!message) return
    if (s === 800) assert.fail(message)
    sec(g)
  }
}
// Play through the same choices as the touch interface. No stock, time,
// gate, weather, resident or technology overrides in these playthroughs.
function route(id, sequence, prior = null) {
  const g = colony(id)
  if (prior) keepLegacy(g.city, prior.city)
  for (const kind of sequence.split(' '))
    wait(g, () => {
      if (kind === 'open') return issue(g, 'open')
      if (['cut', 'dam', 'cut2', 'dam2'].includes(kind))
        return command(
          g,
          'build',
          plan(kind.slice(0, 3), kind.startsWith('cut') ? sites[2] : sites[0], kind.endsWith('2') ? 2 : 1),
        )
      if (discoveries[kind]) return issue(g, 'learn', { kind })
      const best = candidates(g, kind)[0]
      return at(g, kind, best?.q, best?.r)
    })
  return g
}
test('survey is stable, dry sites and adjacency are enforced; failed proposals are free', () => {
  assert.deepEqual(
    [0, 1, 2].map((i) => plots(i).length),
    [111, 129, 116],
  )
  for (const i of [0, 1, 2])
    for (const p of plots(i)) {
      const b = snap(i, { x: p.x + 2, z: p.z - 2 })
      assert.equal(b.q, p.q)
      assert.equal(b.r, p.r)
    }
  const g = colony()
  assert.match(at(g, 'lab', 0), /主控/)
  assert.match(at(g, 'hub', 4), /着陆/)
  assert.equal(at(g, 'hub', 0), '')
  const before = clone(g)
  assert.match(at(g, 'home', 0), /已有/)
  assert.match(at(g, 'home', 2), /连接/)
  assert.match(at(g, 'home', -2), /水面/)
  assert.match(at(g, 'arch', 1), /科技/)
  assert.match(command(g, 'build', plan('farm', { x: 70, z: 60 })), /城区/)
  assert.deepEqual(g, before)
  assert.match(issue(create(), 'open'), /选址/)
  assert.throws(() => colony(3))
  assert.throws(() => colony(1, 'constructor'))
})
test('the same short circuit can be prevented by an uplink, a local wall, or a single raised span', () => {
  const g = colony()
  for (const [k, q] of [
    ['hub', 0],
    ['sun', 1],
    ['mill', 2],
  ])
    assert.equal(at(g, k, q), '')
  const c = g.city
  g.level = 12
  network(g)
  assert.equal(c.flooded, 1)
  assert.equal(c.offline, 2)
  assert.equal(c.nodes[2].linked, false)
  const line = clone(g)
  line.city.skills.push('line')
  network(line)
  assert.equal(rangeOf(line.city), 88)
  assert.equal(line.city.nodes[2].parent, 0)
  assert.equal(line.city.nodes[2].on, true)
  const local = clone(g)
  assert.equal(at(local, 'levee', 0, 1), '')
  assert.equal(local.city.flooded, 0)
  assert.equal(issue(g, 'raise', { q: 1, r: 0 }), '')
  assert.equal(platform(c, c.nodes[1]), 16)
  assert.equal(c.offline, 0)
  assert.ok(issue(g, 'raise', { q: 1, r: 0 }))
  const cost = c.nodes[1].paid,
    stock = g.stock
  assert.equal(issue(g, 'remove', { q: 1, r: 0 }), '')
  assert.equal(c.nodes[1].linked, false)
  assert.equal(g.stock - stock, Math.floor(cost * 0.65))
})
test('minor floods have a grace period; displaced households return only to operating homes', () => {
  const g = route(0, 'hub home garden sun mill lab')
  const n = g.city.nodes[1]
  sec(g, 108)
  assert.equal(n.away, 0)
  wait(g, () => !n.away && 'first displacement')
  assert.ok(n.soaked >= 8 && n.away > 0)
  assert.equal(issue(g, 'toggle', n), '')
  sec(g, 93)
  assert.equal(n.wetNow, false)
  assert.ok(n.away > 0)
  issue(g, 'toggle', n)
  sec(g, 26)
  assert.equal(n.away, 0)
  assert.equal(n.people, 12)
})
test('at 23s the same home can ride out the first flood; trial, forecast and actual damage agree', () => {
  const g = route(0, 'hub home garden sun mill lab')
  sec(g, 20)
  assert.equal(g.tick, 460)
  const before = JSON.stringify(g)
  const order = { op: 'raise', q: -1, r: 0 }
  const trial = compareWorks(g, order)
  const wet = forecast(g, {})
  const dam = forecast(g, { build: plan('dam', sites[0]) })
  assert.equal(JSON.stringify(g), before)
  assert.notEqual(wet.frames[0].city.nodes[1], wet.frames.at(-1).city.nodes[1])
  const base = clone(g),
    raised = clone(g),
    engineered = clone(g)
  assert.equal(command(raised, 'city', order), '')
  assert.equal(command(engineered, 'build', plan('dam', sites[0])), '')
  for (const s of [base, raised, engineered]) sec(s, 180)
  assert.deepEqual(base.report[0], wet.report)
  assert.deepEqual(engineered.report[0], dam.report)
  const result = (r) => [r.peak, r.off, r.moved, r.aid]
  assert.deepEqual(result(base.report[0]), [10.5, 3, 10, 13])
  assert.deepEqual(result(raised.report[0]), [10.5, 2, 0, 6])
  assert.deepEqual(result(dam.report), [3.4, 0, 0, 0])
  assert.deepEqual(result(trial.before), result(base.report[0]))
  assert.deepEqual(result(trial.after), result(raised.report[0]))
})
test('planting on the shore, an ore seam and co-locating labs alter the economy', () => {
  const g = route(0, 'hub home garden sun mill lab')
  const c = g.city
  assert.equal(c.nodes[2].shore, true)
  assert.equal(c.nodes[4].ore, true)
  const initial = c.study,
    ore = c.metal
  assert.equal(issue(g, 'toggle', c.nodes[4]), '')
  assert.ok(c.study < initial && c.metal < ore)
  issue(g, 'toggle', c.nodes[4])
  g.rain = 1
  g.charge = 0
  network(g)
  assert.ok(c.nodes[2].on && c.nodes[1].on)
  assert.equal(c.nodes[5].on, false)
  assert.equal(g.stores, 26)
  assert.ok(issue(g, 'learn', { kind: 'line' }))
})
test('shield costs power, expires and is limited to one per wave; lifted foundations permit offshore sites', () => {
  const g = route(0, 'hub garden sun mill lab levee surge lift')
  const c = g.city,
    charge = g.charge
  assert.equal(issue(g, 'shield'), '')
  assert.equal(g.charge, charge - 28)
  assert.match(issue(g, 'shield'), /一次/)
  sec(g, 24)
  assert.equal(c.shield, 0)
  assert.ok(issue(g, 'shield'))
  wait(g, () => g.wave < 2 && 'next flood')
  assert.equal(issue(g, 'shield'), '')
  const p = candidates(g, 'garden').find((p) => p.wet)
  assert.ok(p)
  assert.equal(canPlace(g, 'garden', p), '')
  assert.equal(plotPrice('garden', p), 24)
})
const destinations = [
  'hub home garden sun mill lab levee high garden home wind line arch',
  'hub mill sun garden home lab dam high home garden mill line arch',
  'hub wind garden home mill lab cut high home garden wind wind line arch',
]
for (const [id, sequence] of destinations.entries())
  test('from survey to orbital gate with earned resources on chart ' + id, () => {
    const g = route(id, sequence),
      c = g.city
    assert.equal(phase(c), 2)
    assert.ok(launchNeed(g))
    assert.ok(issue(g, 'open'))
    wait(g, () => issue(g, 'open'))
    assert.equal(phase(c), 3)
    const gate = c.nodes.find((n) => n.kind === 'arch')
    frameDistrict(g, gate)
    const { eye, aim } = lens(g, 393 / 852, aimCity(g))
    for (let i = 0; i <= 80; i++) {
      const [x, y, z] = eye.map((d, j) => d + ((aim[j] - d) * i) / 100)
      assert.ok(y - R > floor(g, x, -z) + 0.2, 'the opening shot must have a clear line of sight')
    }
    assert.equal(g.wave, 3)
    assert.equal(c.progress, 120)
    assert.ok(residents(c) >= 36)
    assert.ok(issue(g, 'open'))
    assert.deepEqual(clone(g), g)
    const book = blueprints([clone(g)])
    const next = colony((id + 1) % 3, book[0])
    assert.deepEqual(next.city.skills, [book[0]])
    assert.equal(next.city.nodes.length, 0)
    assert.equal(next.stores, 26)
    assert.ok(!need(c))
    if (id !== 0) {
      const special = c.nodes.find((n) => n.kind === (id === 1 ? 'mill' : 'wind'))
      special.on = false
      assert.match(need(c), id === 1 ? /矿脉/ : /风塔/)
    }
  })
test('archived stars reward different approaches; rebuilding does not clone the economy', () => {
  const first = route(0, destinations[0] + ' open')
  assert.ok(first.city.independent && !first.city.perfect)
  const second = route(0, 'hub home garden sun mill lab dam high garden home wind line arch open', first)
  assert.ok(second.city.perfect && !second.city.independent)
  assert.equal(stars(first.city), 2)
  assert.equal(stars(second.city), 3)
  assert.equal(second.city.legacy.best, 401)
  const fresh = colony()
  keepLegacy(fresh.city, second.city)
  assert.equal(stars(fresh.city), 3)
  assert.deepEqual(blueprints([clone(fresh)]), ['high', 'line'])
  assert.deepEqual(fresh.city.skills, [])
  assert.throws(() => keepLegacy(colony(1).city, first.city))
  assert.throws(() => keepLegacy(second.city, first.city))
})
test('both optional goals are achievable independently on the two harder charts', () => {
  const red = route(1, destinations[1] + ' open')
  const frost = route(2, 'hub wind garden home mill lab dam2 cut2 high home garden wind wind line arch open')
  for (const [i, prior] of [red, frost].entries()) {
    assert.equal(prior.city.loss, 0)
    const local = route(i + 1, destinations[i + 1].replace(' dam ', ' ') + ' open', prior)
    assert.equal(stars(local.city), 3)
  }
})
test('normal ticks, save-resume and event jumps agree, including flood recovery', () => {
  const g = route(0, destinations[0]),
    a = clone(g)
  for (let j = 0; j < 70 && g.wave < 3; j++) jumpCity(g)
  assert.equal(g.wave, 3)
  while (a.tick < g.tick) tick(a, null)
  assert.deepEqual(a, g)
  const restored = readCities({ getItem: (key) => (key === homeKey + 0 ? JSON.stringify(g) : 'invalid') })
  assert.deepEqual(restored, [g])
  for (const change of [
    (s) => s.city.nodes[0].x++,
    (s) => (s.city.nodes[1].people = -1),
    (s) => (s.city.nodes[1].parent = 32),
    (s) => s.city.nodes.push(s.city.nodes[1]),
    (s) => (s.city.opened = 12345678),
    (s) => (s.city.inherit = 'wrong'),
  ]) {
    const s = clone(g)
    change(s)
    assert.throws(() => clone(s), /城区/)
  }
})
test('home storeys and skywalk collision match the city model and the pilot can cross', () => {
  const g = route(0, 'hub home garden')
  const n = g.city.nodes[1],
    low = topOf(g.city, n)
  sec(g, 18)
  assert.ok(topOf(g.city, n) > low)
  const [a, b] = linkEnds(g.city, n)
  const v = a.map((p, i) => (p + b[i]) / 2)
  assert.ok(Math.abs(floor(g, v[0], v[2]) - v[1]) < 0.01)
  assert.equal(walk(g, n), '')
  g.p.yaw = Math.PI / 2
  for (let i = 0; i < 39; i++) tick(g, { x: 0, z: 1 })
  assert.ok(g.p.y >= platform(g.city, g.city.nodes[0]))
})
