import { scene } from '../src/basin/scene.js'
import { valley, step, cell, floor, build, check } from '../src/basin/world.js'
import assert from 'node:assert/strict'
const g = valley(42, true),
  counts = {},
  times = []
const draw = scene(
  {
    set(k, m) {
      const v = m.vertices ?? m.v
      assert.ok(v.every(Number.isFinite), k)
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
assert.ok(triangles <= 190000 && calls <= 46)
