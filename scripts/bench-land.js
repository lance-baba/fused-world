import { terrainBuilder, waterBuilder } from '../src/land/art.js'
import { grid } from '../src/land/globe.js'
import { create, advance } from '../src/land/world.js'
const s = create(42, 'sandbox')
const bytes = [...Object.values(grid), ...Object.values(s)].reduce((n, v) => n + (v?.byteLength || 0), 0)
const build = terrainBuilder(),
  water = waterBuilder()
const stats = { rule: [], mesh: [], sea: [] }
build(s)
for (let i = 0; i < 110; i++) {
  const a = performance.now()
  advance(s, { type: i % 2 ? 'raise' : 'lower', id: s.probe })
  const b = performance.now()
  const g = build(s)
  g.vegetation(s.sea)
  const c = performance.now()
  water(s, s.sea)
  const d = performance.now()
  if (i >= 10) {
    stats.rule.push(b - a)
    stats.mesh.push(c - b)
    stats.sea.push(d - c)
  }
}
console.log(process.version, bytes, 'bytes of core typed arrays (one grid + one world)')
for (const [name, results] of Object.entries(stats)) {
  results.sort((a, b) => a - b)
  console.log(name, 'median ms', results[49].toFixed(3), 'p95 ms', results[94].toFixed(3))
}
