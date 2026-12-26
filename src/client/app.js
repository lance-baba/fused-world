import { createScene } from '../view/scene.js'
import { clamp, hypot } from '../view/mesh.js'
import { pos } from '../view/planet.js'
import { RATE, CYCLE, create, names, plots, risk, place, quote, cost, raining, wet } from '../core/basin.js'
import { Session } from '../core/session.js'
import { icon } from './icons.js'
import { camera } from './camera.js'
import { offer, building, markerPoint, visibleHouses } from './controls.js'
import { cast, audition, moment, overlay } from './spectator.js'
import * as sound from './audio.js'
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search)
const markup = new WeakMap()
const html = (id, v) => {
  const el = $(id)
  if (markup.get(el) !== v) {
    el.innerHTML = v
    markup.set(el, v)
  }
}
const click = (id, fn) => ($(id).onclick = fn)
const screen = $('scene'),
  sheet = $('sheet'),
  cam = camera()
const worker = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })))
let lastPose,
  changedAt = 0,
  blockedSave = false,
  scene,
  state = create(42),
  busy = false,
  ready = false,
  dirty = true,
  review = null,
  pending = null,
  selected = -1,
  follow = -1,
  atHome = false,
  placing = false
let rate = 1,
  paused = false,
  queue = null,
  elapsed = 0,
  previous = 0,
  frameTime = 0,
  lastHud = 0,
  noticeTimer = 0,
  events = [],
  track = [],
  started = 0,
  hidden = false
let quality = 1,
  actionNote = '',
  lastSave = 0,
  lastTime = 0,
  fps = 0,
  frames = 0
const saveKey = 'tiny-planet.river-1',
  badge = $('marks')
const json = (a) => JSON.stringify(a)
function fail(msg) {
  ready = false
  $('load').className = 'fail'
  $('load').hidden = false
  $('load').textContent = '无法继续 · ' + String(msg).slice(0, 190)
  const b = document.createElement('button')
  b.textContent = '以 WebGL2 重新打开'
  b.onclick = () => (location.search = '?backend=webgl2')
  $('load').append(b)
}
function notify(text, ms = 3100) {
  clearTimeout(noticeTimer)
  $('note').textContent = text
  $('note').hidden = false
  noticeTimer = setTimeout(() => ($('note').hidden = true), ms)
}
function send(type, args = {}) {
  busy = true
  worker.postMessage({ type, ...args })
}
function select(id) {
  if (state.homes.includes(id) || state.jobs.length) return
  selected = id
  dirty = true
}
function closeCard() {
  atHome = false
  selected = follow = -1
  placing = false
  dirty = true
  html('card', '')
  $('card').hidden = true
}
function visit() {
  closeCard()
  cam.visit(innerWidth < innerHeight)
}
function snap() {
  const frame = cam.sample(state.tick)
  if (track.at(-1)?.[0] === state.tick) track.pop()
  if (
    !track.length ||
    frame.some((v, i) => i && Math.abs(v - track.at(-1)[i]) > 0.0005) ||
    state.tick - track.at(-1)[0] > 10
  )
    track.push(frame)
}
function exportTake(save = false) {
  if (!ready || review || pending || hidden) return
  snap()
  worker.postMessage({ type: 'export', save })
}
function accept(take, save) {
  take.camera = track.filter((f) => f[0] <= take.end)
  // Paused camera moves and the exported take share one point in time.
  if (!blockedSave) {
    try {
      localStorage.setItem(saveKey, json(take))
      lastSave = take.end
    } catch {
      if (!actionNote) {
        actionNote = '存储空间不足，请导出录制包'
        notify(actionNote)
      }
    }
  }
  if (!save) download(take, 'river')
}
function download(take, prefix) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json(take)], { type: 'application/json' }))
  a.download = prefix + '-' + take.seed + '-' + take.end + '.take.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
worker.onerror = (err) => fail(err.message)
worker.onmessage = ({ data: m }) => {
  if (m.take) {
    accept(m.take, m.save)
    return
  }
  busy = false
  if (m.error) {
    if (pending?.live) {
      blockedSave = true
      pending = null
      send('new', { seed: 42 })
      notify('存档无法读取，已启动临时世界')
      return
    }
    pending = null
    queue = null
    notify(m.error)
    return
  }
  lastPose = state
  changedAt = performance.now()
  state = m.state
  if (m.op === 'new') {
    events = []
    track = []
    lastSave = 0
    closeCard()
  }
  if (m.op === 'load') {
    elapsed = 0
    $('note').hidden = true
    if (!pending.live) {
      review = { take: pending.take, playing: true, pace: 1, quiet: false, back: { ...cam.now }, paused }
      $('seek').max = review.take.end
      closeCard()
    } else {
      events = m.events
      track = pending.take.camera
      lastSave = state.tick
      cam.read(track, state.tick)
      Object.assign(cam.to, cam.now)
    }
    pending = null
  }
  if (m.op === 'leave') {
    $('pilotBar').hidden = $('tapEcho').hidden = $('line').hidden = $('pace').hidden = true
    elapsed = 0
    Object.assign(cam.to, review.back)
    Object.assign(cam.now, review.back)
    paused = review.paused
    review = null
  }
  if (m.op === 'step') {
    events.push(...m.events)
    for (const e of m.events) {
      if (['built', 'flood', 'order', 'reserve', 'rain', 'clear'].includes(e.type)) {
        notify(e.text)
        sound.chime(e.type === 'built' ? 659 : 392)
        if (e.type === 'built') sound.chime(784, 0.2)
      }
    }
    snap()
    if (state.tick - lastSave >= 150 || m.events.some((e) => ['built', 'order', 'reserve'].includes(e.type)))
      exportTake(true)
  }
  if (review) {
    Object.assign(cam.to, cam.read(review.take.camera, state.tick))
    $('seek').value = state.tick
    $('time').textContent = (state.tick / RATE).toFixed(1) + ' s'
    if (state.tick >= review.take.end) review.playing = false
  }
  ready = true
  dirty = true
  if (m.op === 'new') exportTake(true)
}
function modal(content) {
  $('panel').innerHTML = content
  if (!sheet.open) sheet.showModal()
}
function promptBuild() {
  closeCard()
  placing = true
  cam.browse(innerWidth < innerHeight)
}
function order(a) {
  queue = a
  paused = false
  closeCard()
  dirty = true
}
function showResident(id) {
  closeCard()
  follow = id
  const p = state.people[id]
  cam.follow(p)
}
function stats() {
  const job = state.jobs[0],
    num = state.homes.filter((id) => !wet(state) || !risk(id)).length
  const text = job ? '运木 ' + job.delivered + '/' + job.logs.length : '安居 ' + num + '/8'
  return (
    '<span>第 ' +
    (1 + Math.floor(state.tick / CYCLE)) +
    ' 天</span><span>木 ' +
    state.wood.length +
    '</span><span>水 ' +
    state.water +
    '</span><span>' +
    text +
    '</span>'
  )
}
function mark(x, z, h, text, fn, lot = false) {
  const p = markerPoint(scene.project, x, z, h, innerHeight)
  if (!p) return
  const tag = lot ? 'lot' + x + '-' + z : text
  let b = [...badge.children].find((btn) => btn.dataset.key === tag)
  if (!b) {
    b = document.createElement('button')
    b.dataset.key = tag
    badge.append(b)
  }
  b.dataset.used = '1'
  b.hidden = false
  b.className = 'marker' + (lot ? ' lot' : '')
  b.style.left = clamp(p.x, lot ? 21 : 54, innerWidth - (lot ? 21 : 54)) + 'px'
  b.style.top = p.y + 'px'
  b.textContent = text
  b.onclick = fn
}
function hud() {
  const orbit = cam.to.zoom < 0.47
  $('movie').hidden = $('settings').hidden = !!review
  $('bar').hidden = !!review
  $('scrub').hidden = !review
  $('stats').hidden = orbit || !!review
  for (const btn of badge.children) btn.dataset.used = '0'
  if (review) {
    $('play').textContent = review.playing ? 'Ⅱ' : '▶'
    return
  }
  html('stats', stats())
  const back = placing || follow >= 0 || atHome
  html(
    'visit',
    back ? icon('back') + '返回' : orbit ? icon('visit') + '降落河湾' : icon('hammer') + '建造新家',
  )
  html('pause', icon(paused ? 'play' : 'pause'))
  html('tip', back ? '' : orbit ? '拖动旋转　·　双指缩放' : '点居民跟随　·　拖动平移')
  if (orbit) {
    if (cam.now.zoom < 0.32) mark(1, 0, 24, '✦ 第一片河湾', visit)
    return
  }
  if (placing) {
    plots.forEach(([x, z], i) => {
      if (!state.homes.includes(i)) mark(x, z, 0.73, i === selected ? '✓' : '+', () => select(i), true)
    })
    if (selected < 0) {
      $('card').hidden = true
      html('tip', '点 ＋ 试摆，确认后扣料')
    } else {
      const id = selected,
        { msg, canMove, moved } = offer(state, id)
      const label = msg || (moved ? '迁到这里' : '确认建造')
      $('card').hidden = false
      html(
        'card',
        '<b>' +
          place(id) +
          '</b>　木材 ' +
          cost(id) +
          ' · 清水 2<br>' +
          (risk(id) ? '靠近水源，水位四级会进水' : '远离河滩，涨水时更安全') +
          '<div class="row"><button id="place" class="gold" ' +
          (msg ? 'disabled' : '') +
          '>' +
          label +
          '</button>' +
          (canMove && !moved && !msg ? '<button id="move">迁居</button>' : '') +
          '</div>',
      )
      click('place', () => order(building(state, id)))
      if ($('move')) click('move', () => order(building(state, id, true)))
    }
  } else if (follow >= 0) {
    const p = state.people[follow]
    $('card').hidden = false
    const family = Math.floor(follow / 3),
      home = state.homes[family]
    html(
      'card',
      '<b>' +
        names[follow] +
        '</b>　' +
        (p.kind || '醒来') +
        '　·　第 ' +
        (family + 1) +
        ' 户<br>' +
        (home === undefined
          ? '暂住营地'
          : wet(state) && risk(home)
            ? '房屋进水 · 暂回营地'
            : '住在' + place(home)) +
        '　' +
        (p.load && p.kind !== '提水' ? '木料 #' + p.load : ''),
    )
  } else if (cam.now.zoom > 0.49) {
    if (jobActive()) {
      const j = state.jobs[0]
      mark(
        ...plots[j.id],
        3.55,
        wet(state) && risk(j.id) ? '等水退去' : '建造中 · ' + j.delivered + '/' + j.logs.length,
        () => cam.aim(...plots[j.id], 0.8),
      )
    } else if (!state.homes.length) mark(-4, 6, 0.78, '＋ 选址', promptBuild)
    else if (state.homes.some(risk) && wet(state))
      mark(...plots[state.homes.find(risk)], 3.7, '迁往高处', promptBuild)
  }
}
function jobActive() {
  return !!state.jobs.length
}
function settings() {
  const m = scene.metrics
  modal(
    '<h2>河湾手记</h2><p>24 位居民，8 户人家。靠河建屋更省木料，遇到四级水位会进水。到高处选址可以迁居。每轮雨季在第 70 秒左右开始。</p>' +
      '<p>点屋顶看近景，点居民跟随，双指捏合或滚轮缩放。近景双指同向拖动或右键环视。桌面按空格暂停。</p>' +
      '<p class="sub">世界 ' +
      state.seed +
      '　·　水位 ' +
      state.level +
      ' 级　·　' +
      (raining(state) ? '下雨' : '晴') +
      '<br>' +
      m.backend +
      '　' +
      fps +
      ' fps　' +
      m.width +
      ' × ' +
      m.height +
      '<br>' +
      m.calls +
      ' 次绘制　' +
      m.triangles +
      ' 三角形</p>' +
      '<div class="row"><button id="orbit">回到太空</button><button id="res">分辨率 ' +
      Math.round(quality * 100) +
      '%</button><button id="reserve">' +
      (state.protected ? '恢复林缘采伐' : '保护林缘') +
      '</button><button id="other">切换到 ' +
      (m.backend === 'WebGPU' ? 'WebGL2' : 'WebGPU') +
      '</button><button id="new">新的世界</button></div>' +
      '<p class="sub">一粒星球 P2 · 本机自动存档。保护林缘后仅采外围四棵树。</p>',
  )
  if (blockedSave) notify('旧存档已保留，临时世界请手动导出')
  if (m.why) {
    const p = document.createElement('p')
    p.textContent = 'WebGPU 不可用 · ' + m.why.slice(0, 100)
    $('panel').append(p)
  }
  click('orbit', () => {
    sheet.close()
    closeCard()
    cam.to.zoom = 0
  })
  click('reserve', () => {
    order({ type: 'reserve' })
    sheet.close()
  })
  click('res', () => {
    quality = quality === 1 ? 0.75 : quality === 0.75 ? 0.55 : 1
    sheet.close()
    dirty = true
  })
  click('other', () => {
    exportTake(true)
    setTimeout(() => (location.search = m.backend === 'WebGPU' ? '?backend=webgl2' : '?backend=webgpu'), 300)
  })
  click('new', () => {
    modal(
      '<h2>更换世界？</h2><p>当前进度会被替换。可先在制作室导出录制包。</p><button id="confirm">确认新建</button>',
    )
    click('confirm', () => {
      sheet.close()
      queue = null
      blockedSave = false
      send('new', { seed: crypto.getRandomValues(new Uint32Array(1))[0] || 1 })
      cam.to.zoom = 0
      paused = false
    })
  })
}
async function watch(profile) {
  const controller = new AbortController()
  const cancel = () => controller.abort()
  sheet.addEventListener('close', cancel, { once: true })
  modal('<h2>初见河湾</h2><p>正在这台设备上独立试玩……</p>')
  try {
    const take = await audition(state.seed, profile, controller.signal)
    if (!controller.signal.aborted && sheet.open) {
      startReview(take)
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      modal('<h2>试玩已停止</h2><p id="watchError"></p>')
      $('watchError').textContent = error.message
    }
  } finally {
    sheet.removeEventListener('close', cancel)
  }
}
function startReview(take) {
  pending = { take }
  send('load', { take })
  sheet.close()
}
function movie() {
  exportTake(true)
  modal(
    '<h2>初见河湾</h2><p>选一位 AI 新手，看一场独立试玩。用同一个世界从头开始，你的村庄留在原地。</p>' +
      cast +
      '<p class="sub">每次都会重新探索。可快进、隐藏感想或导出。</p><h2>星球制作室</h2><div class="row"><button id="export" class="gold">导出录制包</button><button id="import">只读回放</button></div><p class="sub">世界 ' +
      state.seed +
      '　·　' +
      (state.tick / 10).toFixed(1) +
      ' 秒　·　' +
      events.length +
      ' 项事件</p><div id="history"></div>',
  )
  for (const profile of ['scout', 'keeper']) click(profile, () => watch(profile))
  sheet.scrollTop = 0
  for (const e of events.slice(-12).reverse()) {
    const p = document.createElement('p')
    p.textContent = (e.tick / 10).toFixed(1) + ' s　' + e.text + (e.log ? '　木料 #' + e.log : '')
    $('history').append(p)
  }
  click('export', () => exportTake())
  click('import', () => $('file').click())
}
$('file').onchange = async () => {
  try {
    const file = $('file').files[0]
    if (!file) return
    if (file.size > 32 * 1024 * 1024) throw Error('文件超出 32 MB')
    const take = JSON.parse(await file.text())
    startReview(take)
  } catch (e) {
    sheet.close()
    notify('读取失败 · ' + e.message)
  } finally {
    $('file').value = ''
  }
}
click('dismiss', () => sheet.close())
sheet.addEventListener('close', () => (dirty = true))
for (const id of ['audio', 'movie', 'settings', 'plus', 'minus']) html(id, icon(id))
click('audio', async () => {
  await sound.toggle()
  html('audio', icon(sound.enabled() ? 'on' : 'audio'))
})
click('settings', () => {
  if (!review) settings()
})
click('movie', () => {
  if (!review) movie()
})
click('visit', () => {
  if (placing || follow >= 0 || atHome) {
    visit()
    return
  }
  if (cam.to.zoom < 0.47) {
    visit()
    return
  }
  if (jobActive()) {
    const j = state.jobs[0]
    cam.aim(...plots[j.id], 0.77)
    notify('木料运到后自动完工')
    return
  }
  if (state.homes.length === 8 && !state.homes.some(risk)) {
    notify('八户已安居，看看居民的生活吧')
    return
  }
  promptBuild()
})
click('pause', () => {
  paused = !paused
  dirty = true
  exportTake(true)
})
click('speed', () => {
  rate = rate === 1 ? 3 : rate === 3 ? 8 : 1
  html('speed', rate + '×')
})
function zoom(d) {
  if (review) return
  closeCard()
  cam.zoomBy(d)
}
click('minus', () => zoom(-0.15))
click('plus', () => zoom(0.15))
click('storeRun', () => {
  if (review?.take.pilot)
    download(review.take, 'AI-' + review.take.pilot.profile + '-' + review.take.pilot.variation)
})
click('thoughts', () => {
  if (review) {
    review.quiet = !review.quiet
    dirty = true
  }
})
click('pace', () => {
  if (review) {
    review.pace = review.pace === 1 ? 2 : review.pace === 2 ? 4 : 1
    dirty = true
  }
})
click('leave', () => {
  if (review && !review.exiting) {
    review.exiting = true
    review.playing = false
    send('leave')
  }
})
click('play', () => {
  if (!review || review.exiting) return
  if (state.tick === review.take.end) send('seek', { tick: 0 })
  review.playing = !review.playing
  dirty = true
})
$('seek').oninput = (e) => {
  if (!review || review.exiting) return
  review.playing = false
  send('seek', { tick: Number(e.target.value) })
}
onkeydown = (e) => {
  if (e.code === 'Space' && !sheet.open && !review) {
    e.preventDefault()
    $('pause').click()
  }
}
const pointers = new Map()
let tapped = false,
  origin
const dist = () => {
  const [a, b] = pointers.values()
  return hypot(a.x - b.x, a.y - b.y)
}
screen.oncontextmenu = (e) => e.preventDefault()
screen.onpointerdown = (e) => {
  if (review) return
  screen.setPointerCapture(e.pointerId)
  origin = { x: e.clientX, y: e.clientY }
  pointers.set(e.pointerId, origin)
  tapped = pointers.size === 1
}
screen.onpointermove = (e) => {
  const last = pointers.get(e.pointerId)
  if (!last) return
  const x = e.clientX,
    y = e.clientY,
    dx = x - last.x,
    dy = y - last.y,
    multi = pointers.size > 1,
    prev = multi ? dist() : 0
  if (hypot(x - origin.x, y - origin.y) > 5) tapped = false
  pointers.set(e.pointerId, { x, y })
  if (multi && prev > 8 && dist() > 8) zoom(Math.log(dist() / prev) * 0.43)
  if (!tapped) {
    if (follow >= 0) closeCard()
    cam.drag(dx, dy, multi || e.buttons === 2)
    dirty = true
  }
}
screen.onpointerup = (e) => {
  pointers.delete(e.pointerId)
  if (tapped && !review && cam.to.zoom >= 0.47 && !placing) {
    let best = 31,
      id = -1
    state.people.forEach((p, i) => {
      let a = scene.project(pos(p.x / 100, p.z / 100, 0.75)),
        d = hypot(a.x - e.clientX, a.y - e.clientY)
      if (a.shown && d < best) {
        id = i
        best = d
      }
    })
    if (id >= 0 && best < 17) showResident(id)
    else {
      const house = visibleHouses(scene.project, state, innerWidth, innerHeight).find(
        ({ q }) => hypot(q.x - e.clientX, q.y - e.clientY) < 24,
      )
      if (house) {
        closeCard()
        atHome = true
        cam.inspect(...plots[house.id])
      } else if (id >= 0) showResident(id)
    }
  }
  tapped = false
}
screen.onpointercancel = (e) => {
  pointers.delete(e.pointerId)
  tapped = false
}
screen.onwheel = (e) => {
  e.preventDefault()
  zoom(clamp(-e.deltaY * 0.001, -0.14, 0.14))
}
worker.addEventListener('error', () => {
  ready = false
})
window.addEventListener('resize', () => (dirty = true))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) exportTake(true)
  previous = 0
})
function draw(now) {
  requestAnimationFrame(draw)
  if (!ready || document.hidden || sheet.open) {
    previous = 0
    return
  }
  const dt = previous ? Math.min(0.25, (now - previous) / 1000) : 0
  previous = now
  if (!busy) {
    if (review?.playing || (!paused && !review)) elapsed += dt * (review ? review.pace : rate) * RATE
    if (queue || elapsed >= 1) {
      const count = Math.max(1, Math.min(24, Math.floor(elapsed)))
      elapsed = Math.max(0, elapsed - count)
      if (review) send('seek', { tick: Math.min(state.tick + count, review.take.end) })
      else send('step', { count, action: queue })
      queue = null
    }
  }
  if (!review) {
    if (follow >= 0) {
      const p = state.people[follow]
      cam.to.x = p.x / 100
      cam.to.z = p.z / 100
    }
    cam.advance(dt, !paused)
  }
  if (!dirty && now - frameTime < 15) return
  if (
    !dirty &&
    ((paused && !review) || (review && !review.playing)) &&
    !Object.keys(cam.now).some((k) => Math.abs(cam.now[k] - cam.to[k]) > 0.0001)
  )
    return
  frameTime = now
  frames++
  if (now - lastTime > 1000) {
    fps = Math.round((frames * 1000) / (now - lastTime))
    lastTime = now
    frames = 0
  }
  // Interpolate only the displayed pose. Keep the worker's snapshot immutable.
  let shown = state,
    tick = state.tick
  if ((review ? review.playing : !paused) && lastPose && lastPose.tick + 1 === state.tick) {
    const f = clamp((now - changedAt) * 0.01 * (review?.pace ?? rate))
    tick -= 1 - f
    shown = {
      ...state,
      people: state.people.map((p, i) => {
        const q = lastPose.people[i]
        return { ...p, x: q.x + (p.x - q.x) * f, z: q.z + (p.z - q.z) * f }
      }),
    }
  }
  const track = review?.take.pilot?.decisions
  const record = track && moment(track, tick)
  if (review) cam.read(review.take.camera, tick)
  scene.frame(shown, cam.now, tick / RATE, record?.selected ?? selected, quality)
  if (record || !$('pilotBar').hidden) overlay(review, record, tick, shown, scene.project)
  $('rain').style.opacity = raining(state) && cam.now.zoom > 0.46 ? 0.44 : 0
  sound.air(raining(state))
  if (dirty || now - lastHud > 70) {
    hud()
    for (const btn of badge.children) if (btn.dataset.used === '0') btn.hidden = true
    lastHud = now
  }
  $('load').hidden = true
  dirty = false
}
async function start() {
  scene = await createScene(screen, params.get('backend'), fail, params.has('studio'))
  const manual = params.has('inspect') || params.has('studio')
  if (manual) {
    let run, clip
    window.tp = {
      metrics: scene.metrics,
      load(data) {
        run = Session.read(data)
        clip = data
        return run.state.tick
      },
      shoot({ tick, view, who }) {
        const i = Math.floor(tick),
          s = run.at(i),
          frac = tick - i
        if (frac && i < clip.end) {
          const next = run.at(i + 1)
          s.people.forEach((p, j) => {
            for (const k of ['x', 'z']) p[k] += (next.people[j][k] - p[k]) * frac
          })
        }
        const c = cam.now
        cam.read(clip.camera, tick)
        if (view === 'valley') Object.assign(c, { zoom: 0.59, yaw: 0.18, tilt: 0.57, x: 0, z: 1 })
        if (view === 'orbit') Object.assign(c, { zoom: 0, orbit: 0.67 + tick * 0.003, polar: 0.62 })
        if (who >= 0)
          Object.assign(c, {
            zoom: 0.84,
            tilt: 0.91,
            yaw: 0.44,
            x: s.people[who].x / 100,
            z: s.people[who].z / 100,
          })
        const marks =
          view === 'player' && clip.pilot && who < 0 ? moment(clip.pilot.decisions, tick).selected : -1
        scene.frame(s, c, tick / RATE, marks)
        $('rain').style.animationPlayState = 'paused'
        $('rain').style.animationDelay = -tick / RATE + 's'
        $('rain').style.opacity = raining(s) && c.zoom > 0.46 ? 0.44 : 0
        $('load').hidden = true
      },
      show(zoom, t = 0, extra = {}) {
        const s = run ? run.at(t) : create(42)
        if (clip) cam.read(clip.camera, t)
        if (zoom != null) cam.now.zoom = zoom
        Object.assign(cam.now, extra)
        scene.frame(s, cam.now, t / RATE, -1)
        $('rain').style.opacity = raining(s) && cam.now.zoom > 0.46 ? 0.44 : 0
        $('load').hidden = true
      },
      state: () => state,
      view: () => cam.now,
    }
    if (params.has('studio')) {
      $('hud').hidden = true
      return
    }
  }
  let take
  try {
    take = JSON.parse(localStorage.getItem(saveKey))
  } catch {}
  if (take) {
    pending = { take, live: true }
    send('load', pending)
  } else send('new', { seed: 42 })
  requestAnimationFrame(draw)
}
start().catch((e) => fail(e.message))
