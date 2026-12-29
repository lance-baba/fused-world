import { chapter, chapters, lessons, direction } from './guide.js'

const key = 'tiny.coach.1'
const card = document.querySelector('#coach'),
  copy = card.querySelector('span')
const highlight = document.createElement('style')
document.head.append(highlight)
let mode = '',
  topic = '',
  seen = {},
  target = '',
  until,
  timer,
  start,
  history = {}
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) history = saved
} catch {}
function mark(name) {
  if (mode === 'drill' || ['motion', 'swim', 'climb'].includes(mode)) return
  if (name === 'show') delete history[mode + '/skip']
  else history[mode + '/' + name] = true
  try {
    localStorage.setItem(key, JSON.stringify(history))
  } catch {}
}
function begin(id, g) {
  clearTimeout(timer)
  topic = id
  seen = {}
  until = 0
  const camera = g.drone ? g.d : g.p
  start = {
    camera,
    yaw: camera.yaw,
    pitch: camera.pitch,
    range: camera.range,
    step: g.p.step,
    boost: g.boost,
    skills: g.city?.skills.length,
    policy: g.city?.industry.policy,
  }
}
export function observe(g) {
  if (!topic || until) return
  if (topic === 'camera') {
    const camera = g.drone ? g.d : g.p
    if (camera !== start.camera) {
      Object.assign(start, { camera, yaw: camera.yaw, pitch: camera.pitch, range: camera.range })
    }
    if (Math.abs(camera.yaw - start.yaw) + Math.abs(camera.pitch - start.pitch) > 0.12) seen.turned = true
    if (Math.abs(camera.range - start.range) > start.range * 0.055) seen.zoomed = true
  }
  if (g.drone) return
  const p = g.p
  if (p.step > start.step + 2) seen.walk = true
  if (p.vy > 0 && !p.grounded && g.boost >= start.boost) seen.jump = true
  if (seen.jump && g.boost < start.boost) seen.jet = true
  start.boost = g.boost
  if (p.swim) seen.swam = true
  if (p.climb > 0.48) seen.climbed = true
}
export function learned(event) {
  seen[event] = true
}
export function handbook() {
  const practice =
    mode === 'drill'
      ? ''
      : '<section class="practice"><b>安全练习 · 原世界暂停</b><br><button data-id="try-motion">跳跃喷射</button><button data-id="try-swim">游过河</button><button data-id="try-climb">攀山</button></section>'
  return (
    '<div class="lessons"><header><strong>' +
    chapters[mode] +
    ' · 跟着做</strong><button data-id="guide-back">返回航图</button></header>' +
    '<small>选一课，在现场跟着金边做。点 × 可收起，随时从航图重学。</small>' +
    (mode === 'drill'
      ? ''
      : '<button data-id="lesson-auto"><b>自动提示 · ' +
        (history[mode + '/skip'] ? '已关闭' : '已开启') +
        '</b><small>点此切换。已完成的课程不会重复出现。</small></button>') +
    practice +
    Object.entries(lessons(mode))
      .map(
        ([id, [title, description]]) =>
          '<button data-id="lesson-' +
          id +
          '"><b>' +
          (history[mode + '/' + id] ? '✓ ' : '') +
          title +
          '　›</b><small>' +
          description +
          '</small></button>',
      )
      .join('') +
    '</div>'
  )
}
export function selectLesson(id, g) {
  if (id === 'auto') {
    const off = history[mode + '/skip']
    mark(off ? 'show' : 'skip')
    begin(off && !history[mode + '/start'] ? 'start' : '', g)
  } else if (id === 'dismiss') {
    mark('skip')
    begin('', g)
  } else if (Object.hasOwn(lessons(mode), id)) begin(id, g)
}
function glow(next) {
  if (next === target) return
  target = next
  highlight.textContent = next
    ? next
        .split(',')
        .map((t) => '#hud :is(#' + t + ',[data-id="' + t + '"])')
        .join(',') + '{outline:2px solid #ffe29c;outline-offset:1px;box-shadow:0 0 11px #ffd8836b}'
    : ''
}
const firstVisit = {
  science: 'science',
  factory: 'factory',
  policy: 'shifts',
  trains: 'train',
  utilities: 'station',
  projects: 'monument',
  plans: 'zones',
  waterworks: 'water',
  yard: 'yard',
  power: 'power',
  drop: 'relief',
  solar: 'supply',
  farm: 'supply',
  pump: 'supply',
}
export function coach(g, ctx) {
  const current = ctx.exercise || chapter(g, ctx.drill)
  if (current !== mode) {
    mode = current
    const auto = ctx.exercise || (mode === 'drill' ? 'drill' : 'start')
    begin(ctx.exercise || (history[mode + '/skip'] || history[mode + '/' + auto] ? '' : auto), g)
  }
  if (until && performance.now() > until) {
    topic = ''
    until = 0
    clearTimeout(timer)
  }
  if (!topic && !ctx.exercise && !ctx.drill && !history[mode + '/skip']) {
    const hint = firstVisit[ctx.tool]
    if (hint && !history[mode + '/' + hint] && !history[mode + '/visit-' + hint]) {
      mark('visit-' + hint)
      begin(hint, g)
    }
  }
  if (!topic || g.voyage?.end) {
    card.hidden = true
    glow('')
    return
  }
  observe(g)
  if (g.city) {
    if (start.skills < g.city.skills.length) seen.learned = true
    if (start.policy !== g.city.industry.policy) seen.shifted = true
  }
  const next = direction(g, topic, ctx, seen)
  const mission = mode === 'valley' && topic === 'start'
  card.classList.toggle('mission', mission)
  if (mission) {
    const step = g.mine ? 4 : !g.drone ? 1 : g.scan ? 3 : 2
    const label = ['', '勘测', '扫描', '选矿', '水工'][step] + '　' + step + ' / 4'
    const part = card.querySelector('.story small')
    if (part.textContent !== label) part.textContent = label
  }
  if (!until) {
    if (next.done && !ctx.exercise) {
      mark(topic)
      until = performance.now() + 4300
      // A paused city has no UI tick to clear the completion message.
      timer = setTimeout(() => {
        topic = ''
        until = 0
        card.hidden = true
        glow('')
      }, 4300)
    }
    const label = (next.done ? '✓ ' : mission ? '' : '✦ ') + next.text
    if (copy.textContent !== label) copy.textContent = label
    glow(next.target || '')
    card.hidden = false
  }
}
