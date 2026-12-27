// Fixed-step compatibility check against a local checkout of P6.9 or later.
// Baselines are optional. This script never checks out or changes a branch.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { sites } from '../src/civil/land.js'
import * as current from '../src/civil/sim.js'
import { forecast, continuation } from '../src/civil/outlook.js'

function opening(path) {
  const g = current.create()
  for (const id of ['fly', 'scan', 'mine']) assert.equal(current.command(g, id, 1), '')
  // The stress fixture fills 23 slots before commissioning a real canal.
  if (path === 'full') {
    for (let z = -215; z < 170 && g.works.length < 23; z += 28)
      for (let x = -330; x < 225 && g.works.length < 23; x += 28) {
        const w = current.plan(['solar', 'farm', 'pump'][g.works.length % 3], { x, z })
        if (!current.check(g, w)) g.works.push({ ...w, done: w.cost })
      }
    assert.equal(g.works.length, 23)
  }
  if (path !== 'bare') {
    const kind = path === 'cut' || path === 'full' ? 'cut' : 'dam'
    const order = path === 'spill' ? current.plan('dam', sites[1], 0) : current.plan(kind, sites[0])
    assert.equal(current.command(g, 'build', order), '')
  }
  return g
}

const previous =
  process.argv[2] && (await import(pathToFileURL(resolve(process.argv[2], 'src/civil/sim.js')).href))
const checkpoints = new Set([864, 3384, 4240, 5061, 8254, 10200])
for (const path of ['bare', 'dam', 'cut', 'spill', 'full']) {
  const g = opening(path)
  const old = previous?.restore(JSON.stringify(g))
  function advance(engine, game) {
    if (path === 'spill' && game.tick === 2760)
      for (let i = 0; i < 2; i++) assert.equal(engine.command(game, 'gate'), '')
    engine.tick(game, null)
  }
  let trial = forecast(g, {})
  for (let i = 1; i <= 10200; i++) {
    // A new shutter order supersedes the original do-nothing projection.
    if (path === 'spill' && g.tick === 2760) trial = forecast(g, { gate: 2 })
    advance(current, g)
    if (i === trial.end) {
      assert.deepEqual(g, trial.nextState)
      if (g.wave === 2) trial = continuation(trial)
    }
    if (!previous) continue
    advance(previous, old)
    assert.deepEqual(g, old)
    if (checkpoints.has(i)) {
      const saved = JSON.stringify(old)
      assert.deepEqual(current.restore(saved), previous.restore(saved))
    }
  }
  if (path === 'full') assert.equal(g.works.length, 24)
  console.log(
    path,
    previous ? '10200 states, 6 save checkpoints' : 'forecast matches play',
    g.report.map((r) => r.peak),
  )
}

// Only simulation CPU time, excluding rendering, browser input and disk IO.
for (const path of ['cut', 'full']) {
  const g = opening(path)
  const times = []
  for (let i = 0; i < 15; i++) {
    const t = performance.now()
    const result = forecast(g, {})
    const duration = performance.now() - t
    assert.equal(result.frames.length, 253)
    if (i >= 4) times.push(duration)
  }
  console.log(path, 'median of 11 forecasts (ms)', times.sort((a, b) => a - b)[5].toFixed(2))
}

// A pre-industry save should keep the same city, not just the same river.
// Fill the old 24-slot limit on all three stars, migrate through the public
// restore path and compare economic and district state on every settlement.
if (previous?.colony) {
  const { candidates } = await import(pathToFileURL(resolve(process.argv[2], 'src/civil/frontier.js')).href)
  for (let id = 0; id < 3; id++) {
    const city = previous.colony(id)
    for (let i = 0; i < 24; i++) {
      const kind =
        ['hub', 'home', 'garden', 'wind', 'mill', 'lab', 'sun', 'levee'][i] || ['home', 'garden', 'wind'][i % 3]
      const p = candidates(city, kind)[0]
      city.stock = 220
      assert.equal(previous.command(city, 'city', { op: 'build', kind, q: p.q, r: p.r }), '')
    }
    const migrated = current.restore(JSON.stringify(city))
    assert.equal(migrated.city.nodes.length, 24)
    assert.deepEqual(migrated.city.nodes, city.city.nodes)
    for (let i = 1; i <= 4400; i++) {
      previous.tick(city, null)
      current.tick(migrated, null)
      if (i % 20 === 0) {
        assert.deepEqual(migrated.city.nodes, city.city.nodes)
        for (const k of ['wave', 'clock', 'stores', 'stock', 'charge']) assert.equal(migrated[k], city[k])
      }
    }
    console.log('city', id, '24 blocks, 220 post-migration settlements matched')
  }
}
