// A fast geometry regression for ten worlds. Count the actual colour and
// shadow submissions together. This measures neither frame time nor VRAM.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { flight, TOUCHDOWN } from '../src/landing/flight.js'
import { trip, complete, approach, wait } from './first-night.js'
import { terrainBuilder, waterBuilder, atmosphere } from '../src/land/art.js'
import { cross } from '../src/view/mesh.js'
const limits = JSON.parse(readFileSync('plan.json')).opening
globalThis.document = { querySelector: () => ({ style: {} }) }
const sky = atmosphere()
for (const seed of [42, 1, 2, 3, 12, 25, 76, 88, 246, 971]) {
  const g = trip(seed),
    land = terrainBuilder()(g.map),
    metrics = {}
  const assets = new Map()
  let peak = 0,
    calls = 0
  const dev = {
    set(k, m) {
      if (k === 'wanderer' || k === 'gardener') assert(!assets.has(k), 'rig should only be uploaded once')
      assert.equal(m.v.length % 30, 0, k)
      assets.set(k, m.v.length / 30)
    },
    drop(k) {
      assets.delete(k)
    },
    draw(u, layers, cast) {
      assert(u.every(Number.isFinite))
      const list = [...layers, ...cast].filter((k) => assets.get(k))
      const triangles = list.reduce((sum, k) => sum + assets.get(k), 0)
      peak = Math.max(peak, triangles)
      calls = Math.max(calls, list.length)
      assert(peak <= limits.maxTriangles && calls <= limits.maxCalls, JSON.stringify({ seed, peak, calls }))
      return { triangles, calls: list.length }
    },
  }
  for (const [k, v] of Object.entries({
    ...sky,
    ...land.vegetation(0),
    sea: waterBuilder()(g.map, 0),
    terrain: land.ground,
  }))
    dev.set(k, v)
  const draw = flight(
    dev,
    g.site,
    g.map,
    land,
    { n: g.site.n, east: cross(g.site.f, g.site.n), zoom: 1 },
    metrics,
  )
  const frame = (t) => draw(g.p, g.input, Math.min(TOUCHDOWN, t), t, ...limits.size)
  for (const t of [0, 1.5, 2.74, 2.76, 2.8, 3.16, 3.17, 3.95, 4.1, 4.3, 4.8, 5.16, 5.45, 5.73, TOUCHDOWN])
    frame(t)
  const first = metrics.triangles
  complete(g, 'camp')
  approach(g, 'visitor')
  const yaw = g.input.yaw
  for (let i = 0; i < 14; i++) frame(40 + i / 60)
  wait(g, 1, { yaw, use: true })
  for (let j = 0; j < 7; j++) {
    wait(g, 15, { yaw })
    frame(40.25 + (j + 1) * 0.25)
  }
  assert.equal(g.p.night.flower, 'blue')
  console.log({ seed, first, peak, calls })
}
