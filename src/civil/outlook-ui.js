import { passage } from './cutter.js'
import { scenarios, forecast, moment, continuation } from './outlook.js'
import { tick, onset, logistics } from './sim.js'

const $ = (s) => document.querySelector('#outlook ' + s)
const button = (id, label) => '<button type="button" data-study="' + id + '">' + label + '</button>'

// The foreground never receives a simulated position. Only the render view
// has this camera, and it remains in place across changes of strategy.
export function openOutlook(g, proposal, finish, power = false) {
  const panel = document.getElementById('outlook')
  const choices = scenarios(g, proposal, power)
  const current = Math.max(
    0,
    choices.findIndex((a) => a.gate === g.gate || (a.route != null && a.route === g.voyage?.mode)),
  )
  let later = false,
    change = 0
  const schedule = power && g.voyage && !g.voyage.spent
  const projections = new Map()
  function branch(i) {
    if (!projections.has(i)) projections.set(i, [forecast(g, choices[i])])
    const path = projections.get(i)
    if (!later) return path[0]
    path[1] ??= continuation(path[0])
    return path[1]
  }
  let base = branch(current)
  let last = base.frames.length - 1
  const crest = g.wall?.z || (proposal?.type === 'dam' ? proposal.z : g.voyage?.chart === 1 ? 210 : 144)
  const angles = [
    ['全谷', 33, 24, 0.285, 0.414, innerWidth < innerHeight ? 343 : 294],
    ['桥西港', 106, -50, -0.65, 0.46, innerWidth < innerHeight ? 124 : 88],
    ['坝口', 0, crest + 3, 0.102, 0.435, innerWidth < innerHeight ? 157 : 131],
    ['西洼', -136, 52, 1.24, 0.376, 224],
    ['巡航艇', 0, 0, 0.761, 0.281, innerWidth < innerHeight ? 28 : 24],
  ]
  if (g.city?.nodes.length) {
    const n = g.city.nodes[0]
    angles.push(['新城', n.x, n.z, 0.37, 0.62, 167])
  }
  if (g.dig || g.job?.type === 'cut' || choices.some((c) => c.build?.type === 'cut'))
    angles.push(['泵闸', -154, 61, 1.215, 0.28, innerWidth < innerHeight ? 114 : 78])
  let index = proposal && choices[1]?.build && !('gate' in choices[0]) ? 1 : current
  let cursor = branch(index).second,
    view = 0,
    rolling = null
  const d = { ...g.d }
  panel.innerHTML =
    '<header>' +
    button('cycle', '') +
    button('view', '') +
    button('back', '返回现场') +
    '</header>' +
    '<section><div class="cases">' +
    choices.map((c, i) => button('case' + i, c.title)).join('') +
    '</div>' +
    '<div id="outcome"></div><div id="profile"><small></small><label for="phase">警戒 6 m</label><svg viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true"></svg><i></i><input type="range" id="phase" aria-label="推演时间" min="0" max="' +
    last +
    '" step="1"></div>' +
    '<div id="reading"></div><footer>' +
    button('play', '▶ 播放') +
    button('first', '初浪') +
    button('second', '主峰') +
    (schedule ? button('program', '此处开泵') : button('end', '退水')) +
    button('apply', '') +
    '</footer></section>'
  panel.hidden = false
  const slider = $('input'),
    apply = $('[data-study=apply]'),
    play = $('[data-study=play]'),
    program = $('[data-study=program]')
  function aim(i) {
    view = i % angles.length
    const [name, x, z, yaw, pitch, range] = angles[view]
    Object.assign(d, { x, z, yaw, pitch, range })
    $('[data-study=view]').textContent = name + ' ↻'
  }
  function chart() {
    const { frames, report: r, road, firstSpill, lakeFull, priorLoss = 0 } = branch(index)
    const flip = $('[data-study=cycle]')
    flip.innerHTML =
      '<b>第 ' +
      r.wave +
      ' 汛　' +
      (later ? '‹ 回本汛' : '看下汛 ›') +
      '</b><span>' +
      (!g.mine ? '东矿示例' : '洪水预演') +
      ' · 现场暂停</span>'
    flip.disabled = !!g.voyage && g.wave >= 3
    if (flip.disabled) flip.querySelector('b').textContent = '第三汛 · 最后窗口'
    slider.max = String(last)
    const max = Math.max(12, base.report.peak + 1, r.peak + 1)
    const y = (h) => (45 - (h * 42) / max).toFixed(2)
    const line = (values) =>
      values
        .map((s, i) => (i ? 'L' : 'M') + ((400 * i) / Math.max(last, 1)).toFixed(1) + ' ' + y(s.level))
        .join('')
    const path = line(frames)
    const event = firstSpill ?? lakeFull ?? road
    const seconds = event == null ? null : Math.ceil((event - g.tick) / 20)
    const warning =
      event == null ? '' : firstSpill != null ? '坝顶溢流' : lakeFull != null ? '西洼已满' : '矿道淹没'
    const hint = warning
      ? warning + (seconds ? ' · +' + seconds + ' 秒' : ' · 当前')
      : index !== current
        ? '虚线为原方案'
        : '拖动曲线看涨落'
    $('#profile small').textContent = hint
    $('#profile label').style.top = (Number(y(6)) / 48) * 100 + '%'
    $('svg').innerHTML =
      '<path d="' +
      path +
      'V48H0Z" fill="#4ad5d9" opacity=".19"/>' +
      '<path d="M0 ' +
      y(6) +
      'H400" stroke="#ffbd77" stroke-dasharray="3 5" opacity=".73"/>' +
      (index !== current
        ? '<path d="' +
          line(base.frames) +
          '" stroke="#dbebee" fill="none" stroke-dasharray="4 3" opacity=".78"/>'
        : '') +
      '<path d="' +
      path +
      '" stroke="#70f2e8" stroke-width="2.2" fill="none"/>'
    const diff = (base.priorLoss || 0) + base.report.loss - priorLoss - r.loss
    $('#outcome').innerHTML =
      (later ? '<b>下汛峰值 ' : '<b>本汛峰值 ') +
      r.peak.toFixed(1) +
      ' m</b><span>转移 ' +
      r.evac +
      (later ? ' 户</span><span>两汛损粮 ' : ' 户</span><span>损粮 ') +
      (priorLoss + r.loss) +
      '</span>' +
      (diff
        ? '<em class="' +
          (diff > 0 ? 'good' : 'bad') +
          '">' +
          (diff > 0 ? '少损 ' : '多损 ') +
          Math.abs(diff) +
          '</em>'
        : '')
    if (g.voyage) {
      $('#outcome').innerHTML =
        '<b>峰值 ' +
        r.peak.toFixed(1) +
        ' m</b><span>' +
        r.evac +
        ' 户转移</span><span>汛末 ' +
        r.fuel +
        ' 能 · ' +
        r.stores +
        ' 粮</span>'
    }
    if (g.city)
      $('#outcome').innerHTML =
        '<b>' +
        r.peak.toFixed(1) +
        ' m · 淹 ' +
        r.off +
        ' 区</b><span>转移 ' +
        r.moved +
        ' 户</span><span>安置 ' +
        r.aid +
        ' 粮</span>'
    const choice = choices[index]
    for (const [i, b] of Array.from($('.cases').children).entries())
      b.setAttribute('aria-pressed', String(i === index))
    const at = choice.at ?? g.voyage?.at
    if (at != null && !later) {
      const from = Math.max(0, (at - g.tick) / 20)
      const left = Math.min(400, (400 * from) / Math.max(1, last))
      const width = Math.min(400 - left, (400 * 22) / Math.max(1, last))
      $('svg').insertAdjacentHTML(
        'beforeend',
        '<rect x="' + left + '" y="0" width="' + width + '" height="48" fill="#ffcd6a" opacity=".25"/>',
      )
      $('#profile small').textContent = '开泵 +' + Math.ceil(from) + ' 秒 · 保护 22 秒'
    } else if (schedule && !later) $('#profile small').textContent = '拖到险情前 · 试排应急泵'
    if (program) program.hidden = later
    apply.hidden = later || !g.mine || (index === current && choice.at == null)
    apply.textContent =
      choice.at != null
        ? '确认预排'
        : choice.build
          ? '确认开工'
          : choice.gate != null
            ? '执行闸令'
            : choice.title
    slider.disabled = last === 0
    play.disabled = last === 0
    $('[data-study=first]').disabled = !later && onset(g) + 34 < g.clock
    $('[data-study=second]').disabled = !later && onset(g) + 87 < g.clock
  }
  function show() {
    const s = rolling || branch(index).frames[cursor]
    const second = moment(g, s)
    const net = logistics(s)
    const state = s.city
      ? s.city.refuge
        ? s.city.refuge + ' 户避险'
        : s.city.offline
          ? s.city.offline + ' 区停机'
          : s.city.live + ' 户联网'
      : s.spill > 0.01
        ? '坝顶溢流'
        : s.channel > 0.1
          ? '分洪中'
          : s.evac
            ? s.evac + ' 户转移'
            : !net.oldRoad
              ? '矿道淹没'
              : net.ferry
                ? '西洼通航'
                : s.job
                  ? s.pause
                    ? '施工暂停'
                    : '施工中'
                  : s.level >= 6
                    ? '越过警戒线'
                    : '港区通行'
    const display = '+' + second + ' 秒　水位 ' + s.level.toFixed(1) + ' m'
    let label = state
    if (program && !later) {
      const editing = choices[index].at != null
      const energy = Math.floor(s.voyage.fuel)
      label = s.voyage.assist > 0 ? '应急泵运行中' : energy + ' 能 · ' + state
      program.disabled = !editing && (s.voyage.spent || energy < 12)
      program.textContent = editing
        ? '撤预排'
        : s.voyage.spent
          ? '泵已用'
          : energy < 12
            ? '需 12 能'
            : '此处开泵'
    }
    $('#reading').innerHTML = '<span>' + display + '</span><b>' + label + '</b>'
    slider.value = String(cursor)
    slider.setAttribute('aria-valuetext', display + '，' + state)
    $('#profile i').style.left = (100 * cursor) / Math.max(1, last) + '%'
  }
  function seek(i) {
    rolling = null
    play.textContent = '▶ 播放'
    cursor = i
    show()
  }
  function step() {
    if (!rolling) return
    for (let i = 0; i < 4; i++) tick(rolling, null)
    cursor = Math.floor((rolling.tick - base.frames[0].tick) / 20)
    if (cursor >= last) seek(last)
    else if ((rolling.tick - base.frames[0].tick) % 20 === 0) show()
  }
  slider.oninput = () => seek(Number(slider.value))
  panel.onclick = (e) => {
    const id = e.target.closest('button')?.dataset.study
    if (!id) return
    if (id === 'back') finish()
    else if (id === 'program' && program && !later && !program.disabled) {
      const choice = choices[index]
      if (choice.at != null) delete choice.at
      else choice.at = branch(index).frames[cursor].tick
      projections.delete(index)
      change++
      chart()
      seek(cursor)
    } else if (id === 'apply' && !apply.hidden) finish(choices[index])
    else if (id === 'cycle' && (!g.voyage || g.wave < 3)) {
      later = !later
      base = branch(current)
      last = base.frames.length - 1
      chart()
      seek(branch(index).second)
    } else if (id === 'view') aim(view + 1)
    else if (id === 'play') {
      if (rolling) seek(cursor)
      else {
        if (cursor === last) seek(0)
        rolling = JSON.parse(JSON.stringify(branch(index).frames[cursor]))
        play.textContent = 'Ⅱ 暂停'
      }
    } else if (id.startsWith('case')) {
      index = Number(id.slice(4))
      chart()
      seek(cursor)
    } else seek(id === 'first' ? branch(index).first : id === 'second' ? branch(index).second : last)
  }
  aim(
    g.city && g.mine && !proposal
      ? g.dig || g.job?.type === 'cut' || choices.some((c) => c.build?.type === 'cut')
        ? angles.length - 2
        : angles.length - 1
      : 0,
  )
  chart()
  seek(cursor)
  return {
    d,
    get aimHeight() {
      if (view === 4) return (rolling || branch(index).frames[cursor]).level + 2
      return [9, 10, 9, 6, 0, 10][view]
    },
    step,
    scene() {
      const frame = rolling || branch(index).frames[cursor]
      if (view === 4) {
        const { x, z } = passage(frame)
        return { ...frame, drone: true, d: { ...d, x, z } }
      }
      return { ...frame, drone: true, d }
    },
    get boat() {
      return view === 4
    },
    get change() {
      return change
    },
    get index() {
      return index
    },
    get playing() {
      return !!rolling
    },
    dispose() {
      panel.hidden = true
      panel.onclick = null
      panel.replaceChildren()
    },
  }
}
