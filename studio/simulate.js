import { Worker } from 'node:worker_threads'
import { channel } from '../src/player/port.js'
import { play } from '../src/player/play.js'
export async function simulate(options) {
  const mind = new Worker(new URL('./mind.js', import.meta.url), { env: {}, execArgv: [] })
  try {
    const ask = channel(mind, options.profile, options.variation)
    const crash = new Promise((_, fail) => mind.once('error', fail))
    return await Promise.race([play(options, ask), crash])
  } finally {
    await mind.terminate()
  }
}
