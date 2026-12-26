import { trailFilm } from '../landing/film.js'
import { playLanding } from '../landing/play.js'
import { reel } from './reel.js'
import { renderer } from './view.js'
import { RATE, DAY } from './world.js'
const $ = (s) => document.querySelector(s)
const canvas = $('#globe'),
  panel = $('#panel')
const params = new URLSearchParams(location.search)
const seed = Number(params.get('seed') || 42)
let landing,
  view,
  frame,
  pending = false,
  running = false,
  speed = 1,
  brush = 'raise',
  debt = 0,
  recenter = false,
  queued
const say = (text) => {
  $('#message').textContent = text
}
function play(value) {
  running = value
  $('#play').textContent = value ? 'Ⅱ' : '▶'
  debt = 0
}
function fail(error) {
  play(false)
  say(error.message || String(error))
}
const url = URL.createObjectURL(new Blob([CLOCK], { type: 'text/javascript' }))
const worker = new Worker(url)
URL.revokeObjectURL(url)
worker.onerror = fail
function request(msg) {
  if (pending) {
    if (msg.type !== 'time' && !queued) queued = msg
    return
  }
  pending = true
  worker.postMessage(msg)
}
function command(cmd) {
  if (frame) request({ type: 'command', mode: frame.mode, cmd, turn: frame.tick })
}
function open(mode) {
  if (mode === frame?.mode) return
  play(false)
  request({ type: 'open', seed, mode })
}
function tool(name) {
  brush = name
  for (const id of ['raise', 'lower']) $('#' + id).setAttribute('aria-pressed', String(id === name))
  say(name === 'raise' ? '点按星球抬升地面，试着围出海湾' : '点按山脊，看看海水从哪里进入')
}
function update(reset = false) {
  const { mode, seen, tick, sea, revision } = frame
  if (reset) {
    for (const id of ['survival', 'sandbox']) $('#' + id).setAttribute('aria-pressed', String(mode === id))
    $('#god').hidden = mode !== 'sandbox'
    $('#hand').hidden = mode === 'sandbox'
    $('#edges').hidden = true
    $('footer').hidden = false
    if (mode === 'sandbox') tool('raise')
  }
  $('#clock').textContent =
    '第 ' + (1 + Math.floor(tick / DAY)) + ' 日 · ' + Math.floor((tick % DAY) / RATE) + 's'
  $('#sea').textContent = '海面 ' + (sea / 10).toFixed(1) + ' m'
  $('#wood').textContent = mode === 'survival' ? '木料 ' + seen.wood : '改造 ' + revision + ' 次'
  if (mode !== 'survival') return
  const { wood, here, gauge } = seen
  $('#act').textContent = gauge ? '看潮标' : wood ? '立潮标' : '取木'
  $('#act').disabled = !gauge && (here.wet || (!wood && !here.timber))
  if (!$('#edges').hidden) return
  say(
    gauge
      ? (gauge.wet ? '海水没过了标记' : '潮标露出水面') +
          '　·　' +
          (running ? '观察下一次涨落' : '按 ▶ 继续观察')
      : here.wet
        ? '这里已被淹没，移动探针寻找陆地'
        : wood
          ? '在这里立下潮标，再看海水涨落'
          : here.timber
            ? '在金环处取木，试着立一根潮标'
            : '移动到有树的地方取木',
  )
}

worker.onmessage = ({ data }) => {
  pending = false
  if (data.error) {
    queued = null
    recenter = false
    fail(data.error)
    return
  }
  if (data.take) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data.take)], { type: 'application/json' }))
    a.download = 'last-land-' + data.take.mode + '-' + data.take.end + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  } else {
    view.set(data)
    if (!landing) {
      landing = playLanding(seed, view, params.has('inspect'))
      landing.prepare(data.surface)
    }
    if (recenter && frame?.probe !== data.probe) {
      view.home()
      recenter = false
    }
    frame = data
    update(data.reset)
    if (params.has('inspect'))
      window.land = {
        tick: data.tick,
        mode: data.mode,
        seen: data.seen,
        revision: data.revision,
        dry: data.dry,
        metrics: view.metrics,
      }
  }
  if (queued) {
    const next = queued
    queued = null
    if (next.type === 'command') {
      if (frame.reset || next.mode !== frame.mode) return
      next.turn = frame.tick
    }
    request(next)
  }
}
for (const mode of ['survival', 'sandbox']) $('#' + mode).onclick = () => open(mode)
for (const name of ['raise', 'lower']) $('#' + name).onclick = () => tool(name)
$('#lab').onclick = () => {
  if (!landing || landing.active()) return
  document.body.dataset.screen = 'lab'
  play(false)
  request({ type: 'open', mode: frame.mode, seed })
}
$('#overview').onclick = () => {
  play(false)
  if (pending) return
  landing.prepare()
}
$('#play').onclick = () => {
  $('#edges').hidden = true
  play(!running)
  update()
}
$('#speed').onclick = () => {
  speed = speed === 1 ? 4 : speed === 4 ? 12 : 1
  $('#speed').textContent = speed + '×'
}
$('#home').onclick = () => view?.home()
$('#plus').onclick = () => view?.scale(1.45)
$('#minus').onclick = () => view?.scale(1 / 1.45)
$('#act').onclick = () => {
  if (frame.marker) return view.home(frame.marker.id)
  command({ type: frame.seen.wood ? 'mark' : 'take' })
}
$('#hop').onclick = () => {
  const box = $('#edges')
  box.hidden = !box.hidden
  play(false)
  if (box.hidden) return update()
  say('')
  box.replaceChildren(
    ...frame.seen.adjacent.map((site, edge) => {
      const b = document.createElement('button')
      b.textContent =
        (site.wet ? '水' : site.timber ? '林' : site.ore ? '矿' : '地') + ' ' + site.height / 10 + 'm'
      b.onclick = () => {
        box.hidden = true
        recenter = true
        command({ type: 'hop', edge })
      }
      return b
    }),
  )
}
$('#book').onclick = () => {
  if (!frame) return
  play(false)
  update()
  $('#metric').textContent = view.metrics.backend + '　·　' + view.metrics.calls + ' 次绘制'
  panel.showModal()
}
$('#close').onclick = () => panel.close()
$('#save').onclick = () => request({ type: 'save' })
$('#load').onclick = () => $('#file').click()
$('#file').onchange = async (e) => {
  const f = e.target.files[0]
  if (!f) return
  panel.close()
  e.target.value = ''
  try {
    if (f.size > 16 * 1024 * 1024) throw Error('记录文件过大')
    request({ type: 'load', take: JSON.parse(await f.text()) })
  } catch {
    fail('无法读取记录')
  }
}

const points = new Map()
let dragged = false
function span() {
  const [p, q] = points.values()
  return Math.max(1, Math.hypot(p.x - q.x, p.y - q.y))
}
canvas.onpointerdown = (e) => {
  if (!frame || landing?.active()) return
  canvas.setPointerCapture(e.pointerId)
  dragged = points.size > 0
  points.set(e.pointerId, { x: e.clientX, y: e.clientY })
}
canvas.onpointermove = (e) => {
  const p = points.get(e.pointerId)
  if (!p) return
  const x = e.clientX,
    y = e.clientY
  if (points.size === 1) {
    if (!dragged && Math.hypot(x - p.x, y - p.y) < 4) return
    view.rotate(x - p.x, y - p.y)
    dragged = true
    points.set(e.pointerId, { x, y })
  } else {
    const d = span()
    points.set(e.pointerId, { x, y })
    view.scale(span() / d)
  }
}
canvas.onpointercancel = (e) => points.delete(e.pointerId)
canvas.onpointerup = (e) => {
  if (
    !points.delete(e.pointerId) ||
    dragged ||
    document.body.dataset.screen !== 'lab' ||
    frame.mode !== 'sandbox'
  )
    return
  const id = view.pick(e.clientX, e.clientY)
  if (id >= 0) command({ type: brush, id })
}
canvas.onwheel = (e) => {
  e.preventDefault()
  if (!landing?.active()) view?.scale(Math.exp(-e.deltaY * 0.0015))
}
let last = 0,
  paint = 0
function animate(t) {
  const dt = Math.min(t - last, 200)
  last = t
  if (landing?.active()) {
    landing.tick(t)
    requestAnimationFrame(animate)
    return
  }
  if (running && !document.hidden) {
    debt += dt * 0.001 * RATE * speed
    if (debt >= 1 && !pending) {
      const steps = Math.min(40, Math.floor(debt))
      debt -= steps
      request({ type: 'time', steps })
    }
  }
  if (frame && t - paint >= (points.size || running ? 15 : 48)) {
    paint = t
    const target = view.draw(t / 1000)
    const pin = $('#pin')
    pin.hidden = !target || frame.mode === 'sandbox'
    if (target) {
      pin.style.left = target.x + 'px'
      pin.style.top = target.y + 'px'
    }
  }
  requestAnimationFrame(animate)
}
document.addEventListener('visibilitychange', () => {
  last = performance.now()
  if (document.hidden) {
    play(false)
    if (frame) update()
  }
})
renderer(canvas, params.get('backend'), fail)
  .then((r) => {
    if (params.has('studio')) {
      document.body.dataset.screen = 'studio'
      worker.terminate()
      for (const node of document.querySelectorAll('header,nav,aside,#message')) node.hidden = true
      window.landStudio = reel(r)
      window.trailStudio = trailFilm(r)
      return
    }
    view = r
    open('survival')
    requestAnimationFrame(animate)
  })
  .catch(fail)
