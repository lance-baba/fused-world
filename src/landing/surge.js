// The second crest shares the connected sea with the first. Depth is local:
// a dry valley behind a sill is not flooded merely because it is low.
import { HZ } from './walk.js'
import { distance, offset, tangent, face, nearbyObstacles } from './surface.js'
import { clamp, unit, mul, plus } from '../view/mesh.js'

export const RISE2 = 90 * HZ,
  HIGH2 = RISE2 + 43 * HZ,
  FALL2 = HIGH2 + 22 * HZ,
  END2 = FALL2 + 39 * HZ
export const deck = [0.46, 1.58, 2.88]
export const stormTasks = {
  shoreUp: ['垫高粮仓', 103],
  jackUp: ['再升一层', 112],
  lash: ['绑浮木护田', 88],
  beacon: ['升起转移旗', 58],
  provision: ['存粮升旗', 61],
  restock: ['补避难粮', 62],
  launch: ['解缆救人', 44],
  comfort: ['递上清泉', 64],
  reclaim: ['取回余粮', 55],
  desalinate: ['清泉洗田', 78],
  rescueGrain: ['洗晒湿麦', 82],
}
export const stormNotes = {
  swell: '大潮要来了。背两捆麦去避难台升旗！',
  shoreUp: '仓底已升高。看红线，粮仓还可以再升一层。',
  jackUp: '高桩锁紧了。去田边给麦垄绑浮木吧。',
  lash: '浮木绑好了，水涨起来时麦田也会升高。',
  beacon: '旗子升起来了。带两捆麦来做热粥吧。',
  provision: '两捆麦已存好。转移旗升起来了。',
  restock: '避难台又添了两捆麦。',
  inland: '采花人看到了旗子，正往避难台走。',
  secondRise: '第二场洪水来了，留意采花人的去向。',
  isolated: '水封住了路。游到采花人身边，解开筏绳！',
  launch: '筏绳解开了。她能划到避难台了。',
  ashore: '采花人到了避难台。',
  supper: '两捆麦熬成了热粥。退水后她就能回去帮忙。',
  floodBarn: '水越过了仓底。退水后带清泉来抢救湿麦。',
  breach: '水冲开了挡板。退潮后去仓边看看。',
  saltBed: '海水淹进麦田，退水后要用清泉洗盐。',
  secondHigh: '水到最高处了。',
  ebb2: '潮头正在退去。',
  allClear: '水退了。暂停手记里记下了收成和去向。',
  comfort: '喝完清泉，采花人缓过来了。',
  homeAgain: '采花人回来了，可以接着过日子了。',
  reclaim: '取回两捆余粮，送去磨坊烤饼吧。',
  desalinate: '盐壳洗掉了。再浇一壶水就能播种。',
  rescueGrain: '洗净的两捆麦已重新入仓。',
}
const metres = (a, b, r) => distance(a, b) * r
const smooth = (x) => {
  const a = clamp(x)
  return a * a * (3 - 2 * a)
}
export function secondLevel(age, peak) {
  return peak * (smooth((age - RISE2) / (HIGH2 - RISE2)) - smooth((age - FALL2) / (END2 - FALL2)))
}
export function depth(site, n, level) {
  const { ground, water } = site.sample(n, level)
  return Math.max(0, water - ground)
}
// One bounded search when grain first reaches the warehouse. Keep the
// actual route so the resident can walk back without a second search.
// On very low islands moor a floating refuge at the best accessible spot.
export function escapeRoute(site, map, s, start, peak) {
  const cells = new Map(),
    r = site.radius,
    seen = new Set([0])
  const f = tangent(start, site.f)
  const queue = [{ n: start, x: 0, z: 0, h: site.sample(start).ground, cost: 0 }]
  let best,
    backup,
    score = -Infinity
  function clear(n, margin) {
    const k = face(n).k
    if (!cells.has(k)) cells.set(k, nearbyObstacles(site, map, n))
    const free = (o) =>
      o === s.visitor ||
      s.cut[o.id] ||
      (s.empty[o.key] && o.key !== 'bush') ||
      metres(o.n, n, r) > o.r + margin
    return s.nodes.every(free) && cells.get(k).every(free)
  }
  const steps = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]
  for (let count = 0; queue.length && count < 1900; count++) {
    let j = 0
    for (let k = 1; k < queue.length; k++) if (queue[k].cost < queue[j].cost) j = k
    const node = queue[j]
    queue[j] = queue.at(-1)
    queue.pop()
    const d = metres(node.n, start, r)
    if (d > 4 && (!backup || backup.h < node.h) && clear(node.n, 1.35)) backup = node
    if (d > 8 && clear(node.n, 2.05)) {
      const rating = Math.min(peak + 0.65, node.h - r) - 0.018 * d
      if (rating > score) {
        best = node
        score = rating
      }
      if (node.h > r + peak + 0.52) {
        best = node
        break
      }
    }
    for (const [dx, dz] of steps) {
      const x = node.x + dx,
        z = node.z + dz,
        key = x + 256 * z
      if (Math.abs(x) > 64 || Math.abs(z) > 64 || seen.has(key)) continue
      const n = offset(start, f, x * 0.89, z * 0.89, r),
        h = site.sample(n).ground
      if (Math.abs(h - node.h) > 0.51) continue
      seen.add(key)
      if (h < r + 0.21 || !clear(n, 0.42)) continue
      if (dx && dz) {
        const mid = unit(plus(n, node.n))
        if (!clear(mid, 0.29)) continue
      }
      const cost = Math.hypot(x, z) + Math.max(0, r + peak + 0.52 - h) * 8
      queue.push({ n, h, x, z, cost, parent: node })
    }
  }
  const path = []
  for (let a = best || backup; a; a = a.parent) path.push(a.n)
  return path.reverse()
}
function startStorm(p, site, map, emit) {
  const s = p.night,
    v = s.vale
  const peak = +(s.tide.peak + 1.3).toFixed(1)
  const start = v.worker ? v.door : s.visitor.n
  const path = escapeRoute(site, map, s, start, peak)
  // In an enclosed clearing keep the accessible end of the farm path.
  if (path.length < 2) {
    const end = v.worker ? v.edge : v.door
    if (v.worker) path.push(start, end)
    else path.push(start, offset(start, tangent(start, end), 0, 2.95, site.radius))
  }
  const n = path.at(-1)
  const haven = { key: 'haven', r: 1.35, n, f: tangent(n, start) }
  s.storm = {
    floating: depth(site, n, peak) > 0,
    age: 0,
    peak,
    haven,
    path,
    signal: false,
    stock: 0,
    meals: 0,
    wet: 0,
    lost: 0,
    barnDepth: 0,
    fieldDepth: 0,
    barnMax: depth(site, v.barn.n, peak),
    fieldMax: depth(site, v.field.n, peak),
    tier: 0,
    raft: false,
    lift: 0,
    dock: 0,
    breached: false,
    brined: false,
    salted: false,
    status: 'home',
    previousLevel: 0,
    rescued: false,
    evac: null,
    stop: false,
    done: false,
  }
  s.tide.secondPeak = peak
  s.tide.revision++
  emit(p, 'swell')
}
export const safeBarn = (f) => f.barnMax <= deck[f.tier]
export function floodAction(s, key) {
  const f = s.storm,
    v = s.vale
  if (!f) return
  if (key === 'haven') {
    if (v.load && f.stock < 4 && (!f.done || (f.status === 'safe' && !f.meals)))
      return f.signal ? 'restock' : 'provision'
    if (!f.signal && !f.done) return 'beacon'
    if (f.done && f.status === 'safe' && !f.meals) return 'comfort'
    if (f.done && f.stock >= 2 && !v.load) return 'reclaim'
  }
  if (key === 'castaway' && f.status === 'adrift') return f.done ? 'comfort' : 'launch'
  if (
    key === 'barn' &&
    f.done &&
    f.wet &&
    v.stock <= (s.grid && v.worker?.phase === 'back' ? 2 : 4) &&
    !v.load
  )
    return 'rescueGrain'
  if (key === 'field' && f.done && f.salted) return 'desalinate'
}
export function stormReason(s, type) {
  if (['shoreUp', 'jackUp', 'lash'].includes(type) && s.wood < 2) return '木料还差 ' + (2 - s.wood) + ' 份'
  if (['comfort', 'desalinate', 'rescueGrain'].includes(type) && !s.water) return '去石泉装一壶清水'
  if (type === 'reclaim' && s.tide.carrying) return '先把种子送到苗床'
  return ''
}
export function stormBlock(s, key) {
  const f = s.storm
  if (!f) return false
  if (key === 'field' && (f.salted || (!f.done && f.fieldDepth > 0.22))) return true
  if (key === 'barn' && !f.done && (f.breached || f.barnDepth > 0.37)) return true
  if (key === 'visitor' && f.evac) return true
  return false
}
// Independent physical targets: the same warehouse can still issue food
// while the second button offers reinforcement. No inventory menu required.
export function defence(p) {
  const s = p.night,
    f = s?.storm
  if (!f || f.done || p.swim || !p.grounded || s.work) return
  const v = s.vale
  for (const o of [v.barn, v.field]) {
    if (metres(p.n, o.n, p.radius) > o.r + 1.35) continue
    const type =
      o === v.barn
        ? !f.breached && f.barnDepth < 0.37 && f.tier < 2 && !safeBarn(f) && (f.tier ? 'jackUp' : 'shoreUp')
        : !f.raft && !f.salted && f.fieldDepth < 0.22 && f.fieldMax > 0.22 && 'lash'
    if (type) return { target: o, type, reason: stormReason(s, type) }
  }
}
export function relief(p) {
  const s = p.night,
    f = s?.storm
  if (!f) return
  const person = f.status === 'adrift'
  const target =
    person && metres(p.n, f.evac.n, p.radius) <= 2.65 ? { key: 'castaway', n: f.evac.n, r: 0.87 } : f.haven
  if (metres(p.n, target.n, p.radius) > target.r + 1.23) return
  const type = floodAction(s, target.key)
  if (type) return { target, type, reason: stormReason(s, type) }
}
export function stormAllowed(s, job) {
  const f = s.storm
  if (!f) return true
  const { type, target } = job
  if (type === 'launch') return !f.done && f.status === 'adrift'
  if (type === 'shoreUp' || type === 'jackUp' || type === 'lash') return !f.done && !stormBlock(s, target.key)
  if (stormTasks[type]) return floodAction(s, target.key) === type
  if (type === 'invite' && !f.done) return false
  return !stormBlock(s, target.key)
}
export function finishStorm(p, job) {
  const s = p.night,
    f = s.storm,
    v = s.vale
  switch (job.type) {
    case 'shoreUp':
    case 'jackUp':
      s.wood -= 2
      f.tier++
      break
    case 'lash':
      s.wood -= 2
      f.raft = true
      break
    case 'provision':
    case 'restock':
      f.stock += 2
      v.load = null
      f.signal = true
      break
    case 'beacon':
      f.signal = true
      break
    case 'launch':
      f.rescued = true
      f.signal = true
      f.status = 'moving'
      break
    case 'reclaim':
      f.stock -= 2
      v.load = 'milling'
      break
    case 'comfort':
      s.water--
      f.aided = true
      break
    case 'desalinate':
      s.water--
      f.salted = false
      break
    case 'rescueGrain':
      s.water--
      v.stock += f.wet
      f.recovered = f.wet
      f.wet = 0
      break
  }
}
export function stepRoute(a, target, i, site) {
  const d = metres(a.n, target, site.radius),
    step = (a.lift > 0.1 ? 2.25 : 1.87) / HZ
  if (d > 0.0001) a.f = tangent(a.n, target)
  a.n = d <= step ? target : unit(plus(mul(a.n, 1 - step / d), mul(target, step / d)))
  if (d <= step) a.at = i
  a.travel += Math.min(step, d)
  a.walk = true
}
function move(p, site, emit) {
  const s = p.night,
    v = s.vale,
    f = s.storm,
    w = v.worker
  if (f.status === 'returned' || (w && w.phase !== 'waiting')) return
  if (f.status === 'home') {
    if (!f.stop || (!f.signal && f.age < RISE2)) return
    f.evac = { n: f.path[0], f: w?.f || tangent(f.path[0], site.f), walk: false, travel: 0, at: 0, lift: 0 }
    f.status = f.signal ? 'moving' : 'watch'
    if (f.signal) emit(p, 'inland')
  }
  const a = f.evac
  if (!a) return
  a.walk = false
  if (f.status === 'watch' && f.signal) {
    f.status = 'moving'
    emit(p, 'inland')
  }
  if (f.status === 'moving' || f.status === 'return') {
    const out = f.status === 'moving',
      i = a.at + (out ? 1 : -1),
      target = f.path[i]
    if (target) {
      stepRoute(a, target, i, site)
    } else if (out) {
      f.status = 'safe'
      emit(p, 'ashore')
    } else {
      f.status = 'returned'
      f.stop = false
      f.evac = null
      emit(p, 'homeAgain')
      return
    }
  }
  const h = s.tide.level > 0 ? depth(site, a.n, s.tide.level) : 0
  a.lift = f.status === 'safe' ? f.dock : h > 0.04 ? h + 0.11 : 0
  if (a.lift) a.walk = false
  if (h > 0.42 && !f.rescued && (f.status === 'moving' || f.status === 'watch')) {
    f.status = 'adrift'
    emit(p, 'isolated')
  }
  if (f.status === 'safe' && !f.meals && f.stock >= 2 && f.age >= HIGH2) {
    f.stock -= 2
    f.meals = 1
    emit(p, 'supper', { amount: 2 })
  }
  if (f.done) {
    if (f.status === 'adrift' && f.aided) {
      if (a.n !== f.path[a.at]) a.at++
      f.status = 'return'
    } else if (f.status === 'watch') {
      f.status = 'returned'
      f.stop = false
      f.evac = null
      emit(p, 'homeAgain')
    } else if (f.status === 'safe' && (f.meals || f.aided)) f.status = 'return'
  }
}
export function advanceStorm(p, site, map, emit) {
  const s = p.night,
    v = s.vale
  if (!v?.field || !s.visitor) return
  if (!s.storm) {
    if (
      !s.work &&
      (v.stock >= 2 || v.baked || v.load === 'milling') &&
      (!v.worker || v.worker.phase === 'waiting')
    )
      startStorm(p, site, map, emit)
    return
  }
  const f = s.storm
  if (f.done && f.status === 'returned') return
  if (!f.done) {
    f.age++
    f.stop = f.signal || f.age >= RISE2 - 28 * HZ
    if (f.age === RISE2) emit(p, 'secondRise')
    if (f.age === HIGH2) emit(p, 'secondHigh')
    if (f.age === FALL2) emit(p, 'ebb2')
    const level = (s.tide.level = secondLevel(f.age, f.peak))
    if (level !== f.previousLevel) {
      f.previousLevel = level
      f.barnDepth = depth(site, v.barn.n, level)
      f.fieldDepth = depth(site, v.field.n, level)
      f.lift = f.raft ? Math.max(0, f.fieldDepth + 0.06) * smooth(f.fieldDepth / 0.2) : 0
      f.dock = f.floating ? depth(site, f.haven.n, level) : 0
      if (!f.breached && f.barnDepth > deck[f.tier]) {
        f.breached = true
        f.wet = Math.min(2, v.stock)
        f.lost = v.stock - f.wet
        v.stock = 0
        emit(p, f.tier ? 'breach' : 'floodBarn', { amount: f.wet + f.lost })
      }
      if (!f.raft && !f.salted && f.fieldDepth > 0.22) {
        f.salted = true
        f.brined = true
        if (v.planted !== null) {
          f.cropLost = true
          v.planted = null
          v.growth = 0
        }
        emit(p, 'saltBed')
      }
    }
    if (f.age === END2) {
      f.done = true
      emit(p, 'allClear', { stock: v.stock, reserve: f.stock, lost: f.lost })
    }
  }
  move(p, site, emit)
}
