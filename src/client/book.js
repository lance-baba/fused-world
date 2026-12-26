import { corners, reasonText } from '../core/mind.js'
import { ribbon } from '../view/ribbons.js'
import { names, place, plots, CYCLE, RATE, risk, wet } from '../core/places.js'
import { familyOf, members, familyName, kin, craft } from '../core/life.js'
const title = {
  rest: '歇脚',
  discover: '发现',
  listen: '陪伴',
  talk: '闲聊',
  share: '同游',
  well: '提水',
  store: '入库',
  deliver: '送木',
  built: '新居',
  flood: '涨水',
  settle: '安家',
  haven: '避雨',
  moveIn: '迁居',
  return: '回家',
  gift: '花礼',
  meal: '相聚',
  visit: '探望',
}
export function homeLabel(state, f) {
  const home = state.homes[f]
  if (home === undefined) return '暂住营地'
  if (risk(home) && wet(state)) {
    const other = state.shelters[f]
    return place(home) + '进水 · ' + (other >= 0 ? '去' + familyName(other) + '避雨' : '回营地避雨')
  }
  return '住在' + place(home)
}
// Never show tomorrow's story, even while scrubbing a fully loaded file.
export function entries(events, state, id) {
  const f = familyOf(id)
  return events
    .filter(
      (e) =>
        e.tick <= state.tick &&
        e.tick > (state.since || 0) &&
        Object.prototype.hasOwnProperty.call(title, e.type) &&
        (e.person === id || e.cast?.includes(id) || e.family === f || e.host === f),
    )
    .reverse()
}
export function memoryCamera(e, shown, t) {
  const f = Math.max(0, Math.min(1, (t - e.tick + 43) / 100))
  const p = shown.people[e.person]
  const [x, z] = e.spot ? e.spot.map((v) => v / 100) : p ? [p.x / 100, p.z / 100] : plots[e.plot]
  if (e.site !== undefined) {
    const angle = [0.75, 0.17, -0.55, 0.18, -0.22, -0.14, 0.3, 3.04][e.site]
    return { x, z, zoom: 0.949 + 0.048 * f, yaw: angle - 0.12 + 0.23 * f, tilt: 1.02 + 0.125 * f }
  }
  return {
    x,
    z,
    zoom: (e.type === 'gift' ? 0.923 : p || e.spot ? 0.838 : 0.717) + f * 0.045,
    tilt: 0.78 + 0.13 * f,
    yaw: -0.17 + 0.36 * f,
  }
}
export function when(tick) {
  return '第 ' + (1 + Math.floor(tick / CYCLE)) + ' 天 · ' + ((tick % CYCLE) / RATE).toFixed(1) + ' 秒'
}
export function insight(m) {
  const r = reasonText(m.reason)
  if (r) return r
  if (m.grateful >= 0) return '还记着' + names[m.grateful] + '的陪伴'
  if (m.mood === '疲惫') return '想找个地方坐坐'
  if (m.mood === '担心') return '心里还不太踏实'
  if (m.mood === '寂寞') return '想找个人说说话'
  if (m.place >= 0) return '还惦记着' + corners[m.place][0] + '的风景'
  return {
    踏实: '喜欢把手里的事做完',
    合群: '喜欢和人结伴',
    沉静: '爱找清静的地方',
    好奇: '爱去没到过的地方',
    体贴: '常留意身边的人',
  }[m.type]
}
function innerLife(m) {
  if (!m) return ''
  const bars = [
    ['精力', 100 - m.tired],
    ['想作伴', m.lonely],
    ['好奇心', m.wonder],
  ]
  return (
    '<aside class="heart"><strong>' +
    m.type +
    '　·　' +
    m.mood +
    '</strong><div>' +
    insight(m) +
    '</div><div class="wants">' +
    bars
      .map(([k, v]) => '<label>' + k + '<meter min="0" max="100" value="' + v + '"></meter></label>')
      .join('') +
    '</div></aside>'
  )
}
export function album(s, id, list, page, workOnly) {
  const f = familyOf(id),
    [work, meet, friend] = s.portraits[id]
  const bud = friend < 0 ? '' : '<button id="friend">牵挂着' + names[friend] + ' ›</button>'
  const faces = members(f)
    .map(
      (i) =>
        '<button data-id="' +
        i +
        '" aria-pressed="' +
        (id === i) +
        '"><strong>' +
        names[i] +
        '</strong><small>' +
        kin(i) +
        ' · ' +
        craft(i) +
        '</small></button>',
    )
    .join('')
  const windows = list
    .slice(page * 5, page * 5 + 5)
    .map((e, j) => {
      const personal = e.cast?.includes(id) || e.person === id
      const change = e.cast?.indexOf(id)
      const extra =
        e.before && change >= 0
          ? '<small>' +
            (e.cause ? '可回看前情　' : '') +
            (e.before[change] !== e.after[change]
              ? e.before[change] + ' → ' + e.after[change]
              : corners[e.site][0]) +
            '</small>'
          : e.welcome
            ? '<small>' + names[e.welcome.from] + '先向' + names[e.welcome.to] + '招手</small>'
            : e.waiting >= 24 && e.type !== 'meal'
              ? '<small>' + names[e.early] + '先到，等了' + Math.floor(e.waiting / RATE) + '秒</small>'
              : ''
      return (
        '<button class="entry" data-index="' +
        (j + page * 5) +
        '" data-event="' +
        e.type +
        '"><span><small>' +
        when(e.tick) +
        '　' +
        (personal ? '亲历' : '家里') +
        ' · ' +
        title[e.type] +
        '</small>' +
        e.text +
        extra +
        '</span><i>▶</i></button>'
      )
    })
    .join('')
  const pages = page * 5 + 5 < list.length ? '<button id="older">更早的事</button>' : ''
  return (
    '<section class="album"><small>河 湾 家 书　 /　 ' +
    (f + 1) +
    '　共八户</small>' +
    '<div class="turn"><button id="prev" aria-label="上一家">‹</button><div><h2>' +
    '<i aria-hidden="true" style="background:#' +
    ribbon(f).toString(16) +
    '"></i>' +
    familyName(f) +
    '</h2><small>' +
    homeLabel(s, f) +
    (s.flowers & (1 << f) ? '　✿ 收过花' : '') +
    '</small></div><button id="next" aria-label="下一家">›</button></div>' +
    '<div class="faces">' +
    faces +
    '</div><div class="bio">' +
    '<b>' +
    names[id] +
    '</b>　' +
    (s.people[id].kind || '刚醒来') +
    '<br>' +
    ['运回木材', '提回清水', '送到工地'][id % 3] +
    ' ' +
    work +
    [' 份', ' 桶', ' 份'][id % 3] +
    '　·　相聚 ' +
    meet +
    ' 次' +
    innerLife(s.feelings?.[id]) +
    '<div class="actions">' +
    bud +
    (s.playback ? '' : '<button id="find">去找' + names[id] + '</button>') +
    '</div></div>' +
    '<div class="chapter">' +
    (workOnly ? '做过的事' : s.feelings ? '一路走来' : '我们一家') +
    '<button id="mode">' +
    (workOnly ? '看家里的事' : '看' + names[id] + '的活计') +
    ' ›</button></div>' +
    (windows ||
      (workOnly
        ? '<p>等这趟活干完，再来看看。</p>'
        : '<p>还没写下第一件家事。等他们在营地相聚，或帮他们盖间小屋。</p>')) +
    '<div class="row">' +
    (page ? '<button id="newer">较近的事</button>' : '') +
    pages +
    '</div></section>'
  )
}
