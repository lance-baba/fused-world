// View-only labels. All numerical decisions, including readiness and crew
// rations, are shared with the live simulation and forecast.
import {
  fields,
  parts,
  routes,
  ready,
  objective,
  load,
  fuelText,
  cargo,
  reserved,
  medal,
  flowHint,
  support,
  remaining,
} from './voyage.js'
import { warning, crest, economy } from './sim.js'
import { jobName } from './chapter.js'
const glyph = [
  'M12 2Q6 8 8 15L5 20L10 18L12 22L14 18L19 20L16 15Q18 8 12 2ZM12 9V11',
  'M13 2L4 14H11L10 22L20 10H13Z',
  'M4 21L16 9M6 19Q2 14 5 10Q10 14 6 19M10 15Q15 19 19 14Q15 11 10 15M11 14Q7 9 10 6Q14 9 11 14M14 10Q14 3 21 3Q21 9 14 10',
]
const icon = (i) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + glyph[i] + '"/></svg>'
const b = (id, t, hot = false) =>
  '<button data-id="' + id + '" class="' + (hot ? 'hot' : '') + '">' + t + '</button>'
export function info(g, held) {
  const a = g.voyage
  if (!g.mine)
    return '<strong>三汛起航</strong><small>' + fields[a.chart].name + ' · ' + crest(g) + ' m</small>'
  const threat = g.evac
    ? g.evac + ' 户转移'
    : warning(g) > 0
      ? '来水 ' + Math.ceil(warning(g)) + ' 秒'
      : g.level.toFixed(1) + ' m'
  return (
    '<strong>' +
    Math.min(3, g.wave) +
    '/3 汛　' +
    threat +
    '</strong><small>' +
    Math.floor(g.stock) +
    ' 石 · ' +
    Math.floor(g.charge) +
    ' 电' +
    (held ? ' · 暂停' : '') +
    '</small>'
  )
}
export function nav(g, resume) {
  const a = g.voyage
  if (!a)
    return !g.mine && !g.drone
      ? '<button class="enter" data-id="expedition">' +
          icon(0) +
          (resume ? '继续航程' : '三汛起航') +
          '　›</button>'
      : ''
  if (a.end) return ''
  const j = g.job?.type === 'ship' ? g.job : null
  const ship = ready(g)
    ? '可点火'
    : j
      ? jobName(j)
      : a.engine
        ? a.engine === 1
          ? '水轮舰'
          : '光帆舰'
        : a.hull
          ? '装机芯'
          : '造船'
  const energy = routes[a.mode] + ' ' + fuelText(a) + '/100'
  const bar = (i, id, t, value, isHot = false) =>
    '<button data-id="' +
    id +
    '" class="' +
    (isHot ? 'lit' : '') +
    '" style="--amt:' +
    Math.round(Math.min(1, value) * 100) +
    '%">' +
    icon(i) +
    t +
    '</button>'
  return (
    bar(0, 'yard', ship, ((a.hull ? 1 : 0) + (a.engine ? 1 : 0) + (j ? j.done / j.cost : 0)) / 2, ready(g)) +
    bar(1, 'power', energy, a.fuel / 100) +
    bar(2, 'cargo', '粮 ' + cargo(g) + '/' + load, cargo(g) / load)
  )
}
export function controls(g, tool, ui) {
  const a = g.voyage
  const e = economy(g)
  const alert =
    warning(g) <= 0 && (g.spill > 0.05 || g.level >= 6 || (g.level >= 5.3 && (!g.wall || g.flow > 5.61)))
  const shield = a.spent ? '' : b('shield', '应急泵 −12 能', alert && a.fuel >= 12)
  if (!g.mine) {
    if (!g.scan && g.drone)
      ui.tip = '<strong>第三汛结束前，把种子送上轨道</strong><small>修船 · 攒 100 能 · 备 36 粮</small>'
    if (g.scan && g.drone) ui.tip = fields[a.chart].hint + '<small>西矿近河道，东矿快 24%。选址时暂停。</small>'
    return
  }
  if (tool === 'drop') {
    ui.tip =
      '<strong>入轨的种子舰 · 还可补给 ' +
      remaining(a) +
      ' 次</strong><small>调粮可养活全谷一汛，补能可抵一次应急泵消耗。</small>'
    ui.tools = ''
    ui.actions = b('close', '返回') + b('drop2', '调粮 +8', true) + b('drop1', '补能 +12', true)
    return
  }
  if (tool === 'power') {
    const charge =
      a.mode === 3
        ? '蓄电 ' + Math.floor(g.charge) + ' · 光伏 ' + e.panels
        : '水位 ' + g.level.toFixed(1) + ' m · 警戒 6 m'
    const pump = a.at != null ? ' · ' + Math.ceil((a.at - g.tick) / 20) + ' 秒后开泵' : ''
    ui.tip = '<strong>' + charge + pump + '</strong><small>' + flowHint(g) + '</small>'
    ui.tools = routes.map((t, i) => b('route' + i, t, a.mode === i)).join('')
    ui.actions =
      b('testPower', '对比预演') + (a.at != null ? b('unschedule', '撤销预排') : shield) + b('close', '收起')
    return
  }
  if (tool === 'yard') {
    const waiting = g.job ? '蜂群正在' + jobName(g.job) + ' · ' + g.job.done + '/' + g.job.cost : ''
    ui.tip =
      waiting ||
      (a.engine
        ? '<strong>' + parts[a.engine] + '已装好</strong><small>' + objective(g) + '</small>'
        : a.hull
          ? '机芯只能选一种，耗 40 石<small>水轮充能 +58% · 光帆并网效率约翻倍</small>'
          : '修复船体 · 44 石<small>与修坝共用施工蜂群，完工后选机芯</small>')
    ui.tools = ''
    ui.actions = b('close', '返回')
    if (ready(g)) {
      ui.tip = '现在发射，或再守最后一汛<small>三汛无人转移再发射，下一局可支援两次</small>'
      ui.actions += b('testPower', '留守预演') + b('ignite', '点火升空', true)
    } else if (!g.job && !a.engine)
      ui.actions += a.hull
        ? b('ship1', '选水轮', true) + b('ship2', '选光帆', true)
        : b('ship0', '修复船体', true)
    else ui.actions += b('power', '调度能量')
    return
  }
  if (tool === 'cargo') {
    ui.tip =
      '<strong>库存 ' +
      g.stores +
      ' · 可装船 ' +
      cargo(g) +
      '</strong><small>预留 ' +
      reserved(g) +
      ' 粮，含每汛 8 粮和安置费。温室运行 ' +
      e.farms +
      ' 座。</small>'
    ui.tools = ''
    ui.actions = b('close', '返回') + (g.job ? '' : b('farm', '建温室', true))
    return
  }
  if (tool === 'list') {
    ui.tip = '先护桥西港，再修船、种粮<small>筑坝或开渠，完工后点上方闪电充能</small>'
    if (g.works.length) ui.tip = '选择工程 · 点地面可改位置'
    ui.tools += b('yard', '船坞', !a.engine)
  }
  if (tool) return
  if (!g.drone) return
  if (g.job?.type === 'ship')
    ui.tip = jobName(g.job) + '　' + g.job.done + ' / ' + g.job.cost + ' 石' + (g.pause ? ' · 停运' : '')
  if (!g.job && !ready(g)) {
    if (a.assist > 0) ui.tip = '应急泵运行 · 还剩 ' + Math.ceil(a.assist / 20) + ' 秒'
    else if (!g.stores) ui.tip = '缺粮 · 采矿慢 45%，点上方粮食加建温室'
    else if (alert)
      ui.tip = '水位 ' + g.level.toFixed(1) + ' m · ' + (g.evac ? g.evac + ' 户转移' : '留意警戒线')
    else if (!a.mode && a.fuel < 100 && g.works.some((w) => w.type === 'dam' || w.type === 'cut'))
      ui.tip = '点上方闪电，分配水力或电力给种子舰'
    else if (a.fuel === 100) ui.tip = objective(g)
    else if (a.mode === 3 && g.charge < 1) ui.tip = '蓄电已空 · 建光伏或接通雪线驿风轮'
    else if (g.works.length && a.mode) ui.tip = flowHint(g)
  }
  if (ready(g)) {
    ui.tip = alert
      ? '港口有险 · 现在点火可以保住种源'
      : a.mode === 1
        ? '稳流预泄中 · 留意坝后水位'
        : '可立即点火 · 留守前建议预演'
    if (!g.job) ui.tools = b('testPower', '留守预演')
    ui.actions = b('yard', '前往点火', true) + ui.actions
  }
  if (a.at != null) ui.tools = b('power', Math.ceil((a.at - g.tick) / 20) + ' 秒后开泵') + ui.tools
  else if (alert && !a.spent) ui.tools = shield + ui.tools
  if (remaining(a)) ui.tools += b('drop', '轨道支援 ×' + remaining(a))
}
function debrief(g) {
  const worst = g.report.reduce((a, b) => (a.loss >= b.loss ? a : b))
  if (worst.loss && g.stores < load)
    return '第 ' + worst.wave + ' 汛安置用了 ' + worst.loss + ' 粮，试试预泄或浮仓'
  if (!g.voyage.engine) return '第 1 汛就可修船，试试潮汐港加快运石'
  if (g.stores < load) return '提早建一座温室，汛末还要留 8 粮'
  return '对比稳流和并网，留意汛末能量'
}
const award = ['', '种子入轨', '平安返航', '全谷守护']
export function ending(g, book) {
  const a = g.voyage
  if (!a?.end || a.end === 'launch') return ''
  const won = a.end === 'orbit'
  const window = a.end === 'window'
  let heading = won ? award[medal(g)] : window ? '最后的发射窗口' : '错过发射窗口'
  let detail = won
    ? medal(g) === 3
      ? '三汛无人转移 · 全部种源已入轨'
      : a.safe
        ? '提前升空，保住了本次带走的种源'
        : '部分居民转移，种子舰成功入轨'
    : window
      ? '最后一汛已过，可以点火了'
      : objective(g)
  let retry = book.map((_, i) => b('backTo' + (i + 1), '重排第' + (i + 1) + '汛')).join('')
  const actions = window
    ? b('ignite', '点火升空', true)
    : won
      ? b('fresh' + a.chart, '同谷再试') + b('link', '接力 · ' + fields[1 - a.chart].name, true)
      : retry
  return (
    '<div><small>' +
    (a.link ? '接力 · ' : '') +
    fields[a.chart].name +
    '　/　' +
    (won ? Math.ceil(a.finish / 20) + ' 秒' : '三汛起航') +
    '</small><strong>' +
    heading +
    '</strong><span>' +
    detail +
    '</span><small>水力 ' +
    Math.floor(a.water) +
    ' 能 · 电网 ' +
    Math.floor(a.grid) +
    ' 能 · ' +
    (won ? '携带 ' + load : '余下 ' + g.stores) +
    ' 粮</small>' +
    (won
      ? '<small>接力可请求 ' + support(g) + ' 次轨道支援</small>'
      : window
        ? ''
        : '<small>' + debrief(g) + '</small>') +
    '<section>' +
    actions +
    '</section>' +
    b('more', '航图与存档') +
    '</div>'
  )
}
export function chapterMenu(g, book, records, resume) {
  const a = g.voyage
  if (!a)
    return (
      '<button data-id="expedition" class="projection"><b>' +
      (resume ? '继续三汛起航' : '三汛起航') +
      '</b><span>造船 · 借洪充能 · 发射　›</span></button>'
    )
  const legend = fields[a.chart]
  const scores = records
    .map((r, i) =>
      r
        ? '<small>' +
          fields[i % 2].name +
          (i > 1 ? ' · 接力' : ' · 独立') +
          '　' +
          award[r.stars] +
          ' · ' +
          Math.ceil(r.ticks / 20) +
          ' 秒</small>'
        : '',
    )
    .join('')
  return (
    '<div class="missionMenu"><strong>' +
    legend.name +
    ' · 三汛起航</strong><small>' +
    legend.hint +
    '。来水 ' +
    legend.peaks.join(' / ') +
    ' 米。</small><p>水坝或分洪渠完工后，点闪电选稳流。强流攒能快，容易淹城。也可接通雪线驿或建光伏，用并网充能。应急泵消耗 12 能，护港 22 秒，每汛一次。在闪电的对比预演里，把曲线拖到危险来临前，点「此处开泵」看结果，再确认预排。如果到时不足 12 能，预排失效。</p><p>点船坞修船，再选机芯。温室补粮。第二汛过后，充满 100 能并凑齐 36 粮就能点火。也能等第三汛退水，争取三汛无人转移。点快进会在下一个重要时刻暂停。</p>' +
    (a.link ? '<p>上次发射的种子舰还能提供 ' + remaining(a) + ' 次补给，选好矿点后在无人机上调度。</p>' : '') +
    scores +
    book.map((_, i) => b('ask' + (i + 1), '回第' + (i + 1) + '汛')).join('') +
    fields.map((f, i) => b('new' + i, '重开' + f.name)).join('') +
    b('sandbox', '返回自由建设') +
    '</div>'
  )
}
