// Only the presentation clock accelerates. Every tide tick, yield and
// passenger movement still goes through Journey.advance and the same replay.
import { HZ } from './walk.js'
import { RISE, CREST, CLEAR } from './tide.js'
import { RISE2, HIGH2, FALL2, END2 } from './surge.js'
import { stage } from './vale.js'
import { airWindow } from './forge.js'
export function waitFor(p) {
  const s = p.night,
    a = s.launch,
    q = s.tide,
    v = s.vale,
    g = s.grid,
    f = s.storm,
    m = s.smith
  if (
    !s.haven ||
    s.sea?.passage ||
    s.sea?.here ||
    !q ||
    !s.done ||
    s.work ||
    a?.result ||
    Math.hypot(p.vx, p.vz) > 0.03 ||
    (!p.grounded && !p.swim)
  )
    return ''
  if (a?.active) {
    if (
      !a.people.every((c) => c.arrived) ||
      a.moor?.blocked ||
      (a.moor && a.age >= a.close && a.moor.limit - a.moor.wear < 6 * HZ)
    )
      return ''
    if (a.age >= a.open && a.age < a.close) return '放弃首班'
    if (a.age < a.open) return '首班'
    if (a.age >= a.close && a.age < a.late && a.expanded) return '末班'
    return ''
  }
  if (p.swim || s.haven.plan || v?.plan || m?.hot || (m && airWindow(m))) return ''
  if (g?.run) return g.read && g.age < g.eye - 4 * HZ ? '停风前' : ''
  if (f && !f.done) {
    if (f.age < RISE2 - 6 * HZ && f.signal) return '涨潮前'
    if (
      !f.breached &&
      !f.salted &&
      f.status === 'safe' &&
      !s.district?.homes.some((c) => c.phase === 'stuck' || c.phase === 'moving')
    ) {
      return f.age < HIGH2 ? '洪峰' : f.age < FALL2 ? '退潮' : f.age < END2 ? '岸边露出' : ''
    }
    return ''
  }
  if (q.age < CLEAR) {
    if (q.age < RISE) return q.rings || q.shell ? '潮声' : ''
    if (q.wet || q.lifted || !q.stock) return q.age < CREST ? '浪头' : '退潮'
    return ''
  }

  if (m?.remaining && !airWindow(m)) return m.remaining > 10 * HZ ? '橙火' : '出铁'
  if (a?.weld) return '封舱'
  if (s.wind?.grinding && !s.wind.folded) return '磨粉'
  if (q.beds.some((b) => !b.ripe)) return '抽穗'
  if (v && stage(v) > 0 && stage(v) < 3) return '麦熟'
  return ''
}
