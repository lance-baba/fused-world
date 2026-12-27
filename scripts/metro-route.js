// Repeatable playthroughs use the same construction orders, costs and ticks
// as the UI. No simulation values are assigned by these routes.
import { colony, command, tick, plan } from '../src/civil/sim.js'
import { sites } from '../src/civil/land.js'
import { candidates, catalog, patterns, zones, discoveries, maxBlocks } from '../src/civil/frontier.js'
export function seconds(g, n = 1) {
  for (let s = 0; s < n * 20; s++) tick(g, null)
}
export function execute(g, sequence) {
  const c = g.city
  for (const k of sequence.split(' ').filter(Boolean)) {
    if (Number(k)) {
      seconds(g, Number(k))
      continue
    }
    let p
    for (let s = 0; ; s++) {
      let msg
      if (k === 'dam') msg = command(g, 'build', plan(k, sites[0], 2))
      else if (patterns[k] || catalog[k]) {
        p ??= patterns[k] ? zones(g, k)[0] : candidates(g, k)[0]
        if (!p) throw Error('No site for ' + k + ' at ' + c.nodes.length)
        msg = command(g, 'city', { op: patterns[k] ? 'pattern' : 'build', kind: k, q: p.q, r: p.r })
      } else if (discoveries[k]) msg = command(g, 'city', { op: 'learn', kind: k })
      else msg = command(g, 'city', { op: k })
      if (!msg) break
      if (s >= 550) throw Error(k + ' ' + msg)
      seconds(g)
    }
  }
  return g
}
export function opening(id = 0) {
  return execute(
    colony(id),
    'hub home garden ' + (id === 2 ? 'wind' : 'sun') + ' mill lab dam high mill line wind',
  )
}
export function capital(id = 0) {
  const g = execute(opening(id), 'town park coast lift arch open town')
  const project = ['levee breakwater', 'canopy', 'orbital'][id]
  return execute(g, project + ' fund fund fund 50')
}
export function metropolis(report = () => {}) {
  const g = execute(capital(), 'surge'),
    c = g.city
  const order = ['coast', 'park', 'town', 'town', 'park', 'town']
  const infill = ['wind', 'home', 'mill', 'garden', 'wind', 'levee', 'home', 'smelt', 'logic', 'wind', 'home']
  for (let i = 0; c.nodes.length < maxBlocks; i++) {
    const plan = order[i % order.length]
    execute(g, zones(g, plan).length ? plan : infill[i % infill.length])
    report(g)
  }
  for (let i = 0; i < 600 && c.industry.rank < 3; i++) {
    if (!c.industry.train) command(g, 'city', { op: 'train', run: 'fortify' })
    if (c.industry.run > 9 && !c.used) execute(g, 'shield')
    seconds(g)
    if (i % 10 === 0) report(g)
  }
  return g
}

// The playable rehearsal opens on the first full city, before a convoy is
// dispatched. Build this snapshot offline so a phone need not replay 23k ticks.
export function rehearsal() {
  let start
  metropolis((state) => {
    if (!start && state.city.nodes.length === maxBlocks) start = structuredClone(state)
  })
  while (start && start.wave < 7) seconds(start)
  if (!start || start.wave !== 7 || start.city.industry.train) throw Error('Missing the pre-crest checkpoint')
  return start
}
