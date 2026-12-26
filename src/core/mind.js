// A decision is made at the end of a trip, never halfway through a delivery.
// All motives are integers. Sampling a face, a replay or the book changes nothing.
import { names, raining, risk, wet } from './places.js'

const cap = (n) => Math.min(100, Math.max(0, n))
const family = (i) => Math.floor(i / 3)
const roles = ['踏实', '好奇', '合群', '体贴', '沉静']
const reasons = {
  tired: '想停下来喘口气',
  rain: '心里不安，想静一静',
  alone: '想找个伴',
  curious: '想去没去过的地方',
  revisit: '想再看看喜欢的地方',
  invite: '想把上次看见的风景分享给别人',
  care: '看见对方有些疲惫',
  worry: '察觉对方有些不安',
  kindness: '还记得上次对方留下来陪自己',
  duty: '手头的活还没做完',
  stock: '仓库正缺物资',
  idle: '手头的事暂时忙完了',
}
export const reasonText = (code) => reasons[code] || ''
// Coordinates and facing directions in centimetres. Shared public spaces
// are reserved while in use. The riverbank closes before it floods.
export const corners = [
  ['水车边', -410, 248, -1120, 300],
  ['麦田旁', 537, 460, 523, 310],
  ['林间', 1340, 125, 1590, 45],
  ['花树下', -93, 712, -100, 560],
  ['桥头', -421, -148, -920, 0],
  ['树荫下', 652, -441, 500, -440],
  ['山坡上', 846, 824, 1110, 520],
  ['田埂上', -153, -724, -250, -846],
]
const closed = (s, k) => (k === 0 || k === 4) && (s.level >= 3 || raining(s))
function traits(seed, i) {
  // Separate stable preferences from each world's initial circumstances.
  let n = Math.imul(i + 17, 15881)
  const draw = (limit) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return (n >>> 8) % limit
  }
  const values = roles.map(() => 18 + draw(54))
  const type = (7 * i + Math.floor(i / 3)) % roles.length
  values[type] = 82 + draw(19)
  n ^= Math.imul(seed, 747796405)
  const [duty, curiosity, social, care, quiet] = values
  return {
    type: roles[type],
    duty,
    curiosity,
    social,
    care,
    quiet,
    pace: draw(50),
    favorite: draw(corners.length),
    tired: draw(21),
    lonely: 15 + draw(34),
    wonder: 20 + draw(42),
    worry: 0,
    joy: 10 + draw(14),
    seen: 0,
    place: -1,
    discovery: null,
    grateful: null,
    last: null,
    turn: 0,
    ready: 0,
    reason: 'idle',
  }
}
export function beginMinds(s) {
  s.minds = names.map((_, i) => {
    const m = traits(s.seed, i)
    m.ready = s.tick + 55 + m.pace
    if (unsafe(s, i)) m.worry = 64
    return m
  })
}
function unsafe(s, i) {
  const h = s.homes[family(i)]
  return h !== undefined && wet(s) && risk(h)
}
export function mood(m) {
  if (m.worry > 45) return '担心'
  if (m.tired >= 57) return '疲惫'
  if (m.worry >= 27) return '不安'
  if (m.lonely >= 78 && m.joy < 30) return '寂寞'
  if (m.joy >= 40) return '开心'
  if (m.wonder >= 69) return '期待'
  if (m.joy >= 25) return '满足'
  return '平静'
}
export function temperament(m) {
  return {
    type: m.type,
    mood: mood(m),
    tired: m.tired,
    lonely: m.lonely,
    wonder: m.wonder,
    worry: m.worry,
    reason: m.reason,
    memory: m.last,
    place: m.place,
    grateful: m.grateful?.from ?? -1,
  }
}
export function tickNeeds(s) {
  // Stagger the 24 clocks. Each resident is sampled once per game second.
  const rain = raining(s)
  for (let i = s.tick % 10; i < s.people.length; i += 10) {
    const m = s.minds[i],
      p = s.people[i],
      second = Math.floor(s.tick / 10) + m.pace
    const working = p.tree >= 0 || p.job || p.load || p.kind === '取水'
    if (!p.gather) {
      m.tired = cap(m.tired + (working ? 2 : second % 3 === 0 ? 1 : 0))
      m.lonely = cap(m.lonely + (second % 3 === 0 || m.social >= 65 ? 1 : 0))
      m.wonder = cap(m.wonder + (second % (m.curiosity >= 65 ? 2 : 3) === 0 ? 1 : 0))
    }
    m.joy = cap(m.joy - (second % 2 === 0 ? 2 : 1))
    if (unsafe(s, i)) m.worry = cap(m.worry + 1)
    else if (rain && !p.gather) m.worry = cap(m.worry + (m.quiet >= 60 || second % 2 === 0 ? 1 : 0))
    else m.worry = cap(m.worry - (m.quiet < 40 ? 2 : 1))
  }
}
export function rememberFamily(s, cast, type) {
  if (!s.minds) return
  for (const i of cast) {
    const m = s.minds[i]
    if (type === 'flood') {
      m.worry = cap(m.worry + 45 + Math.floor(m.quiet / 3))
      m.joy = 0
      continue
    }
    m.lonely = cap(m.lonely - 58)
    m.worry = cap(m.worry - (type === 'haven' ? 38 : 25))
    m.joy = cap(m.joy + (type === 'gift' ? 44 : 26))
    m.tired = cap(m.tired - 12)
    m.ready = Math.max(m.ready, s.tick + 110)
    m.reason = ''
  }
}
export function satisfaction(s, i) {
  if (!s.minds) return
  const m = s.minds[i]
  m.joy = cap(m.joy + 4 + Math.floor(m.duty / 5))
  m.tired = cap(m.tired + 8)
  m.reason = ''
}
const occupied = (s, k) => closed(s, k) || s.life.pending.some((g) => g.outing?.site === k)
function selectSite(s, m, rest) {
  let best = -1,
    high = -Infinity
  for (let k = 0; k < corners.length; k++) {
    if (occupied(s, k)) continue
    const score =
      (k === m.favorite ? 12 : 0) +
      (m.seen & (1 << k) ? 0 : 25) +
      (rest && [3, 5, 7].includes(k) ? 48 : 0) +
      ((k * 17 + m.pace + m.turn * 5) % 11) -
      (m.place === k ? 16 : 0)
    if (score > high) {
      high = score
      best = k
    }
  }
  return best
}
const urgent = (s, i) =>
  i % 3 === 2 ? s.jobs[0]?.issued < s.jobs[0]?.logs.length : i % 3 === 1 ? s.water <= 6 : s.wood.length <= 3
function canJoin(s, j) {
  const q = s.people[j]
  return (
    !s.life.plans[j] &&
    !q.gather &&
    !q.load &&
    !q.job &&
    q.tree < 0 &&
    (!q.goal || q.kind === '回家' || q.kind === '散步') &&
    s.minds[j].ready <= s.tick &&
    !urgent(s, j) &&
    !unsafe(s, j)
  )
}
export function choose(s, i) {
  const m = s.minds[i]
  if (m.ready > s.tick || unsafe(s, i) || s.life.plans[i]) return null
  const f = family(i),
    fam = s.life.families[f]
  // Keep promises and time for family, including people coming home late.
  if (fam.thanks && fam.custom && s.tick - fam.last >= 60) return null
  const need = urgent(s, i),
    job = i % 3 === 2 ? need : i % 3 === 1 ? s.water < 22 : s.wood.length < 16
  const base = need ? 165 : job ? 69 + Math.floor(m.duty / 3) : 68
  let best = { score: base, kind: job ? 'work' : 'walk', reason: need ? 'stock' : job ? 'duty' : 'idle' }
  function offer(score, kind, reason, partner = -1, cause = null) {
    if (score > best.score) best = { score, kind, reason, partner, cause }
  }
  if (need) return best
  // Give the household a chance to assemble, even in a very sociable village.
  if (s.tick - fam.last > 1950) return null
  const calm = m.worry > 45
  if (m.tired >= 45 || calm)
    offer(m.tired + Math.floor(m.quiet / 3) + (calm ? 23 : 0), 'rest', calm ? 'rain' : 'tired')
  if (!raining(s) && m.wonder > 38)
    offer(
      m.wonder + Math.floor(m.curiosity / 3) - Math.floor(m.tired / 4) + (m.joy > 38 ? 12 : 0),
      'discover',
      'curious',
    )
  // One short-range scan per free decision, never a scan of world history.
  const p = s.people[i]
  for (let j = 0; j < s.people.length; j++) {
    if (i === j) continue
    const q = s.people[j],
      d = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
    if (d > 480 ** 2 || !canJoin(s, j)) continue
    const n = s.minds[j],
      friend = s.life.people[i].close === j,
      kin = family(j) === f
    const trust = friend ? 12 : kin ? 7 : 0
    const thanks = m.grateful?.from === j
    const strain = Math.max(n.worry, n.tired)
    if (strain >= (thanks ? 42 : 57) && m.tired < 79 && (m.care >= 42 || thanks || kin || friend)) {
      offer(
        strain + Math.floor(m.care / 2) + trust + (thanks ? 31 : 0),
        'listen',
        thanks ? 'kindness' : n.worry > n.tired ? 'worry' : 'care',
        j,
        thanks ? m.grateful.id : null,
      )
    }
    // A tired friend can accept company but decline a long walk.
    if (n.tired >= 76 || n.worry >= 54 || m.tired >= 82) continue
    if (thanks && n.lonely >= 39 && n.social + n.lonely >= 87) {
      offer(n.lonely + Math.floor(m.care / 3) + 41, 'talk', 'kindness', j, m.grateful.id)
    }
    if (n.lonely + Math.floor(n.social / 3) + trust < 45) continue
    if (
      m.discovery &&
      !occupied(s, m.place) &&
      !raining(s) &&
      !(n.seen & (1 << m.place)) &&
      (friend || kin || m.social >= 48)
    ) {
      offer(
        Math.floor((m.lonely + m.wonder) / 2) +
          Math.floor(m.social / 3) +
          trust +
          23 +
          (m.joy >= 30 ? 18 : 0),
        'share',
        'invite',
        j,
        m.discovery,
      )
    }
    if (m.lonely > 40)
      offer(
        m.lonely + Math.floor(m.social / 3) + trust + (calm ? 15 : 0) - Math.floor(m.quiet / 5),
        'talk',
        'alone',
        j,
      )
  }
  if (best.partner !== undefined) {
    best.site =
      best.kind === 'share' ? m.place : selectSite(s, m, best.kind === 'rest' || best.kind === 'listen')
    if (best.site < 0) return null
    if (best.kind === 'discover' && m.seen & (1 << best.site)) best.reason = 'revisit'
  }
  return best
}
export function commitChoice(s, i, choice, start) {
  const m = s.minds[i]
  m.reason = choice.reason
  if (choice.site === undefined) return false
  const cast = choice.partner < 0 ? [i] : [i, choice.partner]
  if (!start(s, cast, choice)) return false
  for (const id of cast) {
    const t = s.minds[id]
    t.ready = s.tick + 195
    t.reason = id === i ? choice.reason : ''
  }
  return true
}
export function finishOuting(s, g, emit, bond) {
  const { cast, at, type } = g,
    [i, j] = cast,
    { reason, site, cause } = g.outing
  const m = s.minds[i],
    n = s.minds[j],
    where = corners[site][0]
  const a = names[i],
    b = names[j]
  const before = cast.map((k) => mood(s.minds[k]))
  const first = !(m.seen & (1 << site))
  let text
  if (type === 'rest') text = a + '在' + where + '坐下来歇了一会儿'
  if (type === 'discover')
    text =
      a +
      (first ? '第一次走到' : '又来到') +
      where +
      '，' +
      [
        '望着转动的水车',
        '看麦穗随风摇摆',
        '听风穿过树梢',
        '抬头看花',
        '停下来看河水',
        '抬头看树影',
        '眺望河湾',
        '看风吹过麦田',
      ][site]
  if (type === 'talk')
    text =
      reason === 'kindness'
        ? a + '还记得' + b + '陪过自己，特意找来聊了会儿天'
        : a + '和' + b + '在' + where + '聊起了天'
  if (type === 'share') text = a + '把' + b + '带到上次发现的' + where
  if (type === 'listen')
    text =
      reason === 'kindness'
        ? '上次是' + b + '陪着' + a + '，这回换' + a + '陪' + b + '歇脚'
        : a + '看出' + b + (reason === 'care' ? '累了' : '有些不安') + '，在' + where + '陪着歇了歇'
  if (j !== undefined) {
    bond(s.life, i, j)
    if (type === 'listen') bond(s.life, i, j)
  }
  for (const k of cast) {
    const u = s.minds[k],
      p = s.people[k]
    u.turn++
    u.seen |= 1 << site
    u.ready = s.tick + 260 + u.pace * 3
    u.tired = cap(u.tired - (type === 'rest' || type === 'listen' ? 65 : 25))
    u.lonely = cap(u.lonely - (cast.length === 2 ? 72 : 0))
    u.wonder = cap(u.wonder - (type === 'discover' || type === 'share' ? 70 : 12))
    u.worry = cap(u.worry - (type === 'listen' ? 63 : 25))
    u.joy = cap(u.joy + (type === 'listen' || type === 'share' ? 52 : 26))
    u.last = { type, site, peer: k === i ? (j ?? -1) : i, tick: s.tick }
    u.reason = ''
    if (cast.length === 2) {
      s.life.people[k].meet++
      s.life.people[k].last = s.tick
    }
    p.kind =
      type === 'rest'
        ? '坐下歇脚'
        : type === 'discover'
          ? '看风景'
          : type === 'listen'
            ? k === i
              ? '陪着' + b
              : '有人陪伴'
            : type === 'share'
              ? '一起看风景'
              : '聊天'
    p.pose = type
    p.lead = k === i
    p.hello = s.tick
    p.face = type === 'discover' || type === 'share' || type === 'rest' ? corners[site].slice(3) : at
  }
  const id = emit(type, text, {
    cast,
    spot: at,
    site,
    reason,
    before,
    after: cast.map((k) => mood(s.minds[k])),
    ...(cause ? { cause } : {}),
  })
  if (type === 'discover') {
    m.place = site
    m.discovery = id
  }
  if (type === 'share') m.discovery = null

  if (reason === 'kindness') m.grateful = null
  if (type === 'listen' && reason !== 'kindness') n.grateful = { from: i, id }
  g.end = s.tick + (type === 'rest' ? 95 : 76)
  g.done = true
}
export function interrupted(s, g) {
  return g.outing && !g.done && closed(s, g.outing.site)
}
