// Local wind, breakers, footsteps and the pod's braking burn. Audio starts
// only after a gesture and lives outside the fixed-step simulation.
export function soundscape(offline = null) {
  let cursor = 0
  const now = () => (offline ? cursor : ctx.currentTime)
  let ctx,
    master,
    wind,
    water,
    feet = 0,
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
