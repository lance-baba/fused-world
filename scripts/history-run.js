import { Session } from '../src/core/session.js'
import { plots, quote } from '../src/core/basin.js'
// Cross-engine regression, no production hooks. Compare every 600-step
// state in full. A compact per-tick fingerprint covers movement in between.
export function historyRun(seed) {
  const r = new Session(seed),
    trail = new Uint32Array(10000)
  const begin = performance.now()
  for (let step = 0; step < trail.length; step++) {
    const s = r.state,
      id = (step / 200 + seed) % plots.length
    const action =
      step % 200 === 0 && !quote(s, id)
        ? { type: 'build', plot: id }
        : step % 1541 === 0
          ? { type: 'reserve' }
          : null
    const events = r.step(action)
    let trace = (s.water * 1024 + s.wood.length) * 8 + s.level
    for (const p of s.people) {
      trace = Math.imul(trace, 31) + p.x
      trace = Math.imul(trace, 31) + p.z
      trace = Math.imul(trace, 31) + p.load + p.wait * 17
    }
    for (const m of s.minds)
      trace =
        Math.imul(trace, 31) +
        m.worry +
        m.lonely * 101 +
        m.tired * 10201 +
        m.wonder * 1030301 +
        m.joy * 104060401
    trail[step] = trace + events.length
  }
  const ms = performance.now() - begin
  const take = r.export()
  const copy = Session.read(take)
  if (JSON.stringify(copy.state) !== JSON.stringify(r.state)) throw Error('restore failed ' + seed)
  return {
    trail: [...trail],
    actions: take.actions,
    events: take.events,
    snapshots: r.snapshots,
    final: r.state,
    ms,
  }
}
