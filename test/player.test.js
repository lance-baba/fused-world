import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { simulate } from '../studio/simulate.js'
import { play, check } from '../src/player/play.js'
import { newcomer } from '../src/player/instinct.js'
import { screenReader } from '../src/player/eyes.js'
import { create, plots, risk, FAMILY } from '../src/core/basin.js'
import { Session } from '../src/core/session.js'
import { camera } from '../src/client/camera.js'
import { channel } from '../src/player/port.js'

const options = { seed: 42, variation: 17, width: 960, height: 540 }
const trial = (profile, seed = 42, end = 1900, version) =>
  play({ ...options, profile, seed, end, version }, newcomer(profile, 17))
test('hidden weather and offscreen resources have zero influence on observations', async (t) => {
  const a = create(42),
    b = create(44),
    cam = camera(() => 393)
  b.trees.fill(999)
  b.wood = []
  const ui = { screen: 'orbit', selected: -1, follow: -1 }
  const eyes = screenReader(393, 852)
  const see = (s) => eyes(s, cam.now, ui, [], 0).seen
  assert.deepEqual(see(a), see(b))
  assert.deepEqual(Object.keys(see(a)).sort(), ['news', 'screen', 'targets', 'tools', 'turn'])
  cam.aim(-5, 1, 0.92)
  Object.assign(cam.now, cam.to)
  ui.screen = 'walk'
  b.wood = a.wood.slice()
  a.people[1].x = b.people[1].x = 1800
  b.people[1].load = 73
  assert.deepEqual(see(a), see(b))
  cam.browse(true)
  Object.assign(cam.now, cam.to)
  ui.screen = 'plots'
  const { seen, picks } = eyes(a, cam.now, ui, [], 1)
  assert.ok(seen.targets.length > 1)
  for (const p of seen.targets) assert.deepEqual(Object.keys(p).sort(), ['byWater', 'kind', 'ref', 'x', 'y'])
  ui.selected = picks.get(seen.targets[0].ref).id
  assert.equal(see(a).card.warning, risk(ui.selected))
  const compareForecasts = async (version) => {
    for (const profile of ['scout', 'keeper']) {
      const wet = await trial(profile, 42, 700, version),
        dry = await trial(profile, 44, 700, version)
      assert.deepEqual(wet.pilot, dry.pilot)
      assert.deepEqual(wet.actions, dry.actions)
      assert.deepEqual(wet.camera, dry.camera)
    }
  }
  await compareForecasts(FAMILY)
  // P3.5 also seeds residents' needs and destinations. Hold those fixed so
  // only the future peak changes. The raw seed still differs in every step.
  const step = Session.prototype.step
  t.mock.method(Session.prototype, 'step', function (action) {
    if (!this.state.tick) this.state.minds = create(42).minds
    return step.call(this, action)
  })
  await compareForecasts()
})
test('picker rejects forged ids, unseen targets, stale replies, timing abuse and extra fields', () => {
  const seen = { turn: 1, tools: ['try', 'wait', 'pan'], targets: [{ kind: 'lot', ref: 'pin3' }] }
  const r = { turn: 1, op: 'try', hold: 18, from: [1], note: '', ref: 'pin3' }
  check(seen, r)
  for (const change of [
    { op: 'build' },
    { op: 'follow' },
    { turn: 0 },
    { from: [1, 2] },
    { hold: 0 },
    { hold: Infinity },
    { wood: 3 },
    { ref: 'pin1' },
    { op: 'pan', dx: 999, dy: 0 },
  ]) {
    assert.throws(() => check(seen, { ...r, ...change }))
  }
})
test('only observations are sent to the player and repeated replies are ignored', async () => {
  const log = [],
    port = {
      postMessage(data) {
        log.push(structuredClone(data))
      },
    }
  const ask = channel(port, 'scout', 23)
  const answer = ask({ turn: 0 })
  port.onmessage({ data: { turn: 1, reply: 'stale' } })
  port.onmessage({ data: { turn: 0, reply: 'one' } })
  port.onmessage({ data: { turn: 0, reply: 'two' } })
  assert.equal(await answer, 'one')
  assert.deepEqual(log, [{ profile: 'scout', variation: 23 }, { seen: { turn: 0 } }])
  const sources = ['worker', 'port', 'instinct'].map((id) => readFileSync('src/player/' + id + '.js', 'utf8'))
  for (const source of sources)
    assert.doesNotMatch(
      source,
      /basin|session\.js|globalThis|node:|fetch\(|postMessage\(.*seed|\bDate\b|Math.random/,
    )
})
test('same world, different homes and weather-dependent reactions, no premonition', async () => {
  const a = await trial('scout'),
    b = await trial('keeper'),
    quiet = await trial('scout', 44)
  assert.ok(risk(a.actions[0].plot) && !risk(b.actions[0].plot))
  const shock = a.events.find((e) => e.type === 'flood')
  assert.ok(shock)
  assert.ok(a.events.some((e) => e.type === 'built' && e.from === shock.plot && e.tick > shock.tick))
  assert.ok(!quiet.events.some((e) => e.type === 'flood'))
  assert.ok(!quiet.pilot.decisions.some((d) => d.reply.note.includes('进水了？')))
  const reaction = a.pilot.decisions.find((d) => d.reply.note.includes('进水了？'))
  assert.ok(reaction.tick >= shock.tick && reaction.seen.news.some((e) => e.type === 'flood'))
  assert.ok(a.pilot.decisions.some((d) => d.seen.screen === 'plots' && d.reply.op === 'back'))
  for (const d of a.pilot.decisions) {
    assert.ok(!('seed' in d.seen) && !('tick' in d.seen) && !('plots' in d.seen))
    if (d.reply.op === 'confirm') assert.ok(d.seen.card && !d.seen.card.msg)
    if (d.reply.note.startsWith('认错了'))
      assert.ok(d.seen.resident && d.reply.note.includes(d.seen.resident.name))
  }
})
test('desktop workers reproduce both examples and changing personal taste changes actions', async () => {
  for (const profile of ['scout', 'keeper']) {
    const a = await simulate({ ...options, profile, version: 'river-1' })
    assert.deepEqual(a, JSON.parse(readFileSync('examples/p2/' + profile + '.json')))
    const other = await simulate({ ...options, profile, version: 'river-1', variation: 22 })
    assert.notDeepEqual(other.actions, a.actions)
    const r = Session.read(a)
    assert.deepEqual(r.export(a.camera), a)
    assert.deepEqual(r.at(a.end), r.state)
    const bad = structuredClone(a)
    bad.pilot.decisions[2].reply.from.push(3)
    assert.throws(() => Session.read(bad))
    const tampered = structuredClone(a)
    tampered.pilot.decisions.find((d) => d.reply.op === 'confirm').reply.op = 'wait'
    assert.throws(() => Session.read(tampered))
  }
})
test('small landscape and portrait runs advance without repeated menu loops', async () => {
  for (const [width, height] of [
    [852, 393],
    [320, 568],
    [393, 852],
    [960, 540],
  ]) {
    for (const profile of ['scout', 'keeper'])
      for (const variation of [3, 12, 21]) {
        const t = await play({ ...options, width, height, variation, profile }, newcomer(profile, variation))
        Session.read(t)
        assert.ok(t.actions.length >= 2)
        const d = t.pilot.decisions
        for (let i = 7; i < d.length; i++) {
          const last = d.slice(i - 7, i + 1)
          assert.ok(!last.every((v) => v.reply.op === 'wait'))
          assert.ok(!last.every((v) => ['back', 'browse'].includes(v.reply.op)))
        }
        for (const e of t.events.filter((e) => e.type === 'flood')) {
          assert.ok(t.actions.every((a) => a.tick <= e.tick || !risk(a.plot)))
        }
        assert.ok(t.actions.every((a) => plots[a.plot]))
      }
  }
})
