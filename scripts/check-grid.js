// Exercise the downloadable checkpoints and fill one recording to the
// existing one-hour boundary. No inventory injection or clock edits.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { Journey } from '../src/landing/journey.js'
import { HZ } from '../src/landing/walk.js'
import { limit } from '../src/landing/grid.js'
import { trip, wait } from './first-night.js'
import { after } from './first-grid.js'
import { action } from './second-flood.js'
const publicDir = new URL('../examples/p475/', import.meta.url)
const reference = trip(42, true)
function restore(take) {
  const t = Journey.read(take, reference.site, reference.map, reference.seed)
  assert.deepEqual(t.export(), take)
  return t
}
function audit(t) {
  const { grid: g, vale: v, wind: w, storm: f } = t.p.night
  assert.equal(g.charge + g.spent, g.wind + g.manual)
  assert(g.charge >= 0 && g.charge <= limit(g))
  assert.equal(g.sent - g.arrived, Number(g.cargo > 0))
  assert.equal(w.taken + w.bags, w.ground)
  assert(w.bags >= 0 && w.bags <= 3 && v.stock >= 0 && v.stock <= 6)
  assert(v.stock % 2 === 0 && f.wet >= 0 && f.wet <= 2)
}
let count = 0,
  watch
for (const key of readdirSync(publicDir).filter((k) => k.endsWith('.json'))) {
  const t = restore(JSON.parse(readFileSync(new URL(key, publicDir), 'utf8')))
  if (key === 'watch.json') watch = t
  audit(t)
  count++
}
assert.equal(count, 11)
console.log(count, 'public starts OK')
const s = watch.p.night,
  g = s.grid,
  end = 3600 * HZ
while (watch.p.tick + 120 * HZ < end) {
  action(watch, 'watch')
  after(watch, g.eye + 6 * HZ)
  action(watch, 'pedal')
  action(watch, 'pedal')
  after(watch, g.end + 32 * HZ)
  assert(g.history.at(-1).dry && g.history.at(-1).arrived)
  assert(!s.storm.evac && !s.storm.stop)
  audit(watch)
}
wait(watch, end - watch.p.tick)
const copy = restore(watch.export())
audit(copy)
assert.deepEqual(copy.p.night, s)
console.log({
  ticks: watch.p.tick,
  watches: g.history.length,
  pilots: g.rescues,
  capacity: limit(g) / HZ,
  food: s.wind.bags,
  stock: s.vale.stock,
  bytes: JSON.stringify(watch.export()).length,
})
