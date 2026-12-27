// Chapter state lives in the simulation. The HUD, forecast and flight camera
// only read it. The free-build save never acquires these fields.
import { pad } from './land.js'
export { pad }
import { dt } from './pilot.js'
import { raised } from './ward.js'

export const fields = [
  { name: '双峰谷', peaks: [11, 15, 23], rise: [82, 68, 58], hint: '两峰之间会落水，适合留出库容' },
  { name: '断峡长雨', peaks: [10, 13, 16], rise: [88, 72, 58], hint: '下坝址断裂，只能筑上坝。长雨削弱光伏' },
]
export const load = 36
export const liftTicks = 240
export const parts = ['修复船体', '水轮机芯', '光帆机芯']
export const routes = ['供城', '稳流', '强流', '并网']
export const surgeCost = 12
export const surgeTicks = 440
export const flight = (chart = 0) => ({
  chart,
  hull: false,
  engine: 0,
  mode: 0,
  fuel: 0,
  water: 0,
  grid: 0,
  assist: 0,
  spent: false,
  at: null,
  food: 0,
  dry: 0,
  start: 0,
  end: '',
  lift: 0,
  link: 0,
  drops: 0,
  orbital: 0,
  arrival: -200,
  payload: 0,
})
export const stage = (g) => Math.min(2, g.wave - 1)
// The ship may take only uncommitted food. Protect aid owed to households
// even if the player launches one tick before settlement.
export const reserved = (g) => (g.wave > 3 ? 0 : 8 + Math.max(0, Math.min(g.stores, g.restore * 2) - raised(g)))
export const cargo = (g) => Math.max(0, g.stores - reserved(g))
export const ready = (g) => g.wave >= 3 && !!g.voyage?.engine && cargo(g) >= load && g.voyage.fuel >= 100
export const medal = (g) => (g.voyage.safe && g.wave === 4 ? 3 : g.voyage.safe ? 2 : 1)
// A linked run can ask the last ship for supplies. Independent best times
// never include this assistance. No consumables are attached to localStorage.
export const support = (g) => (medal(g) === 3 ? 2 : 1)
export const remaining = (a) => a.link - a.drops
export function flowHint(g, i = g.voyage.mode) {
  if (i === 0 && g.voyage.fuel >= 100) return '满能 · 选稳流预泄，或供城保留库水'
  if (i === 0) return '供城 · 保留电力，正常采矿'
  if (i === 3 && g.voyage.fuel >= 100) return '电池已满 · 仍可选稳流提前腾出库容'
  if (i === 3) return '并网 · 用余电和蓄电充能，采矿慢 36%'
  if (g.gate !== 0) return '先切回智能调蓄'
  if (!g.works.some((w) => w.type === 'dam' || w.type === 'cut')) return '水轮需要建好坝或渠'
  return i === 1 ? '稳流 · 坝限流 5.6，留意库容' : '强流 · 坝限流 8.4，港区可能进水'
}
export const fuelText = (a) => Math.floor(a.fuel)
export function objective(g) {
  const a = g.voyage,
    rest = []
  if (!a.hull) rest.push('船体')
  if (!a.engine) rest.push('机芯')
  if (a.fuel < 100) rest.push('缺 ' + (100 - fuelText(a)) + ' 能')
  if (cargo(g) < load) rest.push('缺 ' + (load - cargo(g)) + ' 粮')
  if (!rest.length && g.wave < 3) rest.push('第二汛后可点火')
  return rest.join(' · ')
}
export function shipJob(i) {
  return { type: 'ship', size: i, x: pad.x, z: pad.z, h: 0, cost: i === 0 ? 44 : 40, done: 0, via: null }
}
export function order(g, id, arg) {
  const a = g.voyage
  if (!a || !g.mine) return '先选本次航程的矿点'
  if (a.end && !(a.end === 'window' && id === 'ignite')) return '航程已结束'
  if (id === 'program') {
    if (a.spent) return '本汛已经用过应急泵'
    if (arg === null) {
      a.at = null
      return ''
    }
    const duration = fields[a.chart].rise[stage(g)] + 103
    if (
      !Number.isSafeInteger(arg?.at) ||
      arg.at < g.tick ||
      arg.at - g.tick >= Math.round((duration - g.clock) / dt)
    )
      return '请选择本汛的时间'
    const msg = order(g, 'route', arg.route)
    if (msg) return msg
    a.at = arg.at
  } else if (id === 'drop') {
    if (!remaining(a) || ![1, 2].includes(arg)) return '没有可用的轨道舱'
    if (g.tick - a.arrival < 60) return '上一舱还在降落'
    if (arg === 1 && a.fuel > 88) return '至少留出 12 能的空间'
    if (arg === 1) fill(a, 'orbital', 12)
    else g.stores += 8
    a.payload = arg
    a.arrival = g.tick
    a.drops++
  } else if (id === 'ship') {
    if (a.engine || !Number.isInteger(arg) || !parts[arg] || !a.hull !== (arg === 0)) return '请按顺序建造'
    if (g.job) return '施工蜂群正忙'
    g.job = shipJob(arg)
    g.pause = false
    g.key++
  } else if (id === 'route') {
    if (!Number.isInteger(arg) || !routes[arg]) return '未知调度'
    if (a.fuel >= 100 && arg === 3) return '已充满，余电留给城镇'
    if (arg === 1 || arg === 2) {
      if (!g.works.some((w) => w.type === 'dam' || w.type === 'cut')) return '先完成一座坝或分洪渠'
      if (g.gate !== 0) return '切回智能调蓄后再启用水轮'
    }
    a.mode = arg
  } else if (id === 'shield') {
    if (a.spent) return '应急泵每汛限用一次'
    if (a.fuel < surgeCost) return '应急泵需要 ' + surgeCost + ' 能'
    a.at = null
    a.fuel -= surgeCost
    a.assist = surgeTicks
    a.spent = true
  } else if (id === 'ignite') {
    if (!ready(g)) return objective(g)
    g.stores -= load
    a.at = null
    a.end = 'launch'
    a.lift = 0
    a.mode = 0
    a.finish = g.tick - a.start
    a.safe = Math.max(g.restore, ...g.report.map((r) => r.evac)) === 0
    g.key++
  } else return '未知指令'
  return ''
}
export function fill(a, source, amount) {
  const gain = Math.min(100 - a.fuel, amount)
  a.fuel += gain
  a[source] += gain
  if (a.fuel >= 100 && gain > 0) a.mode = 0
}
// The grid serves towns first. Charging only consumes available generation
// and battery reserves, with the same upper bound on both.
export function gridDraw(g, power, draw) {
  const a = g.voyage
  if (a?.mode !== 3) return 0
  const rate = a.engine === 2 ? 0.358 : 0.17
  const take = Math.max(0, Math.min(2.15, g.charge / dt + power - draw, ((100 - a.fuel) * 2.15) / (rate * dt)))
  fill(a, 'grid', (rate * dt * take) / 2.15)
  return take
}
export function hydro(g, pass, divide) {
  const a = g.voyage
  if (!a || (a.mode !== 1 && a.mode !== 2) || g.gate !== 0) return
  // A parcel flowing through both structures can drive the turbine once.
  // Overflow, runoff bypassing the works and an unfinished dam earn nothing.
  const through = g.wall && g.job?.type !== 'dam' ? pass : 0
  const hard = a.mode === 2
  const effective = Math.min(hard ? 8.4 : 5.6, Math.max(through, divide))
  fill(a, 'water', effective * dt * (hard ? 0.109 : 0.075) * (a.engine === 1 ? 1.58 : 1))
}
export function settle(g, r) {
  const a = g.voyage
  const meal = Math.min(8, g.stores)
  g.stores -= meal
  a.food += meal
  if (!r.evac) a.dry++
  Object.assign(r, { stores: g.stores, fuel: fuelText(a), meal, shield: a.spent })
  a.at = null
  a.assist = 0
  a.spent = false
  if (g.wave === 3) a.end = a.engine && a.fuel >= 100 && g.stores >= load ? 'window' : 'miss'
}
export function validateFlight(g) {
  const a = g.voyage
  if (!a) {
    if (g.job?.type === 'ship') throw Error('船坞存档异常')
    return
  }
  if (
    !Number.isInteger(a.chart) ||
    !fields[a.chart] ||
    !Number.isInteger(a.mode) ||
    !routes[a.mode] ||
    !Number.isInteger(g.wave) ||
    g.wave < 1 ||
    g.wave > 4 ||
    !Number.isInteger(a.engine) ||
    !parts[a.engine] ||
    typeof a.hull !== 'boolean' ||
    (a.engine && !a.hull) ||
    !['', 'window', 'launch', 'miss', 'orbit'].includes(a.end) ||
    (!a.end && g.wave > 3) ||
    ![a.fuel, a.grid, a.water, a.start, a.assist, a.food, a.dry, a.lift].every(
      (v) => Number.isFinite(v) && v >= 0,
    ) ||
    (a.at !== null &&
      (!Number.isSafeInteger(a.at) ||
        a.at < g.tick ||
        a.at - g.tick >= Math.round((fields[a.chart].rise[stage(g)] + 103 - g.clock) / dt) ||
        a.spent ||
        a.end)) ||
    ![0, 1, 2].includes(a.link) ||
    ![0, 1, 2].includes(a.drops) ||
    a.drops > a.link ||
    ![0, 1, 2].includes(a.payload) ||
    !Number.isSafeInteger(a.arrival) ||
    a.arrival > g.tick ||
    !Number.isFinite(a.orbital) ||
    a.orbital < 0 ||
    a.orbital > 12 * a.drops ||
    (a.end === 'window' && (g.wave !== 4 || !ready(g))) ||
    (a.end === 'miss' && g.wave !== 4) ||
    (['launch', 'orbit'].includes(a.end) &&
      (!Number.isSafeInteger(a.finish) ||
        a.finish < 0 ||
        !a.engine ||
        g.wave < 3 ||
        typeof a.safe !== 'boolean' ||
        (a.end === 'orbit') !== (a.lift === liftTicks))) ||
    a.fuel > 100 ||
    !Number.isInteger(a.lift) ||
    a.lift > liftTicks ||
    a.assist > surgeTicks ||
    (g.job?.type === 'ship' &&
      (a.engine ||
        !Number.isInteger(g.job.size) ||
        !parts[g.job.size] ||
        (g.job.size === 0) === a.hull ||
        g.job.cost !== shipJob(g.job.size).cost))
  )
    throw Error('航程存档异常')
}
