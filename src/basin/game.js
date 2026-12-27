import { device } from '../view/device.js'
import { clamp } from '../view/mesh.js'
import { Safe } from './safe.js'
import { line } from './line.js'
import { storms, warning } from './river.js'
import { Passage } from './trail.js'
import { scene, pick } from './scene.js'
import {
  X,
  Z,
  N,
  ground,
  floor,
  dist,
  interior,
  action,
  cell,
  target,
  designs,
  tell,
  districts,
  forecast,
  springs,
  ready,
  landing,
  tide,
  contracts,
  houses,
  goods,
  spill,
  refuge,
  bell,
} from './world.js'
const $ = (id) => document.getElementById(id)
const params = new URLSearchParams(location.search)
const seed = Number.isSafeInteger(+params.get('seed')) && params.get('seed') ? +params.get('seed') : 42
const creative = params.get('mode') === 'studio'
const vault = new Safe(seed, creative),
  mill = { x: -12, z: -30, name: '南坡麦场' }
let origin = null,
  queue = [],
  lost = false,
  temporary = false
function clearLine() {
  origin = null
  queue = []
}
const { min, max, abs, hypot, round } = Math
const write = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text
}
const click = (id, f) => ($(id).onclick = f)
const hide = (id, v = true) => {
  const e = $(id)
  if (e.hidden !== !!v) e.hidden = !!v
}
let chosen = null,
  idleSince = 0
let game,
  draw,
  stats,
  paused = false,
  plan = false,
  kind = 0,
  turn = 0,
  reach = 3,
  mark = null,
  confirmBell = false
let last = 0,
  acc = 0,
  lastSave = 0,
  run = false,
  stick = null,
  stickX = 0,
  stickZ = 0,
  pressed = {},
  keys = {},
  drag = new Map(),
  camera = {},
  speed = 1,
  oldWidth = 0,
  oldHeight = 0,
  dirty = false
const samples = new Float32Array(240)
let frames = 0
function frameReport() {
  if (frames < 12) return '移动一段再暂停，可查看近期实际帧率'
  const n = min(samples.length, frames)
  const sorted = samples.slice(0, n).sort()
  return (
    '移动或汛期最近 ' +
    n +
    ' 帧 · ' +
    ((1000 * n) / sorted.reduce((a, v) => a + v, 0)).toFixed(1) +
    ' fps · 95% 帧 ≤ ' +
    Math.ceil(sorted[Math.floor(0.95 * (n - 1))]) +
    ' ms'
  )
}
const hints = [
  '北侧两岸的红旗之间各有三个低口。堵住它们，或去北坡凿分洪渠。',
  '先铺高脚台，朝台子放斜梯。推车上台，或沿西岸推到南坡麦场。西市用木换石，东市用石换木。',
  '走近居民带路，缺少通路时试试栈桥和安置屋。',
]
function reset() {
  clearLine()
  pressed = {}
  keys = {}
  drag.clear()
  stick = null
  stickX = stickZ = 0
  $('stick').firstElementChild.style.transform = ''
  run = false
  $('run').classList.remove('on')
  speed = 1
  acc = 0
}
async function save() {
  if (!game || temporary) return false
  if (!dirty) return vault.run ?? true
  lastSave = game.g.tick
  dirty = false
  if (!(await vault.write(game))) {
    tell(game.g, '本机存储不足 · 请导出足迹')
    dirty = true
    return false
  }
  return true
}
function show(html) {
  reset()
  paused = true
  hide('shade', false)
  hide('playfield')
  $('sheet').innerHTML = html
  $('paper').scrollTop = 0
}
function close() {
  if (lost) return
  paused = false
  hide('shade')
  hide('playfield', false)
  last = performance.now()
  reset()
}
function useGame(b) {
  frames = 0
  game = b
  camera = {}
  dirty = true
  mark = null
  confirmBell = false
  lastSave = b.g.tick
  setPlan(false)
  close()
  save()
}
function go(route) {
  location.hash = route
  location.reload()
}
function guide() {
  const g = game.g,
    info = contracts[min(3, g.round)]
  show(
    '<h2>三川谷 · 第 ' +
      g.day +
      ' 日</h2><b>' +
      (g.river && !g.round ? '桥西最后一车谷种 · ' + storms[g.weather][0] : info[0]) +
      '　' +
      info[1].toFixed(2) +
      ' 米</b><p>' +
      (g.river && !g.round
        ? storms[g.weather][1] +
          ' 先去西粮市找禾音。守住禾音和原地的车换两石，也可搭斜梯把车推上高台，或推到南坡换三木。开渠会把水送到对岸，北池蓄满就不再分流。潮后若谷种进水，回粮市摊晒'
        : '') +
      info[3] +
      '。走进有灯的门，到桌前领一次物资。防洪图可预演水路。先随意走走，桥西铜钟由你来敲。钟声响起才开始涨水。</p><p>' +
      hints.join('</p><p>') +
      '</p><p>点建造，轻点地面选址，按住半秒拖出一排，松手看总价，点落锤施工，移动即停，滑动下方工具栏可选更多构件。移动时选址会跟随。标记朝向由旋转键控制。下坡能看见白条红杆，沿堤岸缺口连续放满三格。闸门合上时可以挡水。</p><p>摇杆移动，拖动画面环视，双指缩放。键盘 WASD 移动，Shift 跑，空格跳，E 动作，B 建造，R 旋转，M 地图，Esc 暂停。</p><button id="toMap">查看防洪图</button><button id="back" class="gold">走进山谷</button>',
  )
  click('toMap', atlas)
  click('back', close)
}
function atlas() {
  const g = game.g
  show(
    '<h2>防洪图　<span style="font-size:14px">北 ↑</span></h2><canvas id="atlas" width="640" height="640"></canvas><p>点击地图指路。红线是进水口，青色菱形是分洪渠，黄点是居民。</p><button id="predict" class="gold">预演洪水</button><p id="danger" hidden></p><div id="places"></div><button id="clear">撤掉路标</button>',
  )
  const c = $('atlas'),
    m = c.getContext('2d'),
    pos = (x) => 320 + x * 6.8
  m.fillStyle = '#425f53'
  m.fillRect(0, 0, 640, 640)
  for (let i = 0; i < N; i++) {
    const x = X(i),
      z = Z(i),
      a = ground(x, z)
    m.fillStyle = g.structures[i]
      ? '#e2b57a'
      : g.depth[i] > 0.05
        ? '#2695a6'
        : a > 7
          ? '#999268'
          : a > 3
            ? '#6d7953'
            : '#4e684b'
    m.fillRect(pos(x) - 7, pos(-z) - 7, 14, 14)
  }
  const box = (a, w, d, col) => {
    m.fillStyle = col
    m.fillRect(pos(a.x) - w * 3.4, pos(-a.z) - d * 3.4, w * 6.8, d * 6.8)
  }
  for (const z of [-20, 0, 20]) box({ x: 0, z }, 20, 2, '#f2bd7a')
  for (const z of g.round ? [10, -10] : [10]) for (const x of [-6, 6]) box({ x, z }, 0.8, 5, '#ff563e')
  for (const a of houses) box(a, 6, 6, '#a45938')
  for (const a of g.people) box(a, 1.9, 1.9, '#ffde55')
  m.font = 'bold 19px sans-serif'
  m.textAlign = 'center'
  const label = (a, str, color = '#fff2ce') => {
    const x = pos(a.x),
      y = pos(-a.z)
    m.strokeStyle = '#132332'
    m.lineWidth = 5
    m.strokeText(str, x, y)
    m.fillStyle = color
    m.fillText(str, x, y)
  }
  spill.forEach((a, i) => label(a, g.cuts[i] ? '已通' : '◆', '#7affef'))
  for (const a of houses) label(a, a.name)
  for (const a of springs.slice(0, max(0, g.round - 1))) label(a, '山洪', '#fbc57b')
  if (creative || ready(g)) label(landing, '云舟', '#7affef')
  if (g.river) {
    label(mill, '麦场', '#ffdd7f')
    for (const side of [-1, 1]) {
      label({ x: side * 11, z: 25 }, side === 1 ? '↙ 西街' : '东街 ↘', '#8ffff6')
    }
    label({ x: 0, z: 39 }, '蓄水池', '#8ffff6')
    if (g.pack !== 0) label(g.cargo[0], g.cargo[0].lost ? '湿谷' : '谷车', '#ffce63')
  }
  label(bell, '铜钟')
  label(refuge, '山驿台')
  m.save()
  m.translate(pos(g.p.x), pos(-g.p.z))
  m.rotate(g.p.yaw)
  m.fillStyle = 'white'
  m.beginPath()
  m.moveTo(0, -16)
  m.lineTo(11, 14)
  m.lineTo(0, 10)
  m.lineTo(-11, 14)
  m.fill()
  m.restore()
  hide('predict', !!(g.live || g.result))
  click('predict', () => {
    const button = $('predict'),
      test = forecast(g)
    button.disabled = true
    function runSlice() {
      if (!paused || !button.isConnected) return
      const start = performance.now()
      let step
      do {
        step = test.next()
      } while (!step.done && performance.now() - start < 8)
      if (!step.done) {
        button.textContent = '推算中 ' + round(step.value * 100) + '%'
        requestAnimationFrame(runSlice)
        return
      }
      const { first, maxDepth, atRisk } = step.value
      for (let i = 0; i < N; i++)
        if (maxDepth[i] > 0.044)
          box({ x: X(i), z: Z(i) }, 2, 2, maxDepth[i] > 0.67 ? '#2fbde3a6' : '#87e8db68')
      for (const [j, a] of g.cargo.entries())
        if (g.pack !== j)
          label(a, atRisk.includes(j) ? '危' : '稳', atRisk.includes(j) ? '#ff9e62' : '#c1ffb7')
      hide('predict')
      hide('danger', false)
      write(
        'danger',
        (first
          ? [-10, 10]
              .map((x) => {
                const s = first[cell(x, 6)]
                return (x < 0 ? '西街' : '东街') + (s ? Math.ceil(s) + '秒积水' : '可通行')
              })
              .join(' · ') + '。'
          : '') +
          '蓝色为预计过水范围。保持现状，' +
          (atRisk.length
            ? atRisk.map((j) => districts[j]).join('、') + '的货箱将进水。'
            : '已放下的货箱都能保住。'),
      )
    }
    requestAnimationFrame(runSlice)
  })
  click('atlas', (e) => {
    const r = c.getBoundingClientRect(),
      s = min(r.width, r.height)
    mark = {
      x: ((e.clientX - r.x - r.width / 2) * 640) / s / 6.8,
      z: (-(e.clientY - r.y - r.height / 2) * 640) / s / 6.8,
      name: '标记',
    }
    close()
  })
  for (const [a, name] of [
    [bell, '铜钟'],
    [creative || ready(g) ? landing : null, '云舟'],
    [refuge, '山驿台'],
    [g.pack === 0 ? null : g.cargo[0], '谷种'],
    [g.river ? mill : null, '麦场'],
    [goods[1], '织坊'],
    [goods[2], '药匣'],
    [spill.find((v, i) => !g.cuts[i]), '分洪渠'],
  ]) {
    if (!a) continue
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => {
      mark = { ...a, name }
      close()
    }
    $('places').append(b)
  }
  click('clear', () => {
    mark = null
    close()
  })
}
function changeMode() {
  const url = new URL(location.href)
  if (creative) url.searchParams.delete('mode')
  else url.searchParams.set('mode', 'studio')
  url.hash = 'valley'
  location.assign(url.href)
}
function journal() {
  const g = game.g
  const lastBell = g.events
    ?.slice()
    .reverse()
    .find((e) => e.type === 'bell')
  const recap = !lastBell
    ? ''
    : g.events
        .filter(
          (e) =>
            e.tick >= lastBell.tick &&
            ((e.type === 'road' && Math.abs(e.detail[3]) === 6) ||
              e.type === 'gate' ||
              e.type === 'soaked' ||
              e.type === 'rescue' ||
              e.type === 'second'),
        )
        .slice(-8)
        .map(
          ({ type, tick, id, detail }) =>
            Math.ceil((tick - lastBell.tick) / 60) +
            ' 秒　' +
            (type === 'gate'
              ? (X(id) < 0 ? '西' : '东') + (detail[1] ? '开闸' : '落闸')
              : type === 'road'
                ? (detail[2] < 0 ? '西街' : '东街') + (detail[1] ? '积水' : '恢复通行')
                : type === 'second'
                  ? '二次来水预警'
                  : districts[id] + (type === 'soaked' ? '货物受潮' : '住户安置')),
        )
        .join('<br>')
  const records = g.records
    .slice(-4)
    .map(
      (r) =>
        '第 ' +
        (r.round + 1) +
        ' 汛　' +
        r.people.filter(Boolean).length +
        ' 户 · ' +
        r.stock.filter(Boolean).length +
        ' 箱',
    )
    .join('<br>')
  show(
    '<h2>山谷行记</h2><b>第 ' +
      g.day +
      ' 日　守护 ' +
      g.stars +
      ' ✦</b><p>' +
      (creative
        ? '自由模式 · 材料无限，可在北坡试飞。'
        : ready(g)
          ? '已解锁云舟，去北坡的钟楼前。'
          : '目标 · 经历四汛，累计守护 18 ✦，在钟楼前乘云舟。') +
      '</p><p>已访 ' +
      g.found.length +
      '/13　每户连人带货保住，次汛获得加成，最多三级。</p><p>木材 +' +
      g.rebuilt[0] +
      '　疾跑 +' +
      (g.rebuilt[1] * 0.44).toFixed(2) +
      ' m/s　石料 +' +
      g.rebuilt[2] +
      '</p><p>' +
      districts
        .map(
          (name, i) =>
            name +
            '　' +
            (g.people[i].save
              ? '已上山'
              : g.people[i].stranded
                ? '受困'
                : g.people[i].called
                  ? '撤离中'
                  : '在家') +
            ' · ' +
            (g.cargo[i].lost ? '进水' : g.pack === i ? '背负中' : '完好'),
        )
        .join('<br>') +
      '</p><p>' +
      (g.river
        ? '来水 · ' +
          storms[g.weather][0] +
          '<br>' +
          {
            cart: '',
            wet: '湿谷 · 回西粮市晾晒可补一木',
            dried: '晒回半袋 · 木材 +1',
            market: '保住粮市 · 石料 +2',
            safe: '谷种已转移',
            sown: '南坡已播种 · 木材 +3',
          }[g.harvest] +
          '<br>' +
          recap +
          '<br>'
        : '旧版规则 · 重新开局可体验谷车篇<br>') +
      records +
      '</p><button id="resume" class="gold">继续</button><button id="how">怎么玩</button><button id="openMap">防洪图</button>' +
      (game.before != null ? '<button id="again">重回敲钟前</button>' : '') +
      '<p><button id="export">导出足迹</button><button id="import">载入足迹</button><button id="mode">' +
      (creative ? '回到守城' : '自由模式 · 无限材料') +
      '</button><button id="home">星球与旧岸</button><button id="restart">重新开局</button></p><small>P5　重塑世界 · ' +
      stats.backend +
      ' · ' +
      stats.triangles.toLocaleString() +
      ' 面 · ' +
      stats.calls +
      ' 次绘制<br>' +
      frameReport() +
      '</small>',
  )
  click('resume', close)
  click('how', guide)
  click('openMap', atlas)
  click('export', download)
  click('import', () => $('file').click())
  click('mode', async () => {
    if ((await save()) || confirm('尚未存档，仍要离开？')) changeMode()
  })
  click('home', async () => {
    if ((await save()) || confirm('尚未存档，仍要离开？')) go('coast')
  })
  click('restart', () => {
    if (confirm('确定重新开始山谷城？原足迹会覆盖，重要进度请先导出。')) useGame(new Passage(seed, creative))
  })
  if ($('again'))
    click('again', async () => {
      if (confirm('回到本次敲钟前重新防洪？')) useGame(await Passage.restore(game.export(), game.before))
    })
}
function setPlan(value) {
  clearLine()
  chosen = null
  plan = value && !(game.g.river && game.g.pack === 0) && !game.g.flying && !game.g.aloft
  hide('builder', !plan)
  hide('tools', plan)
  document.body.classList.toggle('build', plan)
  if (plan) {
    camera.pitch = max(0.62, game.g.p.pitch)
    select(kind)
  } else if (camera.pitch > 0.54) camera.pitch = 0.25
}
function bill(k) {
  if (creative) return k === 8 ? '回收' : '自由'
  const [name, w, s] = designs[k]
  return (w ? '木' + w + ' ' : '') + (s ? '石' + s : '') || (k === 7 ? '得石 1' : '回收')
}
function select(k) {
  clearLine()
  kind = k
  for (const b of $('rack').children) b.classList.toggle('on', k === Number(b.dataset.k))
  $('rack').querySelector('.on').scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function preview() {
  if (!plan) return
  const i = chosen ?? target({ ...game.g, p: { ...game.g.p, ...camera } }, reach)
  return line(game.g, origin, i, kind, turn)
}
function use() {
  if (paused) return
  const g = game.g
  if (plan) {
    const v = preview()
    if (v.error) return tell(g, v.error)
    if (g.job || queue.length || pressed.place) return
    queue = v.cells.map((i) => [i, v.k, v.r])
    origin = null
    chosen = v.cells.at(-1)
  } else {
    const a = action(g)
    if (!a) return
    if (a.type === 'bell' && !g.result && confirmBell <= g.tick) {
      confirmBell = g.tick + 420
      tell(g, '敲钟会引来洪水。准备好了就再点一次。')
      return
    }
    pressed.use = true
    confirmBell = false
  }
}
function controls() {
  click('weather', () => {
    pressed.weather = true
    confirmBell = false
  })
  click('hurry', () => (speed = speed === 1 ? 4 : 1))
  click('chart', atlas)
  click('briefing', guide)
  click('pause', journal)
  click('close', close)
  click('craft', () => setPlan(true))
  click('done', () => setPlan(false))
  click('use', use)
  click('placeIt', use)
  click('turn', () => {
    queue = []
    turn = (turn + 1) % 4
  })
  click('reach', () => {
    chosen = null
    clearLine()
    reach = reach === 3 ? 4.8 : reach === 4.8 ? 2 : 3
  })
  click('jump', () => {
    pressed.jump = true
  })
  click('run', () => {
    $('run').classList.toggle('on', (run = !run))
  })
  $('file').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    try {
      const data = JSON.parse(await f.text())
      if (data.creative !== creative) throw Error('请切换到对应的守城或自由模式')
      if (data.seed !== seed) throw Error('请使用同一个星球编号')
      const restored = await Passage.restore(data)
      if (confirm('使用载入的足迹替换现有山谷进度？')) useGame(restored)
    } catch (err) {
      alert(err.message)
    }
    e.target.value = ''
  }
  for (const [i, [name]] of designs.entries()) {
    const b = document.createElement('button')
    b.innerHTML = name + '<small>' + bill(i) + '</small>'
    b.dataset.k = i
    b.onclick = () => select(i)
    $('rack').insertBefore(b, $('rack').querySelector('[data-k="8"]'))
  }
  const pad = $('stick'),
    world = $('world')
  function move(e) {
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.x - r.width / 2,
      y = e.clientY - r.y - r.height / 2,
      d = max(r.width * 0.31, hypot(x, y))
    stickX = x / d
    stickZ = -y / d
    pad.firstElementChild.style.transform = 'translate(' + stickX * 34 + 'px,' + -stickZ * 34 + 'px)'
  }
  pad.onpointerdown = (e) => {
    if (stick != null) return
    pad.setPointerCapture(e.pointerId)
    stick = e.pointerId
    move(e)
  }
  pad.onpointermove = (e) => {
    if (stick === e.pointerId) move(e)
  }
  pad.onlostpointercapture = () => {
    stick = null
    stickX = stickZ = 0
    pad.firstElementChild.style.transform = ''
  }
  world.onpointerdown = (e) => {
    if (paused) return
    world.setPointerCapture(e.pointerId)
    drag.set(e.pointerId, {
      x: e.clientX,
      z: e.clientY,
      start: e.clientX,
      top: e.clientY,
      time: performance.now(),
      tap: drag.size === 0,
    })
    if (drag.size > 1) {
      origin = null
      for (const d of drag.values()) {
        d.tap = false
        d.line = false
      }
    }
  }
  world.onpointermove = (e) => {
    const q = drag.get(e.pointerId)
    if (!q) return
    const p = game.g.p,
      x = e.clientX,
      z = e.clientY
    if (q.tap && hypot(x - q.start, z - q.top) < 6) return
    if (plan && kind !== 8 && drag.size === 1 && (q.line || (q.tap && performance.now() - q.time > 270))) {
      q.line = true
      q.tap = false
      origin = pick(game.g, stats.range, innerWidth, innerHeight, q.start, q.top) ?? null
      chosen = pick(game.g, stats.range, innerWidth, innerHeight, x, z) ?? origin
      return
    }
    q.tap = false
    origin = null
    chosen = null
    if (drag.size === 1) {
      camera.yaw = (camera.yaw ?? p.yaw) + (x - q.x) * 0.006
      camera.pitch = clamp((camera.pitch ?? p.pitch) + (z - q.z) * 0.004, -0.12, 1.13)
    } else {
      const b = Array.from(drag.values()).find((a) => a !== q)
      camera.range = clamp(((camera.range ?? p.range) * dist(q, b)) / max(1, dist({ x, z }, b)), 2.65, 13)
    }
    q.x = x
    q.z = z
  }
  world.onpointerup = (e) => {
    if (!plan || !drag.get(e.pointerId)?.tap) return
    const i = pick(game.g, stats.range, innerWidth, innerHeight, e.clientX, e.clientY)
    if (i != null) {
      origin = null
      chosen = i
    }
  }
  world.onpointercancel = () => {
    origin = null
    chosen = null
    queue = []
  }
  world.onlostpointercapture = (e) => drag.delete(e.pointerId)
  world.onwheel = (e) => {
    camera.range = clamp((camera.range ?? game.g.p.range) * Math.exp(e.deltaY * 0.001), 2.65, 13)
  }
  window.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Escape' && !e.repeat) {
      if (paused) close()
      else if (plan) setPlan(false)
      else journal()
      return
    }
    if (paused || lost) return
    if (e.code === 'Space') e.preventDefault()
    keys[e.code] = 1
    if (e.repeat) return
    if (e.code === 'KeyB') setPlan(!plan)
    if (e.code === 'KeyM') atlas()
    if (e.code === 'KeyE') use()
    if (e.code === 'KeyR' && plan) $('turn').click()
    if (e.code === 'KeyF' && plan) $('reach').click()
    if (e.code === 'Space') pressed.jump = true
    if (plan && /^Digit[1-9]$/.test(e.code)) select(+e.code.slice(-1) - 1)
  }
  window.onkeyup = (e) => delete keys[e.code]
  window.onblur = reset
  window.onpagehide = save
  document.onvisibilitychange = () => {
    if (document.hidden) {
      reset()
      save()
    }
    last = performance.now()
  }
}
function hud(v) {
  const g = game.g,
    p = g.p,
    flow = tide(g),
    a = action(g)
  const zone =
    interior(p.x, p.z)?.name ||
    (p.z > 24 ? '风铃山驿' : p.z < -23 ? '南坡古道' : abs(p.x) < 7 ? '长灯河' : p.x > 0 ? '东织街' : '西粮市')
  write(
    'place',
    zone +
      '　' +
      (g.live
        ? flow.stage + ' ' + flow.left + 's'
        : g.result
          ? '退潮 · ' + g.result.score + '/6'
          : contracts[min(g.round, 3)][0]),
  )
  write(
    'census',
    creative
      ? '自由模式 · 无限材料'
      : plan
        ? '木材 ' + g.wood + '　石料 ' + g.stone
        : '水位 ' +
          flow.h.toFixed(1) +
          ' m　' +
          (g.live ? '保货 ' + g.cargo.filter((a) => !a.lost).length + '/3' : '第 ' + g.day + ' 日'),
  )
  hide('craft', g.flying || g.aloft > 0 || (g.river && g.pack === 0))
  hide('jump', g.flying || g.aloft > 0 || (g.river && g.pack === 0))
  hide('run', g.flying || g.aloft > 0 || (g.river && g.pack >= 0))
  hide('stick', g.flying || g.aloft > 0)
  hide('weather', !g.river || a?.type !== 'bell' || g.live || g.round || g.result || plan)
  if (g.river) write('weather', '换汛 · ' + storms[g.weather][0])
  hide('hurry', !g.live || plan)
  write('hurry', speed === 1 ? '守候 ×4' : '恢复 ×1')
  hide('use', !a && !g.job)
  write(
    'use',
    g.job
      ? '进行中 · ' + round((g.job.age / g.job.total) * 100) + '%'
      : a?.type === 'bell' && confirmBell > g.tick
        ? '确认迎洪'
        : a?.label || '',
  )
  const msg = g.tick < g.noticeEnd ? g.notice : !plan ? warning(g) : ''
  hide('hint', !msg)
  write('hint', msg)
  const objective =
    mark ||
    (!g.flying && ready(g) && !g.live && g.result && dist(p, landing) > 3
      ? { ...landing, name: '云舟' }
      : null) ||
    (g.river && !g.round && g.pack === 0 && dist(p, mill) > 4 ? mill : null) ||
    (g.river && !g.round && g.result && g.harvest === 'wet' && dist(p, goods[0]) > 2.5
      ? { ...goods[0], name: '晾谷架' }
      : null) ||
    (!g.live && !g.result && (!g.met || p.z < -20) && dist(p, bell) > 3.16
      ? { ...bell, name: '桥西铜钟' }
      : null) ||
    (g.river &&
    g.met &&
    !g.round &&
    !g.result &&
    !g.live &&
    !g.delivered &&
    g.pack < 0 &&
    dist(p, g.cargo[0]) > 2.5 &&
    !g.events.some((e) => e.type === 'grain')
      ? { ...g.cargo[0], name: '谷车' }
      : null)
  hide('bearing', !objective || plan)
  if (objective) {
    const d = dist(p, objective),
      angle = Math.atan2(objective.x - p.x, objective.z - p.z) - p.yaw
    write(
      'bearing',
      '↑↗→↘↓↙←↖'[((round((angle * 4) / Math.PI) % 8) + 8) % 8] +
        '　' +
        objective.name +
        ' ' +
        round(d) +
        ' m',
    )
    if (d < 2.1) mark = null
  }
  if (v) {
    write(
      'bill',
      queue.length
        ? '余 ' + queue.length + ' 格 · 移动停止'
        : (v.cells.length > 1 ? v.cells.length + ' 格 · 木 ' + v.wood + ' 石 ' + v.stone + '　' : '') +
            (v.error || (kind === 0 ? '长按拖线 · 连封低口' : designs[kind][3])),
    )
    write('turn', '旋转 ' + ['北', '东', '南', '西'][turn])
    write('reach', chosen != null ? '跟随' : reach + ' 米')
    $('placeIt').disabled = !!v.error || !!g.job
    write('placeIt', g.job ? '施工中' : kind === 8 ? '收回' : '落锤')
  }
}
function loop(now) {
  requestAnimationFrame(loop)
  if (lost || paused || document.hidden) return
  const g = game.g,
    dt = min(0.133, (now - last) / 1000)
  if (
    g.live ||
    g.job ||
    stick !== null ||
    drag.size ||
    Object.keys(keys).length ||
    Object.keys(pressed).length ||
    plan ||
    g.people.some((a) => a.walk) ||
    !g.p.grounded
  )
    idleSince = now
  if (dt < (now - idleSince > 2800 ? 0.031 : 0.015)) return
  if (now > last && (g.live || (!g.flying && hypot(g.p.vx, g.p.vz) > 0.32)))
    samples[frames++ % samples.length] = now - last
  last = now
  acc += dt * 60 * speed
  const w = innerWidth,
    h = innerHeight,
    canvas = $('world')
  if (oldWidth !== w || oldHeight !== h) {
    const scale = min(devicePixelRatio, 1.75, 1360 / max(w, h))
    canvas.width = round(w * scale)
    canvas.height = round(h * scale)
    oldWidth = w
    oldHeight = h
  }
  while (acc >= 1) {
    const x = stickX + (keys.KeyD || 0) - (keys.KeyA || 0),
      z = stickZ + (keys.KeyW || 0) - (keys.KeyS || 0)
    if (x || z || keys.ArrowLeft || keys.ArrowRight) {
      chosen = null
      clearLine()
    }
    if (!g.job && queue.length && plan) pressed.place = queue.shift()
    const alert = g.alerted,
      job = g.job
    if (x || z || pressed.jump || pressed.use || pressed.place || !g.live) speed = 1
    if (keys.ArrowLeft || keys.ArrowRight)
      camera.yaw = (camera.yaw ?? g.p.yaw) + 0.035 * ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0))
    const prior = g.revision,
      live = g.live,
      flight = g.flying
    game.drive({
      ...camera,
      x: clamp(x, -1, 1),
      z: clamp(z, -1, 1),
      run: run || keys.ShiftLeft || keys.ShiftRight,
      ...pressed,
    })
    if (pressed.place && !g.job) queue = []
    if (job?.type === 'build' && !g.job && prior === g.revision) queue = []
    if (job?.type === 'carry' && !g.job && g.pack === 0 && g.river && !drag.size && stats?.range < 2) {
      camera.pitch = 0.62
    }
    if (
      (!alert && g.alerted) ||
      (!g.live && live) ||
      (g.events?.at(-1)?.tick === g.tick && g.events.at(-1).type === 'road')
    ) {
      speed = 1
      acc = min(1, acc)
    }
    if (g.flying && !flight) {
      camera.yaw = Math.PI
      camera.pitch = 0.72
      camera.range = 12
    }
    pressed = {}
    dirty = true
    acc--
    if ((job && !g.job) || prior !== g.revision || live !== g.live || g.tick - lastSave >= 900) save()
  }
  if (lost) return
  const v = preview()
  stats = draw(g, w, h, v)
  hud(v)
  if (params.has('inspect'))
    window.valley = {
      stats,
      tick: g.tick,
      day: g.day,
      weather: g.weather,
      wood: g.wood,
      stone: g.stone,
      player: { ...g.p },
      action: action(g)?.type,
      builds: Object.keys(g.structures).length,
      live: g.live,
      preview: v,
    }
}
function button(title, fn) {
  const b = document.createElement('button')
  b.textContent = title
  b.onclick = fn
  $('load').append(b)
}
function download() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(game.export())], { type: 'application/json' }))
  a.download = 'Valley-' + game.g.tick + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 6000)
}
async function recover() {
  if (lost) return
  lost = true
  reset()
  hide('playfield')
  hide('shade')
  hide('load', false)
  write('load', '画面中断 · 已停表，正在保留进度')
  const ok = game && (await save())
  write('load', ok ? '进度已保存 · 重新连接画面' : '画面中断 · 请先导出足迹')
  if (game) button('导出足迹', download)
  button('重建画面', () => location.reload())
  button('改用 WebGL2', () => {
    const url = new URL(location.href)
    url.searchParams.set('backend', 'webgl2')
    location.replace(url)
  })
  if (ok)
    try {
      const last = Number(sessionStorage.getItem('valley.retry'))
      if (Date.now() - last > 60000) {
        sessionStorage.setItem('valley.retry', String(Date.now()))
        location.reload()
      }
    } catch {}
}
async function start() {
  const canvas = $('world')
  const dev = await device(canvas, params.get('backend'), recover)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    recover()
  })
  if (lost) return
  draw = scene(dev, seed)
  function enter(b) {
    if (lost) return
    game = b
    controls()
    last = performance.now()
    hide('load')
    if (temporary) tell(game.g, '临时游玩 · 离开前请导出足迹')
    loop(last + 19)
  }
  const guest = () => {
    temporary = true
    enter(new Passage(seed, creative))
  }
  let b
  try {
    b = await vault.load()
  } catch {
    write('load', '无法安全读回进度，原档已保留。')
    button('重试', () => location.reload())
    button('临时游玩 · 不覆盖', guest)
    return
  }
  if (vault.rescued) {
    write('load', '最近一次存档异常，找到上一份完整进度。')
    button('恢复并继续存档', () => {
      vault.locked = false
      enter(b)
    })
    button('仅查看 · 不覆盖', () => {
      temporary = true
      enter(b)
    })
    return
  }
  enter(b ?? new Passage(seed, creative))
}
start().catch((e) => {
  console.error(e)
  write('load', '山谷加载失败 · ' + e.message.slice(0, 120))
  const test = document.createElement('button')
  test.textContent = '尝试 WebGL2'
  test.onclick = () => {
    const url = new URL(location.href)
    url.searchParams.set('backend', 'webgl2')
    location.replace(url)
  }
  $('load').append(test)
})
