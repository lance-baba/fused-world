import { Expedition } from './record.js'
import { RATE } from './world.js'

// Private replay copy. Seeking never re-invokes the player or mutates either
// live world. Animation time and camera are absolute, not the host's RAF time.
export function reel(view) {
  let master
  return Object.freeze({
    load(data) {
      master = Expedition.read(data)
      return master.state.tick
    },
    shoot(tick, event) {
      if (!master) throw Error('先载入勘测记录')
      const anchor = master.events.find((e) => e.id === event)
      if (!anchor || anchor.cell === null) throw Error('没有这个地表镜头')
      const s = master.fork(tick).state
      view.set({ surface: s, probe: anchor.cell, marker: s.marker, sea: s.sea, reset: true })
      view.draw(tick / RATE)
      return { tick, cell: anchor.cell, sea: s.sea, wet: s.marker?.wet ?? null, ...view.metrics }
    },
  })
}
