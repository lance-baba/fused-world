// Two households share the village trail. Each keeps its own belongings,
// packing clock, route cursor and settlement. No pathfinding in the frame loop.
import { distance, tangent, offset, face, nearbyObstacles } from './surface.js'
import { HZ } from './walk.js'
import { unit, mul, plus, dot, cross } from '../view/mesh.js'
import { depth, RISE2 } from './surge.js'

export const trades = ['木匠', '织娘']
export const familyTasks = {
  packTools: ['捆好木匠的工具', 95],
  packCloth: ['帮织娘收布', 80],
  tow: ['推筏脱困', 59],
  leadHome: ['带路去新家', 57],
  joinery: ['搭起木作坊', 114],
  weaving: ['搭起织布坊', 103],
}
export const familyNotes = {
  arrivals: '沿着小旗找两家人。帮忙收拾，新家就不用补木料。',
  packTools: '工具捆好了。木匠先上山了。',
  packCloth: '布匹收好了。织娘先上山了。',
  tow: '筏子脱困了。到高处汇合吧。',
  leadHome: '沿着小旗走，去安新家。',
  joinery: '木作坊开工了。木匠留给你两份木料。',
  weaving: '织娘缝好了背带。背麦疾跑更快了。',
  carpenterSafe: '木匠已到新址。',
  weaverSafe: '织娘已到新址。',
  carpenterSOS: '木匠被水围住了。去推一把木筏！',
  weaverSOS: '织娘被水围住了。去推一把木筏！',
  villageLit: '两家灯火都亮了。木作坊和织布坊在这里安了家。',
}
const atHome = (a) => a.phase === 'home' || a.phase === 'packing'
const between = (x, y, k) => unit(plus(mul(x, 1 - k), mul(y, k)))
// Pick short spurs from the real evacuation trail. The buildings sit to
// one side of the footpath and their doors remain outside their footprint.
export function neighbourhood(site, map, s) {
  const { path, peak } = s.storm,
    r = site.radius,
    used = [],
    cells = new Map()
  const metres = (a, b) => distance(a, b) * r
  function clear(n, d) {
    const k = face(n).k
    if (!cells.has(k)) cells.set(k, nearbyObstacles(site, map, n))
    const free = (o) => s.cut[o.id] || (s.empty[o.key] && o.key !== 'bush') || metres(o.n, n) > d + o.r
    return cells.get(k).every(free) && s.nodes.every(free) && used.every((o) => metres(n, o.n) > d + 1.62)
  }
  const ridge = path.length - 1
  function plot(high, side) {
    let best,
      score = -Infinity
    const count = Math.min(ridge + 1, 14)
    for (let j = 0; j < count; j++) {
      const i = high ? ridge - j : j,
        start = path[i]
      if (high && ridge > 3 && i > ridge - 2) continue
      const forward = tangent(start, path[i === ridge ? 0 : ridge])
      for (let h = 0; h < (high ? 48 : 24); h++) {
        const d = 3.75 + 1.55 * Math.floor(h / 8),
          angle = ((h % 8) * Math.PI) / 4 + side * 1.57
        const n = offset(start, forward, d * Math.sin(angle), d * Math.cos(angle), r)
        const y = site.sample(n).ground - r
        if (
          y < 0.36 ||
          metres(n, path[ridge]) < 4 ||
          !clear(n, 1.56) ||
          path.some((p) => metres(p, n) < 2.15)
        )
          continue
        const rank =
          (high ? Math.min(peak + 0.55, y) + (y >= peak + 0.19 ? 2 : 0) : Math.min(1.2, peak - y)) -
          0.095 * d -
          0.074 * j +
          0.65 * side * Math.sin(angle)
        if (rank + (high ? 2 : 0) <= score) continue
        const leg = [start],
          steps = Math.ceil(d - 1.75)
        let okay = true,
          prev = site.sample(start).ground
        for (let t = 1; t <= steps; t++) {
          const p = between(start, n, ((1 - 1.75 / d) * t) / steps),
            g = site.sample(p).ground
          if (
            (high && ridge > 3 && metres(p, path[ridge]) < 1.54) ||
            !clear(p, 0.39) ||
            Math.abs(g - prev) > 0.51 ||
            g < r + 0.13
          ) {
            okay = false
            break
          }
          leg.push(p)
          prev = g
        }
        if (!okay || Math.abs(y + r - prev) > 0.81) continue
        const mark = rank + (high && prev - r > peak + 0.09 ? 2 : 0)
        if (mark <= score) continue
        best = { n, f: tangent(n, start), at: i, leg, y }
        score = mark
      }
    }
    if (best) used.push(best)
    return best
  }
  const homes = []
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1
    const old = plot(false, side),
      lot = plot(true, -side)
    if (!old || !lot) continue
    const trail = old.leg.slice().reverse()
    const sign = Math.sign(lot.at - old.at)
    for (let k = old.at; k !== lot.at; ) {
      k += sign
      trail.push(path[k])
    }
    trail.push(...lot.leg.slice(1))
    const n = trail[0]
    const door = trail.at(-1)
    const level = Math.max(depth(site, lot.n, peak), depth(site, door, peak))
    lot.rise = level > 0 ? level + 0.28 : 0
    homes.push({
      i,
      key: i ? 'loom' : 'saw',
      old,
      lot,
      trail,
      at: 0,
      n,
      f: old.f,
      phase: 'home',
      travel: 0,
      walk: false,
      lift: 0,
      wait: 0,
      cargo: false,
      rescued: false,
      helped: false,
    })
  }
  return { homes, revision: 1, meals: 0, started: false }
}
export const woodCost = (a) => (a.helped ? 0 : a.cargo ? 1 : 2)
export function familyAction(p) {
  const s = p.night,
    f = s.storm,
    v = s.vale
  let near,
    best = 2.18
  for (const a of s.district?.homes || []) {
    const d = distance(a.n, p.n) * p.radius
    if (d > best || (atHome(a) && d > 1.75)) continue
    let type,
      reason = '',
      hint = ''
    if (a.phase === 'stuck') {
      type = f.done ? 'leadHome' : 'tow'
      hint = trades[a.i] + ' · ' + (f.done ? '带路上山' : '推到深水里')
    } else if (atHome(a)) {
      type = a.i ? 'packCloth' : 'packTools'
      hint = '带着家当提前上山'
    } else if (a.phase === 'safe' && f.done) {
      type = a.i ? 'weaving' : 'joinery'
      const cost = woodCost(a)
      hint =
        (cost ? '木 ' + cost + ' · ' : '') +
        (s.district.meals
          ? '已备好饭'
          : v.load
            ? s.district.homes.some((h) => h !== a && h.phase !== 'settled')
              ? '分两捆麦给两家'
              : '一起吃饭 · 疾跑 45 秒'
            : '清泉 × 1')
      if (s.wood < cost) reason = '还需木料 × ' + (cost - s.wood)
      else if (!s.district.meals && !v.load && !s.water) reason = '带清泉或两捆麦来'
    }
    if (!type) continue
    best = d
    near = { type, reason, hint, target: { key: a.key, n: a.n, r: 0.68 } }
  }
  return near
}
export function familyAllowed(s, job) {
  const a = s.district.homes.find((a) => a.key === job.target.key)
  switch (job.type) {
    case 'packCloth':
    case 'packTools':
      return atHome(a)
    case 'tow':
    case 'leadHome':
      return a.phase === 'stuck'
    default:
      return a.phase === 'safe' && s.storm.done
  }
}
function leave(s, a, goods) {
  a.phase = 'moving'
  a.cargo = goods
  s.district.revision++
}
export function finishFamily(s, job) {
  const a = s.district.homes.find((a) => a.key === job.target.key)
  if (atHome(a)) {
    a.helped = true
    leave(s, a, true)
  } else if (a.phase === 'stuck') {
    a.rescued = true
    leave(s, a, a.cargo)
  } else {
    s.wood -= woodCost(a)
    if (!s.district.meals && s.vale.load) {
      s.vale.load = null
      s.district.meals = 2
    }
    if (s.district.meals) s.district.meals--
    else s.water--
    a.phase = 'settled'
    if (s.district.meals && s.district.homes.every((h) => h.phase === 'settled')) {
      // If the other family already drank from the spring, split the
      // final pair with the carrier instead of stranding a half ration.
      s.district.meals--
      s.vale.boost += 45 * HZ
      s.district.shared = true
    }
    if (a.i) s.district.sling = true
    else s.wood += 2
    s.district.revision++
  }
}
function stride(a, site, s) {
  const next = a.trail[a.at + 1]
  if (!next) return false
  const d = distance(a.n, next) * site.radius,
    step = (a.lift ? 2.1 : a.i ? 1.94 : 1.69) / HZ
  const dest = d <= step ? next : between(a.n, next, step / d)
  // Give way to the household already in front, not to a following walker.
  for (const b of [...s.district.homes, s.storm.evac]) {
    if (!b || b === a || !b.walk) continue
    if (
      distance(dest, b.n) * site.radius < 1.16 &&
      distance(dest, b.n) < distance(a.n, b.n) &&
      (b === s.storm.evac || b.i < a.i)
    )
      return true
  }
  if (d > 0.001) {
    const dir = tangent(a.n, next)
    a.f = dot(dir, a.f) < -0.92 ? unit(plus(a.f, mul(cross(a.f, a.n), 0.32))) : between(a.f, dir, 0.21)
  }
  a.n = dest
  if (d <= step) a.at++
  a.travel += Math.min(d, step)
  a.walk = !a.lift
  return true
}
export function advanceFamilies(p, site, map, emit) {
  const s = p.night,
    f = s.storm
  if (!f) return
  if (!s.district) {
    s.district = neighbourhood(site, map, s)
    if (!s.district.homes.length) return
    p.zone = -1
  }
  const village = s.district
  if (!village.homes.length || village.finished) return
  if (!village.started && (f.done || f.age >= 6 * HZ)) {
    village.started = true
    if (!f.done && f.age < RISE2 && village.homes.some(atHome)) emit(p, 'arrivals')
  }
  for (const a of village.homes) {
    if (a.phase === 'settled') continue
    a.walk = false
    const h = s.tide.level ? depth(site, a.n, s.tide.level) : 0
    a.lift = h > 0.06 ? h + 0.1 : 0
    if (a.phase === 'safe') {
      a.lift = a.lot.rise
      continue
    }
    if (a.phase === 'home' && f.signal && !f.done) {
      a.phase = 'packing'
      a.wait = (a.i ? 17 : 11) * HZ
    }
    const beingHelped = s.work?.target.key === a.key
    if (a.phase === 'packing' && !beingHelped && --a.wait <= 0) leave(s, a, true)
    if (!f.done && atHome(a) && f.age >= RISE2 && h > 0.08 && !beingHelped && f.signal) leave(s, a, false)
    if (a.phase !== 'stuck' && h > 0.42 && !a.rescued) {
      a.phase = 'stuck'
      emit(p, a.i ? 'weaverSOS' : 'carpenterSOS')
      village.revision++
    }
    if (a.phase === 'moving' && !stride(a, site, s)) {
      a.phase = 'safe'
      a.lift = a.lot.rise
      a.f = a.lot.f
      emit(p, a.i ? 'weaverSafe' : 'carpenterSafe')
      village.revision++
    }
  }
  if (village.homes.every((a) => a.phase === 'settled')) {
    village.finished = true
    emit(p, 'villageLit')
  }
}
export function familyStop(s) {
  const d = s.district,
    f = s.storm
  if (!d || d.finished || f.status === 'adrift') return
  const stuck = d.homes.find((a) => a.phase === 'stuck')
  if (stuck) return stuck.key
  if (!f.done) return
  const old = d.homes.find(atHome)
  if (old) return old.key
  if (f.status === 'safe' && !f.meals) return
  const lot = d.homes.find((a) => a.phase === 'safe')
  if (!lot) return
  if (!d.meals && !s.water && !s.vale.load) return s.vale.stock >= 2 && !f.wet ? 'barn' : 'spring'
  return lot.key
}
export function familyMemo(s) {
  if (!s.district) return ''
  const states = {
    home: '等升旗',
    packing: '收拾中',
    moving: '正上山',
    stuck: '受困',
    safe: '等安家',
    settled: '已安家',
  }
  return (
    s.district.homes
      .map(
        (a) =>
          trades[a.i] +
          states[a.phase] +
          (a.phase === 'safe' && woodCost(a) ? '，需木料 ' + woodCost(a) : '') +
          '。',
      )
      .join('') +
    (s.district.finished
      ? '木作坊留下了木料，背麦时疾跑更快。' + (s.district.shared ? '还分到了半份饭。' : '')
      : s.storm.done
        ? '搭作坊每户用一壶清泉，也能带两捆麦供两户分。'
        : '去旧棚帮忙收拾，到新址就不用另补木料。')
  )
}
