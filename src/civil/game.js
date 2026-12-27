import { openOutlook } from './outlook-ui.js'
import { issue } from './outlook.js'
import { wards, station, townView, status, contribution } from './ward.js'
import { field } from './atlas.js'
import { device } from '../view/device.js'
import { renderer } from './render.js'
import {
  create,
  restore,
  tick,
  command,
  check,
  plan,
  warning,
  labels,
  gates,
  economy,
  route,
  crest,
  logistics,
  freightSpeed,
} from './sim.js'
import { edge, trips, land, towns, sites, quarry, wreck, start } from './land.js'
import { clamp } from '../view/mesh.js'
const $ = (id) => document.querySelector(id),
  canvas = $('canvas'),
  menu = $('#menu'),
  q = new URLSearchParams(location.search),
  lab = q.has('inspect')
const key = 'tiny.civil.6.'
let g = create(),
  study = null,
  notice = 0,
  speed = 1,
  tool = '',
  size = 1,
  pos,
  via,
  relay = false,
  stats,
  scale = 1,
  backend = '',
  revision = 0
function save() {
  if (lab || study) return
  try {
    const s = localStorage.getItem(key + 0)
    if (s) localStorage.setItem(key + 1, s)
    localStorage.setItem(key + 0, JSON.stringify(g))
  } catch {
    tell('浏览器无法保存进度')
  }
}
if (!lab)
  for (let i = 0; i < 2; i++)
    try {
      g = restore(localStorage.getItem(key + i))
      break
    } catch {}
const put = (id, text) => {
  const el = $(id)
  if (el.innerHTML !== text) el.innerHTML = text
}
function tell(text) {
  $('#result').textContent = text
  notice = performance.now() + 4200
}
const B = (id, t, hot = false) =>
  '<button data-id="' + id + '" class="' + (hot ? 'hot' : '') + '">' + t + '</button>'
// Small silhouettes mirror the three landmarks in the real skyline.
const stamp = (i) => {
  const icon = [
    '<path fill="#b25835" d="M36 40V17H56V40Z"/><path fill="#155863" d="M30 18 46 3 62 18ZM15 39 29 25 36 31V39M56 39V30L68 21 83 39"/> <circle cx="46" cy="25" r="6.3" fill="#fff2af"/><path d="M46 21V25L50 27" stroke="#633e32" stroke-width="2"/>',
    '<path fill="#fff3d0" d="M35 40 40 14H50L55 40Z"/><path fill="#af4633" d="M36 13 45 4 54 13ZM39 19H51L52 25H38ZM37 31H53L54 36H36Z"/><path d="M17 35H30L28 38H20ZM26 21V33H17Z" fill="#ffe2a2"/>',
    '<path fill="#f1fafc" d="M0 38 27 7 54 39 82 13 96 24V44H0Z"/><path fill="#28777c" d="M28 32Q30 13 46 10 62 13 64 32Z"/><path d="M46 4V32M27 31H65" stroke="#fed38a" stroke-width="2"/><path fill="#754236" d="M31 33H61V42H31Z"/>',
  ][i]
  return (
    '<svg aria-hidden="true" viewBox="0 0 92 44"><circle cx="67" cy="12" r="7" fill="#ffefb4"/><path fill="#174452" opacity=".5" d="M0 31 18 15 42 29 61 13 74 25 92 18V44H0Z"/>' +
    icon +
    '<path fill="#123444" d="M0 37Q25 35 47 39T92 35V44H0Z"/></svg>'
  )
}
const camera = () => study?.d || (g.drone ? g.d : g.p)
const targets = [
  ...sites,
  ...towns,
  wreck,
  { x: -286, z: 48, title: '西洼湖盆' },
  ...quarry,
  { ...start, title: '坠落台地' },
  ...trips,
]
const focus = (p, r = 245) =>
  Object.assign(g.d, {
    x: clamp(p.x, -edge, edge),
    z: clamp(p.z, -edge, edge),
    range: r,
    pitch: 0.91,
    yaw: 0,
    vx: 0,
    vz: 0,
  })
const choose = () => (tool && tool !== 'list' ? plan(tool, pos, size, via) : null)
function close() {
  tool = ''
  via = null
  relay = false
  menu.hidden = true
}
function finishStudy(choice) {
  if (!study) return
  study.dispose()
  study = null
  resetInputs()
  $('#hud').hidden = false
  revision++
  if (choice) {
    const msg = issue(g, choice)
    if (!msg) {
      close()
      tell(choice.build ? '施工蜂群已出发' : choice.title + ' · 已执行')
      save()
    } else tell(msg)
  }
  ui()
}
function action(id) {
  if (study) return
  if (id === 'study' || id === 'model') {
    resetInputs()
    const j = choose()
    study = openOutlook(g, j, finishStudy)
    revision++
    menu.hidden = true
    $('#hud').hidden = true
    return
  }
  if (!menu.hidden && id !== 'more') menu.hidden = true
  let msg = ''
  if (id === 'fly') {
    close()
    msg = command(g, 'fly')
    if (g.drone && !g.mine) focus({ x: 0, z: 24 }, 505)
  }
  if (id === 'land') {
    msg = command(g, 'land')
    if (!msg) {
      close()
      speed = 1
      dx = dz = 0
    }
  }
  if (id.startsWith('core')) {
    const i = Number(id.slice(4))
    msg = command(g, 'relay', i)
    if (!msg) tell(towns[i].title + '接到信号 · ' + wards[i].name + '启动')
  }
  if (id === 'scan') {
    msg = command(g, id)
    focus({ x: 0, z: 24 }, 565)
  }
  if (id.startsWith('mine')) {
    msg = command(g, 'mine', Number(id.slice(4)))
    if (!msg) tool = 'list'
  }
  if (id.startsWith('go')) {
    if (!g.drone) command(g, 'fly')
    const a = targets[Number(id.slice(2))]
    close()
    focus(a, towns.includes(a) ? 114 : trips.includes(a) ? 698 : 245)
    if (towns.includes(a)) Object.assign(g.d, { pitch: 0.612, yaw: a === towns[1] ? 0.29 : -0.55 })
    if (trips.includes(a)) Object.assign(g.d, { pitch: 0.53, yaw: a.x > 1000 ? 0.31 : -0.28 })
  }
  if (id === 'list') {
    close()
    tool = 'list'
  }
  if (id in labels) {
    close()
    tool = id
    pos = id === 'dam' ? sites[0] : id === 'cut' ? sites[2] : { x: 65, z: 67 }
    size = 1
    focus(pos, tool === 'cut' ? 498 : 399)
  }
  if (id === 'view') {
    close()
    $('#hud').hidden = true
    $('#back').hidden = false
  }
  if (id === 'site') {
    pos = sites[Number(pos.z === 144)]
    focus(pos, tool === 'cut' ? 498 : 399)
  }
  if (id === 'size') size = (size + 1) % 3
  if (id === 'via') {
    if (via) via = null
    else relay = !relay
  }
  if (id === 'ok') {
    msg = command(g, 'build', choose())
    if (!msg) {
      close()
      tell('施工蜂群已出发 · 可返回地面观察')
    }
  }
  if (id === 'close') close()
  if (['gate', 'pause', 'cancel'].includes(id)) msg = command(g, id)
  if (id === 'more') {
    menu.hidden = !menu.hidden
    if (!menu.hidden) {
      const e = economy(g)
      put(
        '#menu',
        '<strong>裂谷星　/　航图</strong><small>已暂停 · 点地名俯瞰，选好再启动</small>' +
          '<button class="projection" data-id="study"><b>洪水预演</b><span>先看哪里会被淹　›</span></button>' +
          '<div class="wards"><small>三镇协作　·　' +
          (g.relay ? status(g) : '每汛一枚核心') +
          '</small><div>' +
          towns
            .map((t, i) =>
              B(
                'go' + (i + sites.length),
                stamp(i) +
                  '<b>' +
                  t.title +
                  '</b><small>' +
                  (g.relay?.town === i ? '已启动' : ['浮仓护粮', '索道运石', '风轮供电'][i]) +
                  '</small>',
              ),
            )
            .join('') +
          '</div></div><div class="sites">' +
          targets.map((a, i) => (towns.includes(a) ? '' : B('go' + i, a.title))).join('') +
          '</div>' +
          '<details><summary>操作与工程指南</summary><p>点城镇后，可直接调度或选「到街上」。走近发光的协作台，轻点金色按钮或按 E 启动。每汛限一镇，下一汛可重选。</p>' +
          '<p>摇杆移动，拖动画面转向，双指缩放。长按喷射飞行。键盘 WASD 移动，空格跳跃，F 喷射，Tab 切换视角。</p><p>升空勘测后部署矿机，洪水倒计时才开始。下坝址库容大，上坝址省料。分洪渠把洪水引入西洼。智能调蓄会自动泄水。完全开闸会排空水库，闭闸会同时关闭分洪渠。</p><p>光伏加速采石，水坝泄水发电。温室耗电产粮，港口 175 米内的排涝站耗电保护街区。低地设施进水会停机。坝后到 8 米淹没旧矿道，产能下降 38%。西洼到 3 米会淹田，货船开通补回 36%。青色沿岸线表示满水边界。上下拖动工程预览可调规模，左右拖坝体可切换峡口。</p></details><strong>电力 ' +
          e.power.toFixed(1) +
          ' · 蓄电 ' +
          Math.floor(g.charge) +
          ' · 粮食 ' +
          g.stores +
          '</strong><br>港区排涝站 ' +
          e.pumps +
          ' · 温室 ' +
          e.farms +
          ' · 光伏 ' +
          e.panels +
          g.report
            .map(
              (r) =>
                '<br>第 ' +
                r.wave +
                ' 汛　' +
                r.peak +
                ' m　转移 ' +
                r.evac +
                ' 户　损粮 ' +
                r.loss +
                (r.partner == null ? '' : ' · ' + contribution(r)),
            )
            .join('') +
          '<p><small>' +
          backend +
          ' · ' +
          canvas.width +
          ' × ' +
          canvas.height +
          ' · 本地自动保存</small></p>' +
          B('view', '净景') +
          B('reset', '重新降落') +
          B('more', '继续', true),
      )
    }
  }
  if (id === 'reset') {
    menu.hidden = false
    put('#menu', '开始新山谷会覆盖当前进度。<br>' + B('more', '返回') + B('restart', '确认重新降落'))
  }
  if (id === 'restart') {
    g = create()
    speed = 1
    revision++
    notice = 0
    $('#result').textContent = ''
    close()
  }
  if (msg) tell(msg)
  ui()
  if (id !== 'more') save()
}
function ui() {
  if (study) return
  const j = choose(),
    w = g.job
  const net = logistics(g)
  const n = warning(g),
    a = n ? '涨水前 ' + Math.ceil(n) + ' 秒' : '汛期 · ' + g.level.toFixed(1) + ' m'
  put(
    '#info',
    g.mine
      ? '<strong>第 ' +
          g.wave +
          ' 汛　' +
          a +
          '</strong><small>石料 ' +
          Math.floor(g.stock) +
          ' · 粮 ' +
          g.stores +
          ' · ' +
          (g.evac ? g.evac + ' 户转移' : !net.oldRoad ? '矿道淹没' : net.ferry ? '西洼通航' : '港区通行') +
          '</small>'
      : '<strong>裂谷星　/　' +
          (station(g) >= 0 ? towns[station(g)].title : g.drone ? '勘测' : '裂谷地表') +
          '</strong><small>' +
          (g.drone
            ? '北峡水系 · 预计峰值 11 m'
            : '推进剂 ' + Math.round(g.boost) + '%　·　' + Math.round(g.p.y) + ' m') +
          '</small>',
  )
  put('#speed', speed + '×')
  let tip = '',
    actions = '',
    tools = ''
  if (!g.drone) {
    actions = B('jump', '跳跃') + B('jet', '喷射') + B('fly', '无人机', !g.mine)
    if (!g.mine && g.tick < 220) tip = '长按喷射越过山谷 · 升起无人机勘测洪水'
    else if (!g.relay && g.tick < 460 && !g.mine && station(g) < 0) tip = '航图可直达三镇，选择本汛的协作工程'
    else if (flying) tip = '推进剂 ' + Math.round(g.boost) + '%'
  } else {
    if (!g.scan) {
      tip = '扫描北方来水，寻找矿脉和可用的峡口'
      actions = B('scan', '扫描山谷', true)
    } else if (!g.mine) {
      tip = '选矿点后开始计时。西矿靠近古河道，东矿出料快 24%。'
      actions = B('mine0', '西矿 · 分洪', true) + B('mine1', '东矿 · 筑坝', true)
    } else if (tool === 'list') {
      tip = '选工程，再到地形上定址'
      tools = Object.entries(labels)
        .map(([id, n]) => B(id, n))
        .join('')
      actions = B('close', '收起')
    } else if (j) {
      const msg = check(g, j),
        waterwork = j.type === 'dam' || j.type === 'cut'
      tip =
        '<strong>' +
        labels[j.type] +
        ' · ' +
        j.cost +
        ' 石 · 约 ' +
        Math.ceil(
          Math.max(
            ((j.cost / 4) * (1.2 + route(g, j).len / 98)) / freightSpeed(g),
            j.cost / economy(g).power,
          ),
        ) +
        ' 秒</strong><small>' +
        (relay
          ? '点地面设置航线中转点'
          : msg ||
            (j.type === 'dam'
              ? (j.z === 144 ? '下坝址' : '上坝址') + ' · 坝高 ' + j.h + ' m · 满库淹没矿道'
              : j.type === 'cut'
                ? '西洼上限 ' + (6 + size * 3) + ' m · 淹田通船'
                : '点地面选址 · 海拔 ' +
                  Math.round(land(j.x, j.z)) +
                  ' m' +
                  (j.type === 'pump'
                    ? Math.hypot(j.x - 115, j.z + 52) < 175
                      ? ' · 覆盖港区'
                      : ' · 港区外'
                    : ''))) +
        '</small>'
      tools =
        (j.type === 'dam' ? B('site', '换坝址') : '') +
        (waterwork ? B('size', ['小型', '中型', '大型'][size]) : '') +
        B('via', via ? '直飞' : relay ? '取消选点' : '设航点')
      actions = B('list', '返回') + B('ok', '开工', !msg)
    } else if (w) {
      tip =
        labels[w.type] +
        '　' +
        w.done +
        ' / ' +
        w.cost +
        ' 石 · ' +
        (g.pause ? '停运' : g.freight ? '运送中' : '采矿中')
      actions = B('cancel', '撤建') + B('pause', g.pause ? '复运' : '停运')
    } else {
      tip =
        g.wall || g.dig
          ? '坝后 ' +
            g.pool.toFixed(1) +
            ' m　西洼 ' +
            g.lake.toFixed(1) +
            ' m' +
            (g.spill > 0.1 ? ' · 溢流' : '')
          : '预计峰值 ' + crest(g).toFixed(1) + ' m　·　港区警戒 6 m'
      actions = B('list', '新建工程', true)
    }
    if (!tool && (g.wall || g.works.some((w) => w.type === 'cut'))) tools = B('gate', gates[g.gate])
    if ((j && !check(g, j)) || (!tool && (g.mine || g.scan))) tools += B('model', '预演')
    if (!tool) actions += B('fly', townView(g) >= 0 ? '回原地' : '落地')
  }
  let dispatch = ''
  const district = tool ? -1 : station(g)
  if (district >= 0) {
    if (!g.drone || !g.mine) tip = ''
    const a = wards[district]
    if (g.drone) dispatch += B('land', '到街上')
    if (!g.relay) {
      dispatch += B(
        'core' + district,
        '<i></i>' + a.job + '<small>' + a.effect + '</small><small>每汛只能选一镇</small>',
        true,
      )
    } else if (g.relay.town === district) dispatch += '<strong>' + status(g) + '</strong>'
    else if (g.drone) dispatch += '<strong>本汛已选' + towns[g.relay.town].title + '</strong>'
  }
  put('#dispatch', dispatch)
  put('#tip', tip)
  put('#actions', actions)
  put('#tools', tools)
  if (performance.now() > notice) $('#result').textContent = ''
}
const keys = new Set(),
  touch = new Map()
let dx = 0,
  dz = 0,
  flying = false,
  jump = false,
  stickId,
  jetId
const zoom = (r) => {
  const p = camera()
  p.range = clamp(p.range * r, study?.boat ? 18 : g.drone || study ? 78 : 3, g.drone || study ? 1150 : 16)
}
$('#back').onclick = () => {
  $('#hud').hidden = false
  $('#back').hidden = true
}
window.onkeydown = (e) => {
  if (study) {
    if (e.code === 'Escape') finishStudy()
    return
  }
  if (e.code === 'KeyR' && !e.repeat && !$('#hud').hidden) {
    action('study')
    return
  }
  if (e.code === 'Tab' || e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  keys.add(e.code)
  if (e.code === 'KeyE' && !tool && menu.hidden && !$('#hud').hidden && station(g) >= 0 && !g.relay)
    action('core' + station(g))
  if (e.code === 'Tab') action('fly')
  if (e.code === 'Space') jump = true
  if (e.code === 'Escape') {
    close()
    $('#back').click()
  }
}
window.onkeyup = (e) => keys.delete(e.code)
$('#hud').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const id = b.dataset.id || b.id
  if (id === 'speed') {
    speed = speed === 1 ? 4 : speed === 4 ? 12 : 1
    ui()
  } else if (id === 'jump') jump = true
  else if (id !== 'jet') action(id)
}
$('#hud').onpointerdown = (e) => {
  if (e.target.dataset.id === 'jet') {
    jetId = e.pointerId
    flying = true
    e.target.setPointerCapture(jetId)
  }
}
function stick(e) {
  const b = $('#stick').getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    z = b.top + b.height / 2 - e.clientY,
    d = Math.max(34, Math.hypot(x, z))
  dx = x / d
  dz = z / d
  $('#stick i').style.transform = 'translate(' + dx * 31 + 'px,' + -dz * 31 + 'px)'
}
$('#stick').onpointerdown = (e) => {
  stickId = e.pointerId
  e.currentTarget.setPointerCapture(stickId)
  stick(e)
}
$('#stick').onpointermove = (e) => {
  if (e.pointerId === stickId) stick(e)
}
canvas.onwheel = (e) => zoom(Math.exp(e.deltaY * 0.001))
canvas.onpointerdown = (e) => {
  if (!menu.hidden) {
    menu.hidden = true
    return
  }
  canvas.setPointerCapture(e.pointerId)
  const shape =
    !study &&
    (tool === 'dam' || tool === 'cut') &&
    Math.abs(e.clientX - innerWidth / 2) < innerWidth * 0.28 &&
    Math.abs(e.clientY - innerHeight / 2) < innerHeight * 0.25
  touch.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
    drift: 0,
    shape,
    startX: e.clientX,
    startY: e.clientY,
    z: pos?.z,
    size,
  })
}
canvas.onpointermove = (e) => {
  const a = touch.get(e.pointerId)
  if (!a) return
  const x = e.clientX,
    y = e.clientY,
    p = camera()
  if (touch.size === 1 && a.shape) {
    const dy = y - a.startY
    size = clamp(a.size - Math.round(dy / 54), 0, 2)
    if (tool === 'dam' && Math.abs(x - a.startX) > 38) pos = sites[Number(x > a.startX)]
    if (a.size !== size || a.z !== pos.z) ui()
  } else if (touch.size === 1) {
    p.yaw -= (x - a.x) * 0.005
    p.pitch = clamp(p.pitch + (y - a.y) * 0.004, study?.boat ? 0.175 : g.drone || study ? 0.36 : -0.58, 1.49)
  } else {
    const b = [...touch.values()].find((b) => a !== b)
    zoom(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, Math.hypot(b.x - x, b.y - y)))
    a.drift = b.drift = 20
  }
  a.drift += Math.hypot(x - a.x, y - a.y)
  a.x = x
  a.y = y
}
window.onpointerup = window.onpointercancel = (e) => {
  const i = e.pointerId,
    a = touch.get(i)
  if (stickId === i) {
    dx = dz = 0
    stickId = null
    $('#stick i').style.transform = ''
  }
  if (jetId === i) flying = false
  if (!study && e.type === 'pointerup' && a && g.drone && a.drift < 9 && stats) {
    const pt = stats.pick((a.x * canvas.width) / innerWidth, (a.y * canvas.height) / innerHeight)
    if (pt && choose()) {
      if (relay) {
        via = pt
        relay = false
      } else pos = tool === 'dam' ? sites[Number(pt.z > 178)] : pt
      ui()
    } else if (pt) focus(pt, g.d.range)
  }
  touch.delete(i)
}
function resetInputs() {
  keys.clear()
  flying = jump = false
  touch.clear()
  dx = dz = 0
  stickId = null
  $('#stick i').style.transform = ''
}
function reset() {
  resetInputs()
  save()
}
window.onblur = reset
window.onpagehide = reset
function update() {
  if (study) {
    study.step()
    return
  }
  const v = {
    x: dx + keys.has('KeyD') - keys.has('KeyA'),
    z: dz + keys.has('KeyW') - keys.has('KeyS'),
    fly: flying || keys.has('KeyF'),
    jump,
    run: keys.has('ShiftLeft') || Math.hypot(dx, dz) > 0.78,
  }
  const wave = g.wave
  tick(g, v)
  jump = false
  for (let i = 1; i < speed && g.mine; i++) tick(g, null)
  if (g.wave !== wave) {
    const r = g.report[0]
    speed = 1
    tell(
      '第 ' +
        r.wave +
        ' 汛结束　峰值 ' +
        r.peak +
        ' m\n' +
        (r.evac ? r.evac + ' 户转移 · 损失 ' + r.loss + ' 粮' : '港区安然无恙 · 粮食全部保住') +
        (r.partner == null ? '' : '\n' + contribution(r)) +
        '\n新一汛 · 航图可调度三镇',
    )
    save()
  }
}
canvas.addEventListener('webglcontextlost', () => {
  save()
  fail('图形上下文已丢失')
})
function fail(e) {
  $('#result').textContent = '画面中断 · ' + String(e).slice(0, 85)
  $('#result').appendChild(
    Object.assign(document.createElement('button'), {
      textContent: '用 WebGL2 重载',
      onclick: () => (location.search = '?backend=webgl2'),
    }),
  )
}
async function main() {
  const dev = await device(canvas, q.get('backend'), fail, field())
  backend = dev.name
  const render = renderer(dev)
  const steady = matchMedia('(prefers-reduced-motion: reduce)')
  function draw() {
    const r = Math.min(devicePixelRatio, 1.6, 1350 / Math.max(innerWidth, innerHeight)) * scale
    const w = Math.round(innerWidth * r),
      h = Math.round(innerHeight * r)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const preview = study ? null : choose()
    const scene = study ? study.scene() : g
    stats = render(scene, w, h, {
      key: [revision, study?.index, scene.key].join(':'),
      steady: steady.matches || speed > 1 || !!study,
      fixedAim: study?.aimHeight,
      preview,
      invalid: preview && check(g, preview),
    })
    let pins = ''
    if (!study && g.drone && g.scan) {
      const used = []
      for (const p of g.mine ? [...towns, ...sites.slice(0, 1), sites[2], wreck, g.mine] : quarry) {
        const a = stats.project(p.x, Math.max(land(p.x, p.z) + 24, p.type === 'dam' ? 65 : 18), p.z)
        if (!a) continue
        const x = (a[0] * innerWidth) / w,
          y = (a[1] * innerHeight) / h
        if (
          x < 40 ||
          x > innerWidth - 40 ||
          y < 109 ||
          y > innerHeight - 130 ||
          used.some((b) => Math.abs(x - b.x) < 100 && Math.abs(y - b.y) < 36)
        )
          continue
        used.push({ x, y })
        pins += '<b style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px">' + p.title + '</b>'
      }
    }
    put('#markers', pins)
    return { backend, calls: stats.calls, triangles: stats.triangles, tiles: stats.tiles }
  }
  ui()
  if (lab) {
    window.lab = {
      draw,
      action,
      get g() {
        return g
      },
      advance(n) {
        for (let i = 0; i < n; i++) update()
        ui()
      },
    }
    return
  }
  let prev = 0,
    last = 0,
    debt = 0,
    avg = 25,
    start = 0,
    auto = 0,
    frozen = ''
  function loop(now) {
    requestAnimationFrame(loop)
    if (document.hidden || !menu.hidden) {
      prev = now
      return
    }
    const delta = now - prev
    if (delta < 1000 / 31) return
    prev = now
    debt += Math.min(delta, 210)
    while (debt >= 50) {
      update()
      debt -= 50
    }
    if (study && !study.playing) {
      const { yaw, pitch, x, z, range } = study.d
      const tag = [
        revision,
        study.index,
        study.scene().tick,
        x,
        z,
        yaw,
        pitch,
        range,
        innerWidth,
        innerHeight,
        devicePixelRatio,
      ].join('/')
      if (frozen !== tag) draw()
      frozen = tag
      return
    }
    frozen = ''
    if (now - last > 165) {
      ui()
      last = now
    }
    if (!study && now - auto > 9000) {
      save()
      auto = now
    }
    if (delta < 150) avg = avg * 0.92 + delta * 0.08
    if (now - start > 2600) {
      scale = clamp(scale + (avg > 47 ? -0.08 : avg < 36 ? 0.04 : 0), 0.68, 1)
      start = now
    }
    draw()
  }
  requestAnimationFrame(loop)
}
main().catch((e) => {
  console.error(e)
  fail(e)
})
