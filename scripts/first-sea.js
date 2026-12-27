import { trip, complete, wait } from './first-night.js'
import { act, special } from './first-ark.js'
import { face, walk } from './second-flood.js'
import { tile, beat, activePort } from '../src/landing/shoal.js'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
export function seaRun(key) {
  const g = trip(42, true)
  g.upgrade(true, true, true, true, true, true)
  g.seaAt = 0
  if (key === 'gate') {
    wait(g, 65, { pitch: 0.078, range: 5.15 })
    return g
  }
  complete(g, 'pod')
  return circuit(g, key)
}
export function circuit(g, key = 'return') {
  const sea = g.p.night.sea
  walk(g, g.site.at(0, 1))
  walk(g, sea.ports[0].jetty.n, 2.6)
  face(g, sea.ports[0].jetty.n, 4.5, 0.06)
  if (key === 'departure') return g
  for (let id = 1; id <= 4; id++) {
    special(g, 'boardRay')
    const a = sea.passage
    if (key === 'flight' && id === 1) {
      wait(g, Math.round(a.total * 0.56), g.input)
      return g
    }
    if (key === 'arrival' && id === 1) {
      wait(g, Math.round(a.total * 0.825), g.input)
      return g
    }
    wait(g, a.total, g.input)
    const o = activePort(g.p)
    if (o.id !== id) throw Error('off course')
    const look = (x = 0, z = 5) => face(g, tile(o, x, z), 5.3, 0.079)
    const go = (x, z, d = 0.42) => walk(g, tile(o, x, z), d)
    look()
    if (key === 'city' + id) return g
    if (id === 1) {
      go(-4, 0)
      look(-5, 1)
      if (key === 'calf') return g
      act(g, 'lureCalf')
      for (let i = 1; i <= 12; i++) {
        go(-4 + i / 3, i * 0.57, 0.28)
        wait(g, 6, g.input)
      }
      wait(g, 90, g.input)
      look(0, 9)
      if (key === 'rescue') return g
      if (['garden', 'reunion', 'horn'].includes(key)) {
        go(0, 13)
        for (let i = 1; i < o.reef.length; i += 4) {
          walk(g, o.reef[i].n, 0.4)
          if (key === 'garden' && i >= 20) {
            face(g, o.reef[i + 8].n, 5.8, 0.129)
            return g
          }
        }
        walk(g, o.reef.at(-1).n, 0.67)
        face(g, tile(o, o.shell.x + 12, o.shell.z + 9), 4.7, -0.044)
        if (key === 'horn') return g
        act(g, 'singShell')
        wait(g, 296, g.input)
        return g
      }
    }
    if (id === 2) {
      go(0, 3.22)
      look()
      act(g, 'windKiln')
    }
    if (id === 3) {
      for (const i of [1, 0, 2]) {
        const c = o.stops[i]
        go(c.x, c.z, 1.42)
        look(c.x, c.z)
        act(g, 'pollinate')
      }
    }
    if (id === 4) {
      go(0, 2.49)
      look()
      while (!beat(g.p)) wait(g, 1, g.input)
      act(g, 'tuneBeacon')
    }
    if (!o.done) throw Error('unfinished ' + id)
    go(0, -10)
    look()
  }
  special(g, 'boardRay')
  wait(g, sea.passage.total + 2, g.input)
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/shoal'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const g = seaRun(key)
    console.log(
      key,
      g.p.tick,
      g.p.night.sea.ports.map((o) => o.done),
      g.p.travel,
    )
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(g.export()) + '\n')
  }
}
