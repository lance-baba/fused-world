// Local synth. All audio is opt-in. No external audio URLs or API keys.
let ac,
  bus,
  breeze,
  last = 0
export function enabled() {
  return ac?.state === 'running'
}
export async function toggle() {
  if (!ac) {
    ac = new AudioContext()
    bus = ac.createGain()
    bus.gain.value = 0.25
    bus.connect(ac.destination)
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
      x = b.getChannelData(0)
    for (let i = 0; i < x.length; i++) x[i] = Math.random() - 0.5
    const src = ac.createBufferSource()
    src.buffer = b
    src.loop = true
    breeze = ac.createBiquadFilter()
    breeze.frequency.value = 400
    src.connect(breeze).connect(bus)
    src.start()
  } else if (enabled()) {
    await ac.suspend()
    return
  }
  await ac.resume()
  chime()
}
export function chime(f = 523, after = 0, d = 1.5) {
  if (!enabled()) return
  const o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + after
  o.frequency.value = f
  g.gain.setValueAtTime(0.001, t)
  g.gain.exponentialRampToValueAtTime(0.23, t + 0.045)
  g.gain.exponentialRampToValueAtTime(0.001, t + d)
  o.connect(g).connect(bus)
  o.start(t)
  o.stop(t + d)
}
export function air(rain) {
  if (!enabled() || ac.currentTime < last) return
  breeze.frequency.setTargetAtTime(rain ? 1400 : 280, ac.currentTime, 1)
  const i = Math.floor(ac.currentTime / 5) % 8
  chime([196, 220, 164.81, 146.83, 196, 164.81, 130.81, 146.83][i], 0, 4)
  chime([392, 440, 329.63, 293.66, 493.88, 392, 329.63, 440][i], 1.2, 3)
  last = ac.currentTime + 5
}
