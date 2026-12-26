import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Session } from '../src/core/session.js'
import { encounters } from '../src/client/stories.js'
import { corners } from '../src/core/mind.js'
const dir = 'examples/p35'
const report = { worlds: 100, ticks: 3600, actions: 0, any: {}, events: {}, reciprocated: [], unanswered: [] }
const openings = new Set()
for (let seed = 1; seed <= report.worlds; seed++) {
  const run = new Session(seed)
  run.run(report.ticks)
  assert.equal(run.actions.length, 0)
  const seen = new Set(),
    history = new Map()
  const opening = []
  for (const e of run.events) {
    assert.ok(!history.has(e.id))
    if (e.site !== undefined) {
      assert.deepEqual(e.spot, corners[e.site].slice(1, 3))
      assert.ok(e.cast.length && e.cast.length <= 2)
      if (opening.length < 5) opening.push([e.type, e.cast, e.site])
      if (e.type === 'share' || e.reason === 'kindness') {
        const from = history.get(e.cause)
        assert.ok(from && from.tick < e.tick)
        if (e.type === 'share') {
          assert.equal(from.type, 'discover')
          assert.equal(from.site, e.site)
          assert.equal(from.cast[0], e.cast[0])
        } else {
          assert.equal(from.type, 'listen')
          assert.deepEqual(e.cast, [from.cast[1], from.cast[0]])
          seen.add('kindness')
          report.events.kindness = (report.events.kindness ?? 0) + 1
        }
      }
      seen.add(e.type)
      report.events[e.type] = (report.events[e.type] ?? 0) + 1
    }
    history.set(e.id, e)
  }
  openings.add(JSON.stringify(opening))
  for (const type of seen) report.any[type] = (report.any[type] ?? 0) + 1
  report[seen.has('kindness') ? 'reciprocated' : 'unanswered'].push(seed)
}
report.uniqueFirstFive = openings.size
// Keep one entire run without a return visit for comparison. Its camera has
// no control over the residents and there is no requirement to repay a favour.
assert.ok(report.unanswered.length && report.reciprocated.length)
const quiet = new Session(report.unanswered[0])
quiet.run(report.ticks)
const control = quiet.export([[0, 0.61, 0.67, 0.62, 0.18, 0.61, 0, 1]])
assert.deepEqual(Session.read(control).export(control.camera), control)
const { take, pair } = encounters(3, 1100)
assert.deepEqual(Session.read(take).export(take.camera), take)
mkdirSync(dir, { recursive: true })
writeFileSync(dir + '/quiet.json', JSON.stringify(control) + '\n')
writeFileSync(dir + '/encounter.json', JSON.stringify(take) + '\n')
writeFileSync(dir + '/worlds.json', JSON.stringify(report, null, 2) + '\n')
console.log(pair, report.any, report.events, report.uniqueFirstFive, report.unanswered)
