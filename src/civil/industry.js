// One production tick per simulated second. All rates are integer work units.
// Only delivered batches cross the warehouse boundary. A stalled line keeps
// its progress and cannot spend inputs, export or finish a landmark.
import { layout } from './grid.js'
const { min, max, floor, ceil } = Math
export const shops = {
  smelt: ['合金炉', 28, '每批 3 矿炼 2 合金 · 靠近铸造厂加速'],
  logic: ['晶片厂', 32, '每批 2 合金和 3 研究制 2 芯片 · 宜邻研究院'],
  pantry: ['食坊', 22, '每批 2 粮制 4 餐包 · 留 12 粮 · 宜邻田'],
  depot: ['货运站', 26, '邻区加工提速 · 各类仓容增加 32'],
}
export const works = {
  breakwater: ['潮汐长城', 78, '全城防线最高 +9 米 · 施工需要两座潮墙'],
  canopy: ['空中花园', 70, '全城增产，加快入住 · 施工需要粮食盈余'],
  orbital: ['轨道天梯', 86, '余电换建材 · 施工需要 6 余电，封顶需开星门'],
}
export const isWork = (k) => Object.hasOwn(works, k)
export const isShop = (k) => Object.hasOwn(shops, k)
export const landmark = (c) => c.nodes.find((n) => isWork(n.kind))
export const policies = ['民生', '重工', '备汛']
export const policyNotes = [
  '住宅和穹田先用电，云庭迁入加快',
  '电先给工业，炉厂提速，住宅可能断电',
  '食坊优先，储备加速，潮墙多挡 3 米',
]
export const runs = {
  arrivals: ['接驳移民', '6 餐包、2 芯片，接入最多 12 户'],
  fortify: ['前线加固', '8 合金、2 芯片，全城本汛防线 +6 米'],
  export: ['出口换石', '6 合金、4 芯片，换最多 130 石'],
}
export const materials = { ore: '矿', steel: '合金', chip: '芯片', kits: '餐包' }
const recipes = {
  smelt: { in: 'ore', amount: 3, out: 'steel', count: 2, time: 12, near: 'mill' },
  logic: { in: 'steel', amount: 2, out: 'chip', count: 2, time: 20, near: 'lab' },
  pantry: { in: 'stores', amount: 2, out: 'kits', count: 4, time: 24, near: 'garden' },
}
export const usesCrew = (k) => Object.hasOwn(recipes, k)
const shiftOrders = [
  ['pantry', 'smelt', 'logic'],
  ['smelt', 'logic', 'pantry'],
  ['pantry', 'logic', 'smelt'],
]
export const powerOrder = [
  ['garden', 'home', 'mill', 'lab', 'depot', 'pantry', 'smelt', 'logic', 'works'],
  ['mill', 'smelt', 'logic', 'lab', 'depot', 'works', 'garden', 'home', 'pantry'],
  ['garden', 'home', 'pantry', 'depot', 'works', 'mill', 'smelt', 'lab', 'logic'],
]
export const energyCost = { smelt: 3, logic: 3, pantry: 1, depot: 1, canopy: 3, breakwater: 3, orbital: 4 }
export function workshop() {
  return {
    ore: 0,
    steel: 0,
    chip: 0,
    kits: 0,
    cap: 48,
    policy: 0,
    cool: 0,
    train: '',
    active: false,
    crews: 0,
    assigned: 0,
    plan: 0,
    building: 0,
    tier: 0,
    delivered: 0,
    shifts: 0,
    rank: 0,
    run: 0,
    promoted: 0,
  }
}
export const stages = [
  ['风港城', 60, 240],
  ['群星都会', 120, 480],
  ['行星之都', 200, 720],
]
export const quarryCap = (c) => 220 + 80 * c.industry.rank
export const rationCap = (c) => 180 + 60 * c.industry.rank
export function cityGoal(c) {
  const f = c.industry,
    next = stages[f.rank]
  if (!next) return '行星之都 · 可继续经营或挑战其他星球'
  const [name, districts, homes] = next
  if (c.nodes.length < districts || c.live < homes)
    return name + ' · 需 ' + districts + ' 区、' + homes + ' 联网户'
  if (f.tier < 3) return '完成本星地标，参加汛期考验'
  if (c.debt) return '先还清安置粮'
  if (c.power < c.demand) return '晋级需要电力自足 · 补风塔或改造储能电网'
  if (c.grain < 0) return '晋级需要收支平衡 · 沿河补建穹田'
  if (c.offline) return '晋级需要全城开工 · 检查停机的街区'
  return name + ' · 暴雨中连续供电供粮 ' + f.run + '/30 秒'
}
export function syncIndustry(c) {
  const f = c.industry
  f.active = c.nodes.some((n) => isShop(n.kind) || isWork(n.kind))
  if (!f.active) {
    f.policy = 0
    f.cool = 0
    f.crews = 0
    f.assigned = 0
    f.cap = 48
  }
}
export const tideLift = (c, n, local) => {
  const f = c.industry
  if (!f) return 0
  return (f.train === 'fortify' ? 6 : 0) + (f.plan === 1 ? 3 * f.tier : 0) + (local && f.policy === 2 ? 3 : 0)
}
export const crops = (c) => (c.industry?.plan === 2 ? 1 + c.industry.tier * 0.22 : 1)
export const acceleration = (c) =>
  (c.industry?.active && c.industry.policy === 0 ? 1 : 0) +
  (c.industry?.plan === 2 && c.industry.tier > 0 ? 1 : 0)
export const output = (c) =>
  c.industry?.plan === 3 ? c.industry.tier * 0.11 * min(10, max(0, c.power - c.demand)) : 0
export const milestone = (kind) => Object.keys(works).indexOf(kind) + 1
const requests = {
  breakwater: [
    [10, 2, 0],
    [18, 6, 4],
    [28, 10, 8],
  ],
  canopy: [
    [6, 2, 8],
    [12, 6, 14],
    [18, 10, 22],
  ],
  orbital: [
    [8, 6, 2],
    [14, 12, 4],
    [22, 18, 6],
  ],
}
export const bill = (n, f) => requests[n.kind]?.[f.tier]
export const priceText = (b) =>
  b
    .map((v, i) => (v ? v + ['合金', '芯片', '餐包'][i] : ''))
    .filter(Boolean)
    .join(' · ')
export const period = (tier) => 24 + tier * 12
export function projectReady(g, n) {
  const c = g.city,
    f = c.industry
  if (!n || !n.on) return '先给工程恢复供电'
  if (f.tier === 3) return '已竣工'
  const homes = [60, 88, 120][f.tier]
  if (c.live < homes) return '联网住户 ' + c.live + '/' + homes
  if (n.kind === 'breakwater' && c.nodes.filter((a) => a.kind === 'levee' && a.on).length < 2)
    return '需两座联网潮墙'
  if (n.kind === 'canopy' && c.grain <= 0) return '需要穹田产粮有盈余'
  if (n.kind === 'orbital') {
    if (c.power - c.demand < 6) return '需 6 余电 · 多建风塔'
    if (f.tier === 2 && !c.opened) return '先开启星门'
  }
  return ''
}
export function projectStatus(g, n) {
  const f = g.city.industry
  if (f.tier === 3)
    return '竣工 · ' + ['全城防线 +9 米', '穹田增产 66% · 加快迁入', '余电换石 · 最多每秒 3.3 石'][f.plan - 1]
  return projectReady(g, n) || (f.building ? '施工还需 ' + f.building + ' 秒' : priceText(bill(n, f)))
}
export function actionIndustry(g, arg) {
  const c = g.city,
    f = c.industry
  if (!f.active) return '先建产业设施'
  if (arg.op === 'upgrade') return upgrade(g, arg)
  if (arg.op === 'policy') {
    if (!Number.isInteger(arg.mode) || !policies[arg.mode]) return '未知调度'
    if (f.cool) return '生产线换班中 · ' + f.cool + ' 秒'
    if (f.policy === arg.mode) return '已采用这套调度'
    f.policy = arg.mode
    f.cool = 30
  } else if (arg.op === 'fund') {
    const n = landmark(c)
    if (!n) return '先为地标选址'
    if (f.building) return '本期已投料'
    const error = projectReady(g, n)
    if (error) return error
    const [steel, chip, kits] = bill(n, f)
    if (f.steel < steel || f.chip < chip || f.kits < kits) return '需 ' + priceText([steel, chip, kits])
    f.steel -= steel
    f.chip -= chip
    f.kits -= kits
    f.building = period(f.tier)
  } else if (arg.op === 'train') {
    const run = arg.run
    if (typeof run !== 'string' || !Object.hasOwn(runs, run)) return '未知班列'
    if (f.train) return '本汛班列已发车'
    if (!c.nodes.some((n) => n.kind === 'depot' && n.on)) return '需要联网的货运站'
    const [steel, chip, kits] = { arrivals: [0, 2, 6], export: [6, 4, 0], fortify: [8, 2, 0] }[run]
    if (f.steel < steel || f.chip < chip || f.kits < kits)
      return '还缺物资 · 需 ' + priceText([steel, chip, kits])
    if (run === 'arrivals') {
      let left = 12
      for (const n of c.nodes)
        if (n.kind === 'home' && n.on && left) {
          const add = min(left, (c.skills.includes('high') ? 24 : 12) - n.people - n.away)
          n.people += add
          left -= add
        }
      if (left === 12) return '联网云庭没有空位'
      c.arrivals += 12 - left
    } else if (run === 'export') {
      if (g.stock >= quarryCap(c)) return '石仓已满'
      g.stock = min(quarryCap(c), g.stock + 130)
    }
    f.steel -= steel
    f.chip -= chip
    f.kits -= kits
    f.train = run
  } else return '指令无效'
  return ''
}
export function staffing(c) {
  const f = c.industry
  if (!f.active) return
  const grid = layout(c)
  f.crews = floor(c.live / 8)
  f.assigned = 0
  f.cap = 48 + 32 * c.nodes.filter((n) => n.kind === 'depot' && n.on).length
  for (const type of shiftOrders[f.policy])
    for (const n of c.nodes) {
      if (n.kind !== type) continue
      n.rate = 0
      if (!n.on || f.assigned >= f.crews) continue
      const near = (k) => grid.local(n).some((i) => c.nodes[i].kind === k && c.nodes[i].on)
      n.rate =
        2 +
        Number(near(recipes[type].near)) +
        Number(near('depot')) +
        Number(f.policy === (type === 'pantry' ? 2 : 1))
      f.assigned++
    }
}
export function bottleneck(g, n) {
  const f = g.city.industry,
    r = recipes[n.kind]
  if (!r || !n.on) return ''
  if (!n.rate) return '缺工 · 每 8 联网户派一班'
  if (f[r.out] + r.count > f.cap) return materials[r.out] + '仓满'
  if (r.in === 'stores' && g.stores < 14) return '保留 12 粮 · 等收成'
  if (r.in !== 'stores' && f[r.in] < r.amount) return '待' + materials[r.in]
  if (n.kind === 'logic' && g.city.science < 3) return '待研究点'
  return ''
}
export function productionText(g, n) {
  const r = recipes[n.kind]
  return (
    bottleneck(g, n) ||
    '每批 ' + r.count + materials[r.out] + ' · ' + ceil((r.time - (n.work || 0)) / n.rate) + ' 秒'
  )
}
export function industryTick(g) {
  const c = g.city,
    f = c.industry
  if (!f.active) return
  f.shifts++
  const goal = stages[f.rank]
  if (goal && f.tier === 3 && g.wave > f.promoted) {
    const stable =
      g.rain >= 0.99 &&
      c.nodes.length >= goal[1] &&
      c.live >= goal[2] &&
      g.stores >= 12 &&
      !c.debt &&
      c.power >= c.demand &&
      c.grain >= 0 &&
      !c.nodes.some((n) => !n.on)
    f.run = stable ? f.run + 1 : 0
    if (f.run === 30) {
      f.promoted = g.wave
      f.rank++
      f.run = 0
      c.legacy.rank = max(c.legacy.rank || 0, f.rank)
    }
  }
  if (f.cool) f.cool--
  if (f.shifts % 4 === 0) {
    for (const n of c.nodes)
      if (n.kind === 'mill' && n.on && f.ore < f.cap) f.ore = min(f.cap, f.ore + (n.ore ? 3 : 1))
  }
  // Settled output is available to downstream plants in this second, but
  // every batch rechecks the remaining city balance before it consumes.
  for (const type of ['smelt', 'logic', 'pantry'])
    for (const n of c.nodes) {
      if (n.kind !== type || !n.on || bottleneck(g, n)) continue
      const r = recipes[type]
      n.work = (n.work || 0) + n.rate
      if (n.work < r.time) continue
      n.work -= r.time
      if (type === 'pantry') g.stores -= 2
      else f[r.in] -= r.amount
      if (type === 'logic') c.science -= 3
      f[r.out] += r.count
      f.delivered++
    }
  if (f.building && !projectReady(g, landmark(c))) {
    f.building--
    if (f.building === 0) {
      f.tier++
      if (f.tier === 3) c.legacy.monuments |= 1 << (f.plan - 1)
    }
  }
}
export function validateIndustry(c, bad) {
  const f = c.industry
  if (f === undefined) c.industry = workshop()
  const a = c.industry,
    n = landmark(c)
  if (
    !a ||
    c.nodes.some(
      (n) =>
        n.utility !== undefined &&
        (typeof n.utility !== 'string' || n.kind !== 'depot' || !Object.hasOwn(utilities, n.utility)),
    ) ||
    (c.legacy.rank ?? 0) > 3 ||
    (c.legacy.monuments ?? 0) > 7 ||
    ![
      a.ore,
      a.chip,
      a.steel,
      a.kits,
      a.cap,
      a.assigned,
      a.crews,
      a.shifts,
      a.rank,
      a.promoted,
      a.run,
      c.legacy.rank ?? 0,
      a.delivered,
      a.policy,
      a.cool,
      a.plan,
      a.tier,
      a.building,
      c.legacy.monuments ?? 0,
    ].every((v) => Number.isSafeInteger(v) && v >= 0) ||
    a.rank > 3 ||
    a.run > 29 ||
    (a.rank && a.tier < 3) ||
    a.policy > 2 ||
    a.cool > 30 ||
    a.tier > 3 ||
    a.building > period(a.tier) ||
    (a.tier === 3 && a.building) ||
    typeof a.train !== 'string' ||
    (a.train !== '' && !Object.hasOwn(runs, a.train)) ||
    a.plan !== (n ? milestone(n.kind) : 0) ||
    (!n && (a.tier || a.building)) ||
    c.nodes.filter((n) => isWork(n.kind)).length > 1 ||
    a.active !== c.nodes.some((n) => isShop(n.kind) || isWork(n.kind)) ||
    c.nodes.some(
      (n) =>
        n.work !== undefined &&
        (!usesCrew(n.kind) || !Number.isSafeInteger(n.work) || n.work < 0 || n.work >= recipes[n.kind].time),
    )
  )
    bad()
}

// Permanent utilities are laid into the foundations of the existing district.
// They work through a power cut. Replacing or demolishing the station
// removes its coverage, including from districts that have since grown.
export const utilities = {
  dyke: ['分洪堤网', [28, 10, 6], 1],
  grid: ['储能电网', [14, 18, 10], 2],
}
export const nearStation = (hub, n) => {
  const a = hub.q - n.q,
    b = hub.r - n.r
  return a * a + b * b + a * b <= 4
}
export const generating = (n) => n.kind === 'sun' || n.kind === 'wind'
export function utilityMap(c) {
  const grid = layout(c)
  if (grid.coverage) return grid.coverage
  const map = new Map()
  for (const n of c.nodes) {
    if (!n.utility) continue
    const bit = utilities[n.utility][2]
    map.set(n, (map.get(n) || 0) | bit)
    for (const i of grid.ring(n, true)) {
      const a = c.nodes[i]
      if (nearStation(n, a)) map.set(a, (map.get(a) || 0) | bit)
    }
  }
  return (grid.coverage = map)
}
export function serviceArea(c, station, type) {
  const bit = utilities[type][2],
    map = utilityMap(c)
  return c.nodes.filter(
    (n) =>
      nearStation(station, n) &&
      (type === 'grid' ? generating(n) : n.kind !== 'hub') &&
      (station.utility === type || !((map.get(n) || 0) & bit)),
  )
}
function upgrade(g, arg) {
  const c = g.city,
    f = c.industry,
    at = layout(c),
    depot = at.at(arg)
  if (!depot || depot.kind !== 'depot' || !depot.on) return '需要联网的货运站'
  if (c.nodes.length < 60) return '建满 60 区可改造货运站'
  if (typeof arg.type !== 'string' || !Object.hasOwn(utilities, arg.type)) return '无效的改造'
  if (depot.utility === arg.type) return '这座站已完成该改造'
  if (!serviceArea(c, depot, arg.type).length) return '未覆盖新街区 · 换站或先建风塔、光场'
  const [name, cost] = utilities[arg.type]
  const [steel, chip, kits] = cost
  if (f.steel < steel || f.chip < chip || f.kits < kits) return name + '需要 ' + priceText(cost)
  f.steel -= steel
  f.chip -= chip
  f.kits -= kits
  depot.utility = arg.type
  at.coverage = null
  return ''
}
