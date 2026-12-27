import { afloat, beat, sailing, seaJob } from './shoal.js'
import { lotJob, projects, dispatch, extraJob, updateHaven, finishProject } from './haven.js'
import {
  arkTasks,
  arkNotes,
  arkStrikes,
  arkJob,
  advanceArk,
  arkLocked,
  arkAllowed,
  finishArk,
} from './ark.js'
import { gridNotes, gridTasks, gridStrikes, advanceGrid, finishGrid, gridAllowed, gridJob } from './grid.js'
import { smithStrikes, advanceSmith, finishSmith, smithJob, smithNotes, smithTasks } from './forge.js'
import {
  windTasks,
  windNotes,
  advanceWind,
  fieldJob,
  fieldHint,
  workshop,
  windSwitch,
  finishWind,
} from './wind.js'
import {
  stormTasks,
  stormNotes,
  advanceStorm,
  defence,
  relief,
  stormBlock,
  stormAllowed,
  stormReason,
  finishStorm,
  floodAction,
} from './surge.js'
import {
  familyTasks,
  familyNotes,
  advanceFamilies,
  finishFamily,
  familyAllowed,
  familyAction,
} from './households.js'
import { valeTasks, valeNotes, valeAction, valeReason, advanceVale, finishVale, openVale } from './vale.js'
import { CLEAR, advanceTide, tideAction, tideTasks, tideNotes, finishTide } from './tide.js'
// Simulation only. The journal records button edges, never a grant of items or a destination.
import { clamp, cross, dot, sub } from '../view/mesh.js'
import { distance, nearbyObstacles } from './surface.js'
import { HZ, walker, step } from './walk.js'

export const SUNSET = 65 * HZ,
  NIGHT = 112 * HZ,
  SLEEP = 8 * HZ
const metres = (r, a, b) => distance(a, b) * r
export const names = {
  pad: '发射台',
  picker: '采花人',
  vein: '锈色山岩',
  forge: '石炉',
  saw: '木匠',
  loom: '织娘',
  field: '麦田',
  barn: '粮仓',
  lodge: '林场',
  mill: '风磨坊',
  haven: '避难台',
  castaway: '采花人',
  ridge: '坡上苗床',
  store: '木桩屋',
  winch: '绞盘',
  pod: '坠落舱',
  spring: '石泉',
  bush: '星莓丛',
  log: '倒木',
  branch: '断枝',
  camp: '泉边营地',
  tree: '林木',
  visitor: '采花人',
}
export const tasks = {
  ...projects,
  ...arkTasks,
  ...gridTasks,
  ...smithTasks,
  ...windTasks,
  ...familyTasks,
  ...stormTasks,
  ...valeTasks,
  ...tideTasks,
  salvage: ['拆取物资', 62],
  craft: ['组装手斧', 77],
  water: ['装满水壶', 62],
  berry: ['采星莓', 48],
  split: ['劈开倒木', 85],
  chop: ['砍取木料', 99],
  gather: ['拾起断枝', 39],
  patch: ['修补舱门', 103],
  pitch: ['支起帆棚', 112],
  fire: ['生火', 72],
  sleep: ['安睡到清晨', SLEEP],
  share: ['分她一颗星莓', 99],
  preserve: ['送她烤果酱', 99],
}
export const notes = {
  ...dispatch,
  ...arkNotes,
  ...gridNotes,
  ...smithNotes,
  ...windNotes,
  ...familyNotes,
  ...stormNotes,
  ...valeNotes,
  ...tideNotes,
  salvage: '找到金属片、隔热帆和电芯',
  craft: '手斧装好了。一张帆，修舱还是搭棚？',
  water: '清泉装满了水壶',
  berry: '摘到一捧星莓',
  gather: '捡到一根干枝',
  split: '劈出两份木料',
  patch: '舱灯亮了，今晚有暖气了',
  pitch: '棚子搭好了，再添一根柴',
  fire: '火升起来了',
  sunset: '太阳快落山了',
  night: '入夜了，在暖光旁能回温',
  chill: '好冷，快回岸边取暖',
  rescue: '应急信标把你送回岸边，行囊还在',
  sleep: '晚安，陌生的星球',
  share: '她把一朵金盏花别在你的背囊上',
  preserve: '她把一朵蓝星花别在你的背囊上',
}
export function firstNight(site, map) {
  // Stay in the clear arrival corridor. Snap props to dry ground, favour
  // level footprints, never replace trees or flatten a coast for a tent.
  const nodes = [{ key: 'pod', n: site.features[0].n, r: 1.48 }]
  function place(key, x, z, r) {
    let best,
      cost = Infinity
    for (let i = -4; i <= 4; i++)
      for (let j = key === 'camp' ? -10 : -5; j <= 4; j++) {
        const a = x + i * 0.38,
          b = z + j * 0.38,
          n = site.at(a, b)
        const ground = site.sample(n).ground
        if (
          Math.abs(a) > 3.55 ||
          ground < site.radius + 0.38 ||
          Math.abs(a) < r + 0.4 ||
          nodes.some((o) => metres(site.radius, o.n, n) < o.r + r + 1.02)
        )
          continue
        const slope = Math.max(
          ...[
            [r, 0],
            [-r, 0],
            [0, r],
            [0, -r],
          ].map(([dx, dz]) => Math.abs(site.sample(site.at(a + dx, b + dz)).ground - ground)),
        )
        const score = i * i + j * j + 30 * slope * slope
        if (
          score >= cost ||
          nearbyObstacles(site, map, n).some((o) => metres(site.radius, o.n, n) < o.r + r + 0.32)
        )
          continue
        best = n
        cost = score
      }
    // An exceptional steep coast can put the nominal anchor under water.
    // Search the wider landing area before accepting a fallback.
    if (!best) {
      for (let a = -6; a <= 6; a += 0.5)
        for (let b = -3; b <= 13; b += 0.5) {
          const n = site.at(a, b)
          const score = (a - x) ** 2 + (b - z) ** 2
          if (
            score >= cost ||
            Math.abs(a) < r + 0.4 ||
            site.sample(n).ground < site.radius + 0.38 ||
            nodes.some((o) => metres(site.radius, o.n, n) < o.r + r + 0.8) ||
            nearbyObstacles(site, map, n).some((o) => metres(site.radius, o.n, n) < o.r + r + 0.3)
          )
            continue
          cost = score
          best = n
        }
    }
    if (!best) throw Error('这片海岸没有安全营地，请换一颗星球')
    nodes.push({ key, n: best, r })
  }
  place('camp', -2.05, 11.95, 1.04)
  place('spring', -2.15, 8.35, 0.86)
  place('bush', 1.67, 3.18, 0.52)
  place('log', 2.25, 8.8, 0.55)
  place('branch', 1.55, 5.92, 0.27)
  return {
    nodes,
    radius: site.radius,
    age: 0,
    warmth: 100,
    rescues: 0,
    done: false,
    choice: '',
    lit: false,
    wood: 0,
    water: 0,
    fruit: 0,
    plate: 0,
    sail: 0,
    cell: 0,
    axe: false,
    jam: 0,
    empty: {},
    cut: {},
    cutRevision: 0,
    revision: 0,
    work: null,
  }
}

export function lightAt(s) {
  if (!s || s.done) return 0
  const phase = clamp((s.age - SUNSET) / (NIGHT - SUNSET))
  const h = s.work
  if (h?.type !== 'sleep') return phase
  const t = h.elapsed / SLEEP
  return Math.max(phase, clamp(t * 2.75)) * (1 - clamp((t - 0.63) / 0.37))
}
export function bearing(p, n) {
  const v = sub(n, p.n)
  return Math.atan2(dot(v, cross(p.f, p.n)), dot(v, p.f))
}
export function warmSpot(s) {
  if (!s.lit) return null
  return s.nodes.find((o) => o.key === s.choice)
}
// One optional encounter, on a dry verge between shelter and spring.
// Never plant the guest inside a resumed character or a harvestable object.
export function dawnVisitor(p, site, map) {
  const s = p.night
  if (!s?.done || s.visitor) return
  const z = s.choice === 'camp' ? 8.4 : 5.25
  let best,
    score = Infinity
  // Keep the original verge first. A new store on a very narrow shore
  // can occupy its last open spot, so also check the outer path.
  for (const radius of s.tide ? [6, 11] : [6]) {
    for (let j = -radius - 3; j <= radius + 3; j++)
      for (let i = -radius; i <= radius; i++) {
        const x = i * 0.42,
          y = z + j * 0.43,
          n = site.at(x, y)
        const ground = site.sample(n).ground
        if (
          ground < site.radius + 0.38 ||
          metres(site.radius, n, p.n) < 1.48 ||
          s.nodes.some((o) => metres(site.radius, n, o.n) < 1.42 + o.r)
        )
          continue
        const slope = Math.abs(
          site.sample(site.at(x + 0.28, y)).ground - site.sample(site.at(x - 0.28, y)).ground,
        )
        const cost = Math.abs(x - 0.76) + Math.abs(y - z) + slope * 9
        if (
          cost >= score ||
          nearbyObstacles(site, map, n).some((o) => metres(site.radius, n, o.n) < o.r + 0.85)
        )
          continue
        best = n
        score = cost
      }
    if (best) break
  }
  if (!best) return
  if (s.tide) s.tide.revision++
  s.visitor = { key: 'visitor', n: best, r: 0.79 }
  s.nodes.push(s.visitor)
  s.revision++
  p.zone = -1
}
function actionFor(s, key) {
  if (s.empty[key]) return
  if (key === 'field') {
    const next = fieldJob(s)
    if (next) return next
  }
  const storm = floodAction(s, key)
  if (storm) return storm
  if (stormBlock(s, key)) return
  if (key === 'spring') return !s.water ? 'water' : null
  if (key === 'bush') return 'berry'
  if (key === 'branch') return 'gather'
  if (key === 'log') return 'split'
  if (key === 'tree') return s.axe ? 'chop' : null
  if (key === 'visitor' && !s.flower) return s.jam ? 'preserve' : s.fruit ? 'share' : null
  if (s.done || key === 'store' || key === 'winch' || key === 'ridge')
    return valeAction(s, key) || tideAction(s, key)
  if (key === 'pod' && !s.axe) return s.plate ? 'craft' : 'salvage'
  if (!s.choice) return key === 'pod' ? 'patch' : 'pitch'
  if (s.choice === key) return s.lit ? 'sleep' : 'fire'
}
function missing(s, type) {
  if (stormTasks[type]) return stormReason(s, type)
  if (type === 'irrigate' && s.wind?.rotor && !s.wind.folded && !s.water && !s.wind.water)
    return '井水回满后自动浇田'
  if (valeTasks[type]) return valeReason(s, type)
  if (type === 'ferry' && s.vale?.load) return '先送完背上的麦子'
  if (type === 'hoist' && !s.wood && !s.cell) return '缺木料，可从旁边背种子'
  if (type === 'rinse' && !s.water) return '去石泉装一壶清水'

  if (['split', 'chop', 'patch', 'pitch'].includes(type) && !s.axe) return '先在坠落舱组装手斧'
  if (type === 'pitch' && s.wood < 2) return '搭棚还差 ' + (2 - s.wood) + ' 份木料'
  if ((type === 'patch' || type === 'fire') && !s.wood) return '还需要一根干枝'
  if (type === 'sleep') return !s.water ? '先去石泉装水' : !s.fruit ? '先去摘些星莓' : ''
  return ''
}
// Let the return gesture finish before offering a different nearby task.
// The first step out of the exchange releases it, even by the spring.
export function receiving(p) {
  const s = p.night
  return !!s?.flower && p.tick - s.giftTick < 3 * HZ && p.travel - s.giftTravel < 0.19
}
// All interaction queries, including the HUD, resolve against the same local set.
export function secondaryAction(p, map) {
  if (p.night?.sea?.passage) return
  const ferry = sailing(p, true)
  if (ferry) return ferry
  if (p.night?.haven?.plan && !p.night.work) return lotJob(p, true)
  const direct = arkJob(p, true)
  if (direct || arkLocked(p.night)) return direct
  return defence(p) || windSwitch(p) || gridJob(p, true) || smithJob(p, map, true)
}
export function nearbyAction(p, map) {
  const s = p.night
  if (!s || s.work || receiving(p)) return null
  if (s.sea?.passage) return null
  if (s.sea?.here) return seaJob(p)
  if (s.haven?.plan) return lotJob(p, false)
  const take = arkJob(p)
  if (take || arkLocked(s)) return take || null
  const help = gridJob(p) || relief(p) || familyAction(p)
  if (help && (p.grounded || p.swim)) return help
  if (p.swim || !p.grounded) return null
  const task = workshop(p) || smithJob(p, map)
  if (task) return task
  if (s.vale?.plan) {
    const type = s.vale.barn ? 'furrow' : 'raise'
    return { type, target: s.vale.ghost, reason: missing(s, type), hint: s.vale.ghost?.hint }
  }
  let candidate = null,
    best = Infinity
  function consider(o) {
    const d = metres(p.radius, p.n, o.n) - o.r
    if (d > 1.23 || d >= best) return
    const type = actionFor(s, o.key)
    if (!type) return
    best = d
    candidate = {
      type,
      target: o,
      reason: missing(s, type),
      ...(windTasks[type] ? { hint: fieldHint(s, type) } : {}),
    }
  }
  for (const o of s.nodes) consider(o)
  if (s.axe)
    for (const c of p.colliders || []) {
      if (c.id != null && (c.wood ?? map.timber[c.id]) && !s.cut[c.id]) consider({ ...c, key: 'tree' })
    }
  return candidate
}
// Only a suggestion. Either shelter is reachable regardless of the selected heading.
export function guide(p, preferred) {
  const s = p.night
  if (s?.tide?.carrying) return s.tide.ridge
  if (s?.tide?.wet && s.tide.age >= CLEAR)
    return s.water ? s.tide.store : s.nodes.find((o) => o.key === 'spring')
  if (!s || s.done) return
  const route = s.choice || preferred
  const node = (key) => s.nodes.find((a) => a.key === key)
  if (!s.axe) return node('pod')
  if (!s.fruit) return node('bush')
  const cost = s.lit ? 0 : s.choice ? 1 : route === 'camp' ? 3 : 1
  if (s.wood < cost) {
    if (!s.empty.branch) return node('branch')
    if (!s.empty.log) return node('log')
  }
  if (!s.water) return node('spring')
  return node(route)
}
function emit(p, type, detail = {}) {
  p.events.push({ tick: p.tick, type, ...detail })
}
function finish(p, site, map, job) {
  const s = p.night,
    { target, type } = job
  const location = target.key
  let amount
  if (projects[type]) {
    finishProject(p, job, emit)
    s.work = null
    return
  }
  if (arkTasks[type]) {
    finishArk(p, site, map, job, emit)
    s.work = null
    return
  }
  if (gridTasks[type]) {
    finishGrid(p, site, map, job, emit)
    s.work = null
    return
  }
  if (smithTasks[type]) {
    finishSmith(p, site, map, job, emit)
    s.work = null
    return
  }
  if (windTasks[type]) {
    finishWind(p, type, emit)
    s.work = null
    emit(p, type, { location })
    return
  }
  if (familyTasks[type]) {
    finishFamily(s, job)
    s.work = null
    emit(p, type, { location })
    return
  }
  if (stormTasks[type]) {
    finishStorm(p, job)
    s.work = null
    emit(p, type, { location })
    return
  }
  if (valeTasks[type]) {
    const event = finishVale(p, site, map, job)
    s.work = null
    emit(p, event, { location })
    return
  }
  if (tideTasks[type]) finishTide(s, type)
  switch (type) {
    case 'preserve':
      s.jam--
      s.flower = 'blue'
      break
    case 'share':
      s.fruit--
      s.flower = 'gold'
      break
    case 'salvage':
      s.plate = s.cell = s.sail = 1
      break
    case 'craft':
      s.plate--
      s.axe = true
      break
    case 'water':
      s.water = 1
      break
    case 'berry':
      s.fruit += 2
      s.empty.bush = true
      break
    case 'split':
    case 'gather':
      amount = type === 'split' ? 2 : 1
      s.wood += amount
      s.empty[location] = true
      break
    case 'chop':
      amount = target.wood ?? map.timber[target.id]
      s.cut[target.id] = amount
      s.wood += amount
      break
    case 'patch':
      s.wood--
      s.sail--
      s.cell--
      s.choice = 'pod'
      s.lit = true
      break
    case 'pitch':
      s.wood -= 2
      s.sail--
      s.choice = 'camp'
      break
    case 'fire':
      s.wood--
      s.lit = true
      break
    case 'sleep':
      s.water--
      s.fruit--
      s.warmth = 100
      s.done = true
      s.empty.bush = false
      if (s.choice === 'camp') {
        s.fruit--
        s.jam = 1
      }
      break
  }
  if (type === 'share' || type === 'preserve') {
    s.giftTick = p.tick
    s.giftTravel = p.travel
  }
  s.work = null
  // The forest and the camp are different GPU batches. An axe strike
  // on a tree must not upload the meadow, or vice versa.
  if (type === 'chop') s.cutRevision++
  else if (type !== 'water' && !tideTasks[type]) s.revision++
  emit(p, type === 'sleep' ? 'dawn' : type, {
    location,
    ...(amount ? { amount } : {}),
    ...(target.id != null ? { tree: target.id } : {}),
  })
}
export function survive(
  p,
  site,
  map,
  input,
  second = false,
  district = false,
  wind = false,
  iron = false,
  grid = false,
  ark = false,
) {
  const s = p.night
  const before = p.events.length
  if (s.launch?.result) {
    s.launch.scene++
    p.tick++
    return
  }
  if (!s.launch?.active) {
    if (s.done && s.tide) advanceTide(p, site, emit)
    if (openVale(s)) {
      if (second) advanceStorm(p, site, map, emit)
      if (district) advanceFamilies(p, site, map, emit)
      advanceVale(p, site, map, input, emit)
      if (iron) advanceSmith(p, site, map, emit)
      if (grid) advanceGrid(p, site, map, emit)
      if (wind) advanceWind(p, emit)
    }
  }
  if (ark) advanceArk(p, site, map, emit)
  if (s.launch?.result) {
    p.tick++
    return
  }
  if (s.sea && afloat(p, site, emit, input)) return
  if (s.haven) updateHaven(p, site, map, input, emit)
  if (!s.work && (input.extra || input.use || (input.build && (s.storm || s.haven?.plan || s.sea?.here)))) {
    const near = input.extra
      ? extraJob(p)
      : input.build && (s.storm || s.haven?.plan || s.sea?.here)
        ? secondaryAction(p, map)
        : nearbyAction(p, map)
    if (near && !near.reason) {
      const { type, target } = near
      s.work = { type, target, elapsed: 0, total: type === 'chop' && s.smith?.edge ? 54 : tasks[type][1] }
      if (type === 'tuneBeacon') s.work.good = beat(p)
      if (type === 'departure' || type === 'tempest') s.work.prefix = before
      p.vx = p.vz = p.jumpQueue = 0
      emit(p, 'begin', { action: type, location: target.key })
    }
  }
  if (
    s.work &&
    s.work.type !== 'sleep' &&
    ((projects[s.work.type]
      ? false
      : arkTasks[s.work.type]
        ? !arkAllowed(s, s.work.type)
        : gridTasks[s.work.type]
          ? !gridAllowed(s, s.work)
          : !windTasks[s.work.type] &&
            (familyTasks[s.work.type] ? !familyAllowed(s, s.work) : !stormAllowed(s, s.work))) ||
      (s.tide &&
        ((tideTasks[s.work.type] && tideAction(s, s.work.target.key) !== s.work.type) ||
          (!familyTasks[s.work.type] &&
            !stormTasks[s.work.type] &&
            !arkTasks[s.work.type] &&
            !s.launch?.active &&
            s.work.type !== 'bail' &&
            s.tide.level > 0 &&
            site.sample(p.n, s.tide.level).water - p.r > 0.8))) ||
      input.jump ||
      (!input.use && Math.hypot(input.x, input.z) > 0.25))
  ) {
    emit(p, 'cancel', { action: s.work.type })
    s.work = null
  }
  const job = s.work
  if (job) {
    if (s.launch?.active) {
      const afloat = site.sample(p.n, s.tide.level).water - 0.74
      if (afloat > p.r) {
        p.r = afloat
        p.swim = true
        p.grounded = false
      }
    }
    const delta = bearing(p, job.target.n) - p.angle
    p.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * 0.38, -0.3, 0.3)
    p.impact = 0
    p.tick++
    job.elapsed++
    if (
      [
        'cistern',
        'winchPost',
        'gearFirst',
        'forgeCell',
        ...arkStrikes,
        ...gridStrikes,
        ...smithStrikes,
        'fitPump',
        'fitWind',
        'helpAxle',
        'joinery',
        'weaving',
        'shoreUp',
        'jackUp',
        'lash',
        'chop',
        'split',
        'patch',
        'pitch',
        'craft',
        'raise',
        'furrow',
        'packBarn',
      ].includes(job.type) &&
      (job.elapsed === Math.round(job.total * 0.25) || job.elapsed === Math.round(job.total * 0.75))
    )
      emit(p, 'strike', { action: job.type })
    if (job.elapsed === job.total) finish(p, site, map, job)
  } else step(p, site, map, input)
  if (s.done || job?.type === 'sleep') return
  s.age++
  if (s.age === SUNSET) emit(p, 'sunset')
  if (s.age === NIGHT) emit(p, 'night')
  const heat = warmSpot(s)
  const warm = heat && metres(site.radius, p.n, heat.n) < 4
  const loss = p.swim ? 2.5 : s.age >= NIGHT ? 1.12 : 0
  const was = s.warmth
  s.warmth = clamp(was + (warm ? 12 : loss ? -loss : 2.5) / HZ, 0, 100)
  if (was > 25 && s.warmth <= 25) emit(p, 'chill')
  if (s.warmth === 0) {
    // Keep successful work, discoveries, time and supplies. Cancel a pending strike.
    const { tick, events, found, travel, stride } = p
    Object.assign(p, walker(site), { tick, events, found, travel, stride })
    s.work = null
    s.warmth = 100
    s.rescues++
    emit(p, 'rescue')
  }
}
