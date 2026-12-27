// Input-only playthrough. All iron, wood and charcoal come from the walk.
import { windRun, runUntil } from './first-wind.js'
import { wait } from './first-night.js'
import { action, walk, face } from './second-flood.js'
import { airWindow, smithJob } from '../src/landing/forge.js'
import { distance } from '../src/landing/surface.js'
import { nearbyAction } from '../src/landing/night.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export function axeFirst(g) {
  if (smithJob(g.p, g.map, true)?.type !== 'edgeAxe') throw Error('missing axe choice')
  const input = g.input
  wait(g, 1, { ...input, build: true })
  while (g.p.night.work) wait(g, 1, input)
}
export function ironRun(key) {
  const g = windRun('meal'),
    s = g.p.night
  g.upgrade(true, true, true)
  wait(g, 2, g.input)
  const m = s.smith,
    rock = m.goal.n,
    kiln = m.forge.n
  const go = (n, r = 1.89, range = 3.75, pitch = 0.21) => {
    walk(g, n, r)
    face(g, n, range, pitch)
  }
  const atKiln = () => go(kiln, 2.12, 4, 0.17)
  const atRock = () => go(rock, 1.74)
  if (key === 'trail') return g
  action(g, 'provisions')
  atRock()
  if (key === 'vein') return g
  action(g, 'prospect')
  if (key === 'open') return g
  action(g, 'chip')
  action(g, 'chip')
  if (key === 'hard') return g
  atKiln()
  if (key === 'ring') return g
  action(g, 'stackKiln')
  if (key === 'kiln') return g
  action(g, 'fireOre')
  face(g, kiln, 3.49, 0.16)
  if (key === 'flame') return g
  action(g, 'stoke')
  if (key === 'blast') return g
  runUntil(g, () => airWindow(m) === 2)
  action(g, 'stoke')
  runUntil(g, () => m.hot)
  face(g, kiln, 3.72, 0.16)
  if (key === 'choice') return g
  if (key === 'axe') {
    axeFirst(g)
    return g
  }
  action(g, 'makePick')
  if (key === 'pick') return g
  atRock()
  if (key === 'core') return g
  action(g, 'dig')
  if (key === 'empty') return g
  atKiln()
  action(g, 'fireOre')
  runUntil(g, () => m.hot)
  if (key === 'second') return g
  action(g, 'edgeAxe')
  if (key === 'pair') return g
  go(m.goal.n, 1.81)
  action(g, 'prospect')
  action(g, 'dig')
  if (key === 'more') return g
  const trees = g.p.colliders.filter((c) => (c.wood || g.map.timber[c.id]) && !s.cut[c.id])
  const range = (c) => distance(c.n, g.p.n)
  go(trees.sort((a, b) => range(a) - range(b))[0].n, 1.2)
  if (key === 'tree') return g
  action(g, 'chop')
  atKiln()
  action(g, 'fireOre')
  runUntil(g, () => m.hot)
  action(g, 'cog')
  if (key === 'gear') return g
  walk(g, s.vale.edge)
  face(g, s.vale.field.n, 5.24, 0.24)
  if (key === 'replace') return g
  action(g, 'mountCog')
  face(g, s.vale.field.n, 5.24, 0.24)
  if (key === 'wheel') return g
  walk(g, s.vale.door)
  action(g, 'collect')
  walk(g, s.vale.edge)
  action(g, 'grind')
  face(g, s.vale.field.n, 5.24, 0.24)
  if (key === 'mill') return g
  runUntil(g, () => s.wind.ground === 2)
  if (key === 'done') return g
  if (key !== 'stock') throw Error('Unknown iron trail ' + key)
  go(m.goal.n, 1.75)
  action(g, 'dig')
  go(m.goal.n, 1.75)
  action(g, 'prospect')
  action(g, 'dig')
  atKiln()
  action(g, 'fireOre')
  runUntil(g, () => m.hot)
  action(g, 'bankIron')
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p471/walks'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const g = ironRun(key)
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(g.export()) + '\n')
    console.log(key, g.p.tick, g.p.night.wood, nearbyAction(g.p, g.map)?.type)
  }
}
