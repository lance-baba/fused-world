// World coordinates are metres. A triangular lattice gives each block
// six neighbours. The pointer, network, piers and flood use the same deck.
import {
  utilityMap,
  quarryCap,
  rationCap,
  powerOrder,
  actionIndustry,
  staffing,
  workshop,
  works,
  shops,
  isWork,
  isShop,
  energyCost,
  syncIndustry,
  industryTick,
  validateIndustry,
  tideLift,
  crops,
  output,
  acceleration,
  milestone,
} from './industry.js'
import { layout } from './grid.js'
import { land, river, towns } from './land.js'
const { min, max, abs, hypot, round, ceil, floor } = Math
export const planets = [
  {
    name: '晴川星',
    x: 96,
    z: -222,
    rise: 100,
    tide: 11,
    sun: 1,
    wind: 1,
    ore: 1,
    soil: 1,
    drift: 0,
    motif: 0x299fa4,
    bloom: 0x9ec83e,
    hint: '先安置 36 户，守过两汛。低地宜农，高坡宜居。',
  },
  {
    name: '赤砾星',
    x: -116,
    z: -354,
    rise: 83,
    tide: 15,
    sun: 1.34,
    wind: 0.78,
    ore: 1.65,
    soil: 0.74,
    drift: 2,
    motif: 0xcb552e,
    bloom: 0xf49b38,
    hint: '急洪来得早。48 户、两座矿脉铸造厂才能开门。',
  },
  {
    name: '霜潮星',
    x: 104,
    z: -384,
    rise: 74,
    tide: 13,
    sun: 0.58,
    wind: 1.5,
    ore: 0.85,
    soil: 0.85,
    drift: 4,
    motif: 0x546bbd,
    bloom: 0xa5dfff,
    hint: '长雨遮光，海风强劲。44 户、三座风塔才能开门。',
  },
]
export const catalog = {
  hub: ['主控塔', 0, '4 户先遣队 · 高台自供'],
  home: ['云庭', 16, '容纳 12 户 · 邻田迁入快'],
  garden: ['穹田', 18, '滨水增产 · 供居民口粮'],
  sun: ['光场', 14, '晴天发电 · 雨天减产'],
  wind: ['风塔', 23, '高处和暴雨中发电更强'],
  mill: ['铸造厂', 24, '矿脉增产 · 邻研究院提速'],
  lab: ['研究院', 26, '研发科技 · 邻工厂加速'],
  levee: ['潮墙', 26, '自身及一圈邻区抗洪 +7 米'],
  arch: ['星门', 84, '需 36 户和两项科技 · 接入余电'],
  ...shops,
  ...works,
}
export const discoveries = {
  lift: ['浮升地基', 32, '潮墙升至 14 米。允许在浅水上建城'],
  high: ['垂直城市', 36, '住宅上限 24 户。穹田增设第二层'],
  line: ['磁轨输电', 30, '跨峡联接 88 米。远岸也能独立扩建'],
  surge: ['潮汐发电', 42, '潮墙发电。可主动启动 24 秒防潮屏障'],
}
export const maxBlocks = 240
export const spacing = 28
const stride = spacing * Math.sqrt(0.75)
export const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const tile = (id, q, r) => ({
  q: q || 0,
  r: r || 0,
  x: planets[id].x + spacing * (q + r / 2),
  z: planets[id].z + stride * r,
})
export const keyOf = (n) => n.q + ',' + n.r
export const homeKey = 'tiny.civil.rise.1.'
export const rangeOf = (c) => (c.skills.includes('line') ? 88 : spacing + 0.1)
export function snap(id, p) {
  const r = round((p.z - planets[id].z) / stride)
  const q = round((p.x - planets[id].x) / spacing - r / 2)
  let best = tile(id, q, r)
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const b = tile(id, q + i, r + j)
      if (distance(b, p) < distance(best, p)) best = b
    }
  return best
}
const charts = new Map()
export function plots(id) {
  return atlas(id).core
}
export const survey = (id) => atlas(id).all
function atlas(id) {
  if (charts.has(id)) return charts.get(id)
  const core = [],
    extra = []
  for (let r = -20; r <= 20; r++)
    for (let q = -25; q <= 25; q++) {
      const b = tile(id, q, r)
      const d = distance(b, planets[id])
      const inner = d <= 189 && b.z >= -488
      if (d > 488 || b.z > -139 || b.z < -726 || Math.abs(b.x) > 692 || towns.some((t) => distance(t, b) < 91))
        continue
      const h = land(b.x, b.z)
      let top = h,
        low = h
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3,
          v = land(b.x + 10 * Math.cos(a), b.z + 10 * Math.sin(a))
        top = max(top, v)
        low = min(low, v)
      }
      if (top - low > 13 || h < -8 || top > 84) continue
      b.y = ceil(max(2, top + 1))
      b.shore = abs(b.x - river(b.z)) <= 69 || b.z < -420
      b.wet = h < 2 || low < 0
      // Same planet = same survey. Ores sit in seams rather than following the cursor.
      b.ore = !b.wet && ((q - 2 * r + planets[id].drift + 60) % 6 === 2 || (!r && q === (id === 1 ? -1 : 1)))
      if (inner) core.push(b)
      else extra.push(b)
    }
  const all = core.concat(extra)
  const result = { core, all, lookup: new Map(all.map((p) => [keyOf(p), p])) }
  charts.set(id, result)
  return result
}
export const findPlot = (id, b) =>
  b && Number.isInteger(b.q) && Number.isInteger(b.r) ? atlas(id).lookup.get(keyOf(b)) : undefined
export const atBlock = (c, b) => b && layout(c).at(b)
export const residents = (c) => 4 + c.nodes.reduce((s, n) => s + n.people + n.away, 0)
export const phase = (c) =>
  c.opened ? 3 : residents(c) >= 36 && c.skills.length >= 2 ? 2 : residents(c) >= 14 ? 1 : 0
export const eras = ['前哨', '聚落', '都会', '星港']
export const dock = (c) => c.nodes.find((n) => n.kind === 'arch')
export const ceiling = (c) => (c.skills.includes('high') ? 24 : 12)
export const neighbour = (a, b) => distance(a, b) < spacing + 0.1
export function charter(planet, inherit = '') {
  if (!Number.isInteger(planet) || !planets[planet] || (inherit && !Object.hasOwn(discoveries, inherit)))
    throw Error('无效星图')
  return {
    planet,
    inherit,
    industry: workshop(),
    legacy: { skills: [], best: 0, guard: false, local: false },
    nodes: [],
    skills: inherit ? [inherit] : [],
    science: 0,
    progress: 0,
    opened: 0,
    shield: 0,
    used: false,
    loss: 0,
    arrivals: 0,
    peakOff: 0,
    food: 0,
    last: 0,
    moved: 0,
    refuge: 0,
    debt: 0,
    power: 0,
    demand: 0,
    grain: 0,
    metal: 0,
    study: 0,
    offline: 0,
    flooded: 0,
  }
}
// A new survey starts empty. Only achievements and the chosen blueprint
// cross the boundary; the previous town is never kept as a live reference.
export function keepLegacy(next, prior) {
  if (next?.planet !== prior?.planet || next.nodes.length) throw Error('不能覆盖城区')
  next.legacy = { ...prior.legacy, skills: prior.legacy.skills.slice() }
}
export const stars = (c) => Number(!!c.legacy.best) + Number(c.legacy.guard) + Number(c.legacy.local)
export const plotPrice = (kind, p) => catalog[kind][1] + (p.wet ? 6 : 0)
export function canPlace(g, kind, b, ignoreCost = false) {
  const c = g.city
  if (!c || !Object.hasOwn(catalog, kind)) return '未知建筑'
  if (!c.nodes.length && kind !== 'hub') return '先建主控塔'
  if (c.nodes.length && kind === 'hub') return '已有主控塔'
  if (c.nodes.length >= maxBlocks) return '城区已满 · 可回收旧区'
  if (isWork(kind)) {
    if (c.industry.plan) return '本星已有地标 · 可以点它继续施工'
    if (c.nodes.length < 24) return '地标需先建 24 个街区'
    if (c.live < 60) return '地标需要 60 联网户'
  }
  const p = findPlot(c.planet, b)
  if (!p) return '超出勘测区或坡面太陡'
  if (atBlock(c, p)) return '已有建筑 · 换个地块'
  if (p.wet && !c.skills.includes('lift')) return '水面需浮升地基'
  if (kind === 'hub' && (p.wet || distance(p, planets[c.planet]) > 72)) return '主控塔须在着陆圈干地'

  if (kind === 'arch' && dock(c)) return '星门已经落成'
  if (kind === 'arch' && phase(c) < 2) return '先达到 36 户和两项科技'
  if (c.nodes.length && !layout(c).ring(p, rangeOf(c) > 30).length) return '需连接已有街区'
  if (c.nodes.length && p.y <= g.level && kind !== 'levee' && !c.skills.includes('lift'))
    return '积水中 · 等待退潮或解锁浮升'
  const missing = ceil(plotPrice(kind, p) - g.stock)
  if (!ignoreCost && missing > 0) return '再等 ' + missing + ' 石'
  return ''
}
export function candidates(g, kind) {
  const c = g.city
  const weigh = (p) => {
    const ring = layout(c).ring(p)
    const near = (k) => ring.some((i) => c.nodes[i].kind === k)
    let bonus = 0
    if (
      (kind === 'smelt' && near('mill')) ||
      (kind === 'logic' && near('lab')) ||
      (kind === 'pantry' && near('garden'))
    )
      bonus += 150
    if (isShop(kind))
      bonus +=
        kind === 'depot' ? ring.filter((i) => isShop(c.nodes[i].kind)).length * 42 : near('depot') ? 110 : 0
    if (isWork(kind)) bonus += min(32, p.y) * 5
    if (kind === 'mill' && p.ore) bonus += 200
    if (kind === 'lab' && near('mill')) bonus += 145
    if (kind === 'home' && near('garden')) bonus += 84
    if (kind === 'garden' && p.shore) bonus += 160
    if (kind === 'garden' && near('home')) bonus += 60
    if (kind === 'wind') bonus += min(90, p.y * 3)
    if (kind === 'levee') bonus += ring.filter((i) => c.nodes[i].y < 18).length * 52
    return distance(p, c.nodes[0] || planets[c.planet]) - bonus + (p.wet ? 8 : 0)
  }
  const scored = []
  const radius = plots(c.planet).length
  survey(c.planet).forEach((p, i) => {
    if (!canPlace(g, kind, p, true))
      scored.push({ p, score: weigh(p) + (i >= radius && c.nodes.length < 24 ? 700 : 0) })
  })
  return scored.sort((a, b) => a.score - b.score).map((o) => o.p)
}
export const plinthCost = 20
export const platform = (c, n) =>
  n.kind === 'hub'
    ? max(23, n.y)
    : n.kind === 'levee'
      ? max(19, n.y)
      : n.y + (n.wet ? 8 : 0) + (n.raised ? 6 : 0)
export const rim = 10.35
export const laneWidth = (c) => (c.skills.includes('line') ? 2.05 : 1.55)
export function linkEnds(c, n) {
  const b = c.nodes[n.parent],
    f = rim / distance(n, b)
  const end = (a, b) => [a.x + f * (b.x - a.x), platform(c, a) + 0.34, a.z + f * (b.z - a.z)]
  return [end(n, b), end(b, n)]
}
export const defended = (c, n) =>
  n.kind === 'hub' ||
  n.kind === 'levee' ||
  layout(c)
    .local(n)
    .some((i) => c.nodes[i].kind === 'levee')
export function sill(c, n) {
  if (n.kind === 'hub') return 100
  const local = defended(c, n)
  return (
    platform(c, n) +
    (utilityMap(c).get(n) & 1 ? 8 : 0) +
    tideLift(c, n, local) +
    (local ? (c.skills.includes('lift') ? 14 : 7) : 0) +
    (c.shield ? 11 : 0)
  )
}
const demand = {
  ...energyCost,
  hub: 0,
  home: 1,
  garden: 1,
  sun: 0,
  wind: 0,
  mill: 2,
  lab: 2,
  levee: 0,
  arch: 0,
}
export function supply(g, n) {
  const c = g.city,
    p = planets[c.planet]
  if (n.kind === 'hub') return 3
  const boost = utilityMap(c).get(n) & 2 ? 4 : 0
  if (n.kind === 'sun') return boost + 6 * p.sun * (1 - 0.84 * g.rain)
  if (n.kind === 'wind') return boost + (n.y > 11 ? 5 : 3) * p.wind * (1 + 0.4 * g.rain)
  if (n.kind === 'levee' && c.skills.includes('surge')) return min(6, g.level * 0.9)
  return 0
}
// Deterministic breadth-first reconnection. The visual lines use the exact parent edges.
// Wet substations cannot relay charge, even when a neighbour is still above water.
export function network(g) {
  const c = g.city,
    nodes = c.nodes,
    reach = rangeOf(c)
  if (!nodes.length) return
  let gross = 0,
    cost = 0,
    off = 0,
    flooded = 0
  for (const n of nodes) {
    n.wetNow = g.level > sill(c, n)
    n.parent = -1
    n.linked = false
    n.on = false
    if (n.wetNow) flooded++
  }
  const index = layout(c),
    edges = index.edges(reach > 30)
  nodes[0].linked = true
  const queue = [0]
  for (let j = 0; j < queue.length; j++) {
    const i = queue[j]
    for (const k of edges[i]) {
      const n = nodes[k]
      if (n.linked || n.wetNow) continue
      n.parent = i
      n.linked = true
      queue.push(k)
    }
  }
  // Prefer short spans to earlier reached sites, even with long-range power.
  // A disconnected district retains a dark access ramp during the flood.
  if (reach > 30) {
    const order = new Int16Array(nodes.length).fill(-1)
    queue.forEach((id, i) => {
      order[id] = i
    })
    for (let j = 1; j < queue.length; j++) {
      const n = nodes[queue[j]]
      let d = distance(n, nodes[n.parent])
      for (const k of edges[queue[j]]) {
        if (d <= spacing + 0.1) break
        if (order[k] <= 0 || order[k] >= j) continue
        const next = distance(n, nodes[k])
        if (next < d - 1e-5) {
          d = next
          n.parent = k
        }
      }
    }
  }
  nodes.forEach((n, i) => {
    if (!n.linked) n.parent = edges[i].find((j) => j < i) ?? -1
    if (index.parents?.[i] !== n.parent) index.cells = null
    if (n.linked && n.enabled) gross += supply(g, n)
  })
  index.parents = nodes.map((n) => n.parent)
  let energy = gross + g.charge
  let homes = 0,
    food = 0,
    metal = 0.44,
    study = 0.055,
    refuge = 0
  for (const n of nodes) {
    if (n.linked && n.enabled) cost += demand[n.kind]
    if (n.linked && n.enabled && !demand[n.kind]) n.on = true
  }
  for (const type of powerOrder[c.industry.policy])
    for (const n of nodes) {
      if (
        (type === 'works' ? isWork(n.kind) : n.kind === type) &&
        n.enabled &&
        n.linked &&
        energy >= demand[n.kind]
      ) {
        n.on = true
        energy -= demand[n.kind]
      }
    }
  for (const n of nodes) {
    refuge += n.away
    if (!n.on) {
      off++
      continue
    }
    const near = (k) => index.local(n).some((i) => nodes[i].kind === k && nodes[i].on)
    if (n.kind === 'garden') food += (n.shore ? 0.24 : 0.155) * pSoil(c) * (c.skills.includes('high') ? 1.7 : 1)
    if (n.kind === 'mill') metal += (n.ore ? 1.14 : 0.52) * planets[c.planet].ore
    if (n.kind === 'lab') study += near('mill') ? 0.84 : 0.48
    if (n.kind === 'home') homes += n.people
  }
  c.grain = food * crops(c) - 0.004 * residents(c)
  c.power = gross
  c.demand = cost
  c.study = study + homes * 0.004
  c.metal = metal + output(c)
  c.offline = off
  c.flooded = flooded
  c.refuge = refuge
  c.live = 4 + homes
  staffing(c)
}
const pSoil = (c) => planets[c.planet].soil
export const target = (c) => [36, 48, 44][c.planet]
export function need(c) {
  if ((c.live || 4) < target(c)) return '联网居住 ' + (c.live || 4) + ' / ' + target(c) + ' 户'
  if (c.planet === 1 && c.nodes.filter((n) => n.on && n.kind === 'mill' && n.ore).length < 2)
    return '两座铸造厂需在矿脉上运作'
  if (c.planet === 2 && c.nodes.filter((n) => n.on && n.kind === 'wind').length < 3) return '需三座联网风塔'
  return ''
}
export function launchNeed(g) {
  const c = g.city,
    gate = dock(c)
  if (!gate) return '建造星门'
  if (!gate.on) return '星门需要恢复联网'
  return (
    need(c) ||
    (g.stores < 12
      ? '星门需要 12 粮'
      : g.wave < 2
        ? '等待第一汛退水'
        : c.progress < 120
          ? '用余电充能 ' + floor(c.progress) + '/120'
          : g.wave < 3
            ? '守到第二汛结束'
            : '')
  )
}
export function updateCity(g) {
  const c = g.city
  if (!c || !c.nodes.length) return
  network(g)
  c.peakOff = max(c.peakOff, c.flooded)
  const diff = c.power - c.demand
  const gate = dock(c)
  const charging = gate?.on && !c.opened && !need(c) && g.stores >= 12 && g.wave >= 2 && c.progress < 120
  const exported = charging ? min(3, max(0, diff)) : 0
  g.charge = min(120, max(0, g.charge + diff - exported))
  if (c.shield) c.shield--
  g.stock = min(quarryCap(c), g.stock + c.metal * (g.stores ? 1 : 0.58))
  c.science = min(240, c.science + c.study * (g.stores ? 1 : 0.4))
  c.food += c.grain
  if (c.food >= 1 || c.food <= -1) {
    const change = Math.trunc(c.food)
    g.stores = min(rationCap(c), max(0, g.stores + change))
    c.food -= change
  }
  // Short crests can be ridden out. After eight seconds under water,
  // residents shelter at the tower. A dry, powered home brings them back
  // ahead of new arrivals. Relief comes out of the next harvest if necessary.
  if (c.debt && g.stores) {
    const paid = min(g.stores, c.debt)
    g.stores -= paid
    c.debt -= paid
  }
  for (const n of c.nodes) {
    if (n.kind === 'home' && n.wetNow) {
      n.soaked++
      if (n.people && n.soaked >= 8 && n.soaked % 4 === 0) {
        const moving = min(n.people, 2)
        n.people -= moving
        n.away += moving
        c.refuge += moving
        c.moved += moving
        n.age = 0
      }
      continue
    }
    n.soaked = 0
    if (n.kind !== 'home' || !n.on || n.people >= ceiling(c) || g.stores <= 3) continue
    n.age++
    const near = layout(c)
      .local(n)
      .some((i) => c.nodes[i].on && c.nodes[i].kind === 'garden')
    if (n.age >= (n.away ? 2 : (near ? 4 : 7) - acceleration(c))) {
      n.people++
      n.age = 0
      c.live++
      if (n.away) {
        n.away--
        c.refuge--
      } else {
        g.stores--
        c.arrivals++
      }
    }
  }
  industryTick(g)
  if (exported > 0) c.progress = min(120, c.progress + exported)
  c.last = g.tick
}
export function floodReport(g, report) {
  const c = g.city
  const bill = ceil(c.peakOff * 1.5) + ceil(report.evac * 0.18) + ceil(c.moved * 0.5)
  const kits = min(c.industry.kits, bill)
  c.industry.kits -= kits
  report.kits = kits
  report.train = c.industry.train
  c.industry.train = ''
  c.debt += max(0, bill - kits - g.stores)
  g.stores = max(0, g.stores - (bill - kits))
  report.aid = bill - kits
  report.off = c.peakOff
  report.moved = c.moved
  report.citizens = residents(c)
  c.loss += bill
  c.moved = 0
  c.peakOff = 0
  c.shield = 0
  c.used = false
}
export function cityOrder(g, arg) {
  const c = g.city
  if (!c || !arg) return '选址已失效'
  const { kind, op } = arg
  if (op === 'open') {
    if (c.opened) return '星门已开启'
    const unmet = launchNeed(g)
    if (unmet) return unmet
    c.opened = g.tick
    c.perfect = !c.peakOff && !c.loss && !c.moved && !g.restore
    c.independent = !c.inherit && !g.wall && g.job?.type !== 'dam' && !g.works.some((w) => w.type === 'dam')
    const seconds = max(1, ceil((g.tick - c.nodes[0].born) / 20))
    const record = c.legacy
    record.best = min(seconds, record.best || seconds)
    record.guard ||= c.perfect
    record.local ||= c.independent
    record.skills = [...new Set([...record.skills, ...c.skills])]
    g.stores -= 12
  } else if (op === 'pattern') {
    const p = neighbourhood(g, kind, arg, arg.turn)
    if (p.error) return p.error
    if (g.stock < p.cost) return '还差 ' + ceil(p.cost - g.stock) + ' 石'
    for (const site of p.sites) place(g, site.kind, site)
  } else if (op === 'build') {
    const error = canPlace(g, kind, arg)
    if (error) return error
    const p = findPlot(c.planet, arg)
    place(g, kind, p)
  } else if (!c.nodes.length) return '先建主控塔'
  else if (['policy', 'fund', 'train', 'upgrade'].includes(op)) {
    const error = actionIndustry(g, arg)
    if (error) return error
  } else if (op === 'learn') {
    const item = discoveries[kind]
    if (!Object.hasOwn(discoveries, kind) || c.skills.includes(kind)) return '科技已应用或不存在'
    if (!c.nodes.some((n) => n.kind === 'lab' && n.on)) return '需要一座正在运作的研究院'
    if (c.science < item[1]) return '还缺 ' + ceil(item[1] - c.science) + ' 研究'
    c.science -= item[1]
    c.skills.push(kind)
  } else if (op === 'shield') {
    if (!c.skills.includes('surge') || !c.nodes.some((n) => n.kind === 'levee' && n.on))
      return '需要潮汐发电与联网潮墙'
    if (c.used) return '每一汛可用一次'
    if (g.charge < 28) return '需蓄电 28'
    g.charge -= 28
    c.shield = 24
    c.used = true
  } else {
    const n = atBlock(c, arg)
    if (!n || n.kind === 'hub') return '主控塔不可移除'
    if (op === 'raise') {
      if (n.kind === 'levee' || n.raised) return '已在高台'
      if (g.stock < plinthCost) return '垫高需要 ' + plinthCost + ' 石'
      g.stock -= plinthCost
      n.paid += plinthCost
      n.raised = true
    } else if (op === 'toggle') {
      if (!demand[n.kind]) return '无需调度供电'
      n.enabled = !n.enabled
    } else if (op === 'remove') {
      if (isWork(n.kind)) {
        if (c.industry.tier === 3) return '本星地标已竣工'
        c.industry.tier = c.industry.plan = c.industry.building = 0
      }
      if (n.kind === 'arch' && c.opened) return '已启航的星门不可回收'
      g.stock = min(quarryCap(c), g.stock + floor(n.paid * 0.65))
      c.nodes.splice(c.nodes.indexOf(n), 1)
      if (n.kind === 'arch') c.progress = 0
    } else return '未知城区指令'
  }
  syncIndustry(c)
  network(g)
  g.key++
  return ''
}
export function validateCity(g) {
  const c = g.city
  if (!c) return
  const bad = () => {
    throw Error('城区存档不符')
  }
  if (
    g.voyage ||
    !Number.isInteger(c.planet) ||
    !planets[c.planet] ||
    !Array.isArray(c.nodes) ||
    c.nodes.length > maxBlocks ||
    !Array.isArray(c.skills) ||
    new Set(c.skills).size !== c.skills.length ||
    c.skills.some((k) => !Object.hasOwn(discoveries, k)) ||
    typeof c.used !== 'boolean' ||
    (c.inherit !== '' && !c.skills.includes(c.inherit)) ||
    ![c.last, c.loss, c.moved, c.peakOff, c.debt, c.opened, c.refuge, c.arrivals, c.shield].every(
      (v) => Number.isSafeInteger(v) && v >= 0,
    ) ||
    c.opened > g.tick ||
    c.last > g.tick ||
    c.science > 240 ||
    ![c.science, c.progress, c.food, c.shield, g.charge, g.stock, g.stores, g.clock].every(Number.isFinite) ||
    c.science < 0 ||
    c.progress < 0 ||
    c.progress > 120 ||
    c.shield < 0 ||
    c.shield > 24 ||
    !!c.nodes.length !== !!g.mine
  )
    bad()
  const record = c.legacy
  if (
    !record ||
    !Number.isSafeInteger(record.best) ||
    record.best < 0 ||
    typeof record.guard !== 'boolean' ||
    typeof record.local !== 'boolean' ||
    !Array.isArray(record.skills) ||
    record.skills.some((k) => !Object.hasOwn(discoveries, k)) ||
    new Set(record.skills).size !== record.skills.length
  )
    bad()
  const used = new Set()
  let arch = 0
  for (const [i, n] of c.nodes.entries()) {
    const p = findPlot(c.planet, n)
    if (
      !p ||
      used.has(keyOf(n)) ||
      Object.keys(p).some((k) => n[k] !== p[k]) ||
      !Object.hasOwn(catalog, n.kind) ||
      (n.kind === 'hub') !== (i === 0) ||
      n.paid !== plotPrice(n.kind, p) + (n.raised ? plinthCost : 0) ||
      typeof n.enabled !== 'boolean' ||
      typeof n.raised !== 'boolean' ||
      (n.raised && ['hub', 'levee'].includes(n.kind)) ||
      ![n.away, n.soaked, n.age, n.born].every((v) => Number.isSafeInteger(v) && v >= 0) ||
      n.born > g.tick ||
      !Number.isInteger(n.parent) ||
      n.parent < -1 ||
      n.parent >= c.nodes.length ||
      !Number.isInteger(n.people) ||
      n.people < 0 ||
      n.people + n.away > (n.kind === 'home' ? ceiling(c) : 0)
    )
      bad()
    if (n.kind === 'arch' && ++arch > 1) bad()
    used.add(keyOf(p))
  }
  validateIndustry(c, bad)
  if (c.opened && !arch) bad()
}

// The central plot and six neighbours are committed as one order. Test all
// footprints and the total bill before changing the graph or the warehouse.
function place(g, kind, p) {
  const c = g.city,
    paid = plotPrice(kind, p)
  if (kind === 'hub') c.last = g.tick
  if (isWork(kind)) c.industry.plan = milestone(kind)
  g.stock -= paid
  c.nodes.push({
    ...p,
    kind,
    enabled: true,
    paid,
    born: g.tick,
    age: 0,
    people: 0,
    raised: false,
    soaked: 0,
    away: 0,
  })
}
export const patterns = {
  town: ['花园里', 'garden', 'home', 'home', 'garden', 'home', 'wind', 'pantry'],
  park: ['智造园', 'depot', 'mill', 'smelt', 'logic', 'lab', 'wind', 'sun'],
  coast: ['海风港', 'levee', 'wind', 'garden', 'pantry', 'garden', 'wind', 'sun'],
}
// Infill can use disconnected pockets because every site must have its
// own connection to the pre-existing grid. Quoting and committing use
// the very same deterministic footprint, even at 239/240.
patterns.infill = ['补建', 'wind', 'home', 'garden', 'home', 'mill', 'levee', 'wind']
function infill(g, p, turn) {
  const c = g.city,
    grid = layout(c),
    focus = findPlot(c.planet, p)
  if (!focus || grid.at(focus) || !c.skills.includes('line')) return { error: '需要磁轨输电和一处空地' }
  const list = survey(c.planet).filter(
    (a) =>
      distance(focus, a) < 85 &&
      !grid.at(a) &&
      (c.skills.includes('lift') || (!a.wet && a.y > g.level)) &&
      grid.ring(a, true).some((i) => c.nodes[i].linked),
  )
  const count = Math.min(maxBlocks - c.nodes.length, 7)
  const points = list.sort((a, b) => distance(a, focus) - distance(b, focus)).slice(0, count)
  if (!points.length || points[0] !== focus) return { error: '选一处能接入磁轨的空地' }
  const sites = points.map((a, i) => ({ ...a, kind: patterns.infill[1 + ((i + turn) % 7)] }))
  return { sites, score: sites.length * 100, cost: sites.reduce((sum, n) => sum + plotPrice(n.kind, n), 0) }
}
const spokes = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
]
export function neighbourhood(g, kind, p, turn = 0) {
  const c = g.city
  if (
    !Object.hasOwn(patterns, kind) ||
    !Number.isInteger(turn) ||
    turn < 0 ||
    turn > (kind === 'infill' ? 6 : 5) ||
    !p
  )
    return { error: '图纸无效' }
  if (c.nodes.length < 5) return { error: '先建五个街区' }
  if (kind === 'infill') return infill(g, p, turn)
  if (c.nodes.length + 7 > maxBlocks) return { error: '还剩不到七个街区 · 请单独选址' }
  const sites = [],
    grid = layout(c)
  let cost = 0,
    linked = false,
    score = 0
  for (let i = 0; i < 7; i++) {
    const [dq, dr] = i ? spokes[(i + turn - 1) % 6] : [0, 0]
    const a = findPlot(c.planet, { q: p.q + dq, r: p.r + dr }),
      k = patterns[kind][i + 1]
    if (!a || grid.at(a)) return { error: '需要连片的七块空地' }
    if (!c.skills.includes('lift') && (a.wet || (a.y <= g.level && k !== 'levee')))
      return { error: '低地需退水或浮升地基' }
    if (!linked) linked = grid.ring(a, rangeOf(c) > 30).some((j) => c.nodes[j].linked)
    cost += plotPrice(k, a)
    score += k === 'mill' && a.ore ? 90 : k === 'garden' && a.shore ? 30 : k === 'wind' && a.y > 11 ? 15 : 0
    sites.push({ ...a, kind: k })
  }
  return linked ? { sites, cost, score } : { error: '要靠近联网的城区' }
}
export function zones(g, kind, turn = 0, focus = g.d) {
  const choices = []
  for (const p of survey(g.city.planet)) {
    const s = neighbourhood(g, kind, p, turn)
    if (!s.error) choices.push({ p, d: distance(p, focus) - s.score })
  }
  return choices.sort((a, b) => a.d - b.d).map((e) => e.p)
}
