import { crossings } from './grid.js'
import { platform, rim, laneWidth } from './frontier.js'
import { pad, deck, land, at, start, edge, blocked, bridge, arch, oldRoad } from './land.js'
import { lockFloor } from './lock.js'
import { streetFloor, fixture } from './ward.js'
import { clamp, sin, cos, PI } from '../view/mesh.js'
const { min, max, abs, hypot, atan2 } = Math
export const dt = 1 / 20
export function pilot() {
  const p = {
    ...start,
    y: land(start.x, start.z),
    yaw: 0.406,
    pitch: 0.166,
    range: 7.82,
    vx: 0,
    vz: 0,
    vy: 0,
    angle: 0.41,
    grounded: true,
    impact: 0,
    step: 0,
    swim: false,
  }
  return { p, d: { ...p, yaw: 0.17, pitch: 0.76, range: 315 }, drone: false, boost: 100 }
}
export function floor(g, x, z) {
  let y = streetFloor(x, z, deck(x, z, land(x, z, g.dig)))
  if (oldRoad(x, z)) y = max(8, y)
  if (bridge(z) && abs(x) < 63) y = max(y, 7 + 6.2 * cos((Math.round(x / 6) * PI) / 21))
  if (g.wall && abs(x) < 115 && abs(z - arch(x, g.wall.z)) < 5) y = max(y, g.wall.h)
  if (g.city)
    for (const n of crossings(g.city, x, z)) {
      const r = hypot(x - n.x, z - n.z)
      if (r < rim + 0.08) y = max(y, platform(g.city, n) + 0.19)
      if (n.parent >= 0 && r <= 88) {
        const b = g.city.nodes[n.parent],
          dx = b.x - n.x,
          dz = b.z - n.z,
          len = hypot(dx, dz)
        const along = ((x - n.x) * dx + (z - n.z) * dz) / len
        if (
          along >= rim &&
          along <= len - rim &&
          abs((x - n.x) * dz - (z - n.z) * dx) < laneWidth(g.city) * len
        ) {
          const start = platform(g.city, n)
          y = max(y, start + 0.34 + ((platform(g.city, b) - start) * (along - rim)) / (len - 2 * rim))
        }
      }
      if (r < (n.kind === 'garden' || n.kind === 'hub' ? 9.45 : 8.2))
        y = max(
          y,
          platform(g.city, n) +
            (n.kind === 'hub'
              ? 47
              : n.kind === 'home'
                ? 10 + 5 * Math.floor(n.people / 4)
                : n.kind === 'arch'
                  ? 35
                  : 15),
        )
    }
  if (g.voyage) {
    const r = hypot(x - pad.x, z - pad.z)
    if (r < 19) y = max(y, pad.y - Math.max(0, r - 14) * 0.53)
    if (r < 6.7) y = max(y, pad.y + (g.voyage.hull ? 30 : 13))
  }
  return g.dig === 1 ? lockFloor(x, z, y) : y
}
export function fly(g) {
  if (!g.drone) Object.assign(g.d, { x: g.p.x, z: g.p.z, yaw: g.p.yaw })
  g.drone = !g.drone
}
export function move(g, v, water) {
  const p = g.drone ? g.d : g.p
  const length = max(1, hypot(v.x, v.z)),
    air = v.fly && g.boost > 0
  const speed = (g.drone ? clamp(p.range * 0.61, 40, 200) : air ? 29 : p.swim ? 5 : v.run ? 10 : 4.8) / length
  const ux = (cos(p.yaw) * v.x + sin(p.yaw) * v.z) * speed,
    uz = (-sin(p.yaw) * v.x + cos(p.yaw) * v.z) * speed
  p.vx += (ux - p.vx) * 0.54
  p.vz += (uz - p.vz) * 0.54
  const x = clamp(p.x + p.vx * dt, -edge, edge),
    z = clamp(p.z + p.vz * dt, -edge, edge)
  if (g.drone) {
    p.x = x
    p.z = z
    return
  }
  if (hypot(ux, uz) > 0.1) {
    const a = atan2(ux, uz) - p.angle
    p.angle += atan2(sin(a), cos(a)) * 0.54
  }
  const valid = (x, z) =>
    !blocked(x, z) &&
    !fixture(x, z) &&
    floor(g, x, z) < max(p.y, water(g, x, z)) + (air ? 3.2 : g.city && v.run ? 1.5 : 1.1)
  const oldX = p.x,
    oldZ = p.z
  if (valid(x, p.z)) p.x = x
  if (valid(p.x, z)) p.z = z
  p.step += hypot(p.x - oldX, p.z - oldZ) * (v.run ? 2.8 : 4.1)
  if (v.jump && (p.grounded || p.swim)) p.vy = 8
  if (air) {
    p.vy += (18 - p.vy) * 0.24
    g.boost = max(0, g.boost - 5 * dt)
  } else if (p.grounded || p.swim) g.boost = min(100, g.boost + 12 * dt)
  p.vy = max(-18, p.vy - 18 * dt)
  p.y += p.vy * dt
  const ground = floor(g, p.x, p.z),
    h = water(g, p.x, p.z)
  p.swim = h > ground + 1.1 && p.y <= h - 0.8
  p.grounded = !p.swim && p.y <= ground
  p.impact = max(0, p.impact - 0.16)
  if (p.swim || p.grounded) {
    if (p.vy < -6) p.impact = 1
    p.y = max(ground, h - 0.8)
    p.vy = 0
  }
}
export function lens(g, aspect = 1, fixedAim) {
  const p = g.drone ? g.d : g.p
  let r = p.range
  const shoulder = Math.min(0.447, aspect * 0.255)
  if (!g.drone) {
    for (let t = 0.4; t < r; t += 0.24) {
      const x = p.x - sin(p.yaw) * cos(p.pitch) * t + cos(p.yaw) * shoulder * t
      const z = p.z - cos(p.yaw) * cos(p.pitch) * t - sin(p.yaw) * shoulder * t
      const y = p.y + 1.35 + 0.147 * t + sin(p.pitch) * t
      if (y < floor(g, x, z) + 0.24 || blocked(x, z) || fixture(x, z)) {
        r = max(0.55, t - 0.29)
        break
      }
    }
  }
  const shift = g.drone ? 0 : r * shoulder
  const aim = at(
    p.x + cos(p.yaw) * shift,
    g.drone ? (fixedAim ?? Math.max(g.level, land(p.x, p.z, g.dig))) : p.y + 1.31 + Math.min(1.1, r * 0.123),
    p.z - sin(p.yaw) * shift,
  )
  return {
    aim,
    eye: [
      aim[0] - r * sin(p.yaw) * cos(p.pitch),
      aim[1] + r * sin(p.pitch),
      aim[2] + r * cos(p.yaw) * cos(p.pitch),
    ],
  }
}
