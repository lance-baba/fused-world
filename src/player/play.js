import { Session } from '../core/session.js'
import { plots } from '../core/basin.js'
import { camera } from '../client/camera.js'
import { building } from '../client/controls.js'
import { screenReader } from './eyes.js'
export const VERSION = 'rookie-1'
export function check(seen, response) {
  const r = response
  if (
    !r ||
    r.turn !== seen.turn ||
    !seen.tools.includes(r.op) ||
    !Number.isInteger(r.hold) ||
    r.hold < 9 ||
    r.hold > 60 ||
    typeof r.note !== 'string' ||
    r.note.length > 100 ||
    !Array.isArray(r.from) ||
    r.from.length > 6 ||
    r.from.some((n) => !Number.isInteger(n) || n < 0 || n > r.turn) ||
    !r.from.includes(r.turn)
  )
    throw Error('试玩动作无效')
  const keys = ['turn', 'op', 'note', 'hold', 'from']
  const kind = { try: 'lot', site: 'site', follow: 'person', inspect: 'home' }[r.op]
  if (kind) {
    if (!seen.targets.some((t) => t.kind === kind && t.ref === r.ref)) throw Error('目标不在眼前')
    keys.push('ref')
  }
  if (['spin', 'turn', 'pan'].includes(r.op)) {
    if (![r.dx, r.dy].every((n) => Number.isInteger(n) && Math.abs(n) <= 150)) throw Error('拖动超出限制')
    keys.push('dx', 'dy')
  }
  if (Object.keys(r).some((k) => !keys.includes(k))) throw Error('动作夹带未知字段')
}
// The input gateway is the sole writer of user intentions. No coordinates,
// plot ids, clock jumps or resource values are accepted from the player.
function press(ui, cam, picks, r, state, portrait) {
  const pick = picks.get(r.ref)
  const walk = () => Object.assign(ui, { screen: 'walk', selected: -1, follow: -1, inside: false })
  switch (r.op) {
    case 'land':
    case 'back':
    case 'out':
      walk()
      cam.visit(portrait)
      break
    case 'follow':
      ui.screen = 'follow'
      ui.follow = pick.id
      cam.follow(state.people[ui.follow])
      break
    case 'browse':
      walk()
      ui.screen = 'plots'
      cam.browse(portrait)
      break
    case 'try':
      ui.selected = pick.id
      break
    case 'confirm':
    case 'move': {
      const intent = building(state, ui.selected, r.op === 'move')
      walk()
      return intent
    }
    case 'inspect':
      ui.inside = true
      cam.inspect(...plots[pick.id])
      break
    case 'site':
      ui.inside = true
      cam.aim(...plots[pick.id], 0.77)
      break
  }
}
const round = (x) => Math.round(x * 10000) / 10000
export async function play(
  { seed, profile, variation, version, width = 960, height = 540, end = 1900 },
  ask,
) {
  if (
    !Number.isInteger(end) ||
    end < 1 ||
    end > 4200 ||
    ![width, height].every((x) => Number.isInteger(x) && x >= 320 && x <= 3840)
  )
    throw Error('试玩时长或画幅无效')
  const run = new Session(seed, version),
    cam = camera(() => Math.min(width, height))
  const ui = { screen: 'orbit', inside: false, selected: -1, follow: -1 }
  const observe = screenReader(width, height),
    cameraKeys = [],
    decisions = []
  const pilot = { version: VERSION, profile, variation, width, height, decisions }
  let news = []
  const sample = () => {
    const last = cameraKeys.at(-1),
      now = cam.sample(run.state.tick)
    if (!last || now.slice(1).some((x, i) => x !== last[i + 1]) || run.state.tick === end) {
      if (last && last[0] !== now[0] - 1) cameraKeys.push([now[0] - 1, ...last.slice(1)])
      cameraKeys.push(now)
    }
  }
  sample()
  while (run.state.tick < end) {
    if (decisions.length >= 340) throw Error('本局试玩次数已到上限')
    const turn = decisions.length,
      tick = run.state.tick
    const { seen, picks } = observe(run.state, cam.now, ui, news, turn)
    const reply = await ask(structuredClone(seen))
    check(seen, reply)
    const input = press(ui, cam, picks, reply, run.state, width < height)
    const { selected, follow } = ui
    decisions.push({ tick, seen, reply, selected, follow })
    news = []
    let eased = 0
    const dragTicks = Math.min(12, Math.round(reply.hold * 0.46))
    for (let i = 0; i < reply.hold && run.state.tick < end; i++) {
      news.push(...run.step(i ? null : input))
      if (reply.dx !== undefined && i < dragTicks) {
        const t = (i + 1) / dragTicks,
          next = t * t * (3 - 2 * t)
        cam.drag(reply.dx * (next - eased), reply.dy * (next - eased), reply.op === 'turn')
        eased = next
      }
      if (follow >= 0) {
        const p = run.state.people[follow]
        // Let the subject lead a few steps instead of sticking to the centre.
        cam.to.x += (p.x / 100 - cam.to.x) * 0.34
        cam.to.z += (p.z / 100 - cam.to.z) * 0.34
      }
      // Ease a new player's long gestures. Preserve short tracking movements.
      const jump = Math.abs(cam.to.zoom - cam.now.zoom)
      cam.advance(jump > 0.055 ? 0.024 : 0.052, false)
      for (const key of Object.keys(cam.now)) {
        const now = round(cam.now[key])
        cam.now[key] = Math.abs(now - cam.to[key]) < 0.0004 ? cam.to[key] : now
      }
      sample()
    }
  }
  return { ...run.export(cameraKeys), pilot }
}
