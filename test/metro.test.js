import test from 'node:test'
import assert from 'node:assert/strict'
import { capital, metropolis, execute, opening, seconds, rehearsal } from '../scripts/metro-route.js'
import { colony, command, restore } from '../src/civil/sim.js'
import {
  candidates,
  survey,
  maxBlocks,
  canPlace,
  atBlock,
  neighbourhood,
  network,
  zones,
  keepLegacy,
  sill,
  plotPrice,
  floodReport,
} from '../src/civil/frontier.js'
import { previewShift } from '../src/civil/metro-ui.js'
import { compareWorks, jumpCity } from '../src/civil/rise.js'
import {
  landmark,
  quarryCap,
  rationCap,
  staffing,
  industryTick,
  bottleneck,
  projectReady,
  serviceArea,
  utilities,
  workshop,
} from '../src/civil/industry.js'
import { cityStream } from '../src/civil/district-stream.js'
import { R } from '../src/civil/land.js'

const save = (g) => restore(JSON.stringify(g))
const issue = (g, op, params = {}) => command(g, 'city', { op, ...params })
const xy = (n) => ({ q: n.q, r: n.r })
const target = (g, kind) => g.city.nodes.find((n) => n.kind === kind)
const origin = () => execute(opening(), 'town park coast lift arch open town')
const port = () => execute(capital(), 'surge coast park town')
const intact = (g, fn, description) => {
  const initial = JSON.stringify(g)
  const result = fn()
  assert.match(result, description)
  assert.equal(JSON.stringify(g), initial)
}

test('P8 · all three surveys support 240 reachable districts, including the final patch', () => {
  for (const id of [0, 1, 2]) {
    const g = colony(id),
      c = g.city
    assert.equal(survey(id).length, [312, 312, 308][id])
    assert.equal(maxBlocks, 240)
    c.skills.push('line', 'lift')
    // Capacity fixture. The capital and weather tests below grow without grants.
    for (let i = 0; i < maxBlocks - 1; i++) {
      const kind = i ? 'wind' : 'hub',
        p = candidates(g, kind)[0]
      g.stock = 220
      assert.equal(issue(g, 'build', { kind, ...xy(p) }), '')
      assert.ok(atBlock(c, p).linked)
    }
    const a = zones(g, 'infill')[0]
    assert.equal(neighbourhood(g, 'infill', a).sites.length, 1)
    intact(g, () => issue(g, 'pattern', { kind: 'town', ...xy(a) }), /七个/)
    assert.equal(issue(g, 'pattern', { kind: 'infill', ...xy(a) }), '')
    assert.equal(c.nodes.length, maxBlocks)
    assert.equal(zones(g, 'infill').length, 0)
    assert.ok(c.nodes.every((n) => n.linked))
    assert.match(canPlace(g, 'home', c.nodes[2]), /已满/)
    assert.equal(save(g).city.nodes.length, maxBlocks)
  }
})
test('P8 · seven sites form a single priced order, with no partial build on rotation or rejection', () => {
  const g = opening(),
    p = zones(g, 'park')[0],
    arg = { kind: 'park', ...xy(p) }
  const draft = neighbourhood(g, 'park', p, 3)
  assert.equal(draft.sites[0].kind, 'depot')
  assert.deepEqual(xy(draft.sites[1]), xy(neighbourhood(g, 'park', p).sites[4]))
  assert.equal(
    draft.sites.reduce((total, n) => total + plotPrice(n.kind, n), 0),
    draft.cost,
  )
  intact(g, () => issue(g, 'pattern', arg), /还差/)
  intact(g, () => issue(g, 'pattern', { ...arg, turn: 6 }), /图纸/)
  while (g.stock < draft.cost) seconds(g)
  const size = g.city.nodes.length,
    before = g.stock
  assert.equal(issue(g, 'pattern', { ...arg, turn: 3 }), '')
  assert.equal(g.city.nodes.length, size + 7)
  assert.ok(Math.abs(g.stock + draft.cost - before) < 1e-8)
  assert.ok(g.city.nodes.slice(size).every((n) => n.linked))
  intact(g, () => issue(g, 'pattern', arg), /空地/)
})
test('P8 · crews, station and adjacency affect speed; stalled batches cannot spend or create goods', () => {
  const g = origin(),
    c = g.city,
    f = c.industry
  const smelt = target(g, 'smelt'),
    logic = target(g, 'logic'),
    pantry = target(g, 'pantry')
  assert.equal(f.cap, 80)
  assert.equal(smelt.rate, 4)
  assert.equal(logic.rate, 4)
  assert.equal(issue(g, 'toggle', xy(target(g, 'depot'))), '')
  assert.equal(f.cap, 48)
  assert.equal(smelt.rate, 3)
  c.live = 8
  staffing(c)
  assert.equal(f.assigned, 1)
  assert.ok(pantry.rate > 0 && !logic.rate && !smelt.rate)
  f.policy = 1
  staffing(c)
  assert.equal(smelt.rate, 4)
  assert.match(bottleneck(g, logic), /缺工/)
  network(g)
  Object.assign(f, { ore: 3, steel: 0, chip: 0, kits: 0, shifts: 0 })
  g.stores = 13
  c.science = 0
  for (const n of c.nodes) n.work = 0
  assert.match(bottleneck(g, pantry), /保留/)
  for (let i = 0; i < 3; i++) industryTick(g)
  assert.deepEqual([f.ore, f.steel, f.chip, f.kits, g.stores], [0, 2, 0, 0, 13])
  assert.match(bottleneck(g, logic), /研究/)
  f.ore = f.cap
  c.science = 3
  assert.equal(issue(g, 'toggle', xy(smelt)), '')
  for (let i = 0; i < 5; i++) industryTick(g)
  assert.deepEqual([f.ore, f.steel, f.chip, c.science], [48, 0, 2, 0])
  f.chip = f.cap
  const old = logic.work
  industryTick(g)
  assert.equal(logic.work, old)
  assert.match(bottleneck(g, logic), /仓满/)
})
test('P8 · shift preview predicts an independent 30 second branch, with a real lockout', () => {
  const g = execute(opening(), 'town park 20')
  const order = { op: 'policy', mode: 1 },
    prior = JSON.stringify(g)
  const text = previewShift(g, order)
  assert.equal(JSON.stringify(g), prior)
  assert.equal(command(g, 'city', order), '')
  assert.equal(g.city.industry.cool, 30)
  intact(g, () => issue(g, 'policy', { mode: 2 }), /换班/)
  seconds(g, 30)
  const c = g.city,
    f = c.industry
  assert.equal(
    text,
    '30 秒后 · ' +
      c.live +
      ' 户联网　粮 ' +
      g.stores +
      '　合金 ' +
      f.steel +
      '　芯片 ' +
      f.chip +
      '　餐 ' +
      f.kits,
  )
  assert.equal(issue(g, 'policy', { mode: 2 }), '')
})
test('P8 · one convoy, limited vacancies and relief charged once, including a partially filled store', () => {
  const g = execute(origin(), '20'),
    f = g.city.industry
  const before = g.city.live
  assert.equal(issue(g, 'train', { run: 'arrivals' }), '')
  assert.equal(g.city.live - before, 12)
  intact(g, () => issue(g, 'train', { run: 'export' }), /已发车/)
  const report = { evac: 0 }
  g.city.moved = 12
  f.kits = 4
  g.stores = 1
  floodReport(g, report)
  assert.deepEqual(
    [report.kits, report.aid, g.stores, g.city.debt, f.train, report.train],
    [4, 2, 0, 1, '', 'arrivals'],
  )
  assert.equal(issue(g, 'train', { run: 'export' }), '')
  assert.equal(g.stock, quarryCap(g.city))
})
test('P8 · each star completes its own wonder through ordinary production and retains only legacy on rebuild', () => {
  for (const id of [0, 1, 2]) {
    const g = capital(id),
      c = g.city,
      f = c.industry,
      n = landmark(c)
    assert.equal(f.tier, 3)
    assert.ok(c.live >= 120 && f.plan === id + 1)
    assert.ok(c.opened && c.legacy.monuments === 1 << id)
    intact(g, () => issue(g, 'remove', xy(n)), /已竣工/)
    assert.match(canPlace(g, 'canopy', n), /已有地标/)
    assert.equal(save(g).city.industry.tier, 3)
    const next = colony(id)
    keepLegacy(next.city, c)
    assert.equal(next.city.legacy.monuments, 1 << id)
    assert.deepEqual(next.city.industry, workshop())
    assert.equal(next.city.nodes.length, 0)
  }
})
test('P8 · a stalled construction keeps its delivery; cancelling forfeits it and frees the site', () => {
  const g = execute(origin(), 'levee breakwater fund'),
    c = g.city,
    n = landmark(c),
    wall = target(g, 'levee')
  intact(g, () => issue(g, 'fund'), /已投料/)
  assert.equal(issue(g, 'remove', xy(wall)), '')
  const remaining = c.industry.building
  assert.match(projectReady(g, n), /潮墙/)
  seconds(g, 10)
  assert.equal(c.industry.building, remaining)
  const branch = save(g)
  execute(branch, 'levee 25')
  assert.equal(branch.city.industry.tier, 1)
  const metal = c.industry.steel
  assert.equal(issue(g, 'remove', xy(n)), '')
  assert.equal(c.industry.steel, metal)
  assert.deepEqual([c.industry.tier, c.industry.plan, c.industry.building], [0, 0, 0])
  assert.ok(candidates(g, 'canopy').length)
})

test('P8 · service areas follow the two hex rings, charge once and change when the old station is replaced', () => {
  const g = port(),
    c = g.city,
    f = c.industry,
    n = target(g, 'depot'),
    kind = 'dyke'
  const targets = serviceArea(c, n, kind),
    energy = serviceArea(c, n, 'grid')
  const before = c.nodes.map((a) => sill(c, a)),
    power = c.power
  assert.ok(targets.length > 6 && targets.length <= 19)
  assert.ok(energy.length >= 2)
  const order = (type) => issue(g, 'upgrade', { ...xy(n), type })
  const cost = utilities.dyke[1],
    stock = [f.steel, f.chip, f.kits]
  assert.equal(order('dyke'), '')
  assert.deepEqual(
    [f.steel, f.chip, f.kits],
    stock.map((v, i) => v - cost[i]),
  )
  intact(g, () => order('dyke'), /已完成/)
  for (let i = 0; i < c.nodes.length; i++)
    assert.equal(sill(c, c.nodes[i]), before[i] + (targets.includes(c.nodes[i]) ? 8 : 0))
  assert.equal(save(g).city.nodes.find((a) => a.kind === 'depot').utility, 'dyke')
  assert.equal(order('grid'), '')
  assert.deepEqual(
    c.nodes.map((a) => sill(c, a)),
    before,
  )
  assert.ok(Math.abs(c.power - power - energy.length * 4) < 1e-7)
  assert.equal(issue(g, 'remove', xy(n)), '')
  assert.ok(Math.abs(c.power - power) < 1e-7)
})

test('P8 · one real 240-block city, two responses to the same flood; forecast and actual report agree', () => {
  let start
  const g = metropolis((state) => {
    if (state.city.nodes.length === maxBlocks && !start) start = save(state)
  })
  assert.ok(start)
  assert.equal(g.city.industry.rank, 3)
  assert.deepEqual([g.city.legacy.rank, quarryCap(g.city), rationCap(g.city)], [3, 460, 360])
  assert.equal(g.city.live, 1297)
  assert.equal(save(g).city.nodes.length, 240)
  while (start.wave < 7) seconds(start)
  assert.equal(start.wave, 7)
  assert.equal(start.city.industry.rank, 2)
  const before = JSON.stringify(start)
  const order = { op: 'train', run: 'fortify' }
  const preview = compareWorks(start, order)
  assert.equal(JSON.stringify(start), before)
  assert.ok(preview.before.wet.some((blocked, i) => blocked && !preview.after.wet[i]))
  assert.ok(preview.after.wet.some(Boolean))
  const totals = []
  for (const run of ['export', 'fortify']) {
    const branch = save(start)
    assert.equal(issue(branch, 'train', { run }), '')
    const wave = branch.wave
    while (branch.wave === wave) seconds(branch)
    const report = branch.report[0]
    const expected = run === 'export' ? preview.before : preview.after
    assert.deepEqual([report.peak, report.off, report.moved], [expected.peak, expected.off, expected.moved])
    totals.push([report.peak, report.off, report.moved, report.kits, branch.city.industry.rank])
    assert.equal(branch.city.industry.train, '')
  }
  assert.deepEqual(totals, [
    [27.6, 82, 130, 194, 2],
    [27.6, 59, 30, 110, 3],
  ])
})

test('P8 · the full-city exercise rewards targeting and waiting for the second crest', () => {
  const checkpoint = rehearsal()
  const outcomes = []
  for (const strategy of ['two stations', 'early barrier', 'main crest']) {
    const g = save(checkpoint)
    if (strategy === 'two stations') {
      for (const n of g.city.nodes.filter((n) => n.kind === 'depot').slice(0, 2))
        assert.equal(issue(g, 'upgrade', { ...xy(n), type: 'dyke' }), '')
    }
    assert.equal(issue(g, 'train', { run: 'fortify' }), '')
    if (strategy !== 'two stations') {
      const alert = strategy === 'main crest' ? '主峰逼近' : '洪水将至'
      let message = ''
      for (let i = 0; i < 60 && !message.includes(alert); i++) message = jumpCity(g)
      assert.ok(message.includes(alert))
      assert.equal(issue(g, 'shield'), '')
    }
    while (g.wave === checkpoint.wave) seconds(g)
    outcomes.push([g.report[0].off, g.report[0].moved])
  }
  assert.deepEqual(outcomes, [
    [39, 16],
    [59, 30],
    [0, 0],
  ])
})

test('P8 · P7 resumes without new inventory and corrupted industrial state is isolated', () => {
  const g = opening()
  delete g.city.industry
  const old = save(g)
  assert.deepEqual(old.city.industry, workshop())
  const district = capital()
  for (const bad of [
    (c) => {
      c.industry = null
    },
    (c) => {
      c.industry.policy = 3
    },
    (c) => {
      c.industry.chip = -1
    },
    (c) => {
      c.industry.plan = 3
    },
    (c) => {
      c.legacy.monuments = 8
    },
    (c) => {
      c.nodes[0].utility = 'dyke'
    },
    (c) => {
      c.nodes[0].work = 12
    },
    (c) => {
      c.industry.train = 'constructor'
    },
    (c) => {
      c.industry.run = 30
    },
  ]) {
    const copy = save(district)
    bad(copy.city)
    assert.throws(() => save(copy), /存档/)
  }
})

test('P8 · idle skyline skips upload, a local change patches one part, and a restored city draws from cold', () => {
  const g = origin(),
    c = g.city
  const uploaded = new Map(),
    bytes = []
  const draw = cityStream({
    set(k, m) {
      const previous = uploaded.get(k) ?? new Float32Array(m.v.length)
      for (const [start, end] of m.spans) previous.set(m.v.subarray(start, end), start)
      assert.ok(m.count > 0 && m.count * 10 <= m.v.length)
      assert.deepEqual(previous.subarray(0, m.count * 10), m.v.subarray(0, m.count * 10))
      uploaded.set(k, previous)
      bytes.push(m.spans.reduce((sum, [a, b]) => sum + (b - a) * 4, 0))
    },
  })
  const render = (room = 40000) =>
    draw(
      g,
      [96, R + 210, 222],
      () => true,
      () => true,
      [],
      [],
      room,
    )
  render()
  const initial = bytes.reduce((s, v) => s + v, 0)
  assert.equal(bytes.length, 2)
  render()
  assert.equal(bytes.length, 2)
  assert.equal(issue(g, 'toggle', xy(target(g, 'smelt'))), '')
  render()
  const sent = bytes.slice(2).reduce((s, v) => s + v, 0)
  assert.ok(sent > 0 && sent < initial)
  render(2600)
  g.city = save(g).city
  assert.notEqual(g.city, c)
  render()
  assert.equal(uploaded.size, 2)
})
