import { distance } from './surface.js'
import { lightAt } from './night.js'
// Local wind, breakers, footsteps and the pod's braking burn. Audio starts
// only after a gesture and lives outside the fixed-step simulation.
export function soundscape(offline = null) {
  let cursor = 0
  const now = () => (offline ? cursor : ctx.currentTime)
  let ctx,
    master,
    wind,
    water,
    stream,
    fire,
    feet = 0,
    call = -1,
    enabled = true
  function start() {
    if (!offline && !window.AudioContext) return
    if (!ctx) {
      ctx = offline || new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
        v = buffer.getChannelData(0)
      for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1
      function loop(freq) {
        const source = ctx.createBufferSource(),
          filter = ctx.createBiquadFilter(),
          g = ctx.createGain()
        source.buffer = buffer
        source.loop = true
        filter.type = 'lowpass'
        filter.frequency.value = freq
        g.gain.value = 0
        source.connect(filter).connect(g).connect(master)
        source.start()
        return g.gain
      }
      wind = loop(375)
      water = loop(1260)
      stream = loop(3540)
      fire = loop(731)
    }
    if (!offline) ctx.resume().catch(() => {})
  }
  function tone(f, end, length, level, offset = 0) {
    if (!ctx || !enabled) return
    const t = now() + offset,
      o = ctx.createOscillator(),
      g = ctx.createGain()
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(end, t + length)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(level, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    o.connect(g).connect(master)
    o.start(t)
    o.stop(t + length + 0.01)
  }
  function update(p, burn, wet) {
    if (!ctx) return
    const t = now()
    wind.setTargetAtTime(0.086 + burn * 0.74, t, 0.19)
    water.setTargetAtTime(0.014 + wet * (0.058 + 0.034 * Math.sin(t * 1.56)), t, 0.25)
    const s = p.night
    if (s) {
      const near = (key) => Math.max(0, 1 - distance(p.n, s.nodes.find((o) => o.key === key).n) * 17)
      const lit = s.lit && s.choice === 'camp' ? near('camp') : 0
      const night = lightAt(s)
      stream.setTargetAtTime(near('spring') * (0.054 + 0.009 * Math.sin(6 * t)), t, 0.16)
      fire.setTargetAtTime(lit * (0.131 + 0.04 * Math.sin(t * 9.7)), t, 0.12)
      const pulse = Math.floor(t * 3)
      if (pulse !== call) {
        call = pulse
        if (lit > 0.12 && pulse % 4 !== 0) tone(350 + (pulse % 11) * 51, 65, 0.059, 0.049 * lit)
        if (night > 0.5 && pulse % 11 === 2)
          for (let j = 0; j < 3; j++) tone(2940, 3290, 0.072, 0.009 * night, j * 0.118)
      }
    }
    const next = Math.floor(p.stride / Math.PI)
    if (next !== feet && p.grounded) tone(121, 45, 0.124, 0.069)
    feet = next
  }
  function on(play) {
    if (ctx) master.gain.setTargetAtTime(play && enabled ? 0.78 : 0, now(), 0.055)
  }
  return {
    start,
    on,
    update,
    seek: (t) => {
      cursor = t
    },
    toggle() {
      enabled = !enabled
      on(true)
      return enabled
    },
    event(e) {
      if (e.type === 'begin') {
        if (e.action === 'sleep')
          for (let i = 0; i < 6; i++)
            tone([220, 330, 415, 494, 330, 277][i], [220, 330, 415, 494, 330, 277][i], 2.8, 0.073, 0.68 * i)
        else if (e.action === 'water')
          for (let i = 0; i < 6; i++) tone(310 + 32 * i, 770, 0.11, 0.035, i * 0.109)
        else tone(508, 154, 0.116, 0.043)
      }
      if (e.type === 'strike') {
        tone(165, 41, 0.19, 0.13)
        tone(641, 277, 0.085, 0.071)
      }
      if (['berry', 'gather', 'salvage', 'fire', 'craft', 'pitch', 'patch', 'water'].includes(e.type)) {
        tone(523, 523, 0.52, 0.055)
        tone(784, 784, 0.64, 0.041, 0.105)
      }
      if (e.type === 'dawn')
        for (let i = 0; i < 4; i++)
          tone([392, 494, 587, 784][i], [392, 494, 587, 784][i], 1.78, 0.081, 0.18 * i)
    },
    signal() {
      for (let i = 0; i < 3; i++) tone([587, 880, 1174][i], [587, 880, 1174][i], 1.45, 0.067, i * 0.135)
    },
    impact() {
      tone(156, 27, 1.08, 0.51)
      tone(84, 20, 1.87, 0.32, 0.07)
    },
    touch() {
      tone(146, 38, 0.24, 0.11)
    },
  }
}
