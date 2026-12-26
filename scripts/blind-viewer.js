import { create, advance, raining } from '../src/core/basin.js'
import { createScene } from '../src/view/scene.js'
import { camera } from '../src/client/camera.js'

const $ = (id) => document.getElementById(id),
  cam = camera(),
  ratings = []
let scene,
  s,
  c,
  t,
  last,
  paused = true,
  finished = false,
  events,
  markIndex,
  offset
function fail(message) {
  paused = true
  $('counter').textContent = message
}
function reset() {
  c = CLIPS[ratings.length]
  offset = null
  t = c.start
  s = create(c.take.seed, 'river-1')
  last = 0
  events = c.take.actions.slice()
  markIndex = 0
  paused = false
  finished = false
  $('counter').textContent =
    '第 ' + (1 + Math.floor(ratings.length / 2)) + ' / 5 组　' + (ratings.length % 2 ? '乙' : '甲')
  $('buttons').hidden = false
  $('scoring').hidden = true
  $('pause').textContent = '暂停'
  render()
}
function render() {
  while (s.tick < Math.floor(t)) advance(s, events[0]?.tick === s.tick ? events.shift() : null)
  while (c.marks[markIndex + 1]?.[0] <= t) markIndex++
  cam.read(c.take.camera, t)
  const phase = t - s.tick
  if (!offset || offset.tick !== s.tick) {
    const next = structuredClone(s)
    if (next.tick < c.take.end) advance(next, events[0]?.tick === next.tick ? events[0] : null)
    offset = { tick: s.tick, next }
  }
  const people = s.people.map((p, i) => {
    const q = offset.next.people[i]
    return { ...p, x: p.x + (q.x - p.x) * phase, z: p.z + (q.z - p.z) * phase }
  })
  scene.frame({ ...s, people }, cam.now, t / 10, c.marks[markIndex][1])
  $('rain').style.opacity = raining(s) && cam.now.zoom > 0.46 ? 0.44 : 0
}
function frame(now) {
  requestAnimationFrame(frame)
  if (paused || document.hidden) {
    last = 0
    return
  }
  if (last) t = Math.min(c.take.end, t + Math.min(2, (now - last) / 100))
  render()
  last = now
  if (t >= c.take.end) {
    paused = true
    finished = true
    $('buttons').hidden = true
    $('scoring').hidden = false
  }
}
$('start').showModal()
for (const d of document.querySelectorAll('dialog')) d.oncancel = (e) => e.preventDefault()
$('begin').onclick = async () => {
  $('start').close()
  try {
    scene = await createScene($('scene'), null, fail)
    reset()
    requestAnimationFrame(frame)
  } catch (e) {
    fail(e.message)
  }
}
$('restart').onclick = $('again').onclick = reset
$('pause').onclick = () => {
  paused = !paused
  $('pause').textContent = paused ? '继续' : '暂停'
}
for (const b of $('rating').children)
  b.onclick = () => {
    if (!finished) return
    ratings.push(Number(b.textContent))
    offset = null
    if (ratings.length < CLIPS.length) reset()
    else {
      $('scoring').hidden = true
      $('end').showModal()
    }
  }
$('answer').oninput = () => ($('save').disabled = !$('answer').value.trim())
$('save').onclick = () => {
  const result = { version: 'P2-A', ratings, comment: $('answer').value }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(result)], { type: 'application/json' }))
  a.download = 'P2-' + crypto.getRandomValues(new Uint32Array(1))[0] + '.rating.json'
  a.click()
  $('done').textContent = '已请求保存，请把评分文件交还给组织者。'
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
