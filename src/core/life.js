// Fixed kinship. The ties with neighbours, home and memories are earned in play.
// No wall time, render state, global random stream or scripted story clock.
import { corners, temperament, finishOuting, interrupted, rememberFamily, satisfaction } from './mind.js'
import { names, plots, place, risk, wet, CYCLE } from './places.js'
export const familyOf = (id) => Math.floor(id / 3)
export const members = (f) => [3 * f, 3 * f + 1, 3 * f + 2]
const kinds = [
  ['长姐', '二妹', '小弟'],
  ['父亲', '母亲', '女儿'],
  ['姐姐', '弟弟', '表妹'],
  ['哥哥', '妹妹', '外婆'],
  ['长兄', '二弟', '小妹'],
  ['母亲', '女儿', '儿子'],
  ['哥哥', '妹妹', '堂弟'],
  ['姐姐', '妹妹', '舅舅'],
]
export const kin = (i) => kinds[familyOf(i)][i % 3]
export const craft = (i) => ['伐木人', '取水人', '木料匠'][i % 3]
export const familyName = (f) => names[3 * f] + '家'
const camp = [
  [4, 2],
  [4, -2],
  [0.75, 4.75],
  [-2, -0.3],
  [9, 2],
  [9, -2],
  [1, 3],
  [11, 0],
]
const safe = (s, id) => id !== undefined && !(risk(id) && wet(s))
const point = (s, f) => {
  const id = s.homes[f]
  if (!safe(s, id)) return camp[f]
  const [x, z] = plots[id]
  return [x, z + 2.39]
}
export function beginLife(s) {
  s.life = {
    plans: names.map(() => null),
    pending: [],
    counter: 0,
    people: names.map((_, i) => ({
      work: 0,
      visits: 0,
      meet: 0,
      last: s.tick,
      close: -1,
      affinity: 0,
      patience: 250 + ((344 + 333 * i) % 370),
    })),
    families: camp.map((_, f) => ({
      last: s.tick,
      door: null,
      old: -1,
      flowers: false,
      thanks: null,
      shelter: -1,
      moves: 0,
      floods: 0,
      roots: s.homes[f] ?? -1,
      custom: null,
    })),
    ties: {},
    waited: {},
  }
}
const pair = (a, b) => Math.min(a, b) * 24 + Math.max(a, b)
function bond(life, a, b) {
  const weight = (life.ties[pair(a, b)] = (life.ties[pair(a, b)] || 0) + 1)
  for (const [i, j] of [
    [a, b],
    [b, a],
  ]) {
    const p = life.people[i]
    if (familyOf(i) !== familyOf(j) && weight > p.affinity) {
      if (p.close !== j) p.friendly = null
      p.close = j
      p.affinity = weight
    }
  }
}
export function workDone(s, p, i, emit) {
  if (p.kind !== '运木' && p.kind !== '提水') return
  const info = s.life.people[i]
  info.work++
  satisfaction(s, i)
  if (p.kind === '提水' && (info.work === 1 || info.work === 10 || info.work === 50))
    emit('well', names[i] + '把第' + info.work + '桶水提回了仓库', { person: i, amount: info.work })
}
export function keepDeliverer(s, job, i) {
  const p = s.life.people[i]
  p.work++
  satisfaction(s, i)
  // Only deliveries which really reached the building site create an invitation.
  ;(job.hands ??= []).push(i)
}
function release(s, g) {
  const { life } = s
  if (g.outing && !g.done) {
    for (const id of g.cast) s.minds[id].reason = ''
  }
  for (const i of g.cast) if (life.plans[i]?.id === g.id) life.plans[i] = null
  life.pending.splice(life.pending.indexOf(g), 1)
}
function interrupt(s, f) {
  const { life } = s
  for (let j = life.pending.length - 1; j >= 0; j--) {
    const g = life.pending[j]
    if (g.family === f || g.host === f || g.cast.some((i) => familyOf(i) === f)) release(s, g)
  }
}
export function planOuting(s, cast, option) {
  const f = familyOf(cast[0])
  return gather(s, option.kind, f, cast, f, option.cause, cast[0], option)
}
function gather(s, type, f, cast, host, cause, guest = -1, outing = null) {
  const l = s.life
  if (cast.some((i) => l.plans[i])) return false
  const [x, z] = point(s, host)
  const at = outing ? corners[outing.site].slice(1, 3) : [Math.round(x * 100), Math.round(z * 100)]
  const g = { id: ++l.counter, cast, type, family: f, host, cause, guest, at, end: s.tick + 450, done: false }
  if (outing) g.outing = outing
  const spots =
    cast.length === 1
      ? [[0, 0]]
      : cast.length === 2
        ? [
            [-48, 0],
            [48, 0],
          ]
        : [
            [-74, -18],
            [0, 44],
            [74, -18],
            [0, -55],
          ]
  const walk = {
    rest: '去歇脚',
    discover: '去看风景',
    share: '结伴出游',
    listen: '去陪伴',
    talk: '去碰面',
    settle: '去看新家',
    moveIn: '认新门',
    return: '回家看看',
    haven: '去避雨',
    gift: '去道谢',
    meal: '回去团聚',
    visit: '去串门',
  }[type]
  cast.forEach((i, k) => {
    const [dx, dz] = spots[k]
    const receiving = host !== f && familyOf(i) === host
    l.plans[i] = {
      id: g.id,
      point: [at[0] + dx, at[1] + dz],
      look: at,
      arrived: 0,
      idle:
        outing && cast.length === 2
          ? '等' + names[cast[1 - k]]
          : receiving
            ? '迎客'
            : i === guest
              ? '等朋友'
              : '等家人',
      walk: outing && i !== guest ? '一起去' + corners[outing.site][0] : receiving ? '去迎客' : walk,
      gift: type === 'gift' && i === guest,
    }
  })
  l.pending.push(g)
  return true
}
function shelter(s, f, cause) {
  const l = s.life,
    fam = l.families[f],
    relatives = members(f)
  const hosts = []
  for (let other = 0; other < s.homes.length; other++) {
    const id = s.homes[other]
    if (!safe(s, id) || other === f || l.families.some((h) => h.shelter === other)) continue
    for (const i of members(other)) {
      const score = relatives.reduce((sum, r) => sum + (l.ties[pair(i, r)] || 0), 0)
      if (!l.plans[i] && score) hosts.push({ i, score })
    }
  }
  const friend = hosts.sort((a, b) => b.score - a.score)[0]?.i
  fam.shelter = friend === undefined ? -1 : familyOf(friend)
  if (friend !== undefined) relatives.push(friend)
  gather(s, 'haven', f, relatives, friend === undefined ? f : fam.shelter, cause)
}
export function noticeWater(s, cause, emit) {
  for (const [f, id] of s.homes.entries()) {
    if (!risk(id)) continue
    const fam = s.life.families[f]
    interrupt(s, f)
    if (wet(s)) {
      fam.floods++
      rememberFamily(s, members(f), 'flood')
      const flood = emit('flood', place(id) + '进水，' + familyName(f) + '要找地方避雨', {
        family: f,
        plot: id,
        cause,
      })
      fam.door = flood
      shelter(s, f, flood)
    } else {
      fam.shelter = -1
      gather(s, 'return', f, members(f), f, fam.door ?? cause)
    }
  }
}
export function newHouse(s, f, j, built) {
  const life = s.life,
    fam = life.families[f]
  interrupt(s, f)
  if (j.move >= 0) {
    fam.old = j.move
    fam.moves++
  }
  if (fam.roots < 0) fam.roots = j.id
  fam.door = built
  fam.shelter = -1
  const helpers = [...new Set(j.hands ?? [])].filter((i) => familyOf(i) !== f)
  if (helpers.length) {
    const helper = helpers[(j.started + f + fam.moves) % helpers.length]
    const grateful = members(f).sort((a, b) => life.people[a].patience - life.people[b].patience)[0]
    bond(life, grateful, helper)
    fam.thanks = { helper, grateful, cause: built }
  }
  gather(s, j.move < 0 ? 'settle' : 'moveIn', f, members(f), f, built)
}
function together(s, g, emit) {
  const l = s.life,
    fam = l.families[g.family],
    house = s.homes[g.host]
  const where = safe(s, house) ? place(house) : '营地'
  const { cast, type, family: f, host, guest, cause } = g
  rememberFamily(s, cast, type)
  const first = cast[0],
    last = cast.at(-1)
  const order = [...cast].sort((a, b) => l.plans[a].arrived - l.plans[b].arrived)
  const early = order[0],
    late = order.at(-1),
    waiting = l.plans[late].arrived - l.plans[early].arrived
  const prefix = familyName(f)
  let text
  if (type === 'gift') {
    text = names[guest] + '把一束野花交给了帮忙送木料的' + names[last]
    if (fam.thanks?.cause === cause) fam.thanks = null
    l.families[host].flowers = true
  } else if (type === 'visit') {
    text = names[guest] + '又去看望' + names[last] + '，两人在' + where + '聊了一会儿'
  } else if (type === 'haven') {
    text =
      host === f
        ? prefix + '在营地会合，三人都到了'
        : names[last] + '在' + where + '接到了来避雨的' + prefix + '三人'
  } else if (type === 'return') text = '水退了，' + prefix + '一起回到' + where
  else if (type === 'moveIn') text = prefix + '从' + place(fam.old) + '搬来，在' + where + '又聚齐了'
  else if (type === 'settle') text = prefix + '第一次在' + where + '的新屋前聚齐'
  else
    text =
      waiting >= 24
        ? names[early] + '在' + where + '等了' + Math.floor(waiting / 10) + '秒，终于等到' + names[late]
        : prefix + '在' + where + '小聚'
  // Only family members and actual waiting count. A visiting host is not a relative.
  if (guest < 0) {
    const kinOrder = order.filter((i) => familyOf(i) === f)
    const a = kinOrder[0],
      b = kinOrder.at(-1)
    if (l.plans[b].arrived - l.plans[a].arrived >= 30) l.waited[pair(a, b)] = { a, b, tick: s.tick }
  }
  const id = emit(type, text, {
    family: f,
    cast,
    host,
    spot: g.at,
    ...(g.welcome ? { welcome: g.welcome } : {}),
    ...(safe(s, house) ? { plot: house } : {}),
    ...(cause ? { cause } : {}),
    early,
    late,
    waiting,
  })
  if (guest < 0) {
    fam.last = s.tick
    fam.custom = id
  } else {
    const visitor = l.people[guest]
    visitor.visits++
  }
  for (const [k, i] of cast.entries()) {
    const p = s.people[i],
      b = l.people[i]
    p.face = g.at
    p.call = 0
    p.hello = s.tick
    p.kind =
      type === 'gift'
        ? i === first
          ? '送花'
          : '收下野花'
        : guest >= 0
          ? '叙旧'
          : type === 'haven'
            ? '一起避雨'
            : '和家人相聚'
    b.last = s.tick
    b.meet++
    for (let j = 0; j < k; j++) bond(l, i, cast[j])
  }
  if (guest >= 0) {
    if (l.people[guest].close === last) l.people[guest].friendly = id
    if (l.people[last].close === guest) l.people[last].friendly = id
  }
  g.end = s.tick + (guest >= 0 ? 62 : 73)
  g.done = true
}
// Someone who waited on a previous occasion is recognised at the door.
// Both sides are already walking to a real meeting. No teleport or job cancellation.
function recognise(s, g) {
  if (g.guest >= 0 || g.welcome) return
  const l = s.life
  for (const i of g.cast) {
    if (!l.plans[i].arrived) continue
    for (const j of g.cast) {
      const q = s.people[j],
        p = s.people[i]
      if (l.plans[j].arrived || q.gather !== g.id) continue
      const memory = l.waited[pair(i, j)]
      if (!memory || (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > 370 ** 2) continue
      p.kind = '向' + names[j] + '招手'
      p.call = s.tick
      p.face = [q.x, q.z]
      g.welcome = { from: i, to: j, tick: s.tick, remember: memory.tick }
      return
    }
  }
}
export function assemble(s, emit) {
  const l = s.life
  for (let j = l.pending.length - 1; j >= 0; j--) {
    const g = l.pending[j]
    if (s.tick >= g.end || interrupted(s, g)) {
      release(s, g)
      continue
    }
    if (g.done) continue
    if (g.cast.every((i) => l.plans[i].arrived)) {
      if (g.outing) finishOuting(s, g, emit, bond)
      else together(s, g, emit)
    } else recognise(s, g)
  }
}
// Free time competes with a pending thank-you, work and missing one's family.
// Poll each household every few seconds, never scan a history from the frame loop.
export function afterWork(s) {
  if (s.tick % 5) return
  const f = Math.floor(s.tick / 5) % 8,
    l = s.life,
    fam = l.families[f]
  const id = s.homes[f],
    ids = members(f)
  if ((id !== undefined && !safe(s, id)) || ids.some((i) => l.plans[i])) return
  const thanks = fam.thanks
  if (thanks && fam.custom && s.tick - fam.last >= 75) {
    const { helper, grateful, cause } = thanks,
      other = familyOf(helper)
    if (!l.plans[helper] && (s.homes[other] === undefined || safe(s, s.homes[other]))) {
      gather(s, 'gift', f, [grateful, helper], other, cause, grateful)
      return
    }
  }
  if (s.tick - fam.last > 400 && s.tick >= s.since + 145) {
    const visitor = ids.find((i) => {
      const p = l.people[i]
      return (
        p.close >= 0 &&
        p.friendly &&
        s.tick - p.last > p.patience &&
        !l.plans[p.close] &&
        (s.homes[familyOf(p.close)] === undefined || safe(s, s.homes[familyOf(p.close)]))
      )
    })
    if (visitor !== undefined) {
      const v = l.people[visitor]
      if (
        s.tick - fam.last < 1000 &&
        v.visits < Math.floor(s.tick / CYCLE) + 2 &&
        gather(s, 'visit', f, [visitor, v.close], familyOf(v.close), v.friendly, visitor)
      )
        return
    }
  }
  const apart = Math.min(...ids.map((i) => l.people[i].patience))
  const need = fam.custom ? CYCLE / 2 + apart : apart
  if (s.tick - fam.last >= need && (!s.jobs.length || s.tick - fam.last > need + 400) && s.water > 4)
    gather(s, 'meal', f, ids, f, fam.custom ?? fam.door)
}
export function flowerBits(s) {
  return s.life?.families.reduce((bits, f, i) => (f.flowers ? bits | (1 << i) : bits), 0) ?? 0
}
// The render thread needs neither private plans nor the whole social graph.
export function visibleState({ life, minds, ...state }) {
  if (!life) return state
  if (minds) state.feelings = minds.map(temperament)
  state.flowers = flowerBits({ life })
  state.portraits = life.people.map(({ work, meet, close }) => [work, meet, close])
  state.shelters = life.families.map((f) => f.shelter)
  return state
}
