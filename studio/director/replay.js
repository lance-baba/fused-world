// Fork a disposable copy *before* one decision. Both paths replay the same inputs.
import { advance, create } from '../../src/core/basin.js'

export function replay(take, omit = null, anchor = null) {
  const { seed, version, since, aware, actions, end } = take
  const s = anchor ? structuredClone(anchor) : create(seed, version, since, aware)
  let next = 0
  while (next < actions.length && actions[next].tick < s.tick) next++
  return {
    s,
    step() {
      if (s.tick >= end) throw Error('超出录制范围')
      if (omit && s.tick === omit.tick) {
        const m = s.minds?.[omit.who]
        if (m?.grateful?.id !== omit.cause || !m?.grateful) throw Error('找不到对照所需的记忆')
        m.grateful = null
      }
      return advance(s, actions[next]?.tick === s.tick ? actions[next++] : null)
    },
    seek(tick) {
      if (!Number.isInteger(tick) || tick < s.tick || tick > end) throw Error('无效的正向定位')
      while (s.tick < tick) this.step()
      return s
    },
  }
}
