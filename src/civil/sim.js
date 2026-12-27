import { charter, cityOrder, updateCity, floodReport, validateCity, planets } from './frontier.js'
import {
  pad,
  flight,
  order,
  gridDraw,
  hydro,
  fields,
  stage,
  settle,
  liftTicks,
  validateFlight,
} from './voyage.js'
import { divideX } from './lock.js'
import { connect, townView, online, raised, fixture, streetFloor } from './ward.js'
import { pilot, move, fly, dt, floor } from './pilot.js'
import { edge, land, bowl, arch, sites, quarry, blocked, waterway, towns, buildings, bridge } from './land.js'
import { clamp } from '../view/mesh.js'
const { abs, hypot, min, max, round, sin, PI } = Math
export function colony(planet = 0, inherit = '') {
  const g = create()
  g.city = charter(planet, inherit)
  g.stock = 94
  g.stores = 26
  g.charge = 60
  fly(g)
  g.scan = true
  Object.assign(g.d, { x: planets[planet].x, z: planets[planet].z, pitch: 0.66, yaw: 0.23, range: 156 })
  return g
}
export const labels = {
  dam: '弧形水坝',
  cut: '西洼分洪渠',
  solar: '光伏阵列',
  farm: '水培温室',
  pump: '排涝站',
}
export const gates = ['智能调蓄', '完全开闸', '闭闸蓄水']
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
export function voyage(chart = 0) {
  if (!Number.isInteger(chart) || !fields[chart]) throw Error('未知水文')
  return { ...create(), voyage: flight(chart) }
}
export function create() {
  return {
    ...pilot(),
    version: 6,
    tick: 0,
    rain: 0,
    waterKey: '0',
    level: 0,
    pool: 0,
    lake: 0,
    wall: null,
    dig: 0,
    scan: false,
    mine: null,
    works: [],
    job: null,
    freight: null,
    stock: 0,
    pause: false,
    gate: 0,
    flow: 0,
    spill: 0,
    channel: 0,
    clock: 0,
    wave: 1,
    peak: 0,
    evac: 0,
    stores: 32,
    food: 0,
    charge: 30,
    restore: 0,
    report: [],
    key: 0,
    log: [],
  }
}
export const basinLimit = (cut) => (6 + cut.size * 3) * 60
export function basinFill(g) {
  if (!g.retained) return 0
  const cut = g.works.find((w) => w.type === 'cut')
  return cut ? g.retained / basinLimit(cut) : 0
}
export function water(g, x, z) {
  if (x < divideX && bowl(x, z) < 1.23) return g.lake
  if (g.wall && abs(x) < 113 && z >= arch(x, g.wall.z) && z < 420) return g.pool
  return g.level
}
export function plan(type, pos, size = 1, via = null) {
  if (type === 'dam') pos = sites[Number(pos.z > 178)]
  if (type === 'cut') pos = sites[2]
  const { x, z } = pos,
    h = type === 'dam' ? 32 + size * 12 : 0
  const cost =
    type === 'dam'
      ? (z === 144 ? 56 : 36) + 20 * size
      : type === 'cut'
        ? 32 + 12 * size
        : { solar: 12, farm: 16, pump: 24 }[type]
  return { x, z, type, size, h, cost, via, done: 0 }
}
export function check(g, j) {
  if (!g.mine) return '请先部署采矿蜂群'
  if (g.city && j?.type !== 'cut' && j?.type !== 'dam') return '请在城区规划中建设'
  if (g.job) return '施工队正在作业'
  if (
    !j ||
    !Object.hasOwn(labels, j.type) ||
    ![0, 1, 2].includes(j.size) ||
    !(abs(j.x) < edge - 16 && abs(j.z) < edge - 16)
  )
    return '请在谷地内选址'
  if (j.via && !(abs(j.via.x) < edge - 16 && abs(j.via.z) < edge - 16)) return '中转点越界'
  if (g.voyage?.chart === 1 && j.type === 'dam' && !(j.z > 178)) return '下峡断裂，请换上坝址'
  if (g.voyage && dist(j, pad) < 35) return '请避开发射台'
  if (g.works.length >= 24) return '已达本区建设上限'
  if (j.type === 'dam' || j.type === 'cut') {
    if (g.works.some((w) => w.type === j.type)) return '已有该工程'
    return ''
  }
  if (g.works.some((w) => dist(j, w) < 26) || quarry.some((w) => dist(j, w) < 20) || dist(j, g.p) < 13)
    return '太靠近设施或降落点'
  const { x, z } = j,
    y = land(x, z, g.dig)
  if (
    (x > 110 && x < 229 && z > 37 && z < 125) ||
    (abs(x) < 124 && z > 113 && z < 260) ||
    (x < 0 && x > -250 && abs(z - waterway(x)) < 32) ||
    (bridge(z) && abs(x) < 80) ||
    towns.some((t) => dist(j, t) < 79)
  )
    return '请避开街区和水工走廊'
  for (let i = 0; i < 8; i++) {
    const u = x + 11 * sin((i * PI) / 4),
      v = z + 11 * Math.cos((i * PI) / 4),
      a = land(u, v, g.dig)
    if (a <= water(g, u, v) || abs(a - y) > 5 || blocked(u, v)) return '请选平缓干燥的地面'
  }
  return ''
}
export function command(g, action, arg) {
  if (g.voyage?.end && action !== 'ignite') return '航程已结束'
  switch (action) {
    case 'city': {
      const err = cityOrder(g, arg)
      if (err) return err
      if (!g.mine) g.mine = quarry[g.city.planet === 1 ? 0 : 1]
      break
    }
    case 'program':
    case 'drop':
    case 'ship':
    case 'route':
    case 'shield':
    case 'ignite': {
      const msg = order(g, action, arg)
      if (msg) return msg
      // Move a pilot standing on the service mast to the rim before raising the hull.
      if (action === 'ship' && dist(g.p, pad) < 6.7)
        Object.assign(g.p, { x: pad.x + 9, z: pad.z, y: pad.y + 0.3, vy: 0 })
      break
    }
    case 'fly':
      fly(g)
      break
    case 'land': {
      const t = towns[townView(g)]
      if (!t) return '请让无人机靠近城镇'
      const x = t.x - 17.6,
        z = t.z + 1.55,
        y = floor(g, x, z)
      if (water(g, x, z) > y + 0.5) return '落点积水，请等待退水或用无人机调度'
      fly(g)
      Object.assign(g.p, {
        x,
        y: y + 4.6,
        z,
        vx: 0,
        vz: 0,
        vy: 0,
        swim: false,
        grounded: false,
        impact: 0,
        yaw: 0.715,
        angle: 0.86,
        pitch: -0.035,
        range: 6.85,
      })
      break
    }
    case 'relay': {
      const msg = connect(g, arg)
      if (msg) return msg
      break
    }
    case 'scan':
      if (!g.drone) return '请先升起无人机'
      g.scan = true
      break
    case 'mine':
      if (g.city || !g.scan || g.mine || !quarry[arg]) return '需先勘测矿脉'
      g.mine = quarry[arg]
      if (g.voyage) g.voyage.start = g.tick
      g.key++
      break
    case 'build': {
      const msg = check(g, arg)
      if (msg) return msg
      g.pause = false
      g.job = plan(arg.type, arg, arg.size, arg.via)
      g.key++
      break
    }
    case 'pause':
      g.pause = !g.pause
      break
    case 'gate':
      if (!g.wall && !g.dig) return '尚未接入闸门'
      g.gate = (g.gate + 1) % 3
      if (g.voyage && [1, 2].includes(g.voyage.mode)) g.voyage.mode = 0
      break
    case 'cancel':
      if (!g.job) return '暂无施工'
      if (g.volume && g.job.type === 'dam') return '请完全开闸排空水库再撤建'
      g.stock = min(100, g.stock + (g.freight?.load || 0))
      g.pause = false
      g.job = g.freight = null
      if (!g.works.some((w) => w.type === 'dam')) g.wall = null
      if (!g.works.some((w) => w.type === 'cut')) g.dig = 0
      g.key++
      break
    default:
      return '未知指令'
  }
  g.log.push([g.tick, action, arg ?? null])
  if (g.log.length > 128) g.log.shift()
  return ''
}
export function route(g, j) {
  const p = [g.mine, ...(j.via ? [j.via] : []), j]
  return { p, len: p.slice(1).reduce((s, a, i) => s + dist(a, p[i]), 0) }
}
export function truck(g) {
  const { p, len } = route(g, g.job)
  let d = len * g.freight.t
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i],
      l = dist(a, b)
    if (d <= l || i === p.length - 1) {
      const f = clamp(d / max(0.01, l))
      return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]
    }
    d -= l
  }
}
export const freightSpeed = (g) => (online(g, 1) ? 1.5 : 1)
function construct(g) {
  const j = g.job
  if (!j || g.pause) return
  if (!g.freight) {
    const load = min(4, j.cost - j.done)
    if (g.stock < load) return
    g.stock -= load
    g.freight = { load, t: 0, len: route(g, j).len }
  }
  const f = g.freight
  f.t += (dt * freightSpeed(g)) / (1.2 + f.len / 98)
  if (f.t < 1) return
  if (online(g, 1)) g.relay.output += f.load
  j.done += f.load
  g.freight = null
  g.key++
  if (j.type === 'dam') g.wall = { z: j.z, h: (j.h * j.done) / j.cost }
  if (j.type === 'cut') g.dig = j.done / j.cost
  if (j.done >= j.cost) {
    if (j.type === 'ship') {
      if (j.size === 0) g.voyage.hull = true
      else g.voyage.engine = j.size
    } else g.works.push(j)
    g.job = null
  }
}
export const onset = (g) =>
  g.city
    ? max(60, planets[g.city.planet].rise - 5 * (g.wave - 1))
    : g.voyage
      ? fields[g.voyage.chart].rise[stage(g)]
      : max(68, 150 - (g.wave - 1) * 8)
export const warning = (g) => max(0, onset(g) - g.clock)
const tent = (x, w) => max(0, 1 - abs(x) / w)
export const crest = (g) =>
  g.city
    ? min(31, planets[g.city.planet].tide + (g.wave - 1) * 3)
    : g.voyage
      ? fields[g.voyage.chart].peaks[stage(g)]
      : min(18, 11 + (g.wave - 1) * 1.35)
const tenth = (x) => round(x * 10) / 10
export const logistics = (g) => ({
  oldRoad: g.pool < 8,
  ferry: g.lake >= 3,
  rail: !g.evac && (g.charge > 0 || g.flow * g.pool > 16),
})
// Footings are stationary. Excavation is the only runtime edit to the
// height field. A weak key keeps this cache out of saves and discarded runs.
const footing = new WeakMap()
function foundation(w, dig) {
  let point = footing.get(w)
  if (!point || point.dig !== dig || point.x !== w.x || point.z !== w.z) {
    point = { x: w.x, z: w.z, dig, y: land(w.x, w.z, dig) }
    footing.set(w, point)
  }
  return point.y
}
export function economy(g) {
  let panels = 0,
    pumps = 0,
    farms = 0
  for (const w of g.works) {
    if (w.type === 'dam' || w.type === 'cut') continue
    if (foundation(w, g.dig) < water(g, w.x, w.z)) continue
    if (w.type === 'solar') panels++
    if (w.type === 'pump' && dist(towns[0], w) < 175) pumps++
    if (w.type === 'farm') farms++
  }
  const power =
    1 +
    (online(g, 2) ? 1.25 : 0) +
    panels * (1 - g.rain * (g.voyage?.chart === 1 ? 0.84 : 0.55)) +
    min(2, (g.flow * g.pool) / 56)
  return { power, panels, pumps, farms }
}
// The port is outside the excavation. Resolve its immutable thresholds
// once, keeping the same strict inequality even at matching water levels.
const sills = buildings
  .filter((w) => !w.town)
  .map((w) => land(w.x, w.z))
  .sort((a, b) => a - b)
function relocations(stage) {
  let lo = 0,
    hi = sills.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sills[mid] < stage) lo = mid + 1
    else hi = mid
  }
  return lo
}
export function tick(g, v = {}) {
  const mission = g.voyage
  if (mission?.end) {
    if (mission.end === 'launch') {
      g.tick++
      if (++mission.lift >= liftTicks) mission.end = 'orbit'
    }
    return
  }
  if (mission?.at === g.tick) {
    mission.at = null
    order(g, 'shield')
  }
  g.tick++
  if (v) move(g, { x: 0, z: 0, ...v }, water)
  if (!g.mine) return
  g.clock += dt
  const time = g.clock - onset(g)
  const input =
    crest(g) *
    (g.city?.planet === 1
      ? max(tent(time - 18, 12) * 0.68, tent(time - 55, 16))
      : mission?.chart === 1 || g.city?.planet === 2
        ? Math.max(tent(time - 20, 20) * 0.93, Math.min(1, tent(time - 59, 31) * 1.61))
        : tent(time - 20, 20) * 0.77 + tent(time - 61, 26))
  g.rain = clamp((time + 18) / 18) * clamp((94 - time) / 12)
  const { power, pumps, farms } = economy(g)
  if (online(g, 2)) g.relay.output += 1.25 * dt
  const pumpUse = g.level > 4 ? pumps * 1.25 : 0
  const draw = gridDraw(g, power, 1 + pumpUse + farms * 0.18)
  if (!g.city) g.charge = clamp(g.charge + (power - 1 - pumpUse - farms * 0.18 - draw) * dt, 0, 120)
  const supply = logistics(g)
  const haul = (supply.oldRoad || online(g, 1) ? 1 : 0.62) + (supply.ferry ? 0.36 : 0)
  if (!g.city)
    g.stock = min(
      100,
      g.stock +
        dt *
          min(
            2.8,
            (g.mine.x < 0 ? 1 : 1.24) *
              power *
              haul *
              (draw > 0 ? 0.64 : 1) *
              (mission && !g.stores ? 0.55 : 1),
          ),
    )
  construct(g)
  // Flows in equivalent downstream stage units. Integrate volumes before rounding for rendering.
  let out = input
  g.spill = 0
  const cap = g.wall ? g.wall.h * (g.wall.z === 144 ? 13 : 8) : 0
  if (cap || g.volume) {
    const stored = g.volume || 0
    const release =
      g.gate === 2
        ? 0
        : g.gate === 1
          ? 16
          : mission?.mode === 2
            ? 8.4
            : mission?.mode === 1
              ? 5.6
              : time < 0 || time > 87
                ? 1.6
                : 3.4
    const pass = min(stored / dt + input, release)
    const next = stored + (input - pass) * dt
    g.spill = max(0, next - cap) / dt
    g.volume = next < 0.001 ? 0 : clamp(next, 0, cap)
    out = pass + g.spill
    g.pool = tenth(g.volume / (g.wall?.z === 144 ? 13 : 8))
  }
  g.flow = g.wall ? out : 0
  const cut = g.works.find((w) => w.type === 'cut')
  const divide =
    cut && g.gate !== 2
      ? min(max(0, out - 1), 6 + cut.size * 2, max(0, (basinLimit(cut) - (g.retained || 0)) / dt))
      : 0
  if (mission) hydro(g, Math.max(0, g.flow - g.spill), divide)
  g.channel = divide
  out -= divide
  g.retained = max(0, (g.retained || 0) + (divide - (time < 0 || time > 90 ? 0.85 : 0)) * dt)
  g.lake = tenth(g.retained / 60)
  g.stage = (g.stage || 0) + (out - (g.stage || 0)) * dt * 0.55
  g.level = tenth(g.stage)
  g.pool = g.wall ? max(g.level, g.pool) : 0
  g.waterKey = [g.level, g.pool, g.lake, g.wall?.z].join()
  g.peak = max(g.peak, g.level)
  const street = g.level - (g.charge > 0 ? min(5, pumps * 2.3) : 0)
  g.evac = relocations(street - (mission?.assist > 0 ? 5.6 : 0))
  if (mission?.assist > 0) mission.assist--
  g.restore = max(g.restore || 0, g.evac)
  if (g.city) {
    if (g.tick - g.city.last >= 20) updateCity(g)
  } else
    g.food +=
      (farms * (g.charge > 0 ? 0.09 : 0.018) + (supply.rail ? 0.014 : 0) + (supply.ferry ? 0 : 0.01)) * dt
  while (g.food >= 1) {
    g.food--
    g.stores++
  }
  if (time >= 103) {
    const exposed = g.city ? 0 : min(g.stores, g.restore * 2)
    const saved = min(exposed, raised(g))
    const loss = exposed - saved
    g.stores -= loss
    const report = { wave: g.wave, peak: g.peak, evac: g.restore, loss }
    if (g.relay) {
      report.partner = g.relay.town
      if (!report.partner) report.saved = saved
      else report.output = Math.floor(g.relay.output)
      delete g.relay
    }
    if (g.city) floodReport(g, report)
    if (mission) settle(g, report)
    g.report.unshift(report)
    g.report.length = min(8, g.report.length)
    g.wave++
    g.clock = g.peak = g.restore = 0
  }
}
export function restore(data) {
  const g = JSON.parse(data)
  if (g) {
    validateFlight(g)
    validateCity(g)
  }
  if (
    g?.version !== 6 ||
    !Array.isArray(g.works) ||
    g.works.length > 24 ||
    !Array.isArray(g.report) ||
    !Number.isSafeInteger(g.tick) ||
    !Array.isArray(g.log)
  )
    throw Error('存档格式不符')
  if (
    'relay' in g &&
    (!g.relay ||
      ![0, 1, 2].includes(g.relay.town) ||
      !Number.isSafeInteger(g.relay.start) ||
      g.relay.start < 0 ||
      g.relay.start > g.tick ||
      !Number.isFinite(g.relay.output) ||
      g.relay.output < 0)
  )
    throw Error('协作记录错误')
  for (const o of [g.p, g.d, ...g.works, ...(g.job ? [g.job] : [])])
    if (!(abs(o.x) <= edge && abs(o.z) <= edge)) throw Error('坐标错误')
  // P6.5 pilots may have saved on the old glacier or east ridge.
  // Respect an airborne pilot's altitude when the new ground is below.
  const p = g.p
  // A previous save can be standing where a tower used to be hollow.
  if (fixture(p.x, p.z)) {
    const t = towns.find((t) => dist(t, p) < 82)
    p.x = t.x - 17.6
    p.z = t.z + 1.55
    p.y = max(p.y, floor(g, p.x, p.z))
  }
  if (p.z > 112 || streetFloor(p.x, p.z, -Infinity) > -Infinity) {
    const y = floor(g, p.x, p.z)
    if (y > p.y || (p.grounded && !p.swim && p.y - y > 1)) p.y = y
  }
  return g
}
