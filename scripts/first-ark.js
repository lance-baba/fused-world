// A continuous route from the first night on the ridge. No inventory,
// positions or timers are assigned by the walk.
import { gridRun } from './first-grid.js'
import { wait } from './first-night.js'
import { walk, face } from './second-flood.js'
import { nearbyAction, secondaryAction } from '../src/landing/night.js'
import { HZ } from '../src/landing/walk.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function act(t, name, alt = false) {
  const job = (alt ? secondaryAction : nearbyAction)(t.p, t.map)
  if (job?.type !== name || job.reason)
    throw Error('wanted ' + name + ', got ' + job?.type + ' ' + job?.reason + ' at ' + t.p.tick)
  const neutral = t.input
  wait(t, 1, { ...neutral, [alt ? 'build' : 'use']: true })
  while (t.p.night.work) wait(t, 1, neutral)
  if (!t.p.events.slice(-5).some((e) => e.type === name)) throw Error('cancelled ' + name)
}
export function until(t, sec) {
  const d = Math.floor(sec * HZ) - t.p.night.launch.age
  if (d < 0) throw Error('late by ' + -d)
  wait(t, d, t.input)
}
import { extraJob } from '../src/landing/haven.js'
export function special(t, name) {
  const cmd = t.input,
    job = extraJob(t.p)
  if (job?.type !== name || job.reason)
    throw Error('wanted ' + name + ' got ' + job?.type + '/' + job?.reason)
  wait(t, 1, { ...cmd, extra: true })
  while (t.p.night.work) wait(t, 1, cmd)
  if (!t.p.events.slice(-6).some((e) => e.type === name)) throw Error('cancelled ' + name)
}
export function arkRun(key, modern = false) {
  const t = gridRun('win'),
    s = t.p.night,
    v = s.vale,
    at = t.site.at
  t.upgrade(true, true, true, true, true, modern)
  wait(t, 4, t.input)
  const a = s.launch
  const point = (x, z) => walk(t, at(x, z))
  const visit = (o, r = 1.85, lens = 4.6, pitch = 0.16) => {
    walk(t, o.n, r)
    face(t, o.n, lens, pitch)
  }
  const pad = () => visit(a.pad, 2.79, 7.9, -0.165)
  point(13.3, -10.6)
  visit(s.tide.ridge)
  if (key === 'chart') return t
  act(t, 'decode')
  if (key === 'route') return t
  point(5.04, -1.05)
  point(2, 1)
  visit(s.nodes[0], 2.22)
  if (key === 'pod') return t
  act(t, 'recoverCore')
  point(2, 1)
  if (!['early', 'alone', 'plain'].includes(key)) {
    visit(s.tide.store, 1.96)
    if (key === 'seed') return t
    act(t, 'seedCase')
    point(2, 1)
  }
  point(5.04, -1.05)
  point(4.99, -4.64)
  point(5.6, -9)
  visit(s.smith.forge, 2.12)
  if (key === 'kiln') return t
  act(t, 'anneal')
  point(5.6, -9)
  walk(t, v.edge)
  face(t, v.field.n)
  if (key === 'drive') return t
  act(t, 'fuel')
  act(t, 'stow')
  point(7.2, -7.9)
  pad()
  if (key === 'frame') return t
  act(t, 'slipway')
  if (key === 'weld') {
    wait(t, 3 * HZ, t.input)
    return t
  }
  wait(t, 9 * HZ, t.input)
  for (let i = 0; i < 60 * 45 && nearbyAction(t.p, t.map)?.reason; i++) wait(t, 1, t.input)
  if (key === 'ready') return t
  if (modern && ['storm', 'flag', 'window', 'crew'].includes(key)) special(t, 'bindFlag')
  if (key === 'flag') return t
  const fast = ['storm', 'fast', 'surge', 'late', 'lost', 'adrift', 'orbit', 'fire'].includes(key)
  act(t, fast ? 'tempest' : 'departure', fast)
  if (key === 'alarm') return t
  if (key === 'lost') {
    until(t, a.deadline / HZ + 1)
    wait(t, 9 * HZ)
    return t
  }
  if (key !== 'alone') {
    if (!s.haven?.flag && key !== 'early') {
      point(7.2, -7.9)
      visit(a.people[0], 1.94)
      if (key === 'adrift') {
        until(t, 31)
        return t
      }
      if (key === 'late') until(t, 31)
      act(t, a.people[0].lift ? 'towCrew' : 'guideCrew')
      point(7.2, -7.9)
    }
    visit(s.storm.haven, 1.96, 6.7, 0.03)
    act(t, 'callCrew', nearbyAction(t.p, t.map)?.type !== 'callCrew')
    if (key === 'rescue') {
      wait(t, 45, t.input)
      return t
    }
    pad()
  }
  if (!['early', 'alone', 'one'].includes(key)) {
    if (a.age < a.close + HZ) until(t, a.close / HZ + 1)
    if (key === 'surge') return t
    act(t, 'expand', true)
    if (a.moor) {
      until(t, (a.close + 5 * HZ) / HZ)
      if (key === 'storm') return t
      until(t, (a.late - 5 * HZ) / HZ)
      special(t, 'pumpDeck')
    }
    until(t, a.late / HZ + 1)
  } else until(t, a.open / HZ + 2)
  if (key === 'fast' || key === 'window') return t
  act(t, 'ignite')
  wait(t, key === 'fire' ? 130 : key === 'orbit' ? 520 : 750, t.input)
  return t
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2] || 'local/p48/walks'
  mkdirSync(dir, { recursive: true })
  for (const key of process.argv.slice(3)) {
    const t = arkRun(key),
      a = t.p.night.launch
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(t.export()) + '\n')
    console.log(
      key,
      t.p.tick,
      nearbyAction(t.p, t.map)?.type,
      a.age,
      a.result,
      a.people?.map((c) => [c.path.length, c.boarded]),
    )
  }
}
