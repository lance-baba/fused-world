import { Worker } from 'node:worker_threads'
import { pathToFileURL } from 'node:url'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { channel } from '../src/player/port.js'
import { Expedition } from '../src/land/record.js'
import { RATE, DAY } from '../src/land/world.js'

export async function survey(seed) {
  const session = new Expedition(seed, 'survival')
  const worker = new Worker(new URL('./land-player.js', import.meta.url))
  try {
    const choose = channel(worker, 'survey', 0)
    for (let tick = 0; tick < DAY; tick += RATE) {
      session.run(tick)
      const seen = session.observe()
      const cmd = await choose(seen)
      session.step(cmd, 'pilot')
    }
    return session.run(DAY).export()
  } finally {
    await worker.terminate()
  }
}

// Only the production side sees the full journal. Camera anchors are world
// sites, never UI pixels. No claims about motives or future events.
export function shots(take) {
  const run = Expedition.read(take)
  const byId = new Map(run.events.map((e) => [e.id, e]))
  return run.events
    .filter((e) => ['mark', 'covered', 'exposed', 'raise', 'lower'].includes(e.type))
    .map((e) => {
      const cause = byId.get(e.cause)
      return {
        event: e.id,
        type: e.type,
        cell: e.cell,
        from: Math.max(0, e.tick - 2 * RATE),
        to: Math.min(run.state.tick, e.tick + 3 * RATE),
        evidence: cause ? [cause.id, e.id] : [e.id],
      }
    })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [out = 'local/land', input = '42'] = process.argv.slice(2)
  const take = /^\d+$/.test(input) ? await survey(Number(input)) : JSON.parse(readFileSync(input, 'utf8'))
  const cuts = shots(take)
  mkdirSync(out, { recursive: true })
  for (const [file, value] of [
    ['planet.json', take],
    ['shots.json', cuts],
  ]) {
    writeFileSync(join(out, file), JSON.stringify(value, null, 2) + '\n')
  }
  console.log(out, take.end, 'ticks,', take.actions.length, 'actions,', cuts.length, 'shots')
}
