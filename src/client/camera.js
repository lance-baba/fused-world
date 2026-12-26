import { clamp, cos, sin } from '../view/mesh.js'
const fields = ['zoom', 'orbit', 'polar', 'yaw', 'tilt', 'x', 'z']
const initial = { zoom: 0, orbit: 0.67, polar: 0.62, yaw: 0, tilt: 0.61, x: 0, z: 0 }
export function camera() {
  const now = { ...initial },
    to = { ...initial }
  let still = 0
  function aim(x, z, zoom = 0.62) {
    // Bring the inhabited cap into sight before crossing the horizon.
    Object.assign(to, { x, z, zoom, tilt: 0.61 })
    still = performance.now() + 6000
  }
  function zoomBy(d) {
    to.zoom = clamp(to.zoom + d)
    if (to.zoom < 0.05) to.zoom = 0
    still = performance.now() + 4500
  }
  function drag(dx, dy, second = false) {
    still = performance.now() + 6000
    if (to.zoom < 0.44) {
      to.orbit += dx * 0.007
      to.polar = clamp(to.polar + dy * 0.006, 0.015, 3.125)
    } else if (second) {
      to.yaw += dx * 0.008
      to.tilt = clamp(to.tilt + dy * 0.006, 0.13, 1.18)
    } else {
      const s = (Math.exp((0.7 - to.zoom) * 3.88) * 15) / Math.min(innerWidth, innerHeight)
      to.x = clamp(to.x - (cos(to.yaw) * dx + sin(to.yaw) * dy) * s, -17, 18)
      to.z = clamp(to.z - (cos(to.yaw) * dy - sin(to.yaw) * dx) * s, -16, 16)
    }
  }
  function advance(dt, auto) {
    if (auto && to.zoom === 0 && performance.now() > still) to.orbit += dt * 0.032
    if (to.zoom > 0.22 && now.zoom < 0.44) {
      to.polar = 0.31
      to.orbit = to.yaw + Math.atan2(sin(to.orbit - to.yaw), cos(to.orbit - to.yaw))
      now.orbit = to.orbit + Math.atan2(sin(now.orbit - to.orbit), cos(now.orbit - to.orbit))
      if (Math.abs(to.orbit - to.yaw) > 0.008) to.orbit = to.yaw + (to.orbit - to.yaw) * Math.exp(-dt * 6)
    }
    for (const k of fields) {
      const target = k === 'zoom' && to.zoom > 0.22 && now.polar > 1.08 ? 0 : to[k]
      now[k] += (target - now[k]) * (1 - Math.exp(-dt * (k === 'zoom' ? 5 : 10)))
    }
  }
  function sample(t) {
    return [t, ...fields.map((k) => Math.round(now[k] * 10000) / 10000)]
  }
  function read(track, t) {
    let i = track.findIndex((a) => a[0] >= t)
    if (!track.length) return Object.assign(now, initial)
    if (i < 0) i = track.length - 1
    const b = track[i],
      a = track[Math.max(i - 1, 0)],
      f = clamp((t - a[0]) / (b[0] - a[0] || 1))
    fields.forEach((k, j) => (now[k] = a[j + 1] + (b[j + 1] - a[j + 1]) * f))
  }
  return { now, to, aim, zoomBy, drag, advance, sample, read }
}
