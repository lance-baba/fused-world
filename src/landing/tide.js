// First encounter on foot. Same connected ocean and first crest as the
// survey, but time starts at dawn and never advances in a paused tab.
import { seaAt, RATE } from '../land/world.js'
import { distance, nearbyObstacles } from './surface.js'
import { HZ } from './walk.js'
import { clamp } from '../view/mesh.js'

export const RISE = 40 * HZ,
  CREST = 74 * HZ,
  EBB = 84 * HZ,
  CLEAR = 116 * HZ
const metres = (r, a, b) => distance(a, b) * r
export const tideTasks = {
  rings: ['摸摸桩上的白痕', 59],
  shell: ['翻看坡上的贝壳', 54],
  hoist: ['修好绞盘', 135],
  ferry: ['背一袋种子', 53],
  sow: ['把种子种下', 77],
  rinse: ['洗掉盐壳', 89],
  reap: ['摘金穗', 50],
}
export const tideNotes = {
  rings: '桩上有道盐白的线，比种篮高多了。',
  shell: '贝壳嵌在土里。这么高的地方，海水来过？',
  memory: '「阿婆说，她小时候得划船去石泉。」',
  hoist: '绳子绷紧了，种篮升到了白线之上。',
  ferry: '背好了一袋。去坡上找挂着金穗的苗床。',
  sow: '第一片叶子钻出来了。',
  rising: '石门下的水，已经越过了岸边的草。',
  soaked: '盐水没过了种篮。',
  saved: '浪头过去了，三袋种子都保住了。',
  lowered: '绳子松开了。木桩屋的种篮已经落地。',
  drained: '海水退了。带一壶清泉，去木桩屋洗种子。',
  rinse: '最里面还有一袋能发芽。带上坡吧。',
  reap: '收下一束金穗。',
}
// Anchor two separate working sides of the same store, and a dry bed.
// No edits to terrain, trunks, or a returning player's position.
function place(site, map, p, high, peak) {
  const nodes = p.night.nodes
  let cost = Infinity,
    best
  const search = (radius, step) => {
    const cx = high ? -6 : 2.7,
      cz = high ? 13 : 12
    for (let x = cx - radius; x <= cx + radius; x += step)
      for (let z = cz - radius; z <= cz + radius; z += step) {
        const d = (x - cx) ** 2 + (z - cz) ** 2
        if (d >= cost) continue
        const n = site.at(x, z),
          ground = site.sample(n).ground
        if (
          high
            ? ground < site.radius + peak + 0.32
            : ground < site.radius + 0.41 || ground > site.radius + peak - 0.92
        )
          continue
        if (!high && site.sample(n, peak).water - ground < 0.86) continue
        const points = high
          ? [{ key: 'ridge', n, r: 1.02 }]
          : [
              { key: 'store', n, r: 1.11 },
              { key: 'winch', n: site.at(x + 1.36, z), r: 1.02 },
            ]
        if (
          points.some(
            (o) =>
              site.sample(o.n).ground < site.radius + 0.34 ||
              metres(site.radius, o.n, p.n) < o.r + 0.4 ||
              nodes.some((v) => metres(site.radius, v.n, o.n) < v.r + o.r + 0.84) ||
              nearbyObstacles(site, map, o.n).some((v) => metres(site.radius, v.n, o.n) < v.r + o.r + 0.44),
          )
        )
          continue
        const slope = Math.max(
          ...[
            [-0.65, 0],
            [high ? 0.65 : 1.55, 0],
            [0, 0.6],
            [0, -0.6],
          ].map(([i, j]) => Math.abs(site.sample(site.at(x + i, z + j)).ground - ground)),
        )
        const score = d + 18 * slope * slope + (high ? 0 : 3 * (ground - (site.radius + 1.45)) ** 2)
        if (score < cost) {
          cost = score
          best = points
        }
      }
  }
  search(5, 0.5)
  if (!best) search(15, 0.64)
  if (!best) search(46, 0.78)
  if (!best) search(78, 0.68)
  return best
}
export function firstTide(p, site, map, seed) {
  const s = p.night
  if (!s || s.tide !== undefined) return
  const peak = seaAt(seed, 42 * RATE) / 10
  const low = place(site, map, p, false, peak),
    high = place(site, map, p, true, peak)
  if (!low || !high) {
    s.tide = null
    return
  }
  const [store, winch] = low,
    [ridge] = high
  s.nodes.push(store, winch, ridge)
  s.tide = {
    store,
    winch,
    ridge,
    peak,
    age: 0,
    level: 0,
    raft: 0,
    stock: 3,
    carrying: 0,
    lost: 0,
    grain: 0,
    beds: [],
    lifted: false,
    wet: false,
    rings: false,
    shell: false,
    memory: false,
    revision: 0,
  }
  p.zone = -1
}
export function tideAction(s, key) {
  const q = s.tide
  if (!q) return
  if (!s.done)
    return key === 'ridge' && !q.shell
      ? 'shell'
      : (key === 'store' || key === 'winch') && !q.rings
        ? 'rings'
        : null
  if (key === 'ridge') {
    if (q.carrying) return 'sow'
    if (!q.shell) return 'shell'
    if (q.beds[q.grain]?.ripe) return 'reap'
  }
  if (key === 'store') {
    if (!q.rings) return 'rings'
    if (q.carrying || !q.stock) return
    if (q.wet) return q.age >= CLEAR ? 'rinse' : null
    if (!q.lifted || q.age >= CLEAR) return 'ferry'
  }
  if (key === 'winch' && q.stock && !q.lifted && !q.wet && q.age < CREST) return q.rings ? 'hoist' : 'rings'
}
export function finishTide(s, type) {
  const q = s.tide
  switch (type) {
    case 'rings':
      q.rings = true
      break
    case 'shell':
      q.shell = true
      break
    case 'hoist':
      if (s.wood) s.wood--
      else s.cell--
      q.lifted = true
      break
    case 'ferry':
      q.carrying = 1
      q.stock--
      break
    case 'sow':
      q.carrying = 0
      q.beds.push({ at: q.age, ripe: false })
      break
    case 'rinse':
      s.water--
      q.lost = q.stock - 1
      q.stock = 0
      q.carrying = 1
      q.wet = false
      break
    case 'reap':
      q.grain++
      break
  }
  if (type !== 'rings' && type !== 'shell') q.revision++
}
export function advanceTide(p, site, emit) {
  const s = p.night,
    q = s.tide
  if (!q) return
  const age = ++q.age
  const ease = (x) => {
    const v = clamp(x)
    return v * v * (3 - 2 * v)
  }
  q.level = q.peak * (ease((age - RISE) / (CREST - RISE)) - ease((age - EBB) / (CLEAR - EBB)))
  if (s.visitor && age > RISE && age <= CLEAR) {
    const { ground, water } = site.sample(s.visitor.n, q.level)
    q.raft = Math.max(0, water - ground + 0.094)
  }
  if (
    s.flower &&
    !q.memory &&
    age >= 4 * HZ &&
    p.tick - s.giftTick >= 4 * HZ &&
    s.visitor &&
    metres(site.radius, p.n, s.visitor.n) < 4.2 &&
    !s.work
  ) {
    q.memory = true
    emit(p, 'memory')
  }
  if (age > RISE && age <= CREST) {
    if (s.choice === 'camp' && !q.doused) {
      const fire = site.sample(s.nodes.find((o) => o.key === 'camp').n, q.level)
      if (fire.water > fire.ground + 0.16) q.doused = true
    }
    const { ground, water } = site.sample(q.store.n, q.level)
    if (!q.warned && water > ground - 0.35) {
      q.warned = true
      emit(p, 'rising')
    }
    if (!q.lifted && q.stock && !q.wet && water > ground + 0.46) {
      q.wet = true
      q.revision++
      emit(p, 'soaked')
    }
  }
  if (age === EBB && !q.wet) emit(p, 'saved')
  if (age === CLEAR && q.wet) emit(p, 'drained')
  if (age === CLEAR && q.lifted) emit(p, 'lowered')
  for (const bed of q.beds)
    if (!bed.ripe && age - bed.at >= 18 * HZ) {
      bed.ripe = true
      q.revision++
    }
}
