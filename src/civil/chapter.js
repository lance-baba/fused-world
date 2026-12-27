// Non-rendering chapter controls. Fast advance stops at the first decision
// point and executes the same 50 ms simulation steps as live play.
import { voyage, command, tick, onset, restore, check, plan, labels } from './sim.js'
import { ready, support, parts, medal, pad } from './voyage.js'
import { land, towns } from './land.js'

export const chapterKey = 'tiny.civil.voyage.1.'
export function openChapter(chart = 0) {
  const g = voyage(chart)
  command(g, 'fly')
  framePad(g)
  return g
}
export function followOn(g) {
  if (g.voyage?.end !== 'orbit') throw Error('种子舰尚未入轨')
  const next = openChapter(1 - g.voyage.chart)
  next.voyage.link = support(g)
  return next
}
export function framePad(g) {
  if (!g.drone) command(g, 'fly')
  Object.assign(g.d, { x: pad.x, z: pad.z, yaw: 0.64, pitch: 0.28, range: 81, vx: 0, vz: 0 })
}
export function checkpoint(book, g) {
  if (!g.voyage || !g.mine || g.wave > 3 || g.voyage.end) return
  book.splice(g.wave - 1, book.length, JSON.stringify(g))
}
export function rewind(book, wave, chart) {
  const g = restore(book[wave - 1])
  if (g.voyage?.chart !== chart || g.wave !== wave || g.voyage.end || !g.mine || g.clock !== 0)
    throw Error('汛前记录异常')
  book.length = wave
  return g
}
export function record(records, g) {
  const a = g.voyage
  if (a?.end !== 'orbit') return
  const slot = a.chart + (a.link ? 2 : 0)
  const old = records[slot]
  const launched = { stars: medal(g), ticks: a.finish, engine: a.engine }
  if (!old || launched.stars > old.stars || (launched.stars === old.stars && launched.ticks < old.ticks))
    records[slot] = launched
}
export function jobName(j) {
  return j.type === 'ship' ? parts[j.size] : labels[j.type]
}

const judgements = [
  [-8, '洪水将至'],
  [20, '初浪抵达'],
  [36, '两峰之间'],
  [54, '主峰将至'],
  [82, '洪峰退去'],
]
export function stepChapter(g, v = null) {
  const a = g.voyage
  if (a.end || !g.mine) {
    tick(g, v)
    return ''
  }
  const w = g.wave,
    j = g.job,
    spill = g.spill > 0.05,
    danger = g.level,
    charge = a.fuel,
    safe = g.evac === 0,
    can = ready(g)
  const scheduled = a.at === g.tick
  const time = g.clock - onset(g)
  tick(g, v)
  if (g.wave !== w) return '汛末'
  if (scheduled) return a.spent ? '应急泵按计划启动 · 护港 22 秒' : '预排失效 · 此时还没有 12 能'
  if (!can && ready(g)) return '种子舰已就绪 · 可点火或留守'
  if (j && !g.job) return j.type === 'ship' && !j.size ? '船体修复完成 · 选择机芯' : jobName(j) + '完工'
  if (a.fuel === 100 && charge < 100) return '已充满 · 自动恢复供城'
  if (g.spill > 0.05 && !spill && !g.evac) return '水库溢流 · 可启应急泵'
  if (danger < 5.3 && g.level >= 5.3 && !g.evac)
    return g.wall && g.flow <= 5.61 && !g.spill ? '水坝正在限流 · 港口暂时安全' : '逼近警戒线 · 留意港区'
  if (safe && g.evac) return '低街进水 · 已有居民转移'
  const next = g.clock - onset(g)
  for (const [threshold, message] of judgements)
    if (time < threshold && next >= threshold)
      return a.chart && threshold === 36
        ? '长雨将至 · 留出库容'
        : a.chart && threshold === 54
          ? '高水位持续中'
          : message
  return ''
}
export function skip(g) {
  if (!g.voyage || g.voyage.end || !g.mine) return ''
  // Longer than any possible interval between two decisions.
  for (let i = 0; i < 2000; i++) {
    const event = stepChapter(g)
    if (event) return event
  }
  throw Error('航程时间异常')
}

// A safe starting point for a thumb-sized preview, not free construction.
// Players can move the footprint anywhere the existing terrain check allows.
export function suggestion(g, kind) {
  const planned = {
    pump: [
      [190, -80],
      [190, -110],
      [160, -140],
    ],
    farm: [
      [170, -125],
      [190, -155],
      [210, -170],
    ],
    solar: [
      [200, -20],
      [220, 10],
      [250, -35],
    ],
  }
  const find = (x, z) => !check(g, plan(kind, { x, z }))
  for (const [x, z] of planned[kind]) if (find(x, z)) return { x, z }
  const t = towns[0]
  for (let z = -215; z <= 230; z += 15)
    for (let x = 50; x <= 420; x += 15) {
      if (kind === 'pump' && Math.hypot(x - t.x, z - t.z) >= 175) continue
      if (land(x, z) >= 18 && find(x, z)) return { x, z }
    }
  return { x: 65, z: 67 }
}
