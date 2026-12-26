// Measure CPU time on the calling thread. No GPU, camera, terrain upload
// or frame-rate claims. Run against either checkout using the same walks.
import { trip, wait, approach, complete } from './first-night.js'
import { ensemble } from '../src/landing/hero.js'
import { TOUCHDOWN } from '../src/landing/flight.js'
import { bearing } from '../src/landing/night.js'
import assert from 'node:assert/strict'

if (!process.threadCpuUsage) throw Error('请使用 Node 22.19 或更新版本测量线程耗时')
const g = trip()
const u = new Float32Array(960)
const resident = []
let bytes = 0
const draw = ensemble(
  {
    set(name, mesh) {
      resident.push(name)
      bytes += mesh.index ? mesh.vertices.byteLength + mesh.index.byteLength : mesh.v.byteLength
    },
  },
  g.site,
)
console.log(process.version, resident.length, 'actor buffers', bytes, 'bytes')
function measure(name, frames) {
  const samples = []
  for (let pass = 0; pass < 23; pass++) {
    const begin = process.threadCpuUsage()
    for (const p of frames) draw(p, TOUCHDOWN + p.tick / 60, u, [], [], false)
    const delta = process.threadCpuUsage(begin)
    if (pass >= 6) samples.push((delta.user + delta.system) / frames.length)
  }
  samples.sort((a, b) => a - b)
  console.log(
    name,
    frames.length,
    'frames, median µs per pose',
    samples[Math.floor(samples.length / 2)].toFixed(2),
  )
  assert(u.every(Number.isFinite))
}
// Snapshot outside the timed section so motion and completion are identical on each pass.
const actions = []
for (let tick = 0; tick < 720; tick++) {
  wait(g, 1, { z: tick > 608 ? 1 : 0, jump: tick === 656, run: tick > 647 })
  actions.push(structuredClone(g.p))
}
measure('landing and movement', actions)
const visitor = complete(trip(), 'camp')
approach(visitor, 'visitor')
const yaw = bearing(visitor.p, visitor.p.night.visitor.n)
const hands = []
for (let i = 0; i < 210; i++) {
  wait(visitor, 1, { yaw, use: i === 31 })
  hands.push(structuredClone(visitor.p))
}
measure('exchange and greeting', hands)
