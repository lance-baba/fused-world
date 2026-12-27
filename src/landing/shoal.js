// Open-sea communities. Positions use the original sphere and its actual
// connected sea. One clock for flight, residents, animals and the old tides.
import { normals } from '../land/art.js'
import { add, offset, distance, tangent } from './surface.js'
import { unit, plus, mul, dot, cross, clamp } from '../view/mesh.js'
const { sin, cos, PI } = Math
export const seas = ['回声石门', '鲸脊埠', '赭羽窑', '月盏泽', '北冕灯市']
const names = [
  ['舟婆', '阿澜', '可禾', '贝音', '小堇'],
  ['岩杉', '禾火', '豆青', '赤绡', '杜叔'],
  ['露弥', '青珀', '星草', '绫子', '南柯'],
  ['白昼', '夜帆', '沙鸥', '许星', '归帆'],
]
const localLines = [
  [
    '幼鳐看不清远处。你走几步，等它追上。',
    '骨门朝海那边，春天能望见整群大鳐。',
    '小的爱躲在蓝帆底下，刚才还在左边。',
    '我缝了半天的网，被那孩子钻了个洞。',
    '你看它摆尾巴！那是在叫妈妈。',
  ],
  [
    '这三座窑共用风道。每扳一扇，邻炉也会翻转。',
    '陶锚要三炉齐明才能烧透。',
    '最边上的风门，管得到中间那一口炉。',
    '正中的铜柄连着全部风道。',
    '炉火都灭的时候，先别急着碰两头。',
  ],
  [
    '花粉会粘在你的袖口，走到下一株就好。',
    '月盏开成蓝色，就可以去找下一朵。',
    '渡口旁的那株总是被人漏掉。',
    '今年的麦子能耐盐，多亏了这些花。',
    '我们把种子藏在花瓣的褶子里。',
  ],
  [
    '潮光一变金，就把镜子合起来。',
    '不用赶。错过这一闪，还会再亮。',
    '小时候我以为灯塔照的是星星。',
    '海雾最浓的时候，一点光也能救一船人。',
    '别看大灯塔，看近处的小灯心。',
  ],
]
const errands = [
  [
    [-7, -4],
    [-3, -6],
    [-6, -5],
  ],
  [
    [7, -3],
    [4, -6],
    [6, -5],
  ],
  [
    [-7, 4],
    [-4, 6],
    [-6, 5],
  ],
  [
    [7, 4],
    [4, 6],
    [6, 5],
  ],
  [
    [-3, -2],
    [3, -2],
    [0, 1],
  ],
]
function runErrand(p, o, c) {
  const path = errands[c.i],
    [x, z] = path[c.goal],
    dest = tile(o, x, z)
  const d = distance(c.n, dest) * p.radius,
    nearby = gap(c, p, p.radius) < 2.21
  const facing = nearby ? p.n : dest
  if (distance(c.n, facing) > 0.00001) {
    const aim = tangent(c.n, facing)
    const turn = dot(c.f, aim) < -0.95 ? cross(c.n, c.f) : aim
    c.f = tangent(c.n, add(c.f, turn, 0.156))
  }
  c.still = true
  if (nearby) return
  if (c.pause > 0) {
    c.pause--
    return
  }
  if (d < 0.06) {
    c.pause = 97 + ((p.tick + 43 * c.i) % 170)
    c.loaded = c.goal === 0
    c.goal = (c.goal + 1) % path.length
    return
  }
  if (dot(c.f, tangent(c.n, dest)) < 0.77) return
  const step = Math.min(d, (0.91 + c.i * 0.09) / 60)
  c.n = unit(add(c.n, tangent(c.n, dest), step / p.radius))
  c.step += step
  c.still = false
}
export const tideGifts = ['', '木料四份', '防浪陶锚', '耐盐麦种', '不熄灯芯']
export const shoreTasks = {
  boardRay: ['乘鳐越海', 46],
  returnRay: ['乘鳐回家', 40],
  lureCalf: ['俯身招引', 47],
  windKiln: ['扳动风门', 58],
  pollinate: ['轻拂花粉', 36],
  tuneBeacon: ['合上灯镜', 28],
  singShell: ['吹响海螺', 57],
  meetPilot: ['打招呼', 42],
}
export const shoreNotes = {
  singShell: '听见回应了吗？它们从外海回来了。',
  boardRay: '站稳了。沿着迁徙的航线过海。',
  returnRay: '风向变了，回到石门。',
  lureCalf: '幼鳐认出你了，慢慢带它去大骨门。跑远了就回头接它。',
  windKiln: '两侧相邻的风门也会翻转。让三只炉子一起亮。',
  pollinate: '花粉粘在袖口。带着它去下一朵月盏。',
  tuneBeacon: '灯镜要跟着海上的脉冲一起亮。',
  meetPilot: '潮水上涨前，先照看这里的生灵。',
}
const gap = (a, b, r) => distance(a.n, b.n) * r
export function tile(o, x, z) {
  return offset(o.n, o.f, x, z, o.radius)
}
const marker = (o, x, z, key, label) => ({ n: tile(o, x, z), key, label, x, z })
// A narrow bay may fit four decks only if we move a port we placed
// earlier. Search a bounded set of off-grid moorings on those seeds.
function tightBay(site, map, start) {
  const sites = [],
    r = site.radius
  for (let i = 0; i < normals.length; i++) {
    if (map.spill[i] > 0) continue
    const base = normals[i]
    for (let x = -6; x <= 6; x += 3)
      for (let z = -6; z <= 6; z += 3) {
        const n = offset(base, tangent(base, site.n), x, z, r)
        if (
          distance(start, n) * r < 49 ||
          !site.sample(n).water ||
          sites.some((b) => distance(n, b) * r < 2.7)
        )
          continue
        let clear = true
        for (let k = 0; k < 16; k++) {
          const w = site.sample(
            offset(n, tangent(n, site.n), 17 * sin((k * PI) / 8), 17 * cos((k * PI) / 8), r),
          )
          if (!w.water || w.ground >= r - 0.05) {
            clear = false
            break
          }
        }
        if (clear) sites.push(n)
        if (sites.length >= 240) break
      }
    if (sites.length >= 240) break
  }
  let budget = 12000
  function pack(list, route) {
    if (route.length === 4) return route
    if (--budget < 0) return
    for (let i = 0; i <= list.length - (4 - route.length); i++) {
      const result = pack(
        list.slice(i + 1).filter((b) => distance(list[i], b) * r > 40),
        [...route, list[i]],
      )
      if (result) return result
    }
  }
  return pack(sites, [])
}
export function makeSea(site, map, packed) {
  const r = site.radius,
    n = site.at(0.6, 11),
    start = { n, f: tangent(n, site.f), radius: r, id: 0 }
  start.jetty = { n, key: 'passage', label: '乘鳐石门' }
  const ports = [start]
  // Four basins chosen from chart vertices, far enough offshore for
  // decks and keels. Reject shallows even when they look blue from orbit.
  for (let id = 1; id <= 4; id++) {
    const prev = ports.at(-1),
      angle = [0, 0.45, 1.93, 3.65, 5.43][id] + (map.seed % 7) * 0.13
    const aim = unit(
      plus(
        mul(site.n, cos(id * 0.45)),
        mul(unit(plus(mul(site.f, cos(angle)), mul(cross(site.f, site.n), sin(angle)))), sin(id * 0.45)),
      ),
    )
    let best = Infinity,
      center = packed?.[id - 1]
    for (const limit of [118, 78, 56, 41]) {
      if (center) break
      for (let j = 0; j < normals.length; j++) {
        if (map.spill[j] > 0 || map.height[j] > (limit === 118 ? -9 : -1)) continue
        const base = normals[j]
        const fine = limit === 41 ? 2 : 0
        for (let ix = -fine; ix <= fine; ix++)
          for (let iz = -fine; iz <= fine; iz++) {
            const c = fine ? offset(base, tangent(base, site.n), ix * 3, iz * 3, r) : base
            if (fine && (!site.sample(c).water || site.sample(c).ground > r - 0.1)) continue
            const score = (1 - dot(c, aim)) * r + Math.abs(distance(c, prev.n) * r - 236) * 0.16
            if (
              score >= best ||
              ports.some((a) => distance(c, a.n) * r < (a.id ? limit : Math.min(103, limit + 13)))
            )
              continue
            const axis = tangent(c, prev.n)
            let clear = true
            for (let k = 0; k < 16; k++) {
              const w = site.sample(
                offset(
                  c,
                  axis,
                  (limit === 41 ? 17 : 21) * cos((k * PI) / 8),
                  (limit === 41 ? 17 : 21) * sin((k * PI) / 8),
                  r,
                ),
              )
              if (!w.water || w.ground > r - (limit === 41 ? 0.05 : 0.22)) {
                clear = false
                break
              }
            }
            if (clear) {
              center = c
              best = score
            }
          }
      }
    }
    if (!center) {
      const route = tightBay(site, map, n)
      if (route) return makeSea(site, map, route)
      break
    }
    const o = {
      id,
      n: center,
      f: mul(tangent(center, prev.n), -1),
      radius: r,
      houses: [],
      visits: 0,
      bits: 0,
      done: false,
      met: 0,
    }
    o.jetty = marker(o, 0, -11, 'passage', '鳐背渡口')
    const spread = [0, 6, 7, 6, 8][id]
    for (let i = 0; i < spread; i++) {
      const theta = i / Math.max(1, spread - 1),
        a = (theta < 0.5 ? -1 : 1) * (0.32 + Math.abs(theta - 0.5) * 4.23),
        dist = 12.3 + 1.2 * sin(i * 4.56 + id)
      const x = sin(a) * dist,
        z = cos(a) * dist
      o.houses.push({ ...marker(o, x, z, 'stilt'), r: 2.67, a, i })
    }
    o.folk = names[id - 1].map((label, i) => ({
      ...marker(o, ...errands[i][0], 'host', label),
      i,
      f: o.f,
      goal: 1,
      step: 0,
      pause: 33 * i,
      still: true,
      loaded: true,
    }))
    o.stops = [
      [],
      [
        [-5, 1],
        [0, 7],
      ],
      [
        [-5, 0],
        [0, 5],
        [5, 0],
      ],
      [
        [-6, 1],
        [4, -4],
        [0, 6],
      ],
      [[0, 4]],
    ][id].map(([x, z], i) => ({
      ...marker(o, x, z, 'resonance', ['', i ? '鲸骨门' : '落单的幼鳐', '风门', '月盏', '灯镜'][id]),
      i,
    }))
    const bases = [
      [],
      [
        [-2.1, 7, 0.31],
        [2.1, 7, 0.31],
      ],
      [
        [-3, 10, 1.8],
        [0, 10, 1.8],
        [3, 10, 1.8],
      ],
      [[0, 10, 0.92]],
      [[0, 10, 3.15]],
    ][id]
    o.solids = [
      ...o.houses,
      ...bases
        .concat([
          [-2.2, -11, 0.34],
          [2.2, -11, 0.34],
        ])
        .map(([x, z, r]) => ({ n: tile(o, x, z), r })),
    ]
    if (id !== 1) for (const st of o.stops) o.solids.push({ ...st, r: id === 3 ? 0.8 : 1 })
    ports.push(o)
  }
  if (ports[1]) garden(site, ports)
  return {
    ports,
    here: 0,
    passage: null,
    herd: [0, 1].map((i) => ({ n: site.at(2.3 + 1.1 * i, 6.9 + i), f: site.f, pace: 0, alert: 0 })),
  }
}
// Trace the reef from the whale arch. Keep the longest navigable
// direction. A landlocked harbour may have no outer reef.
function garden(site, ports) {
  const o = ports[1],
    r = o.radius
  let points = []
  for (const turn of [1, -1, 0.53, -0.53, 0, 1.43, -1.43]) {
    let x = 0,
      z = 15
    const track = []
    for (let i = 0; i < 90; i++) {
      const angle = turn * Math.min(1, i / 16) + 0.47 * sin(i * 0.13)
      const n = tile(o, x, z),
        w = site.sample(n)
      if (!w.water || w.ground > r - 0.32 || ports.some((b) => o !== b && distance(b.n, n) * r < 24)) break
      track.push({ n, x, z })
      x += sin(angle)
      z += cos(angle)
    }
    if (track.length > points.length) points = track
    if (points.length === 90) break
  }
  if (points.length < 18) return
  o.reef = points
  for (const [i, v] of points.entries()) {
    v.f = i ? mul(tangent(v.n, points[i - 1].n), -1) : tangent(v.n, points[i + 1].n)
    v.r = i === points.length - 1 ? 4.85 : i % 25 === 14 ? 3 : 1.86
  }
  const end = points.at(-1)
  o.shell = { ...end, n: offset(end.n, end.f, -1.66, 0, r), key: 'shellHorn', label: '听潮台' }
  o.solids.push({ n: o.shell.n, r: 0.74 })
}
function overPath(o, n, margin) {
  if (!o?.reef) return false
  const d = distance(n, o.n) * o.radius
  if (d < 12 || d > o.reef.length + 23) return false
  return o.reef.some((c) => distance(c.n, n) * o.radius < c.r + margin)
}
export const deck = (o, level) => o.radius + level + 1.02
export const activePort = (p) => p.night?.sea?.ports[p.night.sea.here]
export const beat = (p) => Math.cos(((p.tick % 180) * PI) / 90) > 0.15
export function pier(p) {
  const s = p.night,
    sea = s?.sea,
    o = activePort(p)
  if (!o || sea.passage || sea.ports.length < 2 || s.launch?.active || s.launch?.result || s.haven?.plan)
    return
  return (o.song && gap(o.shell, p, p.radius) < 4) || distance(p.n, o.jetty.n) * p.radius < 3.6 ? o : null
}
export function sailing(p, home = false) {
  const o = pier(p),
    s = p.night
  if (!o || s.work || (!o.id && home) || (!p.grounded && !p.swim)) return
  const dest = home ? 0 : (o.id + 1) % s.sea.ports.length
  if (home && o.id === s.sea.ports.length - 1) return
  return {
    type: home ? 'returnRay' : 'boardRay',
    target: o.jetty,
    label: seas[dest],
    hint: seas[dest],
    reason: s.done ? '' : '第一夜后启航',
  }
}
export function seaJob(p) {
  const s = p.night,
    o = activePort(p)
  if (!o?.id || s.work || s.sea.passage || p.swim || !p.grounded) return
  function job(type, target, hint) {
    return { type, target, label: hint, hint, reason: '' }
  }
  for (const st of o.stops) {
    if (o.done || gap(p, st, p.radius) > 2.55) continue
    if (o.id === 1 && !st.i && !o.bits) return job('lureCalf', st, '让它跟着你')
    if (o.id === 2) return job('windKiln', st, o.bits & (1 << st.i) ? '合上' : '打开')
    if (o.id === 3 && !(o.bits & (1 << st.i))) return job('pollinate', st, '传粉')
    if (o.id === 4) return job('tuneBeacon', st, beat(p) ? '现在！' : '等金光')
  }
  if (o.done && o.shell && !o.song && gap(p, o.shell, p.radius) < 3.1)
    return job('singShell', o.shell, '呼唤鳐群')
  const host = o.folk.find((c) => gap(p, c, p.radius) < 2.2)
  if (host) return job('meetPilot', host, host.label)
}
export function portGoal(p) {
  const o = activePort(p)
  if (!o?.id || p.night.sea.passage) return
  if (o.done) return o.shell && !o.song ? o.shell : o.jetty
  if (o.id === 1) return o.bits && gap(p, o.stops[0], p.radius) < 5 ? o.stops[1] : o.stops[0]
  return o.stops.find((c) => !(o.bits & (1 << c.i))) || o.stops[0]
}
export function portLine(p) {
  const o = activePort(p),
    a = p.night?.sea?.passage
  if (a) {
    const next = a.wisps.find((w) => !w.passed)
    return (
      seas[a.dest] +
      ' · ' +
      (next ? (next.side < 0 ? '← 左移' : '右移 →') + ' 接风种' : '顺风降落') +
      ' ' +
      a.caught +
      '/3'
    )
  }
  if (!o?.id) return ''
  if (o.shell && o.done) return o.song ? '母子重逢 · 听潮台可乘鳐' : '穿过骨门，沿海上花径去吹螺'
  return (
    seas[o.id] +
    ' · ' +
    (o.done
      ? '已点亮信号，渡口乘鳐'
      : [
          '',
          o.bits ? (gap(p, o.stops[0], p.radius) > 5 ? '回头接幼鳐' : '缓步走向骨门') : '靠近幼鳐',
          '三炉齐明 ' + [1, 2, 4].map((k) => (o.bits & k ? '◆' : '◇')).join(''),
          '传粉 ' + [1, 2, 4].filter((k) => o.bits & k).length + '/3',
          beat(p) ? '金光亮起 · 合镜' : '看灯镜脉冲',
        ][o.id])
  )
}
function light(p, o, emit) {
  if (o.done) return
  const s = p.night
  o.done = true
  o.lit = p.tick
  if (o.id === 1) s.wood += 4
  if (o.id === 3) {
    if (s.haven.heirloom) s.vale.boost += 5400
    else s.haven.heirloom = true
  }
  emit(p, 'answerSea', { island: o.id, reward: tideGifts[o.id] })
}
export function finishSea(p, job, emit) {
  const { type, target } = job,
    s = p.night,
    sea = s.sea,
    o = activePort(p)
  const detail = { location: seas[o.id] }
  if (type === 'boardRay' || type === 'returnRay') {
    const dest = type === 'returnRay' ? 0 : (o.id + 1) % sea.ports.length,
      to = sea.ports[dest].jetty.n
    const arc = Math.acos(clamp(dot(p.n, to), -1, 1))
    sea.passage = {
      from: p.n,
      r: p.r,
      to,
      dest,
      arc,
      age: 0,
      total: Math.ceil(60 * (6 + (arc * p.radius) / 38)),
    }
    const a = sea.passage
    a.sway = 0
    a.bank = 0
    a.caught = 0
    a.wisps = [0.29, 0.5, 0.71].map((time, i) => {
      const side = (dest + o.id + (o.visits || 0) + i) % 2 ? 1 : -1
      const n = onArc(a, time),
        f = tangent(n, a.to)
      return { time, side, n: offset(n, f, side * 4.7, 0, p.radius) }
    })
    detail.dest = seas[dest]
  } else if (type === 'singShell') {
    o.song = p.tick
    detail.line = '是它的妈妈。小家伙跟上去了。'
  } else if (type === 'meetPilot') {
    o.met |= 1 << target.i
    detail.name = target.label
    detail.line = o.done
      ? ['我们会记着你的航线。', '下一趟潮，我们一起走。', '海上的灯已经替你点亮。'][target.i % 3]
      : localLines[o.id - 1][target.i]
  } else if (type === 'lureCalf') o.bits = 1
  else if (type === 'windKiln') {
    o.bits ^= [3, 7, 6][target.i]
    if (o.bits === 7) light(p, o, emit)
  } else if (type === 'pollinate') {
    o.bits |= 1 << target.i
    if (o.bits === 7) light(p, o, emit)
  } else if (type === 'tuneBeacon') {
    if (job.good) light(p, o, emit)
    else detail.line = '错开了。等下一次灯心变金再合镜。'
  }
  emit(p, type, detail)
}
function onArc(a, t) {
  const k = t * t * (3 - 2 * t)
  return unit(plus(mul(a.from, Math.sin(a.arc * (1 - k))), mul(a.to, Math.sin(a.arc * k))))
}
export function afloat(p, site, emit, input) {
  const sea = p.night.sea,
    a = sea.passage,
    r = p.radius
  if (a) {
    const t = ++a.age / a.total,
      k = t * t * (3 - 2 * t),
      o = sea.ports[a.dest]
    const middle = onArc(a, t),
      direction = tangent(middle, a.to)
    const steer = Math.min(1, Math.sin(PI * t) * 1.74)
    a.bank += 0.075 * (input.x * steer - a.bank)
    a.sway = clamp(a.sway + a.bank * 0.17, -5.65, 5.65)
    const n = t === 1 ? a.to : offset(middle, direction, a.sway * steer, 0, r)
    for (const w of a.wisps) {
      if (w.passed || t < w.time) continue
      w.passed = true
      if (distance(n, w.n) * r < 2.35) {
        w.caught = true
        a.caught++
      }
    }
    const level = p.night.tide?.level || 0,
      end = o.id ? deck(o, level) : site.sample(a.to, level).ground
    const lift = 25 * Math.min(1, Math.sin(PI * t) * 1.92)
    const h = a.r * (1 - k) + end * k + lift
    p.n = n
    p.f = tangent(n, p.f)
    p.r = Math.max(h, site.sample(n).ground)
    p.angle = Math.atan2(dot(direction, cross(p.f, n)), dot(direction, p.f))
    p.grounded = true
    p.swim = false
    p.v = p.vx = p.vz = 0
    p.zone = -1
    p.tick++
    if (a.age === a.total) {
      sea.here = a.dest
      sea.passage = null
      p.angle = Math.atan2(dot(o.f, cross(p.f, n)), dot(o.f, p.f))
      if (o.id) o.visits++
      if (a.caught) p.night.vale.boost += a.caught * 15 * 60
      emit(p, 'landfallSea', { name: seas[o.id], wind: a.caught * 15 })
    }
    return true
  }
  if (gap(p, sea.ports[0], r) < 30) {
    for (const [i, h] of sea.herd.entries()) {
      const d = gap(p, h, r),
        u = p.tick * 0.005 + i * PI,
        home = site.at(2.57 + 1.62 * sin(u), 7.3 + 1.14 * cos(u) + i * 0.8)
      const away = tangent(h.n, p.n)
      const direction = d < 2.65 && gap(h, sea.ports[0], r) < 8.4 ? mul(away, -1) : tangent(h.n, home)
      h.f = tangent(h.n, add(h.f, dot(h.f, direction) < -0.96 ? cross(h.f, h.n) : direction, 0.14))
      h.alert += 0.054 * ((d < 4 ? 1 : 0) - h.alert)
      const advance =
        (Math.max(0, dot(h.f, direction)) *
          (d < 2.65 ? 3.45 : Math.min(0.79, distance(h.n, home) * r * 1.5))) /
        60
      const n = unit(add(h.n, h.f, advance / r))
      if (!site.sample(n).water) {
        h.n = n
        h.pace += advance
      }
    }
  }
  let o = sea.ports[sea.here]
  if (!o.id || (gap(o, p, r) > 30 && !overPath(o, p.n, 9))) {
    const found = sea.ports.find((c) => c.id && (gap(c, p, r) < 22 || overPath(c, p.n, 4)))
    sea.here = found?.id || 0
    o = found
  }
  if (!o?.id) return false
  for (const c of o.folk) runErrand(p, o, c)
  if (o.id === 1 && o.bits && !o.done) {
    const c = o.stops[0],
      d = gap(c, p, r)
    if (d < 5.5 && d > 1.12 && !p.swim) {
      c.f = tangent(c.n, p.n)
      c.n = unit(add(c.n, c.f, Math.min(d - 1.1, 2.96 / 60) / r))
    }
    if (gap(c, o.stops[1], r) < 2.65 && gap(p, o.stops[1], r) < 2.8) light(p, o, emit)
  }
  return false
}
export function seaFloor(p, n, level) {
  const o = activePort(p)
  if (!o?.id || (distance(o.n, n) * p.radius > 17 && !overPath(o, n, 0))) return null
  for (const c of o.solids)
    if (distance(c.n, n) * p.radius < c.r) n = unit(add(c.n, tangent(c.n, n), c.r / p.radius))
  return { n, ground: deck(o, level) }
}
