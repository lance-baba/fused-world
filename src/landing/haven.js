// The optional third action always names a visible target. Only a normal
// input can finish it. Old trails don't enter this module until takeover.
import { shoreTasks, shoreNotes, sailing, finishSea } from './shoal.js'
import { HZ, heading } from './walk.js'
import { distance, tangent, offset, nearbyObstacles } from './surface.js'
import { crewNames } from './ark.js'
import { roomForCrop, sow } from './vale.js'
export const projects = {
  ...shoreTasks,
  shellChart: ['拼合旧海图', 64],
  ropeCache: ['取旧船缆', 72],
  millCache: ['取耐盐麦', 68],
  surveyLot: ['放样', 22],
  rotateLot: ['更换图纸', 9],
  cancelLot: ['收起图纸', 10],
  cistern: ['建造雨棚', 99],
  winchPost: ['建造索站', 107],
  packLot: ['拆回木料', 74],
  gearFirst: ['先造铁轮', 119],
  forgeCell: ['留铁接电', 62],
  reserve: ['调运粮线', 38],
  bindFlag: ['系上信旗', 72],
  pumpDeck: ['摇柄排水', 123],
  firstSeat: ['留首席', 65],
}
export const dispatch = {
  ...shoreNotes,
  shellChart: '海图标出了两处遗留物。林场有船缆，远处风磨坊有耐盐麦。',
  ropeCache: '旧船缆能保护撤离浮台。林场的木料也别忘了。',
  millCache: '带回耐盐麦。撤离时可以留种，省下两捆粮食。',
  surveyLot: '走到空地上，转动镜头。金桩可以建，红桩要换地方。',
  rotateLot: '雨棚自动浇田，索站加速运麦并稳住浮台。',
  cancelLot: '图纸已收好。',
  cistern: '雨棚会收集露水，自动浇下一茬麦。',
  winchPost: '索站牵引运粮车，发射台也多了一道缆绳。',
  packLot: '收回两份木料，可以重新选址。',
  gearFirst: '铁轮已锻好，能直接去田边装轮。旧斧仍能砍树。',
  forgeCell: '铁已入架，可直接绕转子。工具随时能回来补。',
  reserve: '吊篮按新留粮量运送，已发出的麦继续在路上。',
  bindFlag: '织娘留下了传声旗。到避难台敲钟就能同时通知三个人。',
  pumpDeck: '浮台排净，又能多撑二十秒。',
  firstSeat: '已留好首席。等人走到舷梯后再点火。',
}
const range = (p, o) => distance(p.n, o.n) * p.radius
const near = (p, o) => o && range(p, o) < (o.r || 1) + 1.37
const ask = (type, target, hint = '', reason = '') => ({ type, target, label: hint, hint, reason })
export function extraJob(p) {
  const s = p.night,
    h = s?.haven
  const ferry = sailing(p)
  if (ferry) return ferry
  if (!h || !s.vale || !s.done || s.work || s.launch?.result || (!p.grounded && !p.swim)) return
  const v = s.vale,
    q = s.tide,
    m = s.smith
  const a = s.launch
  if (s.sea?.passage) return

  if (a?.active) {
    if (!a.moor) return
    if (near(p, a.pad) && a.age >= a.close && (a.moor.blocked || a.moor.limit - a.moor.wear <= 20 * HZ))
      return ask('pumpDeck', a.pad, '稳台二十秒')
    const c = a.people.find((c) => !c.called && near(p, c))
    if (c && a.priority == null && !a.people.some((c) => c.boarded))
      return ask('firstSeat', c, '先接' + crewNames[c.index])
    return
  }
  if (p.swim && !h.plan) return
  if (h.plan) return ask('cancelLot', v.barn, '不扣材料')
  if (!h.chart && q.rings && q.shell && near(p, q.ridge)) return ask('shellChart', q.ridge, '盐线与贝壳')
  if (h.chart && !h.rope && near(p, v.lodge)) return ask('ropeCache', v.lodge, '浮台加固')
  if (h.chart && !h.heirloom && near(p, v.mill)) return ask('millCache', v.mill, '撤离时保种')

  if (h.outpost && near(p, h.outpost)) return ask('packLot', h.outpost, '返还两木')
  if (v.field && !h.outpost && near(p, v.barn) && !s.grid?.run)
    return ask('surveyLot', v.barn, '雨棚或索站', s.wood < 2 ? '需两木 · 林场或伐树' : '')
  if (m?.hot && near(p, m.forge)) {
    if (!m.cog && m.edge !== m.pick) return ask('gearFirst', m.forge, '暂缓补工具')
    if (m.cog && (!m.edge || !m.pick)) return ask('forgeCell', m.forge, '用旧工具')
  }
  if (s.grid?.lift && near(p, v.field) && !s.grid.run)
    return ask('reserve', v.field, '仓留 ' + nextReserve(h) + ' 捆')
  if (s.launch?.hull && !h.flag && s.district.homes[1]?.helped && near(p, s.launch.pad))
    return ask('bindFlag', s.launch.pad, '织娘回礼 · 全村听钟')
}
export function finishProject(p, job, emit) {
  const s = p.night,
    h = s.haven,
    v = s.vale,
    m = s.smith
  const { type, target } = job
  if (shoreTasks[type]) return finishSea(p, job, emit)
  switch (type) {
    case 'shellChart':
      h.chart = true
      break
    case 'ropeCache':
      h.rope = true
      break
    case 'millCache':
      h.heirloom = true
      break
    case 'surveyLot':
      h.plan = 'cistern'
      break
    case 'rotateLot':
      h.plan = h.plan === 'cistern' ? 'winchPost' : 'cistern'
      break
    case 'cancelLot':
      h.plan = h.ghost = null
      break
    case 'cistern':
    case 'winchPost':
      s.wood -= 2
      h.outpost = { ...target, key: type }
      s.nodes.push(h.outpost)
      h.plan = h.ghost = null
      h.dew = 0
      p.zone = -1
      break
    case 'packLot':
      s.wood += 2
      s.nodes = s.nodes.filter((o) => o !== h.outpost)
      h.outpost = null
      h.dew = 0
      p.zone = -1
      break
    case 'gearFirst':
      m.hot = false
      m.cog = true
      h.rush = true
      break
    case 'forgeCell':
      m.hot = false
      m.stock++
      break
    case 'reserve':
      h.reserve = nextReserve(h)
      break
    case 'bindFlag':
      h.flag = true
      break
    case 'pumpDeck': {
      const u = s.launch.moor
      u.limit = u.wear + Math.max(0, u.limit - u.wear) + 20 * HZ
      u.blocked = false
      u.pumps++
      break
    }
    case 'firstSeat': {
      const a = s.launch
      if (!a.people.some((c) => c.boarded)) {
        a.priority = target.index
        target.called = true
        target.order = ++a.calls
      } else {
        emit(p, 'cancel', { action: type })
        return
      }
      break
    }
  }
  emit(p, type, { location: target.key })
}
export function updateHaven(p, site, map, input, emit) {
  const s = p.night,
    h = s.haven,
    v = s.vale,
    f = s.storm
  if (!h || !s.done || s.launch?.result || s.launch?.active) return
  if (h.plan && !s.work) survey(p, site, map, input.yaw)
  if (h.outpost?.key === 'cistern' && v.field) {
    const rate = h.outpost.rate
    if (h.dew < 30 * HZ) h.dew += rate
    if (
      h.dew >= 30 * HZ &&
      v.planted === null &&
      !s.wind?.rotor &&
      !f?.salted &&
      (!f || f.done) &&
      roomForCrop(v) &&
      s.work?.target.key !== 'field'
    ) {
      sow(v, s.tide.age)
      h.dew = 0
      emit(p, 'dewSow', { location: 'field' })
    }
  }
}
export function havenDiary(s) {
  const h = s.haven
  if (!h || !s.vale || !s.done) return ''
  return [
    s.sea
      ? '乘鳐石门在坠落舱前方，靠近青金色鳐翼登船。沿途的海城会记住你的帮助。港口的第二动作可以提前返航。'
      : '',
    !h.chart
      ? '看过木桩白痕和山坡的贝壳后，到坡上拼海图。'
      : (h.rope ? '已取船缆' : '林场有旧船缆') + '，' + (h.heirloom ? '已取耐盐麦' : '风磨坊有耐盐麦') + '。',
    s.vale.field && !h.outpost ? '带两木到仓边放样。靠田雨棚集水更快，靠仓索站运得更快。' : '',
    h.outpost
      ? (h.outpost.key === 'cistern'
          ? '雨棚 · 露水 ' + Math.min(100, Math.floor((h.dew / (30 * HZ)) * 100)) + '%'
          : '索站 · 运粮加速') + '，近处可拆回木料。'
      : '',
    s.smith && !s.smith.cog ? '首件工具做好后可先锻铁轮，提前装轮和发电。' : '',
    s.grid?.lift ? '田边调运粮线，当前保留 ' + (h.reserve ?? 2) + ' 捆，吊篮每次带走两捆。' : '',
    s.launch
      ? '帮过织娘，船造好就能挂信旗。木匠会加固浮台。采花人登船时会收好剩下的种穗，仓麦得亲自封装。'
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}
export function lotJob(p, alt) {
  const s = p.night,
    h = s.haven,
    target = h.ghost || s.vale.barn
  if (alt) return ask('rotateLot', target, h.plan === 'cistern' ? '索站' : '雨棚')
  const reason = !p.grounded || !h.ghost ? '站稳再动工' : s.wood < 2 ? '还差木料' : target.reason
  return ask(h.plan, target, (target.rate > 1 ? '近距加速' : '普通效率') + ' · 两木', reason)
}
function survey(p, site, map, yaw) {
  const s = p.night,
    h = s.haven,
    v = s.vale,
    r = p.radius,
    n = offset(p.n, heading(p.n, p.f, yaw), 0, 3.35, r)
  if (h.ghost?.key === h.plan && distance(h.ghost.n, n) * r < 0.001) return
  const f = tangent(n, p.n),
    ground = site.sample(n).ground
  const d = (o) => distance(n, o.n) * r
  const lane = distance(v.door, n) * r + distance(v.edge, n) * r - distance(v.edge, v.door) * r
  const rate = d(h.plan === 'cistern' ? v.field : v.barn) < 6 ? 2 : 1
  const o = (h.ghost = { n, f, key: h.plan, r: 1.08, rate, reason: '' })
  const obstacles = [
    ...s.nodes,
    ...(s.district?.homes.flatMap((c) => [c.old, c.lot, ...c.trail.map((n) => ({ n, r: 0.12 }))]) || []),
    ...nearbyObstacles(site, map, n),
  ]
  if (s.storm) obstacles.push(s.storm.haven, ...s.storm.path.map((n) => ({ n, r: 0.1 })))
  if (d(v.barn) > 17) o.reason = '离粮仓太远'
  else if (
    ground < r + 0.55 ||
    [0, 1, 2, 3].some(
      (j) =>
        Math.abs(ground - site.sample(offset(n, f, Math.cos(j * 1.57), Math.sin(j * 1.57), r)).ground) > 0.45,
    )
  )
    o.reason = '找块平地'
  else if (lane < 0.86 || obstacles.some((a) => !s.cut[a.id] && d(a) < (a.r || 1.4) + 1.65))
    o.reason = '让开小路和建筑'
}
const nextReserve = (h) => ((h.reserve ?? 2) + 2) % 6
