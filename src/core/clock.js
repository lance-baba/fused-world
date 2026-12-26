import { Session } from './session.js'
import { advance } from './basin.js'
import { visibleState } from './life.js'
let live, review, cursor
// During playback cache the previous point on this read-only timeline.
// Long jumps still restore a checkpoint. The live simulation never shares it.
function seek(tick) {
  if (!cursor || tick < cursor.tick || tick > cursor.tick + 25) cursor = review.at(tick)
  else {
    let index = review.actions.findIndex((a) => a.tick >= cursor.tick)
    while (cursor.tick < tick)
      advance(cursor, review.actions[index]?.tick === cursor.tick ? review.actions[index++] : null)
  }
  return cursor
}
self.onmessage = ({ data: m }) => {
  try {
    let events = []
    if (m.type === 'new') {
      live = new Session(m.seed)
      review = null
    }
    if (m.type === 'load') {
      const r = m.live ? Session.resume(m.take) : Session.read(m.take)
      if (m.live) live = r
      else {
        review = r
        cursor = null
      }
    }
    if (m.type === 'recall') {
      review = live
      cursor = null
    }
    if (m.type === 'leave') {
      review = null
      cursor = null
    }
    if (m.type === 'step' && !review) {
      for (let i = 0; i < m.count; i++) events.push(...live.step(i === 0 ? m.action : null))
    }
    const run = review || live
    if (m.type === 'export') return postMessage({ take: run.export(), save: m.save })
    if (m.type === 'load') events = run.events
    postMessage({ op: m.type, state: visibleState(review ? seek(m.tick ?? 0) : live.state), events })
  } catch (err) {
    postMessage({ op: m.type, error: err.message })
  }
}
