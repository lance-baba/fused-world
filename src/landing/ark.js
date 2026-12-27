// The coast, mill, battery, ship and people share one input clock. A berth
// is only occupied after someone has physically reached the boarding ramp.
import { seas } from './shoal.js'
import { HZ } from './walk.js'
import { clamp } from '../view/mesh.js'
import { distance, tangent, offset, face, nearbyObstacles } from './surface.js'
import { depth, stepRoute } from './surge.js'

export const arkTasks = {
  decode: ['展开星图', 87],
  recoverCore: ['拆下返航芯', 121],
  anneal: ['压制耐热壳', 142],
  fuel: ['接电制燃料', 114],
  stow: ['装运干粮', 72],
  seedCase: ['封存种穗', 81],
  slipway: ['铆合飞船', 160],
  departure: ['启动撤离', 97],
  tempest: ['迎战急潮', 97],
  callCrew: ['敲响撤离钟', 72],
  guideCrew: ['带去登船', 55],
  towCrew: ['放下救生索', 76],
  expand: ['展开双舱', 150],
  ignite: ['点火升空', 105],
  standBy: ['收好星图', 40],
  resumeArk: ['继续造船', 42],
}
export const arkStrikes = ['recoverCore', 'anneal', 'slipway', 'expand']
export const arkNotes = {
  stress: '横浪压上浮台。看信号灯，红灯亮起前摇柄收缆。',
  jammed: '浮台进水，备用机受损。先在台边摇柄排水，仍能起飞！',
  lightCrew: '北冕灯市引开了浪头，浮台多出十二秒。',
  weaveCall: '织娘挂起了信旗。这次敲钟，采花人也能听见。',
  carpentry: '木匠赶到浮台，替你撑住了八秒。',
  keeper: '采花人把留下的麦种封进了罐子。',

  skyMail: '风舟捎来了星图。到山坡风标读一读，村里还能继续守夜。',
  decode: '星图上有两次离开的机会。回坠落舱取出返航芯。',
  recoverCore: '返航芯还在。带它去石炉，把舱壳压成耐热板。',
  anneal: '耐热板做好了。去田边，用风电和井水给飞船制燃料。',
  fuel: '燃料封好了。在田边装干粮，每位乘客一袋。',
  stow: '干粮已送上山。还可以去木桩屋带一罐种穗。',
  seedCase: '种穗装进了保温罐。下一片土地上还能种麦。',
  slipway: '焊臂正在封舱。启动撤离前，可回田边补粮。',
  welded: '飞船准备好了。启动撤离后海水会一直涨。',
  departure: '撤离开始！去接采花人，山上的钟能叫来另外两人。',
  tempest: '急潮来了！先救人，第二次起飞前别忘了展舱。',
  callCrew: '钟声传到两家。看着他们走到舷梯才算接到人。',
  expand: '双舱锁紧了。登船人数还要看干粮。',
  guideCrew: '跟着舷梯上的灯走！',
  towCrew: '救生索已系好，小艇会把人送到船边。',
  firstGap: '第一道云隙打开了。现在最多带一人离开。',
  lastGap: '最后一次机会！回到发射台点火。',
  between: '第一班已过。在台边展开双舱，给另外两人留座。',
  ignite: '舱门合拢。最后看一眼这片海吧。',
  engulfed: '最后一道云隙合上了。',
  standBy: '星图已收好，回到山坡可继续。',
  resumeArk: '星图展开了，造船材料都在。',
}
export const crewNames = ['采花人', '木匠', '织娘']
export const endTitles = {
  lost: '潮水越过山顶',
  alone: '独自远行',
  some: '未满的舷窗',
  all: '一个也没少',
  seed: '把春天带走',
}
const secs = (t) => Math.max(0, Math.ceil(t / HZ))
const metres = (n, o, r) => distance(n, o) * r
const ready = (a) => a.hull && !a.weld
export const windowAt = (a) =>
  a.age >= a.open && a.age < a.close ? 1 : a.age >= a.late && a.age < a.deadline ? 2 : 0
export const berths = (a) => Math.min(a.expanded ? 3 : 1, a.food)
const onboard = (a) => a.people.filter((c) => c.boarded).length
const close = (p, o) => metres(p.n, o.n, p.radius) < (o.r || 0.92) + 1.37
const dockCost = 8 * HZ
const weldTime = 8 * HZ
const openForOrder = (s) => s.grid.rescues && !s.grid.run && !s.grid.fault
// Find a clear platform near the surveyed ridge. Use the same obstacles as
// the walker and leave a margin for doors, the signal cable and the fins.
export function padSite(s, site, map) {
  const h = s.storm.haven,
    r = site.radius,
    forward = tangent(h.n, s.tide.ridge.n)
  const obstacles = [...s.nodes, h, ...s.district.homes.flatMap((a) => [a.lot, { n: a.n, r: 0.7 }])]
  const cache = new Map()
  let best,
    score = -Infinity
  for (let i = 0; i < 240; i++) {
    const d = 5.8 + Math.floor(i / 32) * 1.05,
      ang = i * 2.39996323
    const n = offset(h.n, forward, d * Math.sin(ang), d * Math.cos(ang), r),
      k = face(n).k
    if (!cache.has(k)) cache.set(k, nearbyObstacles(site, map, n))
    let clearance = 6
    for (const o of [...obstacles, ...cache.get(k)])
      if (!s.cut[o.id]) clearance = Math.min(clearance, metres(n, o.n, r) - (o.r || 1.5))
    const floor = site.sample(n).ground - r
    const rate = Math.min(3.5, clearance) * 3 + Math.min(floor, 4.5) * 0.4 - 0.32 * d + 1.6 * Math.cos(ang)
    if (rate > score) {
      best = { key: 'pad', r: 1.66, n, f: tangent(n, h.n), floor }
      score = rate
    }
  }
  return best
}
export function boardingRoute(s, site, map, start, pad) {
  const r = site.radius,
    front = tangent(start, pad.n),
    cache = new Map(),
    seen = new Set()
  const queue = [{ n: start, x: 0, z: 0, cost: 0, score: 0 }]
  const objects = [
    ...s.nodes.filter((o) => o.key !== 'pad' && o.key !== 'visitor'),
    ...s.district.homes.map((a) => a.lot),
  ]
  for (let i = 0; i < 1150 && queue.length; i++) {
    let j = 0
    for (let k = 1; k < queue.length; k++) if (queue[k].score < queue[j].score) j = k
    const node = queue[j]
    queue[j] = queue.at(-1)
    queue.pop()
    if (metres(node.n, pad.n, r) < 2.18) {
      const path = []
      for (let p = node; p; p = p.parent) path.push(p.n)
      return path.reverse()
    }
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const x = node.x + dx,
          z = node.z + dz,
          key = x + z * 1024
        if (seen.has(key)) continue
        seen.add(key)
        const n = offset(start, front, 0.72 * x, 0.72 * z, r),
          k = face(n).k
        if (!cache.has(k)) cache.set(k, nearbyObstacles(site, map, n))
        const blocked = (o) => !s.cut[o.id] && metres(o.n, n, r) < (o.r || 1.35) + 0.29
        if (objects.some(blocked) || cache.get(k).some(blocked)) continue
        const cost = node.cost + Math.hypot(dx, dz) * 0.72
        queue.push({ x, z, n, cost, score: 0.85 * cost + metres(n, pad.n, r), parent: node })
      }
  }
  // A flooded or isolated shore may have no walkable path. Use the rescue sling.
  return [start, offset(pad.n, tangent(pad.n, start), 0, -2, r)]
}
function seedSource(s, spare = false) {
  const h = s.haven,
    q = s.tide,
    v = s.vale
  if (!h) return '带上保种罐'
  if (h.heirloom && !h.usedSeed) return '耐盐麦'
  if (q.stock && !q.wet) return '木桩屋余粮'
  if (q.grain > v.spent) return '苗圃金穗'
  if (!spare && v.stock >= 2) return '仓麦两捆'
  return ''
}
function sealSeed(s, source) {
  const a = s.launch
  if (!source || a.seed) return
  a.seed = true
  if (!s.haven) return
  a.seedSource = source
  if (source === '耐盐麦') s.haven.usedSeed = true
  if (source === '仓麦两捆') s.vale.stock -= 2
  if (source === '木桩屋余粮') s.tide.stock--
  if (source === '苗圃金穗') s.vale.spent++
}
export function arkJob(p, alt = false) {
  const s = p.night,
    a = s?.launch
  if (!a || s.work || a.result || (!p.grounded && !p.swim) || !openForOrder(s)) return
  const v = s.vale,
    g = s.grid,
    w = s.wind
  const ask = (type, target, hint, reason = '') => ({ type, target, label: hint, hint, reason })
  if (!a.chart || a.paused) {
    if (!alt && close(p, s.tide.ridge))
      return ask(a.chart ? 'resumeArk' : 'decode', s.tide.ridge, '查看风舟留下的航线')
    return
  }
  const byPad = close(p, a.pad)
  if (a.active) {
    if (byPad) {
      if (alt) {
        if (a.food > 1 && !a.expanded && a.age >= a.close)
          return ask(
            'expand',
            a.pad,
            a.food === 3 ? '增加两席' : '口粮够两人',
            g.charge < dockCost ? '备用电量不足' : '',
          )
        return
      }
      const n = onboard(a),
        k = windowAt(a)
      const until = k === 1 ? a.close : a.deadline
      return ask(
        'ignite',
        a.pad,
        n
          ? '带走 ' +
              (a.moor
                ? a.people
                    .filter((c) => c.boarded)
                    .map((c) => crewNames[c.index])
                    .join('、')
                : n + ' 人')
          : '独自离开',
        a.moor?.blocked
          ? '先摇柄排水'
          : !k
            ? '还有 ' + secs((a.age < a.open ? a.open : a.late) - a.age) + ' 秒开窗'
            : until - a.age <= arkTasks.ignite[1]
              ? '来不及点火了'
              : '',
      )
    }
    const bell = close(p, s.storm.haven) && a.people.slice(1).some((c) => !c.called)
    const friend = a.people.find((c) => !c.called && close(p, c))
    if (bell && (alt || !friend)) return ask('callCrew', s.storm.haven, '通知两家人')
    if (!alt && friend) return ask(friend.lift ? 'towCrew' : 'guideCrew', friend, crewNames[friend.index])
    return
  }
  if (alt && close(p, s.tide.ridge)) return ask('standBy', s.tide.ridge, '回村守夜')
  if (byPad && ready(a)) {
    const reason =
      s.storm.evac || (v.worker && v.worker.phase !== 'waiting')
        ? '等采花人回仓'
        : g.cargo || g.parcel
          ? !g.auto
            ? '到粮仓重启吊篮'
            : w.folded
              ? '到田边重新展帆'
              : '先让吊篮送完货'
          : g.charge < 20 * HZ
            ? '还要蓄电 · 展开风帆'
            : !a.food
              ? '去田边装一袋干粮'
              : ''
    return ask(alt ? 'tempest' : 'departure', a.pad, alt ? '76 秒' : '115 秒 · 水位会涨', reason)
  }
  if (alt) return
  if (!a.core && close(p, s.nodes[0])) return ask('recoverCore', s.nodes[0], '回收发动机和舱壳')
  if (a.core && !a.shell && close(p, s.smith.forge))
    return ask(
      'anneal',
      s.smith.forge,
      '拆旧壳 · 风电 12 秒',
      g.charge < 12 * HZ ? '等风发电或去田边展帆' : '',
    )
  if (a.shell && close(p, v.field)) {
    if (!a.fuel)
      return ask(
        'fuel',
        v.field,
        '井水 × 1 · 风电 18 秒',
        !w.water ? '等井水回满' : g.charge < 18 * HZ ? '先让风帆给电池充电' : '',
      )
    if (a.food < 3 && w.bags) return ask('stow', v.field, '干粮 × ' + Math.min(3 - a.food, w.bags))
  }
  if (a.core && !a.seed && close(p, s.tide.store))
    return ask('seedCase', s.tide.store, seedSource(s), seedSource(s) ? '' : '先留两捆仓麦或找耐盐麦')
  if (byPad && !a.hull) return ask('slipway', a.pad, '安装回收件', !a.fuel ? '先备好燃料' : '')
}
export const arkLocked = (s) => s?.launch?.active || s?.launch?.result
export function arkAllowed(s, type) {
  const a = s.launch
  if (a.result) return false
  if (type === 'seedCase') return !!seedSource(s)
  if (type === 'ignite') return windowAt(a) !== 0 && !a.moor?.blocked
  if (type === 'departure' || type === 'tempest')
    return !s.grid.cargo && !s.grid.parcel && (!s.vale.worker || s.vale.worker.phase === 'waiting')
  return true
}
function charge(g, t) {
  g.charge -= t
  g.spent += t
}
function begin(s, a, site, map, extreme) {
  const cut = extreme ? [14, 30, 50, 76] : [23, 45, 77, 115]
  const origin = s.vale.worker || s.visitor
  Object.assign(a, {
    active: true,
    extreme,
    age: 0,
    open: cut[0] * HZ,
    close: cut[1] * HZ,
    late: cut[2] * HZ,
    deadline: cut[3] * HZ,
    summit: map.height.reduce((n, v) => Math.max(n, v), 0) / 10 + 1,
    people: [origin, ...s.district.homes].map((o, i) => ({
      n: o.n,
      f: o.f || tangent(o.n, a.pad.n),
      key: i ? o.key : 'picker',
      index: i,
      i: i - 1,
      r: 1.13,
      at: 0,
      travel: o.travel || 0,
      lift: 0,
      walk: false,
      called: false,
      boarded: false,
      arrived: false,
      path: boardingRoute(s, site, map, o.n, a.pad),
    })),
  })
  if (s.haven) {
    const h = s.haven
    // A longer trip to the forest can replace the second pumping stop.
    const bonus =
      (s.sea?.ports[2]?.done ? 10 : 0) +
      (h.rope ? 16 : 0) +
      (h.outpost?.key === 'winchPost' ? 8 : 0) +
      s.storm.tier * 3
    a.moor = { limit: a.late - a.close - (extreme ? 12 : 10) * HZ + bonus * HZ, wear: 0, pumps: 0, bonus }
  }
  s.storm.stop = true
  s.tide.global = Math.ceil(a.summit * 10)
  charge(s.grid, 12 * HZ)
}
function call(a, c) {
  if (!c.called) {
    c.called = true
    c.order = ++a.calls
  }
}
function settle(p, emit, missed) {
  const s = p.night,
    a = s.launch
  const saved = a.people.filter((c) => c.boarded && !missed).map((c) => crewNames[c.index])
  const kind = missed
    ? 'lost'
    : saved.length === 3
      ? a.seed
        ? 'seed'
        : 'all'
      : saved.length
        ? 'some'
        : 'alone'
  a.result = {
    kind,
    saved,
    left: crewNames.filter((x) => !saved.includes(x)),
    seed: !missed && a.seed,
    window: missed ? 0 : windowAt(a),
    at: a.age,
    food: a.food - saved.length,
    extreme: a.extreme,
  }
  if (a.moor)
    Object.assign(a.result, {
      source: !missed && a.seed ? a.seedSource || '旧种罐' : '',
      gear: missed ? '' : a.moor.damaged ? '备用机进水' : a.expanded ? '备用机已用于展舱' : '备用机完好',
      repairs: a.moor.pumps,
      help: !!a.moor.braced,
      waiting: a.people.filter((c) => c.arrived && !c.boarded).map((c) => crewNames[c.index]),
    })
  if (s.sea) a.result.fleet = s.sea.ports.filter((o) => o.done).map((o) => seas[o.id])
  a.scene = 0
  a.active = false
  s.work = null
  emit(p, missed ? 'engulfed' : 'ignite', a.result)
}
export function finishArk(p, site, map, job, emit) {
  const s = p.night,
    a = s.launch,
    g = s.grid,
    w = s.wind
  const { type, target } = job
  const detail = { location: target.key }
  switch (type) {
    case 'decode':
      a.pad = padSite(s, site, map)
      a.chart = true
      s.nodes.push(a.pad)
      p.zone = -1
      break
    case 'standBy':
      a.paused = true
      break
    case 'resumeArk':
      a.paused = false
      break
    case 'recoverCore':
      a.core = true
      break
    case 'anneal':
      charge(g, 12 * HZ)
      a.shell = true
      break
    case 'fuel':
      charge(g, 18 * HZ)
      w.water--
      w.pumped++
      a.fuel = true
      break
    case 'stow': {
      const n = Math.min(w.bags, 3 - a.food)
      w.bags -= n
      w.taken += n
      a.food += n
      detail.amount = n
      break
    }
    case 'seedCase':
      sealSeed(s, seedSource(s))
      if (a.seedSource) detail.source = a.seedSource
      break
    case 'slipway':
      a.hull = true
      a.weld = weldTime
      break
    case 'departure':
    case 'tempest':
      a.anchor = p.tick - job.total
      a.prefix = job.prefix
      begin(s, a, site, map, type === 'tempest')
      break
    case 'guideCrew':
    case 'towCrew':
      call(a, target)
      detail.name = crewNames[target.index]
      break
    case 'callCrew':
      a.people.slice(1).forEach((c) => call(a, c))
      if (s.haven?.flag && !a.people[0].called) {
        call(a, a.people[0])
        emit(p, 'weaveCall')
      }
      break
    case 'expand':
      charge(g, dockCost)
      a.expanded = true
      break
    case 'ignite':
      settle(p, emit, false)
      return
  }
  emit(p, type, detail)
}
function liftSea(s, site, a) {
  const t = clamp(a.age / a.deadline)
  // The last swell overtakes even the highest dry vertex on this planet.
  const sea = a.summit * t ** 8 + Math.min(6, a.summit * 0.76) * t * (1 - t ** 7)
  s.tide.level = sea
  s.storm.barnDepth = depth(site, s.vale.barn.n, sea)
  s.storm.fieldDepth = depth(site, s.vale.field.n, sea)
  s.storm.dock = depth(site, s.storm.haven.n, sea)
  s.storm.lift = s.storm.raft ? s.storm.fieldDepth : 0
  a.lift = depth(site, a.pad.n, sea)
}
function board(p, a, emit) {
  const n = onboard(a)
  if (n >= berths(a)) return
  const next = a.people
    .filter((c) => c.arrived && !c.boarded && (n || a.priority == null || a.priority === c.index))
    .sort((x, y) => x.arrival - y.arrival || x.order - y.order)[0]
  if (next) {
    next.boarded = true
    next.seat = n
    const s = p.night
    if (a.moor && s.flower && next.index === 0 && !a.seed && seedSource(s, true)) {
      sealSeed(s, seedSource(s, true))
      emit(p, 'keeper', { source: a.seedSource })
    }
    emit(p, 'embarked', { name: crewNames[next.index], count: n + 1 })
  }
}
export function advanceArk(p, site, map, emit) {
  const s = p.night
  if (!s.launch) {
    if (!s.grid || !openForOrder(s)) return
    s.launch = {
      chart: false,
      food: 0,
      seed: false,
      weld: 0,
      active: false,
      expanded: false,
      lift: 0,
      calls: 0,
    }
    emit(p, 'skyMail')
  }
  const a = s.launch
  if (!a.chart || a.paused) return
  if (a.weld && !--a.weld) emit(p, 'welded')
  if (!a.active) return
  a.age++
  liftSea(s, site, a)
  const u = a.moor
  if (u && a.age >= a.close) {
    if (a.age === a.close) emit(p, 'stress')
    if (!u.braced && a.people[1].arrived && s.district.homes[0]?.helped) {
      u.braced = true
      u.limit += 8 * HZ
      emit(p, 'carpentry')
    }
    if (!u.lit && s.sea?.ports[4]?.done && u.limit - u.wear < 5 * HZ) {
      u.lit = true
      u.limit += 12 * HZ
      emit(p, 'lightCrew')
    }
    if (!u.blocked && ++u.wear >= u.limit) {
      u.damaged = u.blocked = true
      emit(p, 'jammed')
    }
  }
  if (a.age === a.deadline) {
    settle(p, emit, true)
    return
  }
  const cue =
    a.age === a.open ? 'firstGap' : a.age === a.close ? 'between' : a.age === a.late ? 'lastGap' : null
  if (cue) emit(p, cue)
  for (const c of a.people) {
    if (c.boarded) continue
    c.walk = false
    if (c.called && !c.arrived) {
      const dest = c.path[c.at + 1]
      if (dest) stepRoute(c, dest, c.at + 1, site)
      else {
        c.arrived = true
        c.arrival = a.age
        c.f = tangent(c.n, a.pad.n)
      }
    }
    const h = depth(site, c.n, s.tide.level)
    c.lift = h > 0.06 ? h + 0.11 : 0
    if (c.lift) c.walk = false
  }
  board(p, a, emit)
}
export function arkStop(s) {
  const a = s.launch
  if (!a || s.grid.run || a.paused || s.grid.fault) return
  if (!a.chart) return 'ridge'
  if (!a.core) return 'pod'
  if (!a.shell) return 'forge'
  if (!a.active && (s.grid.cargo || s.grid.parcel) && !s.grid.auto) return 'barn'
  if (!a.active && (s.wind.folded || !a.fuel || (a.food < 3 && s.wind.bags) || !a.food)) return 'field'
  if (!a.active) return 'pad'
  if (a.food === 1 && a.people.some((c) => c.called)) return 'pad'
  if (a.age >= a.late || (a.food > 1 && a.age >= a.close && !a.expanded)) return 'pad'
  if (!a.people[0].called && !s.haven?.flag) return 'picker'
  if (a.people.slice(1).some((c) => !c.called)) return 'haven'
  return 'pad'
}
export function arkLine(s) {
  const a = s.launch
  if (!a || s.grid.run || a.paused || s.grid.fault) return
  if (!a.chart) return '风舟带回了星图'
  if (a.result) return endTitles[a.result.kind]
  if (a.active) {
    if (a.moor?.blocked) return '浮台进水 · 摇柄 · 剩 ' + secs(a.deadline - a.age) + '秒'
    if (a.food > 1 && !a.expanded && a.age >= a.close && a.age < a.late)
      return '登船' + onboard(a) + '/1 · 展舱 · ' + secs(a.late - a.age) + '秒后开窗'
    const k = windowAt(a),
      target = k === 1 ? a.close : k === 2 ? a.deadline : a.age < a.open ? a.open : a.late
    return (
      '登船 ' +
      onboard(a) +
      '/' +
      berths(a) +
      (a.moor && a.age >= a.close ? ' · 稳台' + secs(a.moor.limit - a.moor.wear) + '秒' : '') +
      ' · ' +
      (k ? '可起飞 ' : '等云隙 ') +
      secs(target - a.age) +
      '秒'
    )
  }
  if ((s.grid.cargo || s.grid.parcel) && !s.grid.auto) return '到粮仓重启吊篮'
  if (!a.core) return '返航芯 · 坠落舱'
  if (!a.shell) return '回炉压制耐热壳'
  if (!a.fuel) return '井水 × 1 · 风电 18 秒'
  if (a.hull && a.food > 0 && a.food < 3) return '干粮只够 ' + a.food + ' 人 · 可回田边补粮'
  if (!a.food && !s.wind.bags) return '等干粮磨好 · 还需一袋'
  if (a.weld) return '自动焊接 · ' + secs(a.weld) + ' 秒'
  return '干粮 ' + a.food + '/3 · ' + (a.seed ? '种穗已装' : '木桩屋可取种穗')
}
export function arkMemo(s) {
  const a = s.launch
  if (!a || s.grid.run || a.paused) return ''
  if (!a.chart) return '风舟捎来的星图可以在山坡风标展开。'
  const manifest = a.people
    ?.map(
      (c) =>
        crewNames[c.index] +
        (c.boarded ? '已登船' : c.arrived ? '在舷梯旁' : c.called ? '赶路中' : '等你通知'),
    )
    .join('，')
  return (
    (a.moor
      ? '第一班能保住备用机。等末班可多救两人，展舱要拆机。首班过后每次摇柄能再稳住浮台二十秒。提前带缆、建索站或加固仓库都能争取时间。'
      : '') +
    (manifest ? manifest + '。' : '') +
    '回坠落舱拆芯，在石炉压壳，田边用井水和风电制燃料。每位乘客要一袋干粮，木桩屋能带走种穗。启动前去山坡可暂时收起星图。第一道云隙只能带一人，等它合上后到台边按第二个动作展舱。敲钟能叫两家人。' +
    (s.haven?.flag ? '信旗会通知采花人。' : '采花人要亲自去接。') +
    (a.extreme ? '急潮第 14 至 30 秒和第 50 至 76 秒能起飞。' : '通常第 23 至 45 秒和第 77 至 115 秒能起飞。')
  )
}
