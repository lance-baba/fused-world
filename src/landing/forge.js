// Survey cells are immutable. Keep exploration and withdrawals in the trail,
// never in the orbit map shared by other plays or by the lab.
import { normals } from '../land/art.js'
import { distance, nearbyObstacles, offset, tangent } from './surface.js'
import { HZ } from './walk.js'

export const smithStrikes = ['prospect', 'chip', 'dig', 'stackKiln', 'edgeAxe', 'makePick', 'cog', 'mountCog']
export const smithTasks = {
  prospect: ['敲开锈壳', 65],
  chip: ['敲下浮矿', 138],
  dig: ['挥镐采矿', 76],
  stackKiln: ['垒起石炉', 118],
  fireOre: ['装矿点火', 84],
  stoke: ['拉动风箱', 64],
  makePick: ['锻打铁镐', 122],
  edgeAxe: ['重锻斧刃', 112],
  cog: ['打造铁轮', 119],
  mountCog: ['换上铁轮', 90],
  bankIron: ['收存铁锭', 48],
}
export const smithNotes = {
  ironTrail: '山坡有铁锈色的岩石。带点干粮，去敲开看看。',
  prospect: '锈壳下露出了矿线。',
  chip: '收下了一块铁矿。',
  dig: '铁镐能挖开坚硬的矿心。',
  stackKiln: '双孔石炉砌好了。两块铁矿加一份木料，炼一块铁。',
  fireOre: '炉火会自己烧。趁火橙亮时拉风箱，前后两次能留下余炭。',
  stoke: '风进炉膛了。',
  bloom: '铁已经烧红，去砧边趁热打铁吧。',
  makePick: '铁镐做好了。硬矿心也能挖了。',
  edgeAxe: '新斧刃装好了。试着去砍一棵树吧。',
  cog: '铁轮做好了。带去田边换下旧轮。',
  mountCog: '风帆井换上铁轮。提水和磨麦都更快了。',
  bankIron: '铁锭入架了。留给下一项工程。',
}
export const burn = 20 * HZ
export const packLimit = 4
const metres = (p, n) => distance(p.n, n) * p.radius
export const leftInRock = (m, map, i) => map.ore[i] - (m.taken[i] || 0)
export const hardSeam = (m, map, i) => !m.pick && (m.taken[i] || 0) >= 2 && leftInRock(m, map, i) > 0

// Scan only at discovery and after a change of supply or tool. A rusty
// boulder is visible before the player knows if it holds one piece or four.
function nextRock(p, site, map, m, skip) {
  let best = Infinity,
    goal = null
  for (let i = 0; i < map.ore.length; i++) {
    if (
      !map.ore[i] ||
      skip?.has(i) ||
      site.clear.has(i) ||
      map.spill[i] <= 0 ||
      !leftInRock(m, map, i) ||
      hardSeam(m, map, i)
    )
      continue
    const n = normals[i],
      score = metres(p, n)
    if (score < best) {
      goal = { key: 'vein', id: i, n }
      best = score
    }
  }
  m.goal = goal
}
// The ring of fieldstones belongs to the first open cut. Keep a level
// approach to the anvil, even when the ore is on a steep or wooded slope.
export function hearthSite(site, map, s, start) {
  const r = site.radius,
    dir = tangent(start, site.n)
  const homes = s.district?.homes || []
  const clear = (n, rad) => {
    const free = (o) => s.cut[o.id] || distance(o.n, n) * r > rad + o.r
    return (
      s.nodes.every(free) &&
      nearbyObstacles(site, map, n).every(free) &&
      homes.every((a) => distance(a.lot.n, n) * r > rad + 2.35) &&
      (!s.storm || s.storm.path.every((pt) => distance(pt, n) * r > rad + 1))
    )
  }
  for (let i = 0; i < 192; i++) {
    const d = 5.1 + 1.45 * Math.floor(i / 16),
      ang = (i * Math.PI) / 8
    const n = offset(start, dir, d * Math.sin(ang), d * Math.cos(ang), r)
    const h = site.sample(n).ground
    if (h < r + 1 || !clear(n, 1.86)) continue
    const f = tangent(n, start)
    if (!clear(offset(n, f, 0, 2.15, r), 0.68)) continue
    if (
      [
        [1.4, 0],
        [-1.4, 0],
        [0, -1],
        [0, 2.15],
      ].some(([x, z]) => Math.abs(site.sample(offset(n, f, x, z, r)).ground - h) > 0.66)
    )
      continue
    return { key: 'forge', n, f, r: 1.39 }
  }
}
export function discover(p, site, map) {
  const s = p.night
  const m = {
    revision: 0,
    taken: {},
    seen: {},
    ore: 0,
    stock: 0,
    remaining: 0,
    loads: 0,
    fuel: 0,
    strokes: 0,
    saved: false,
    hot: false,
    built: false,
    pick: false,
    edge: false,
    cog: false,
    installed: false,
  }
  // A cliff with no usable footing must not lock a playthrough.
  const skip = new Set()
  let forge
  do {
    nextRock(p, site, map, m, skip)
    if (!m.goal) return
    forge = hearthSite(site, map, s, m.goal.n)
    skip.add(m.goal.id)
  } while (!forge)
  m.forge = forge
  s.nodes.push(forge)
  s.smith = m
  p.zone = -1
  return m
}
// Each of the two orange phases can receive one stroke. Missing both
// only costs time. A charge paid with saved charcoal cannot make more.
export function airWindow(m) {
  if (m.remaining > 10 * HZ) return m.remaining > 14 * HZ && !(m.strokes & 1) ? 1 : 0
  return m.remaining > 4 * HZ && !(m.strokes & 2) ? 2 : 0
}
export function smithJob(p, map, alternate = false) {
  const s = p.night,
    m = s.smith
  if (!m || s.work || !p.grounded || p.swim) return
  const request = (type, target, hint = '', reason = '') => ({ type, target, hint, label: hint, reason })
  const forge = m.forge
  if (metres(p, forge.n) < forge.r + 1.24) {
    if (alternate) {
      if (m.hot && !m.pick && !m.edge) return request('edgeAxe', forge, '砍树更快')
      return
    }
    if (!m.built) return request('stackKiln', forge, '用脚边的炉石')
    if (m.hot) {
      if (!m.pick) return request('makePick', forge, '开硬矿 · 一次至多两块')
      if (!m.edge) return request('edgeAxe', forge, '砍树更快')
      if (!m.cog) return request('cog', forge, '加快风帆井')
      return request('bankIron', forge, '存入炉旁铁架')
    }
    if (m.remaining)
      return request(
        'stoke',
        forge,
        m.strokes === 0 ? '橙火时鼓风' : '再看火色',
        airWindow(m) ? '' : m.remaining > 10 * HZ ? '等第二次橙火' : '等铁出炉',
      )
    return request(
      'fireOre',
      forge,
      m.saved ? '铁矿 × 2 · 用余炭' : '铁矿 × 2 · 木料 × 1',
      m.ore < 2 ? '还差 ' + (2 - m.ore) + ' 块铁矿' : !m.saved && !s.wood ? '去砍树取一份木料' : '',
    )
  }
  if (alternate) return
  if (m.cog && !m.installed && metres(p, s.vale.field.n) < s.vale.field.r + 1.23)
    return request('mountCog', s.vale.field, '保留正在做的活')
  let best = 2.26,
    job
  for (const c of p.colliders || []) {
    if (!c.rock || !map.ore[c.id] || !leftInRock(m, map, c.id)) continue
    const d = metres(p, c.n)
    if (d > best) continue
    const target = { n: c.n, key: 'vein', id: c.id }
    const left = leftInRock(m, map, c.id)
    job = !m.seen[c.id]
      ? request('prospect', target, '顺着铁锈色石纹敲')
      : request(
          m.pick ? 'dig' : 'chip',
          target,
          '还剩 ' + left + ' 块 · 背筐 ' + m.ore + '/' + packLimit,
          m.ore >= packLimit ? '背筐满了，送去石炉' : hardSeam(m, map, c.id) ? '矿心很硬，换铁镐来' : '',
        )
    best = d
  }
  return job
}
export function finishSmith(p, site, map, job, emit) {
  const s = p.night,
    m = s.smith,
    { type, target } = job
  const id = target.id,
    detail = { location: target.key }
  switch (type) {
    case 'prospect':
      m.seen[id] = true
      break
    case 'chip':
    case 'dig': {
      const n = Math.min(m.pick ? 2 : 1, leftInRock(m, map, id), packLimit - m.ore)
      m.taken[id] = (m.taken[id] || 0) + n
      m.ore += n
      detail.amount = n
      break
    }
    case 'stackKiln':
      m.built = true
      break
    case 'fireOre':
      m.ore -= 2
      m.loads++
      m.reused = m.saved
      if (!m.saved) {
        s.wood--
        m.fuel++
      }
      m.saved = false
      m.strokes = 0
      m.remaining = burn
      break
    case 'stoke':
      m.strokes |= airWindow(m)
      m.remaining -= 4 * HZ
      break
    case 'makePick':
      m.pick = true
      m.hot = false
      break
    case 'edgeAxe':
      m.edge = true
      m.hot = false
      break
    case 'cog':
      m.cog = true
      m.hot = false
      break
    case 'mountCog':
      m.installed = true
      break
    case 'bankIron':
      m.stock++
      m.hot = false
      break
  }
  if (id != null) {
    m.revision++
    detail.cell = id
    detail.left = leftInRock(m, map, id)
    detail.hard = hardSeam(m, map, id)
    if (detail.left && !detail.hard) m.goal = { key: 'vein', id, n: target.n }
    else nextRock(p, site, map, m)
  }
  if (type === 'makePick') nextRock(p, site, map, m)
  emit(p, type, detail)
}
export function advanceSmith(p, site, map, emit) {
  const s = p.night
  if (!s.wind?.ground) return
  if (!s.smith) {
    if (s.triedSmith) return
    s.triedSmith = true
    if (discover(p, site, map)) emit(p, 'ironTrail')
    return
  }
  const m = s.smith
  // During the short bellows stroke, keep the phase on which it began.
  if (!m.remaining || s.work?.type === 'stoke') return
  if (--m.remaining === 0) {
    m.hot = true
    m.saved = !m.reused && m.strokes === 3
    emit(p, 'bloom', { location: 'forge', saved: m.saved })
  }
}
export function smithStop(s) {
  const m = s.smith
  if (!m) return
  if (m.cog && !m.installed) return 'field'
  if (m.remaining || m.hot || m.ore >= 2) return 'forge'
  if (!m.installed && m.goal) return 'vein'
}
export function smithLine(s, dest) {
  const m = s.smith
  if (!m) return
  if (m.remaining)
    return (
      (airWindow(m) ? '橙火 · 可鼓风' : '炉火') +
      ' ' +
      Math.ceil(m.remaining / HZ) +
      ' 秒 · 鼓风 ' +
      ((m.strokes & 1) + (m.strokes >> 1)) +
      '/2'
    )
  if (m.hot) return m.saved ? '铁已烧红 · 留下了余炭' : '铁已烧红 · 等你锻打'
  if (dest !== 'vein' && dest !== 'forge') return
  return (
    '铁矿 ' +
    m.ore +
    '/4 · ' +
    (m.saved ? '余炭 ✓' : '木 ' + s.wood) +
    (m.pick ? ' · 镐 ✓' : '') +
    (m.edge ? ' · 铁斧 ✓' : '')
  )
}
export function smithMemo(s) {
  const m = s.smith
  if (!m) return ''
  return (
    '锈色岩里有铁矿。先敲开锈壳，浮矿可用旧手斧敲下。两块矿配一份木料炼一炉。两次橙火各鼓风一次，烧木料的炉子能留下下一炉的炭。' +
    (!m.pick && !m.edge
      ? '第一块铁可锻镐，也能用第二个按钮换斧刃。'
      : !m.pick
        ? '下一炉可锻镐开硬矿。'
        : !m.edge
          ? '下一炉可换上铁斧刃。'
          : !m.installed
            ? m.cog
              ? '铁轮在背上，送到麦田就能装上。'
              : '把第三块铁打成铁轮，送到麦田。'
            : '铁轮已装好。可继续炼铁存入铁架。') +
    '背筐 ' +
    m.ore +
    '/4，已点火 ' +
    m.loads +
    ' 次，存铁 ' +
    m.stock +
    ' 块。'
  )
}
