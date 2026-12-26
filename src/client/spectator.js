import { play } from '../player/play.js'
import { channel } from '../player/port.js'
import { cost, place, names, plots } from '../core/basin.js'
import { pos } from '../view/planet.js'

const $ = (id) => document.getElementById(id)
const title = { scout: '阿野', keeper: '予安' }
const portraits = [
  '<path d="M4 46Q10 33 19 34H28Q38 36 42 46" fill="#c66439"/><circle cx="23" cy="24" r="12" fill="#643c2a"/><path fill="#f4b47b" d="M14 23q10 2 15-5l4 7q-2 11-11 10-9-1-8-12"/><path fill="#a04e2a" d="M7 20Q12 4 26 8L37 17Z"/><path fill="#ffd678" d="M4 22Q25 14 43 18Q28 25 4 22"/><path stroke="#724b32" stroke-width="2" d="M21 25v2m8-3v2"/>',
  '<path fill="#27505b" d="M8 49Q15 28 28 33L39 48"/><circle cx="23" cy="24" r="13" fill="#382929"/><circle cx="31" cy="10" r="6" fill="#382929"/><path fill="#ffc893" d="M13 24q7-2 10-7l8 9q-4 11-11 9-8-1-7-11"/><path stroke="#603c33" stroke-width="2" d="M16 25v2m8-2v2"/><path stroke="#79caae" stroke-width="3" d="M15 14q11-5 19 4"/><path fill="#ffdc7a" d="M14 34l17-2-4 6Z"/>',
]
export const cast = ['scout', 'keeper']
  .map(
    (p, i) =>
      '<button class="guest" id="' +
      p +
      '"><svg viewBox="0 0 46 46" width="46" height="46">' +
      portraits[i] +
      '</svg><span>' +
      title[p] +
      '<small>' +
      (i ? '爱比较，更在乎住得稳' : '爱追着人看，敢试一试') +
      '</small></span><span>›</span></button>',
  )
  .join('')
export async function audition(seed, profile, signal) {
  const variation = crypto.getRandomValues(new Uint32Array(1))[0] || 1
  const url = URL.createObjectURL(new Blob([MIND], { type: 'text/javascript' }))
  const mind = new Worker(url)
  try {
    const opts = {
      seed,
      profile,
      variation,
      width: Math.max(320, Math.min(3840, innerWidth)),
      height: Math.max(320, Math.min(3840, innerHeight)),
    }
    const request = channel(mind, profile, variation)
    const error = new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(Error('取消试玩')), { once: true })
      mind.onerror = () => reject(Error('本机无法启动试玩'))
    })
    return await Promise.race([play(opts, request), error])
  } finally {
    mind.terminate()
    URL.revokeObjectURL(url)
  }
}
export function moment(track, tick) {
  let low = 0,
    high = track.length
  while (low + 1 < high) {
    const mid = (low + high) >> 1
    if (track[mid].tick <= tick) low = mid
    else high = mid
  }
  return track[low]
}
export function overlay(review, frame, tick, state, project) {
  const pilot = review?.take.pilot,
    on = !!pilot
  $('pilotBar').hidden = !on
  $('pace').hidden = !on
  $('tapEcho').hidden = $('line').hidden = true
  if (!on) return
  $('thoughts').textContent = title[pilot.profile] + ' · ' + (review.quiet ? '纯画面' : 'AI 试玩')
  $('thoughts').setAttribute('aria-pressed', String(!review.quiet))
  $('pace').textContent = review.pace + '×'
  if (review.quiet) return
  const { reply, selected, follow, seen } = frame
  const elapsed = tick - frame.tick
  let recent
  for (let i = seen.turn; i >= 0; i--) {
    const d = pilot.decisions[i]
    if (tick - d.tick >= 42) break
    if (d.reply.note) {
      recent = d
      break
    }
  }
  const thought =
    recent && tick - recent.tick < Math.min(42, 13 + recent.reply.note.length * 1.65) ? recent.reply.note : ''
  let detail = ''
  if (selected >= 0) detail = place(selected) + '　木材 ' + cost(selected) + ' · 清水 2'
  else if (follow >= 0) detail = names[follow] + '　' + (state.people[follow].kind || '醒来')
  else if (['confirm', 'move'].includes(reply.op))
    detail = seen.card?.moved || reply.op === 'move' ? '迁居' : '确认建造'
  else if (reply.op === 'browse') detail = '选一块地'
  const line = $('line')
  if (detail || thought) {
    line.hidden = false
    line.firstElementChild.textContent = detail
    line.lastElementChild.textContent = thought
  }
  if (elapsed < 7 && reply.ref) {
    const hit = seen.targets.find((t) => t.ref === reply.ref)
    const q =
      selected >= 0
        ? project(pos(...plots[selected], 0.73))
        : follow >= 0
          ? project(pos(state.people[follow].x / 100, state.people[follow].z / 100, 0.85))
          : null
    if (!q && (!hit || Math.abs(innerWidth / innerHeight - pilot.width / pilot.height) > 0.04)) return
    const dot = $('tapEcho'),
      u = elapsed / 7
    dot.hidden = false
    dot.style.left = (q?.x ?? (hit.x * innerWidth) / 1000) + 'px'
    dot.style.top = (q?.y ?? (hit.y * innerHeight) / 1000) + 'px'
    dot.style.opacity = 1 - u
    dot.style.transform = 'translate(-50%,-50%) scale(' + (0.48 + u * 1.1) + ')'
  }
}
