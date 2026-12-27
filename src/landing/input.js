import { closest, rest } from './journey.js'
import { clamp } from '../view/mesh.js'
export function controls(canvas, active) {
  const stick = document.querySelector('#stick'),
    nub = stick.firstElementChild
  const jump = document.querySelector('#leap'),
    sprint = document.querySelector('#dash')
  const keys = new Set(),
    look = new Map()
  const live = rest()
  let joy = -1,
    dx = 0,
    dz = 0,
    boost = -1,
    extended = false
  function neutral() {
    dx = dz = 0
    extended = false
    joy = -1
    boost = -1
    live.extra = false
    live.jump = false
    live.use = false
    live.build = false
    keys.clear()
    look.clear()
    nub.style.transform = ''
    sprint.classList.remove('on')
  }
  function move(e) {
    if (e.pointerId !== joy) return
    const box = stick.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2,
      y = e.clientY - box.top - box.height / 2
    const d = Math.hypot(x, y),
      r = box.width * 0.38
    extended = d > r * 1.5
    const k = clamp((d / r - 0.105) / 0.895) ** 1.36
    dx = (x / (d || 1)) * k
    dz = (-y / (d || 1)) * k
    nub.style.transform = 'translate(' + dx * r + 'px,' + -dz * r + 'px)'
  }
  stick.onpointerdown = (e) => {
    if (joy !== -1 || !active()) return
    joy = e.pointerId
    stick.setPointerCapture(joy)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture =
    stick.onpointercancel =
    stick.onpointerup =
      (e) => {
        if (e.pointerId === joy) {
          joy = -1
          extended = false
          dx = dz = 0
          nub.style.transform = ''
        }
      }
  function extra() {
    if (active() && !document.querySelector('#extra').hidden) {
      neutral()
      live.extra = true
    }
  }
  document.querySelector('#extra').onclick = extra
  function interact() {
    if (!active() || document.querySelector('#use').hidden) return
    neutral()
    live.use = true
  }
  document.querySelector('#use').onclick = interact
  function build() {
    const button = document.querySelector('#build')
    if (active() && !button.hidden) {
      if (button.classList.contains('braces')) neutral()
      live.build = true
    }
  }
  document.querySelector('#build').onclick = build
  jump.onpointerdown = (e) => {
    if (active()) {
      e.preventDefault()
      live.jump = true
    }
  }
  sprint.onpointerdown = (e) => {
    if (!active()) return
    boost = e.pointerId
    sprint.setPointerCapture(boost)
    sprint.classList.add('on')
  }
  sprint.onlostpointercapture =
    sprint.onpointercancel =
    sprint.onpointerup =
      (e) => {
        if (e.pointerId === boost) {
          boost = -1
          sprint.classList.remove('on')
        }
      }
  window.addEventListener('keydown', (e) => {
    if (
      !active() ||
      ![
        'KeyF',
        'KeyE',
        'KeyB',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ShiftLeft',
        'ShiftRight',
        'Space',
        'ArrowUp',
        'ArrowRight',
        'ArrowLeft',
        'ArrowDown',
      ].includes(e.code)
    )
      return
    e.preventDefault()
    if (e.code === 'KeyB') {
      if (!e.repeat) build()
      return
    }
    if (e.code === 'KeyF') {
      if (!e.repeat) extra()
      return
    }
    if (e.code === 'KeyE') {
      if (!e.repeat) interact()
      return
    }
    if (!e.repeat && e.code === 'Space') live.jump = true
    keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const held = (a, b) => +(keys.has(a) || keys.has(b))
  window.addEventListener('blur', neutral)
  canvas.addEventListener('pointerdown', (e) => {
    if (!active()) return
    canvas.setPointerCapture(e.pointerId)
    look.set(e.pointerId, { x: e.clientX, y: e.clientY })
  })
  const gap = () => {
    const [a, b] = look.values()
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  canvas.addEventListener('pointermove', (e) => {
    const p = look.get(e.pointerId)
    if (!p || !active()) return
    const x = e.clientX,
      y = e.clientY
    if (look.size > 1) {
      const before = gap()
      look.set(e.pointerId, { x, y })
      live.range = clamp((live.range * before) / gap(), closest, 8)
    } else {
      const ratio = 2.95 / Math.min(innerWidth, innerHeight)
      live.yaw = (live.yaw - (x - p.x) * ratio) % (2 * Math.PI)
      live.pitch = clamp(live.pitch - (y - p.y) * ratio * 0.65, -0.18, 1.24)
      look.set(e.pointerId, { x, y })
    }
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, (e) => look.delete(e.pointerId))
  canvas.addEventListener('wheel', (e) => {
    if (active()) live.range = clamp(live.range * Math.exp(e.deltaY * 0.001), closest, 8)
  })
  return {
    live,
    neutral,
    sample() {
      const x = dx + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
      const z = dz + held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')
      const cmd = { ...live, x, z, run: held('ShiftLeft', 'ShiftRight') || boost !== -1 || extended }
      live.extra = false
      live.jump = false
      live.use = false
      live.build = false
      return cmd
    },
  }
}
