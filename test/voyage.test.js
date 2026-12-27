import assert from 'node:assert/strict'
import test from 'node:test'
import { command, create, check, plan, tick, restore, onset, voyage } from '../src/civil/sim.js'
import {
  openChapter,
  stepChapter,
  skip,
  suggestion,
  checkpoint,
  rewind,
  followOn,
  record,
} from '../src/civil/chapter.js'
import {
  fields,
  ready,
  cargo,
  load,
  liftTicks,
  medal,
  support,
  remaining,
  hydro,
  gridDraw,
} from '../src/civil/voyage.js'
import { forecast, scenarios, issue } from '../src/civil/outlook.js'
import { sites, towns } from '../src/civil/land.js'
const copy = (g) => restore(JSON.stringify(g))
function act(g, name, arg) {
  assert.equal(command(g, name, arg), '', name + ' at ' + g.tick)
}
function start(chart = 0, mine = 1, g = openChapter(chart)) {
  act(g, 'scan')
  act(g, 'mine', mine)
  return g
}
function until(g, predicate) {
  for (let i = 0; i < 12000; i++) {
    if (predicate(g)) return
    if (g.voyage.end) break
    tick(g, null)
  }
  assert.fail('Unreachable at ' + g.tick + ' ' + g.voyage.end)
}
function build(g, type, site, size = 1) {
  act(g, 'build', plan(type, site || suggestion(g, type), size))
  until(g, (g) => !g.job)
}
function fit(g, engine) {
  act(g, 'ship', 0)
  until(g, (g) => !g.job)
  act(g, 'ship', engine)
  until(g, (g) => !g.job)
}
function waterRoute() {
  const g = start()
  build(g, 'dam', sites[0])
  act(g, 'route', 1)
  fit(g, 1)
  build(g, 'farm')
  until(g, ready)
  return g
}
function relay(g, i) {
  Object.assign(g.d, towns[i], { range: 95 })
  act(g, 'relay', i)
}
function launch(g) {
  const before = g.stores
  const time = g.tick
  act(g, 'ignite')
  assert.equal(g.stores, before - load)
  assert.ok(command(g, 'ignite'))
  for (let i = 0; i < liftTicks; i++) tick(g, null)
  assert.equal(g.voyage.end, 'orbit')
  assert.equal(g.voyage.finish, time - g.voyage.start)
  assert.deepEqual(copy(g), g)
  const raw = JSON.stringify(g)
  tick(g)
  assert.equal(JSON.stringify(g), raw)
}
test('Free build remains open, no ship commands or extra rations', () => {
  const g = create()
  for (const name of ['fly', 'scan', 'mine']) act(g, name, name === 'mine' ? 1 : undefined)
  for (const name of ['drop', 'route', 'shield', 'ship', 'ignite']) assert.ok(command(g, name, 0))
  assert.equal(onset(g), 150)
  assert.ok(!('voyage' in g))
  assert.throws(() => voyage(-1))
  assert.equal(fields.length, 2)
  const chapter = start()
  assert.ok(command(chapter, 'route', 1))
  assert.ok(command(chapter, 'ship', 1))
  assert.ok(command(chapter, 'shield'))
  assert.ok(command(chapter, 'ignite'))
  assert.ok(command(chapter, 'drop', 1))
  act(chapter, 'ship', 0)
  assert.ok(command(chapter, 'build', plan('dam', sites[0])))
  until(chapter, (g) => g.job.done > 0)
  assert.deepEqual(copy(chapter), chapter)
  act(chapter, 'cancel')
  assert.ok(!chapter.voyage.hull)
  assert.throws(() => copy({ ...chapter, voyage: { ...chapter.voyage, engine: 1 } }))
  assert.throws(() => copy({ ...chapter, voyage: { ...chapter.voyage, end: 'window' } }))
})
test('One medium dam alone fails the launch. Different water schedules have different real losses', () => {
  const g = start()
  build(g, 'dam', sites[0])
  const raw = JSON.stringify(g)
  const paths = scenarios(g, null, true)
  assert.deepEqual(
    paths.map((p) => p.route),
    [0, 1, 2, 3],
  )
  for (const path of paths) {
    const f = forecast(g, path)
    const branch = copy(g)
    assert.equal(issue(branch, path), '')
    until(branch, (b) => b.wave === 2)
    assert.deepEqual(f.nextState, branch)
    assert.equal(f.report.evac, path.route === 2 ? 16 : 0)
    if (path.route === 2) assert.equal(f.report.stores, 0)
    assert.equal(f.frames[0].voyage.fuel, 0)
    assert.equal(JSON.stringify(g), raw)
  }
  until(g, (g) => g.wave === 4)
  assert.equal(g.voyage.end, 'miss')
  const end = JSON.stringify(g)
  assert.ok(command(g, 'ignite'))
  assert.ok(command(g, 'route', 1))
  assert.equal(skip(g), '')
  tick(g)
  assert.equal(JSON.stringify(g), end)
})
test('One shared save at the third crest supports an early victory, loss, or a complete rescue', () => {
  const g = waterRoute()
  assert.equal(g.wave, 3)
  assert.ok(g.tick / 20 < 411)
  assert.equal(cargo(g), 36)
  assert.equal(g.voyage.mode, 0)
  const early = copy(g)
  launch(early)
  assert.equal(medal(early), 2)
  const risk = forecast(g, { route: 0 })
  const dry = forecast(g, { route: 1 })
  const lost = copy(g)
  until(lost, (g) => g.wave === 4)
  assert.equal(lost.voyage.end, 'miss')
  assert.deepEqual(lost.report[0], risk.report)
  assert.deepEqual([risk.report.evac, risk.report.stores], [21, 7])
  assert.ok(command(g, 'route', 3))
  act(g, 'route', 1)
  until(g, (g) => g.wave === 4)
  assert.equal(g.voyage.end, 'window')
  assert.deepEqual(g.report[0], dry.report)
  assert.deepEqual([dry.report.evac, dry.report.stores], [0, 49])
  assert.equal(g.voyage.food, 24)
  assert.equal(g.voyage.water, 100)
  assert.equal(g.voyage.grid, 0)
  assert.equal(g.voyage.dry, 3)
  launch(g)
  assert.equal(medal(g), 3)
  const best = []
  for (const result of [early, g, early]) record(best, result)
  assert.deepEqual(best[0], { stars: 3, ticks: g.voyage.finish, engine: 1 })
})
test('A solar ship fed only by the grid launches with real projects and the snow relay', () => {
  const g = start()
  relay(g, 2)
  act(g, 'route', 3)
  build(g, 'dam', sites[0])
  build(g, 'solar')
  build(g, 'farm')
  fit(g, 2)
  assert.ok(command(g, 'ship', 1))
  build(g, 'solar')
  until(g, (g) => g.wave === 2)
  relay(g, 2)
  until(g, (g) => g.wave === 3)
  relay(g, 2)
  until(g, ready)
  assert.deepEqual([g.voyage.water, g.voyage.grid], [0, 100])
  launch(g)
  assert.equal(medal(g), 2)
})
test('Long rain: surviving the last plateau needs the right time to spend a pump charge', () => {
  const g = start(1)
  assert.ok(check(g, plan('dam', sites[0])))
  assert.equal(scenarios(g)[1].build.z, sites[1].z)
  relay(g, 1)
  build(g, 'dam', sites[1], 2)
  act(g, 'route', 1)
  fit(g, 1)
  build(g, 'farm')
  until(g, (g) => g.wave === 2)
  relay(g, 1)
  until(g, (g) => g.voyage.fuel === 100)
  act(g, 'route', 1)
  until(g, (g) => g.wave === 3)
  relay(g, 2)
  const without = copy(g)
  until(without, (g) => g.wave === 4)
  assert.equal(without.voyage.end, 'miss')
  const program = { at: g.tick + 124 * 20, route: 1 }
  const early = forecast(g, { ...program, at: g.tick + 100 * 20 })
  assert.ok(early.report.evac > 0)
  assert.equal(g.voyage.at, null)
  const projection = forecast(g, program)
  assert.equal(projection.report.evac, 0)
  const confirmed = copy(g)
  assert.equal(issue(confirmed, program), '')
  const saved = copy(confirmed)
  while (!saved.voyage.end) skip(saved)
  assert.deepEqual(saved, projection.nextState)
  assert.ok(command(confirmed, 'program', { at: confirmed.tick + 300 * 20, route: 2 }))
  assert.equal(confirmed.voyage.mode, 1)
  assert.equal(confirmed.voyage.at, program.at)
  act(confirmed, 'program', null)
  assert.equal(confirmed.voyage.at, null)
  until(g, (g) => g.clock > 124)
  act(g, 'shield')
  assert.ok(command(g, 'shield'))
  assert.ok(!ready(g))
  assert.equal(g.voyage.fuel, 88)
  until(g, (g) => g.wave === 4)
  assert.equal(g.voyage.end, 'window')
  assert.equal(g.report[0].shield, true)
  assert.ok(g.report.every((r) => !r.evac))
  assert.ok(Math.abs(g.voyage.water - 112) < 1e-7)
  launch(g)
  assert.equal(medal(g), 3)
})
test('Skip, replay and the wave book use the real clock through construction and settlement', () => {
  const g = start(1)
  const book = []
  checkpoint(book, g)
  act(g, 'build', plan('dam', sites[1], 2))
  let saved
  for (let i = 0; !g.voyage.end; i++) {
    assert.ok(i < 60)
    const real = copy(g)
    const event = skip(g)
    assert.notEqual(event, '')
    const begin = real.tick
    let message = ''
    while (!message && real.tick - begin < 2000) message = stepChapter(real)
    assert.equal(event, message)
    assert.deepEqual(real, g)
    if (event === '汛末') checkpoint(book, g)
    if (g.wave === 2 && !saved) {
      saved = copy(g)
      act(g, 'route', 1)
      act(g, 'ship', 0)
    }
  }
  assert.equal(book.length, 3)
  assert.throws(() => rewind(book, 2, 0))
  assert.deepEqual(rewind(book, 2, 1), saved)
  assert.equal(book.length, 2)
  assert.deepEqual(rewind(book, 1, 1), start(1))
})
test('No phantom charge from an empty battery, manual gate, stalled turbine, or double-counted channel', () => {
  const g = start()
  act(g, 'route', 3)
  g.charge = 0
  assert.equal(gridDraw(g, 1, 1), 0)
  assert.equal(g.voyage.fuel, 0)
  assert.equal(gridDraw(g, 2, 1), 1)
  const a = g.voyage
  a.mode = 1
  hydro(g, 9, 0)
  assert.equal(a.water, 0)
  g.wall = { h: 44, z: 144 }
  g.job = plan('dam', sites[0])
  hydro(g, 9, 0)
  assert.equal(a.water, 0)
  g.job = null
  hydro(g, 5, 3)
  assert.equal(a.water, 5 * 0.05 * 0.075)
  act(g, 'gate')
  hydro(g, 8, 4)
  assert.equal(a.mode, 0)
  assert.equal(a.water, 5 * 0.05 * 0.075)
})
test('Unpaid relocation claims cannot fly away. A last-tick settlement reserves no fourth meal', () => {
  const g = waterRoute()
  const all = g.stores
  g.restore = 12
  assert.equal(cargo(g), all - 24 - 8)
  assert.ok(command(g, 'ignite'))
  g.stores = load + 24 + 8
  g.clock = onset(g) + 102.99
  tick(g, null)
  assert.equal(g.stores, load)
  assert.equal(g.voyage.end, 'window')
  assert.equal(cargo(g), load)
  launch(g)
  assert.equal(g.stores, 0)
  assert.equal(medal(g), 1)
})
test('A previous ship has a finite payload; independent and linked scores cannot overwrite one another', () => {
  const g = waterRoute()
  assert.throws(() => followOn(g))
  const early = copy(g)
  launch(early)
  assert.equal(support(early), 1)
  act(g, 'route', 1)
  until(g, (g) => !!g.voyage.end)
  launch(g)
  const next = followOn(g)
  assert.equal(next.voyage.chart, 1)
  start(1, 0, next)
  const a = next.voyage
  assert.equal(remaining(a), 2)
  act(next, 'drop', 1)
  assert.equal(a.fuel, 12)
  assert.ok(command(next, 'drop', 2))
  until(next, (g) => g.tick >= 61)
  act(next, 'drop', 2)
  assert.equal(next.stores, 40)
  assert.equal(remaining(a), 0)
  assert.deepEqual(copy(next), next)
  until(next, (g) => g.tick >= 155)
  assert.ok(command(next, 'drop', 2))
  const records = []
  record(records, g)
  const assisted = copy(early)
  assisted.voyage.link = 1
  record(records, assisted)
  assert.equal(records[0].stars, 3)
  assert.equal(records[2].stars, 2)
})
test('A failed first flood can be recovered in place with a second greenhouse and a controlled release', () => {
  const g = start()
  build(g, 'dam', sites[0])
  act(g, 'route', 2)
  fit(g, 1)
  build(g, 'farm')
  assert.equal(g.wave, 2)
  assert.equal(g.report[0].evac, 16)
  assert.equal(g.report[0].stores, 0)
  act(g, 'route', 1)
  build(g, 'farm')
  until(g, (g) => g.wave === 3)
  assert.ok(g.stores >= 23)
  act(g, 'route', 1)
  until(g, (g) => g.wave === 4)
  assert.equal(g.voyage.end, 'window')
  assert.ok(g.stores >= 48)
  launch(g)
  assert.equal(medal(g), 1)
})
test('A programmed pump is paid at the selected instant and cannot spend energy that never arrived', () => {
  const g = start()
  act(g, 'program', { route: 0, at: 20 })
  assert.match(skip(g), /失效/)
  assert.equal(g.voyage.fuel, 0)
  assert.equal(g.voyage.at, null)
  assert.equal(g.voyage.spent, false)
  assert.equal(g.voyage.assist, 0)
  assert.ok(command(g, 'program', { at: g.tick - 1, route: 1 }))
  assert.ok(command(g, 'program', { at: g.tick, route: 1 }))
  assert.equal(g.voyage.at, null)
})
