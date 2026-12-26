// Ordinary feet, camera and interaction edges. No direct edits to simulation,
// materials, clock, position or the resident's route.
import { wait, approach } from './first-night.js'
import { action, walk, face, drill, toHaven, back, surgeRun, until } from './second-flood.js'
import { END2, HIGH2 } from '../src/landing/surge.js'
import { nearbyAction } from '../src/landing/night.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export function enter(g) {
  g.upgrade(true)
  wait(g, 2, g.input)
  return g
}
export function visit(g, a) {
  walk(g, a.n, 1.49)
  face(g, a.n, 4.75, 0.18)
}
export function moveRun(key) {
  if (['rescue', 'rafts', 'tow', 'release'].includes(key)) {
    const g = enter(surgeRun('rope')),
      s = g.p.night
    action(g, 'launch')
    wait(g, 168)
    const [carpenter, weaver] = s.district.homes
    if (key === 'rafts') {
      face(g, weaver.n, 6.1, 0.35)
      return g
    }
    visit(g, carpenter)
    if (key === 'rescue') return g
    action(g, 'tow')
    if (key === 'release') {
      wait(g, 79, g.input)
      return g
    }
    visit(g, weaver)
    action(g, 'tow')
    until(g, END2)
    return g
  }
  const g = enter(drill()),
    s = g.p.night,
    v = s.vale,
    at = g.site.at
  // Pass the occupied workshop on the east side to fetch spring water.
  const route = [
    [4.98, -4.64],
    [5.04, -1.05],
    [2, 1],
  ]
  for (const point of route) walk(g, at(...point))
  approach(g, 'spring')
  action(g, 'water')
  for (const point of route.reverse()) walk(g, at(...point))
  walk(g, at(1.4, -8.86))
  action(g, 'irrigate')
  walk(g, v.door)
  until(g, 54 * 60)
  const [carpenter, weaver] = s.district.homes
  if (key === 'old') {
    face(g, carpenter.old.n, 6.26, 0.3)
    return g
  }
  if (key === 'pack' || key === 'depart') {
    walk(g, at(3.24, -4.65))
    face(g, carpenter.n, 4.2, 0.22)
    if (key === 'depart') {
      action(g, 'packTools')
      wait(g, 70, g.input)
    }
    return g
  }
  visit(g, carpenter)
  action(g, 'packTools')
  if (key === 'walk') {
    walk(g, at(5.6, -4.4))
    wait(g, 97)
    face(g, carpenter.n, 5.3, 0.242)
    return g
  }
  visit(g, weaver)
  action(g, 'packCloth')
  walk(g, v.door)
  action(g, 'collect')
  toHaven(g)
  action(g, 'provision')
  if (key === 'refuge') {
    walk(g, at(13.3, -10.6))
    face(g, s.storm.haven.n, 7.2, 0.39)
    until(g, HIGH2)
    return g
  }
  back(g)
  action(g, 'collect')
  toHaven(g)
  until(g, END2)
  visit(g, carpenter)
  if (key === 'build') return g
  action(g, 'joinery')
  if (key === 'timber') {
    face(g, carpenter.lot.n, 5.7, 0.25)
    return g
  }
  walk(g, at(13, -12))
  visit(g, weaver)
  if (key === 'cloth') return g
  action(g, 'weaving')
  if (key === 'light') {
    wait(g, 44, g.input)
    return g
  }
  wait(g, 260)
  if (key === 'home') {
    walk(g, at(13.3, -10.6))
    face(g, s.storm.haven.n, 7.45, 0.31)
    wait(g, 188, g.input)
  } else face(g, weaver.lot.n, 4.1, 0.22)
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p461/walks'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const g = moveRun(key),
      s = g.p.night
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(g.export()) + '\n')
    console.log(
      key,
      s.storm.age / 60,
      s.wood,
      s.vale.stock,
      s.district.homes.map((a) => [a.phase, a.cargo]),
      nearbyAction(g.p, g.map)?.type,
    )
  }
}
