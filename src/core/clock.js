import { Session } from './session.js'
let live, review
self.onmessage = ({ data: m }) => {
  try {
    let events = []
    if (m.type === 'new') {
      live = new Session(m.seed)
      review = null
    }
    if (m.type === 'load') {
      const r = Session.read(m.take)
      if (m.live) live = r
      else review = r
    }
    if (m.type === 'leave') review = null
    if (m.type === 'step' && !review) {
      for (let i = 0; i < m.count; i++) events.push(...live.step(i === 0 ? m.action : null))
    }
    const run = review || live
    if (m.type === 'export') return postMessage({ take: run.export(), save: m.save })
    if (m.type === 'load') events = run.events
    postMessage({ op: m.type, state: review ? review.at(m.tick ?? 0) : live.state, events })
  } catch (err) {
    postMessage({ op: m.type, error: err.message })
  }
}
