// A display frame is independent of the 50 ms settlement and movement tick.
export const displayKey = 'tiny.civil.display.1'
export const qualities = ['auto', 'low', 'normal', 'high']
export function preferences(data, touch = false) {
  const n = Number(data?.sensitivity)
  return {
    limit: [30, 60, 0].includes(data?.limit) ? data.limit : touch ? 30 : 60,
    quality: qualities.includes(data?.quality) ? data.quality : 'auto',
    sensitivity: Number.isFinite(n) && n >= 40 && n <= 180 ? Math.round(n) : 100,
    reverse: data?.reverse === true,
    shoulder: data?.shoulder === true,
    meter: data?.meter === true,
  }
}
export function resolution(width, height, dpr, quality, scale, touch) {
  const cap = { auto: touch ? 1350 : 1600, low: 960, normal: 1350, high: 2160 }[quality]
  const ratio =
    Math.min(dpr, quality === 'high' ? 2 : 1.6, cap / Math.max(width, height)) *
    (quality === 'auto' ? scale : quality === 'low' ? 0.8 : 1)
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))]
}
export const turn = (dx, mouse, settings) =>
  (dx * 0.005 * (mouse ? 1 : -1) * (settings.reverse ? -1 : 1) * settings.sensitivity) / 100

// Keep the next deadline on its own timeline. Testing only the most recent
// interval can accidentally halve 60 Hz or waste every third 144 Hz refresh.
export class FrameClock {
  constructor() {
    this.reset()
  }
  reset() {
    this.next = 0
    this.since = null
    this.frames = 0
    this.good = 0
    this.scale = 1
    this.fps = 0
  }
  due(now, limit) {
    if (!limit) return true
    if (now + 1.2 < this.next) return false
    const step = 1000 / limit
    this.next = (!this.next || now - this.next > step ? now : this.next) + step
    return true
  }
  pause(keepDeadline = false) {
    if (!keepDeadline) this.next = 0
    this.since = null
    this.frames = 0
    this.good = 0
  }
  present(now, profile) {
    if (this.since == null) {
      this.since = now
      return false
    }
    this.frames++
    const ms = now - this.since
    if (ms < 1250) return false
    this.fps = (this.frames * 1000) / ms
    this.frames = 0
    this.since = now
    if (profile.quality === 'auto') {
      const fraction = this.fps / (profile.limit || 60)
      if (fraction < 0.86) {
        this.scale = Math.max(0.58, this.scale - (fraction < 0.6 ? 0.14 : 0.07))
        this.good = 0
      } else if (fraction >= 0.965) {
        if (++this.good >= 3) {
          this.scale = Math.min(1, this.scale + 0.045)
          this.good = 0
        }
      } else this.good = 0
    }
    return true
  }
}

// Only render the in-between pose. Input, collision, hydrology and save data
// always see the authoritative tick. Mouse orbit must never be interpolated.
const channels = ['x', 'y', 'z', 'step', 'climb', 'immersion', 'impact', 'angle']
export function remember(g) {
  return { world: g, drone: g.drone, tick: g.tick, pose: { ...(g.drone ? g.d : g.p) } }
}
export function inBetween(g, prev, alpha) {
  if (
    !prev ||
    prev.world !== g ||
    prev.drone !== g.drone ||
    g.tick !== prev.tick + 1 ||
    alpha >= 1 ||
    g.voyage?.lift ||
    g.voyage?.end
  )
    return g
  const key = g.drone ? 'd' : 'p',
    p = g[key],
    old = prev.pose
  if (Math.hypot(p.x - old.x, p.z - old.z) > (g.drone ? 12 : 2) || Math.abs(p.y - old.y) > 2) return g
  const pose = { ...p }
  for (const k of channels) {
    if (p[k] === old[k] || !Number.isFinite(p[k])) continue
    const a = old[k] ?? 0
    const diff = p[k] - a
    pose[k] = a + (k === 'angle' ? Math.atan2(Math.sin(diff), Math.cos(diff)) : diff) * alpha
  }
  return { ...g, [key]: pose, tick: prev.tick + alpha }
}
