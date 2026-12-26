// Use the same three builds in both rule sets. Alternate the order after
// warming up. Process CPU excludes waiting on another program, not GC.
// File size is for a take with no camera path. No GPU or filesystem timing.
import { Session } from '../src/core/session.js'
import { FAMILY, VERSION } from '../src/core/basin.js'
import { shouldSave } from '../src/client/vault.js'
import assert from 'node:assert/strict'

const actions = [15, 1850, 4250].map((tick, i) => ({ tick, plot: [0, 1, 4][i], type: 'build' }))
const samples = { [FAMILY]: [], [VERSION]: [] }
const median = (a) => {
  const sorted = a.slice().sort((a, b) => a - b)
  return (sorted[14] + sorted[15]) / 2
}
let before = 0,
  after = 0
function writes(run, check) {
  let last = 0,
    n = 0,
    k = 0
  // Events from actions have the input tick, other events have the resulting tick.
  for (let tick = 1; tick <= run.state.tick; tick++) {
    const events = []
    for (; k < run.events.length; k++) {
      const e = run.events[k]
      if (e.tick + Number(e.id.endsWith('.action')) > tick) break
      events.push(e)
    }
    if (check(tick - last, events)) {
      last = tick
      n++
    }
  }
  assert.equal(k, run.events.length)
  return n
}
for (let seed = 1; seed <= 35; seed++) {
  for (const version of seed % 2 ? [FAMILY, VERSION] : [VERSION, FAMILY]) {
    const run = new Session(seed, version)
    const start = process.cpuUsage()
    run.run(10000, actions)
    const { user, system } = process.cpuUsage(start)
    if (seed <= 5) continue
    samples[version].push({
      cpu: (user + system) / 1000,
      bytes: Buffer.byteLength(JSON.stringify(run.export())),
    })
    if (version === VERSION) {
      before += writes(
        run,
        (dt, events) =>
          dt >= 150 || events.some((e) => e.cast || ['built', 'order', 'reserve', 'flood'].includes(e.type)),
      )
      after += writes(run, shouldSave)
    }
  }
}
for (const [version, rows] of Object.entries(samples)) {
  console.log(version, {
    cpuMsPer10k: median(rows.map((r) => r.cpu)),
    takeBytes: median(rows.map((r) => r.bytes)),
  })
}
console.log('P3.5 save requests, one simulation step per message', { before, after })
assert.ok(after < before)
