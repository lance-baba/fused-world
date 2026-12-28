// One source of truth for the build card, industry trial and interactive forecast.
// Cache sparse checkpoints only for the active inspection. A 240-block city need
// not stay in memory once per second, and seeking never replays an entire flood.
import { command, tick } from './sim.js'
import { sample } from './outlook.js'
import { canPlace, survey, neighbour, plotPrice, plinthCost, defended, maxBlocks } from './frontier.js'

export function projectFlood(g, order, detail = false) {
  if (!g.city || !g.mine) return { error: '请先选定主控塔' }
  const branch = JSON.parse(JSON.stringify(g))
  if (order) {
    const error = command(branch, 'city', order)
    if (error) return { error }
  }
  const c = branch.city,
    wet = new Uint8Array(c.nodes.length)
  const first = detail && new Int32Array(wet.length).fill(-1)
  const intervals = detail && Array.from(wet, () => [])
  const cut = detail && new Uint8Array(wet.length)
  const frames = [],
    points = []
  let lowest = c.live,
    peak = 0
  const mark = () => {
    for (let i = 0; i < wet.length; i++) {
      const n = c.nodes[i]
      if (detail && Boolean(intervals[i].length % 2) !== Boolean(n.wetNow)) intervals[i].push(branch.tick - g.tick)
      if (n.wetNow) {
        wet[i] = 1
        if (detail && first[i] < 0) first[i] = branch.tick - g.tick
      } else if (detail && !n.linked) cut[i] = 1
    }
  }
  const record = () => {
    if (!frames.length || branch.level > frames[peak].level) peak = frames.length
    const index = frames.length
    if (!(index % 16)) points.push(sample(branch))
    frames.push({ tick: branch.tick, level: branch.level })
  }
  if (detail) {
    mark()
    record()
  }
  while (branch.wave === g.wave) {
    tick(branch, null)
    lowest = Math.min(lowest, c.live)
    if (c.last === branch.tick) mark()
    if (detail && ((branch.tick - g.tick) % 20 === 0 || branch.wave !== g.wave)) record()
  }
  const result = { ...branch.report[0], lowest, wet }
  if (!detail) return result
  function seek(i, previous) {
    if (!Number.isInteger(i) || !frames[i]) throw RangeError('未知时刻')
    // The UI can progressively advance its private playback cursor. On a
    // reverse drag or a long skip, resume from the nearest earlier checkpoint.
    const checkpoint = points[Math.floor(i / 16)]
    const scene =
      previous && previous.tick >= checkpoint.tick && previous.tick <= frames[i].tick
        ? previous
        : sample(checkpoint)
    while (scene.tick < frames[i].tick) tick(scene, null)
    return scene
  }
  return { ...result, first, cut, intervals, frames, crest: peak, seek }
}

export function interventions(g, index, base) {
  const c = g.city,
    n = c.nodes[index],
    { q, r } = n
  const raise = {
    order: { op: 'raise', q, r },
    cost: plinthCost,
    reason: n.kind === 'hub' ? '主控塔已在高台' : n.raised || n.kind === 'levee' ? '已在高台' : '',
  }
  const sites = []
  if (c.nodes.length < maxBlocks) {
    for (const p of survey(c.planet)) {
      if (!neighbour(n, p) || canPlace(g, 'levee', p, true)) continue
      const cover = c.nodes.reduce(
        (count, t, i) => count + Number(base.wet[i] && neighbour(p, t) && !defended(c, t)),
        0,
      )
      sites.push({ order: { op: 'build', kind: 'levee', q: p.q, r: p.r }, cost: plotPrice('levee', p), cover })
    }
  }
  sites.sort(
    (a, b) => Number(a.cost > g.stock) - Number(b.cost > g.stock) || b.cover - a.cover || a.cost - b.cost,
  )
  return { raise, sites }
}

// The session owns a read-only forecast. The sole write to the live world
// is a validated order on confirmation, never a future state or a cached cost.
export function patrol(g) {
  const base = projectFlood(g, null, true)
  if (base.error) throw Error(base.error)
  const start = [g.tick, g.wave, g.key, g.stock].join('/')
  let pending = null,
    done = false,
    recent = null
  const route = g.city.nodes.map((_, i) => i).filter((i) => base.wet[i] || base.cut[i])
  route.sort(
    (a, b) =>
      base.wet[b] - base.wet[a] ||
      g.city.nodes[b].people - g.city.nodes[a].people ||
      base.first[a] - base.first[b],
  )
  return {
    base,
    route,
    options: (i) => interventions(g, i, base),
    tryOrder(option) {
      pending = null
      if (!option) return base
      if (option.reason) return { error: option.reason }
      const order = { ...option.order }
      const signature = JSON.stringify(order)
      const after = recent?.signature === signature ? recent.after : projectFlood(g, order, true)
      if (!after.error) {
        recent = { signature, after }
        pending = order
      }
      return after
    },
    confirm() {
      if (done || !pending) return '请先试算方案'
      if (start !== [g.tick, g.wave, g.key, g.stock].join('/')) return '城况有变化，请重新预演'
      const error = command(g, 'city', pending)
      if (!error) done = true
      return error
    },
  }
}
