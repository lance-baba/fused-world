// First settlement. All placements are derived from a view direction, never
// from coordinates, recipes or inventory supplied by a saved trail.
import { sub, unit, mul, plus } from '../view/mesh.js'
import { distance, nearbyObstacles, offset, tangent, LARGE, face } from './surface.js'
import { HZ, heading } from './walk.js'
import { CLEAR } from './tide.js'

export const valeTasks = {
  haul: ['扛一捆木料', 70],
  raise: ['立起粮仓', 119],
  packBarn: ['收回粮仓', 75],
  furrow: ['开田铺路', 100],
  invite: ['请采花人帮忙', 61],
  bundle: ['割下麦穗', 64],
  deliver: ['把麦子入仓', 57],
  irrigate: ['给麦田浇水', 64],
  collect: ['背两捆麦子', 52],
  bake: ['磨面烤饼', 105],
}
export const valeNotes = {
  vale: '潮退了。点左上角的路标，去林场找建村的木料。',
  haul: '木料 × 4。找块平地，点「建仓」试试。',
  raise: '粮仓立好了。在附近开块田，留出一条小路。',
  packBarn: '收回两份木料，可以换地方了。',
  furrow: '麦子会沿小路送进仓。你也可以去粮仓请人帮忙。',
  invite: '采花人沿着小径来了。下一茬记得浇水。',
  bundle: '背着麦捆，送到粮仓去。',
  deliver: '两捆麦子进仓了。再浇一壶水就能长下一茬。',
  irrigate: '麦垄冒出了新芽。',
  collect: '带到风磨坊，烤一张赶路吃的麦饼。',
  bake: '热麦饼下肚，接下来 90 秒跑得更快。',
  millReady: '采花人把两捆麦子送进了仓。',
  blocked: '采花人找不到近路。你可以自己收麦。',
}
const metres = (a, b) => distance(a, b) * LARGE
const point = (a, b, t) => unit(plus(mul(a, 1 - t), mul(b, t)))
const GROW = 24 * HZ
export const openVale = (s) => !!s.vale && s.tide.age >= CLEAR
export const stage = (v) => (v.planted == null ? 0 : 1 + Math.min(2, Math.floor((2 * v.growth) / GROW)))

function clear(s, n, r, near, ignore) {
  const free = (o) =>
    o === ignore || s.cut[o.id] || (s.empty[o.key] && o.key !== 'bush') || metres(n, o.n) > o.r + r
  return s.nodes.every(free) && near.every(free)
}
function ground(site, n, f, r) {
  const h = site.sample(n).ground
  if (h < site.radius + 0.65) return false
  for (const x of [-1, 0, 1])
    for (const z of [-1, 0, 1]) {
      if (!x && !z) continue
      const y = site.sample(offset(n, f, x * r * 0.8, z * r * 0.8, site.radius)).ground
      if (y < site.radius + 0.36 || Math.abs(y - h) > 0.47) return false
    }
  return true
}
// Search in annuli, with a bias for a dry walk from the landing shore.
// Keep the same destinations even after felling woodland.
export function settle(site, map, s) {
  if (site.radius !== LARGE || !s.tide || s.vale) return
  const v = (s.vale = {
    stock: 0,
    load: null,
    spent: 0,
    harvests: 0,
    baked: 0,
    boost: 0,
    plan: false,
    planted: null,
    growth: 0,
  })
  for (const [key, range, r, angle] of [
    ['lodge', 76, 1.88, 3.85],
    ['mill', 158, 2.23, 2.96],
  ]) {
    let best,
      cost = Infinity
    for (let i = 0; i < 400 || (!best && i < 1100); i++) {
      const a = angle + i * 2.39996323,
        d = range * (1 + Math.sin(i * 7.6) * (i < 400 ? 0.22 : 0.67))
      const n = offset(site.n, site.f, d * Math.sin(a), d * Math.cos(a), LARGE),
        f = tangent(n, site.n).map((x) => -x)
      const h = site.sample(n).ground - LARGE
      let score =
        Math.abs(h - (key === 'mill' ? 5 : 3)) + 0.09 * Math.abs(d - range) + 1 - Math.cos(a - angle)
      if (
        h < 1 ||
        score >= cost ||
        !ground(site, n, f, r) ||
        !clear(s, n, r + 0.94, nearbyObstacles(site, map, n))
      )
        continue
      for (let j = 1; j < 30; j++) if (site.sample(point(site.n, n, j / 30)).ground < LARGE + 0.1) score += 4
      if (score < cost) {
        cost = score
        best = { key, n, f, r }
      }
    }
    if (best) {
      s.nodes.push(best)
      v[key] = best
    }
  }
}
function route(s, site, map, barn, field) {
  const d = metres(barn.n, field.n)
  if (d < 6 || d > 24) return '离粮仓 6 到 24 米开田'
  let prev = site.sample(barn.n).ground,
    k,
    near
  for (let i = 0.48; i < d; i += 0.48) {
    const n = point(barn.n, field.n, i / d),
      h = site.sample(n).ground
    if (h < LARGE + 0.35 || Math.abs(h - prev) > 0.29) return '小路要绕开水和陡坡'
    const id = face(n).k
    if (k !== id) {
      k = id
      near = nearbyObstacles(site, map, n)
    }
    if (!clear(s, n, 0.71, near, barn)) return '小路被挡住了，换个方向'
    prev = h
  }
  return ''
}
function preview(p, site, map, yaw) {
  const s = p.night,
    v = s.vale,
    key = v.barn ? 'field' : 'barn',
    r = key === 'barn' ? 1.95 : 2.08
  const n = offset(p.n, heading(p.n, p.f, yaw), 0, 3.65, LARGE)
  if (v.ghost?.key === key && metres(n, v.ghost.n) < 0.002) return
  const f = tangent(n, v.barn ? sub(n, v.barn.n) : sub(n, p.n))
  const o = (v.ghost = { key, n, r, f })
  if (s.haven)
    o.hint =
      (v.barn
        ? '距仓 ' + Math.round(metres(v.barn.n, n)) + '米'
        : '海拔 ' + (site.sample(n).ground - LARGE).toFixed(1) + '米') +
      ' · ' +
      (site.sample(n, s.tide.peak + 1.3).water > site.sample(n).ground + 0.46 ? '低洼' : '高地')
  o.reason = !ground(site, n, f, r)
    ? '找块干燥平地'
    : !clear(s, n, r + 0.74, nearbyObstacles(site, map, n)) ||
        site.features.some((a) => metres(a.n, n) < a.r + r)
      ? '给树和建筑留点空间'
      : v.barn
        ? route(s, site, map, v.barn, o)
        : ''
}
export function valeAction(s, key) {
  if (!openVale(s)) return
  const v = s.vale
  if (key === 'lodge' && !v.hauled) return 'haul'
  if (key === 'mill') return 'bake'
  if (key === 'field') {
    if (v.planted === null) return 'irrigate'
    if (stage(v) === 3 && !v.worker) return 'bundle'
  }
  if (key === 'barn') {
    if (!v.field) return 'packBarn'
    if (v.load === 'fresh') return 'deliver'
    if (v.stock >= 2 && !v.load) return 'collect'
    if (!v.worker && !v.noRoute && (!s.storm || s.storm.status === 'returned')) return 'invite'
  }
}
export const roomForCrop = (v) => v.stock + (v.worker?.phase === 'back' || v.load === 'fresh' ? 2 : 0) < 6
export function valeReason(s, type) {
  const v = s.vale
  if (type === 'raise' || type === 'furrow') {
    if (v.ghost.reason) return v.ghost.reason
    if (type === 'raise' && s.wood < 2) return '需要木料 × 2，去林场或砍树'
    if (type === 'furrow' && !s.tide.grain) return '先从坡上苗床摘一束金穗'
  }
  if (type === 'bake' && v.load !== 'milling') return '从粮仓带两捆麦子来'
  if (type === 'bundle' && v.stock >= 6) return '粮仓满了，先运麦去磨坊'
  if (type === 'bundle' && v.load) return '先把麦子送到风磨坊'
  if (type === 'irrigate' && !s.water) return '去石泉装一壶水'
  if (type === 'irrigate' && !roomForCrop(v)) return '仓满了，先运麦去磨坊'
  if (type === 'invite' && (!s.visitor || metres(s.visitor.n, v.door) > 100)) return '离营地太远，亲自收麦吧'
  if (type === 'invite' && !s.flower) return '先给采花人送点吃的'
  if (['collect', 'bundle', 'raise', 'furrow'].includes(type) && s.tide.carrying) return '先把种子送到苗床'
  return ''
}
// A bounded search is run only on invitation. Join the delivery road from
// the original meeting place, with neither a teleport nor a second actor.
function arrival(s, site, map, goal) {
  const start = s.visitor.n
  const f = tangent(start, goal),
    queue = [],
    seen = new Set(),
    cells = new Map()
  function push(x, z, parent) {
    const key = x + 512 * z
    if (Math.abs(x) > 200 || Math.abs(z) > 200 || seen.has(key)) return
    seen.add(key)
    const n = offset(start, f, x * 0.65, z * 0.65, LARGE),
      h = site.sample(n).ground
    if (h < LARGE + 0.16 || (parent && Math.abs(h - parent.h) > 0.42)) return
    const k = face(n).k
    if (!cells.has(k)) cells.set(k, nearbyObstacles(site, map, n))
    if (!clear(s, n, 0.36, cells.get(k), s.visitor)) return
    const left = metres(n, goal)
    const length = parent ? parent.length + metres(parent.n, n) : 0
    queue.push({ x, z, n, h, parent, left, length, score: left + length * 0.88 })
  }
  push(0, 0)
  for (let i = 0; i < 1800 && queue.length; i++) {
    let j = 0
    for (let a = 1; a < queue.length; a++) if (queue[a].score < queue[j].score) j = a
    const node = queue[j]
    queue[j] = queue.at(-1)
    queue.pop()
    if (node.left < 0.72) {
      const path = [goal]
      for (let a = node; a.parent; a = a.parent) path.push(a.n)
      return path.reverse()
    }
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) push(node.x + x, node.z + z, node)
  }
}
export function sow(v, age) {
  v.growth = 0
  v.planted = age
}
function harvest(v) {
  v.harvests++
  v.planted = null
}
export function finishVale(p, site, map, job) {
  const s = p.night,
    v = s.vale,
    t = job.type

  switch (t) {
    case 'haul':
      s.wood += 4
      v.hauled = true
      break
    case 'raise':
    case 'furrow': {
      const { n, key, r, f } = job.target
      const o = (v[key] = { n, key, r, f })
      s.nodes.push(o)
      p.zone = -1
      v.plan = false
      v.ghost = null
      if (t === 'raise') s.wood -= 2
      else {
        v.spent = 1
        sow(v, s.tide.age)
        const d = metres(v.barn.n, n)
        v.door = point(v.barn.n, n, 2.55 / d)
        v.edge = point(v.barn.n, n, 1 - 2.54 / d)
      }
      break
    }
    case 'packBarn':
      s.wood += 2
      s.nodes.splice(s.nodes.indexOf(v.barn), 1)
      v.barn = null
      p.zone = -1
      break
    case 'invite': {
      const path = arrival(s, site, map, v.door)
      if (!path) {
        v.noRoute = true
        return 'blocked'
      }
      v.worker = { n: s.visitor.n, f: tangent(s.visitor.n, path[0]), path, phase: 'joining', travel: 0 }
      s.empty.visitor = true
      break
    }
    case 'irrigate':
      s.water--
      sow(v, s.tide.age)
      break
    case 'bundle':
      harvest(v)
      v.load = 'fresh'
      break
    case 'deliver':
      v.load = null
      v.stock += 2
      break
    case 'collect':
      v.stock -= 2
      v.load = 'milling'
      break
    case 'bake':
      v.baked++
      v.load = null
      v.boost += 90 * HZ
      break
  }
  return t
}
function work(p, v, emit) {
  const w = v.worker
  w.walk = false
  if (w.phase === 'waiting') {
    if (stage(v) !== 3) return
    w.phase = 'out'
  }
  if (w.phase === 'cut') {
    if (--w.delay) return
    harvest(v)
    w.phase = 'back'
  }
  const target = w.phase === 'joining' ? w.path[0] : w.phase === 'out' ? v.edge : v.door
  const d = metres(w.n, target),
    pace =
      (1.62 / HZ) *
      (p.night.haven?.outpost?.key === 'winchPost' ? 1.25 + 0.34 * p.night.haven.outpost.rate : 1)
  if (d > pace) {
    w.walk = true
    w.f = tangent(w.n, target)
    w.n = point(w.n, target, pace / d)
    w.travel += pace
    return
  }
  w.n = target
  if (w.phase === 'joining') {
    w.path.shift()
    if (w.path.length) return
  } else if (w.phase === 'out') {
    w.phase = 'cut'
    w.delay = 78
    return
  } else {
    v.stock += 2
    emit(p, 'millReady', { amount: 2 })
  }
  w.phase = 'waiting'
  w.f = tangent(w.n, v.field.n)
}
export function advanceVale(p, site, map, input, emit) {
  const s = p.night,
    v = s.vale
  if (s.tide.age === CLEAR) emit(p, 'vale')
  if (v.boost) v.boost--
  if (!s.work && input.build && !v.field && !s.sea?.here && !s.sea?.passage) {
    v.plan = !v.plan
    v.ghost = null
  }
  if (v.plan && !s.work) preview(p, site, map, input.yaw)
  if (v.planted !== null && v.growth < GROW) {
    v.growth++
  }
  if (
    v.worker &&
    !['departure', 'tempest'].includes(s.work?.type) &&
    (!s.storm?.stop || v.worker.phase !== 'waiting')
  )
    work(p, v, emit)
}
