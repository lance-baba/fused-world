import { arkRun, special, act } from './first-ark.js'
import { valeRun } from './first-vale.js'
import { ironRun } from './first-iron.js'
import { surgeRun, walk } from './second-flood.js'
import { wait } from './first-night.js'
import { extraJob } from '../src/landing/haven.js'
import { nearbyAction } from '../src/landing/night.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export function havenRun(key) {
  if (['lodge', 'mill'].includes(key)) return valeRun(key, special)
  const plot = ['plot', 'rain', 'post'].includes(key)
  if (!plot && key !== 'forge') return arkRun(key, true)
  const g = plot ? surgeRun('timber') : ironRun('second')
  g.upgrade(true, true, true, true, true, true)
  wait(g, 3, g.input)
  if (plot) {
    special(g, 'surveyLot')
    walk(g, g.site.at(4, -7))
    const cmd = g.input
    if (key === 'post') act(g, 'rotateLot', true)
    for (let j = 0; j < 48; j++) {
      wait(g, 2, { ...cmd, yaw: (((j + 6) % 48) * Math.PI) / 24, pitch: 0.49, range: 5.2 })
      const task = nearbyAction(g.p, g.map)
      if (!task?.reason && task.type === g.p.night.haven.plan) {
        if (key !== 'plot') act(g, task.type)
        return g
      }
    }
    throw Error('no site')
  }
  return g
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p489'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const t = havenRun(key),
      s = t.p.night,
      a = s.launch
    console.log(
      key,
      t.p.tick,
      nearbyAction(t.p, t.map)?.type,
      extraJob(t.p)?.type,
      a?.result?.kind,
      a?.moor,
      a?.people?.map((c) => c.boarded),
    )
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(t.export()) + '\n')
  }
}
