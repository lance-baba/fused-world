import { Expedition } from './record.js'
import { dryCount } from './world.js'

// Public rendering data travels separately from the small observation for
// decision workers. No GL context, wall clock or camera in the simulation.
const sessions = new Map()
let run
self.onmessage = ({ data: m }) => {
  try {
    let reset = false
    let patch = false
    if (m.type === 'open') {
      if (!sessions.has(m.mode)) sessions.set(m.mode, new Expedition(m.seed, m.mode))
      run = sessions.get(m.mode)
      reset = true
    } else if (m.type === 'load') {
      const next = Expedition.read(m.take)
      sessions.set(next.state.mode, next)
      run = next
      reset = true
    } else if (m.type === 'save') {
      return self.postMessage({ take: run.export() })
    } else if (m.type === 'command') {
      if (m.mode !== run.state.mode || m.turn !== run.state.tick) throw Error('观测已过期，请重试')
      run.step(m.cmd)
      patch = ['raise', 'lower', 'take'].includes(m.cmd.type)
    } else if (m.type === 'time' && Number.isInteger(m.steps) && m.steps > 0 && m.steps <= 40) {
      run.run(run.state.tick + m.steps)
    } else throw Error('时钟指令无效')
    const s = run.state
    const { mode, tick, sea, probe, marker, height, spill, timber, ore, revision } = s
    self.postMessage({
      reset,
      mode,
      tick,
      sea,
      probe,
      marker,
      revision,
      dry: dryCount(s),
      seen: run.observe(),
      ...(reset || patch ? { surface: { height, spill, timber, ore } } : {}),
    })
  } catch (e) {
    self.postMessage({ error: e.message })
  }
}
