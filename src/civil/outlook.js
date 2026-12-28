// Branch at the current tick, run the real hydrology and economy in private,
// then discard the branch. Only the player's chosen command can go back.
import { command, check, plan, tick, onset, labels, gates, basinFill } from './sim.js'
import { routes } from './voyage.js'
import { sites } from './land.js'
import { dt } from './pilot.js'

export function scenarios(g, proposal = null, power = false) {
  if (power && g.voyage && g.mine) {
    const wet = g.gate === 0 && g.works.some((w) => w.type === 'dam' || w.type === 'cut')
    return routes.flatMap((title, route) =>
      route === 0 || (route === 3 ? g.voyage.fuel < 100 : wet) ? [{ title, route }] : [],
    )
  }
  const base = { title: '维持现状' }
  if (proposal && !check(g, proposal)) {
    const label =
      proposal.type === 'dam'
        ? proposal.z === 144
          ? '下坝'
          : '上坝'
        : proposal.type === 'cut'
          ? '开渠'
          : labels[proposal.type]
    return [base, { title: label + ' ' + proposal.cost + ' 石', build: proposal }]
  }
  if (g.wall || g.dig) return gates.map((title, gate) => ({ title, gate }))
  if (g.job) return [base, { title: g.pause ? '恢复施工' : '暂停施工', pause: !g.pause }]
  const list = [base]
  for (const [title, build] of [
    ['下坝', plan('dam', sites[0])],
    ['开渠', plan('cut', sites[2])],
  ]) {
    if (g.voyage?.chart === 1 && build.type === 'dam') Object.assign(build, plan('dam', sites[1]))
    if (!g.mine || !check(g, build))
      list.push({
        title: (g.voyage?.chart === 1 && build.type === 'dam' ? '上坝' : title) + ' ' + build.cost + ' 石',
        build,
      })
  }
  return list
}

// Dispatch through the same validation and replay log as the live controls.
export function issue(g, choice) {
  if (!g.mine) return '先选矿点，再调度工程'
  if (choice.at != null) return command(g, 'program', { route: choice.route, at: choice.at })
  if (choice.route != null && choice.route !== g.voyage?.mode) return command(g, 'route', choice.route)
  if (choice.build) return command(g, 'build', choice.build)
  if (choice.pause != null && g.job && choice.pause !== g.pause) return command(g, 'pause')
  if (choice.gate != null && choice.gate !== g.gate && gates[choice.gate]) {
    const turns = (choice.gate - g.gate + 3) % 3
    for (let i = 0; i < turns; i++) {
      const error = command(g, 'gate')
      if (error) return error
    }
  }
  return ''
}

// Jobs, freight and the relay evolve in place. The flight log and completed
// works are never edited during a forecast. Keep just one sample per second.
export function sample(s) {
  return {
    ...s,
    ...(s.city && {
      city: {
        ...s.city,
        industry: { ...s.city.industry },
        legacy: { ...s.city.legacy },
        nodes: s.city.nodes.map((n) => ({ ...n })),
      },
    }),
    ...(s.voyage && { voyage: { ...s.voyage } }),
    job: s.job && { ...s.job },
    freight: s.freight && { ...s.freight },
    relay: s.relay && { ...s.relay },
    wall: s.wall && { ...s.wall },
    works: s.works.slice(),
    report: s.report.slice(),
  }
}
export function forecast(g, choice) {
  if (g.voyage?.end) throw Error('航程已结束')
  const branch = JSON.parse(JSON.stringify(g))
  if (!branch.mine) {
    if (!branch.drone) command(branch, 'fly')
    if (!branch.scan) command(branch, 'scan')
    command(branch, 'mine', 1)
  }
  const error = issue(branch, choice)
  if (error) throw Error(error)
  const start = g.tick,
    frames = []
  const rise = onset(g)
  let maxSpill = 0,
    firstSpill = null,
    lakeFull = null,
    road = null
  do {
    if ((branch.tick - start) % 20 === 0) frames.push(sample(branch))
    if (branch.spill > 0.01 && firstSpill === null) firstSpill = branch.tick
    if (branch.pool >= 8 && road === null) road = branch.tick
    if (lakeFull === null && branch.retained && basinFill(branch) >= 1) lakeFull = branch.tick
    maxSpill = Math.max(maxSpill, branch.spill)
    tick(branch, null)
  } while (branch.wave === g.wave && branch.tick - start < 5100)
  if (branch.wave === g.wave) throw Error('本汛时间异常')
  const at = (seconds) => Math.max(0, Math.min(frames.length - 1, Math.round(rise + seconds - g.clock)))
  // Storage can postpone the highest stage beyond the incoming crest.
  // Keep ties close to the incoming peak on a long regulated plateau.
  function highPoint(from, to, centre) {
    let best = at(centre)
    for (let i = at(from); i <= at(to); i++) {
      const diff = frames[i].level - frames[best].level
      if (diff > 0 || (diff === 0 && Math.abs(i - at(centre)) < Math.abs(best - at(centre)))) best = i
    }
    return best
  }
  return {
    frames,
    report: branch.report[0],
    first: highPoint(0, 34, 21),
    second: highPoint(35, 103, 62),
    spill: maxSpill,
    firstSpill,
    lakeFull,
    road,
    end: branch.tick,
    nextState: branch,
  }
}

// Carry storage, stranded stock, the customer's chosen order and the
// remaining grain into the second flood. Never issue an order twice.
export function continuation(previous) {
  const next = forecast(previous.nextState, {})
  return { ...next, priorLoss: previous.report.loss }
}

export const moment = (origin, frame) => Math.round((frame.tick - origin.tick) * dt)
