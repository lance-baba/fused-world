import { scene } from '../src/basin/scene.js'
import { valley, step, cell, floor, build, check } from '../src/basin/world.js'
import assert from 'node:assert/strict'
const g = valley(42, true),
  counts = {},
  times = []
let measuring = false,
  bytes = 0
const draw = scene(
  {
    set(k, m) {
      const v = m.vertices ?? m.v
      bytes += v.length * 4 + (m.index?.byteLength ?? 0)
      if (!measuring) assert.ok(v.every(Number.isFinite), k)
      counts[k] = (m.count ?? v.length / 10) / 3
    },
    draw(u, l, s) {
      assert(u.every(Number.isFinite))
      return { calls: l.length + s.length, triangles: [...l, ...s].reduce((sum, k) => sum + counts[k], 0) }
    },
  },
  42,
)
let calls = 0,
  triangles = 0,
  peak
function pan(stress) {
  for (const [x, z, y] of [
    [-10, -38],
    [-10, -8],
    [0, 0],
    [-18, 9],
    [12, 4],
    [0, 20],
    [-10, 34],
    [0, 38, 46],
  ]) {
    Object.assign(g.p, { x, z, y: y ?? floor(g, x, z) })
    for (let j = 0; j < 12; j++) {
      for (const [w, h] of [
        [393, 852],
        [852, 393],
      ]) {
        g.tick++
        g.p.yaw = (j * Math.PI) / 6
        g.p.pitch = y ? 0.9 : 0.18
        const start = performance.now()
        const stats = draw(g, w, h)
        times.push(performance.now() - start)
        if (stats.triangles > triangles) {
          peak = [stress, x, z, j, w, h]
          triangles = stats.triangles
        }
        calls = Math.max(calls, stats.calls)
      }
    }
  }
  console.log({ stress, peak, triangles, calls })
}
pan(false)
for (let z = -22; z <= 22; z += 2)
  for (let x = -24; x <= 24; x += 2) {
    if (Object.keys(g.structures).length === 120) break
    if (Math.abs(x) < 8 || Math.abs(z) > 14) continue
    Object.assign(g.p, { x, z: z - 3 })
    const i = cell(x, z)
    if (!check(g, i, 5)) build(g, i, 5)
  }
assert.equal(Object.keys(g.structures).length, 120)
g.live = true
g.round = 3
g.clock = 60
for (let i = 0; i < 260; i++) step(g)
pan(true)
times.sort((a, b) => a - b)
console.log('CPU excluding GPU (ms)', {
  p50: times[times.length >> 1],
  p95: times[Math.floor(0.95 * times.length)],
  samples: times.length,
})
for (const [x, z] of [
  [-10, 34],
  [-10, -8],
  [0, 20],
  [-10, -38],
  [0, 38],
]) {
  Object.assign(g.p, { x, z, y: floor(g, x, z), range: 13 })
  for (const pitch of [0.18, 0.4, 0.63]) {
    for (let j = 0; j < 48; j++) {
      g.tick += 60
      g.p.yaw = (j * Math.PI) / 24
      g.p.pitch = pitch
      const r = draw(g, 852, 393)
      if (x === -10 && z === 34 && pitch === 0.18 && j === 18) console.log('reference', r)
      if (r.triangles > triangles) {
        triangles = r.triangles
        peak = [x, z, pitch, j, r]
      }
      calls = Math.max(calls, r.calls)
    }
  }
}
console.log({ peak, calls, triangles })

assert.ok(triangles <= 190000 && calls <= 46)
const i = +Object.keys(g.structures).at(-1)
Object.assign(g.p, { x: 2 * ((i % 49) - 24), z: 2 * (Math.floor(i / 49) - 24) - 3 })
g.p.y = floor(g, g.p.x, g.p.z)
g.live = false
draw(g, 393, 852)
const costs = [],
  ms = []
measuring = true
for (let j = 0; j < 40; j++) {
  bytes = 0
  const start = performance.now()
  assert.ok(build(g, i, j % 2 ? 5 : 8))
  draw(g, 393, 852)
  ms.push(performance.now() - start)
  costs.push(bytes)
}
console.log('20 pairs, peak bytes', Math.max(...costs), 'JS p95 ms', ms.sort((a, b) => a - b)[37])
assert.ok(Math.max(...costs) < 2300000)
