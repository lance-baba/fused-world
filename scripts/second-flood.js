// Reproducible playtest on the same P4.5 village. Only movement, camera
// and action edges enter Journey. No world, inventory or clock writes.
import { valeRun } from './first-vale.js'
import { approach, use, wait } from './first-night.js'
import { distance } from '../src/landing/surface.js'
import { bearing, nearbyAction } from '../src/landing/night.js'
import { defence, RISE2, HIGH2, END2 } from '../src/landing/surge.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function walk(g, n, stop = 0.32) {
  const p = g.p
  for (let t = 0; t < 1300; t++) {
    const yaw = bearing(p, n)
    const d = distance(p.n, n) * p.radius
    if (d < stop) {
      wait(g, 12, { yaw })
      return
    }
    wait(g, 1, { z: d < 1 ? 0.61 : 1, run: d > 2, yaw })
  }
  throw Error('path blocked, remaining ' + distance(p.n, n) * p.radius)
}
export function face(g, n, range = 6.8, pitch = 0.32) {
  wait(g, 13, { yaw: bearing(g.p, n), pitch, range })
}
export function until(g, age) {
  const delta = age - g.p.night.storm.age
  if (delta < 0) throw Error('past target by ' + delta)
  wait(g, delta, g.input)
}
export function action(g, type) {
  const build = ['shoreUp', 'jackUp', 'lash'].includes(type)
  const near = build ? defence(g.p) : nearbyAction(g.p, g.map)
  if (near?.type !== type || near.reason) throw Error(type + ' not available ' + JSON.stringify(near))
  if (!build) use(g)
  else {
    const yaw = bearing(g.p, near.target.n)
    wait(g, 1, { yaw, build: true })
    while (g.p.night.work) wait(g, 1, { yaw })
  }
  if (!g.p.events.slice(-3).some((e) => e.type === type)) throw Error('incomplete ' + type)
}
export function toHaven(g) {
  const f = g.p.night.storm
  for (const n of f.path.slice(1, -1)) walk(g, n, 0.37)
  face(g, f.haven.n, 4.8, 0.18)
}
export function back(g) {
  for (const n of g.p.night.storm.path.slice(0, -1).reverse()) walk(g, n, 0.37)
}
export function drill() {
  const g = valeRun('delivery')
  g.upgrade()
  wait(g, 1)
  return g
}
export function lumber(g) {
  const at = g.site.at
  for (const [x, z] of [
    [7.9, -3.65],
    [8.41, -8.25],
    [6.67, -10.76],
  ]) {
    walk(g, at(x, z), 1.12)
    action(g, 'chop')
  }
  walk(g, at(3, -6.4))
  walk(g, g.p.night.vale.door)
  face(g, g.p.night.vale.barn.n)
}
export function water(g) {
  walk(g, g.site.at(3, -5.6))
  walk(g, g.site.at(2, 1))
  approach(g, 'spring')
  action(g, 'water')
  walk(g, g.site.at(2, 1))
  walk(g, g.site.at(3, -5.6))
}
export function surgeRun(key) {
  const g = drill(),
    s = g.p.night,
    v = s.vale,
    f = s.storm,
    at = g.site.at
  if (key === 'warning') {
    face(g, v.barn.n)
    return g
  }
  if (['signal', 'safe', 'crossing', 'return', 'meal'].includes(key)) {
    action(g, 'collect')
    toHaven(g)
    if (key === 'signal') return g
    action(g, 'provision')
    if (key === 'crossing') {
      walk(g, at(10.6, -13.5))
      face(g, f.path[15])
      until(g, 9 * 60)
      return g
    }
    walk(g, at(14.6, -17.45))
    face(g, f.haven.n, 5.4, 0.21)
    until(g, key === 'return' ? END2 + 1260 : key === 'safe' ? HIGH2 - 90 : HIGH2 + 120)
    return g
  }
  const full = ['ready', 'all', 'home'].includes(key)
  if (full || ['timber', 'posts', 'floats', 'hold', 'overtop', 'retreat', 'break', 'terrace'].includes(key)) {
    lumber(g)
    if (key === 'timber') return g
    action(g, 'shoreUp')
    if (key === 'posts') return g
    if (key !== 'overtop' && key !== 'break') action(g, 'jackUp')
    if (full || ['hold', 'overtop'].includes(key)) water(g)
    walk(g, at(1.4, -8.86))
    face(g, v.field.n)
    if (key === 'floats') return g
    if (key !== 'overtop' && key !== 'break') action(g, 'lash')
    if (key === 'terrace') return g
    if (full || ['hold', 'overtop'].includes(key)) {
      if (!full) until(g, 64 * 60)
      action(g, 'irrigate')
      if (full) {
        water(g)
        walk(g, at(1.4, -8.86))
        until(g, 59 * 60)
        action(g, 'irrigate')
        walk(g, v.door)
        action(g, 'collect')
        toHaven(g)
        action(g, 'provision')
        back(g)
      }
    }
  }
  if (['rope', 'rescued', 'rescue'].includes(key)) {
    until(g, HIGH2 - 180)
    if (key === 'rope') return g
    action(g, 'launch')
    until(g, key === 'rescued' ? HIGH2 + 1060 : HIGH2)
    return g
  }
  walk(g, at(-2.33, -6.14))
  face(g, at(0.45, -6.4), 6.16, 0.348)
  until(
    g,
    key === 'ready'
      ? RISE2 + 9 * 60
      : key === 'home'
        ? END2 + 1600
        : key === 'retreat' || key === 'after'
          ? END2 + 40
          : key === 'break'
            ? RISE2 + 1395
            : HIGH2 + 24,
  )
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p46/walks'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const g = surgeRun(key),
      s = g.p.night,
      f = s.storm
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(g.export()) + '\n')
    console.log(
      key,
      f.age / 60,
      s.wood,
      s.vale.stock,
      f.wet,
      f.meals,
      f.status,
      nearbyAction(g.p, g.map)?.type,
      defence(g.p)?.type,
    )
  }
}
