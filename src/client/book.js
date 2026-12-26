import { ribbon } from '../view/ribbons.js'
import { names, place, plots, CYCLE, RATE, risk, wet } from '../core/places.js'
import { familyOf, members, familyName, kin, craft } from '../core/life.js'
const title = {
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
      const extra = e.welcome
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
    '<div class="actions">' +
    bud +
    (s.playback ? '' : '<button id="find">去找' + names[id] + '</button>') +
    '</div></div>' +
    '<div class="chapter">' +
    (workOnly ? '做过的事' : '我们一家') +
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
