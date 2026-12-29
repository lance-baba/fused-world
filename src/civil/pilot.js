import { topOf } from './height.js'
import { plot } from './district.js'
import { crossings } from './grid.js'
import { platform, rim, laneWidth } from './frontier.js'
import { pad, deck, land, at, start, edge, buildings, towns, bridge, arch, oldRoad } from './land.js'
import { lockFloor } from './lock.js'
import { streetFloor, fixture } from './ward.js'
import { clamp, sin, cos, PI } from '../view/mesh.js'
const { min, max, abs, hypot, atan2 } = Math
// The renderer owns the sector index. Never persist meshes with a save.
export const groves = new WeakMap()
const roofs = buildings.map((b) => plot(b).base + b.h + 2.1)
function obstacle(g, x, y, z) {
  return (fixture(x, z) && y < land(x, z) + 8) || groves.get(g)?.solid(x, y, z, g.p.x, g.p.z)
}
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
function terrain(g, x, z, top) {
  const y = land(x, z, g.dig)
  return groves.get(g)?.surface(x, z, y, top) ?? y
}
export function floor(g, x, z, top = g.p?.y + 1.8) {
  let y = streetFloor(x, z, deck(x, z, terrain(g, x, z, top)))
  if (g.mine && abs(x - g.mine.x) < 17 && abs(z - g.mine.z) < 17) {
    const a = abs(x - g.mine.x),
      b = abs(z - g.mine.z),
      r = hypot(a, b),
      base = land(g.mine.x, g.mine.z)
    if (r < 14.2) y = max(y, base + (r < 10.2 ? 4.4 : r < 12.2 ? 2.4 : 0.4))
    if (a < 6.83 && b < 5.33) y = max(y, base + 9.5)
    if (a < 2.73 && b < 3.23) y = max(y, base + 10.5)
  }
  if (towns.some((t) => abs(t.x - x) < 56 && abs(t.z - z) < 61)) {
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i]
      if (abs(b.x - x) < b.w + 0.23 && abs(b.z - z) < b.d + 0.23) y = max(y, roofs[i])
    }
  }
  for (const w of g.works || []) {
    if (w.type === 'cut' || w.type === 'dam' || abs(x - w.x) > 14 || abs(z - w.z) > 14) continue
    const u = abs(x - w.x),
      v = z - w.z,
      r = hypot(u, v)
    const base = deck(w.x, w.z, land(w.x, w.z))
    if (w.type === 'farm') {
      if (r < 11.25) y = max(y, base + 8.5 - 0.35 * r)
    } else if (r < 13.23) {
      y = max(y, base + 1)
      if (w.type === 'solar' && u < 7.75 && abs(v) < 7.55) y = max(y, base + 3.2)
      if (w.type === 'pump' && (hypot(u - 4.5, v) < 4.44 || (abs(u - 4.5) < 1.34 && v < 0 && v > -9.25)))
        y = max(y, base + (v < -3 ? 10.1 : 8.5))
    }
  }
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
      if (n.kind === 'arch') {
        // Open the middle of the gate. The two buttresses sit in rotated local space.
        const u = abs((x - n.x) * cos(0.31) - (z - n.z) * sin(0.31)),
          v = (x - n.x) * sin(0.31) + (z - n.z) * cos(0.31)
        if (hypot(u - 5.55, v) < 2.75 || hypot(u - 4, v - 6) < 1.4)
          y = max(y, platform(g.city, n) + topOf(g.city, n))
      } else if (r < (n.kind === 'garden' || n.kind === 'hub' ? 9.45 : 8.2))
        y = max(y, platform(g.city, n) + topOf(g.city, n))
    }
  if (g.voyage) {
    const r = hypot(x - pad.x, z - pad.z)
    if (r < 19) y = max(y, pad.y - Math.max(0, r - 14) * 0.53)
    if (r < 6.7) y = max(y, pad.y + (g.voyage.hull ? 30 : 13))
  }
  return g.dig === 1 ? lockFloor(x, z, y) : y
}
export function fly(g) {
  // A deferred takeoff must never survive a visit to the drone.
  delete g.p.grace
  delete g.p.buffer
  if (!g.drone) Object.assign(g.d, { x: g.p.x, z: g.p.z, yaw: g.p.yaw })
  g.drone = !g.drone
}
export function move(g, v, water) {
  const p = g.drone ? g.d : g.p
  const length = max(1, hypot(v.x, v.z)),
    air = v.fly && g.boost > 0 && !g.exhausted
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
  // Fixed 50 ms simulation steps. Allow a late tap just off a ledge, or
  // remember a slightly early one on descent. Neither grants a second jump.
  const supported = p.grounded || p.swim
  const jump = !!((v.jump || p.buffer) && (supported || (p.grace && !air)))
  if (jump || air) {
    if (p.grace) delete p.grace
    if (p.buffer) delete p.buffer
  } else {
    if (p.grace && !--p.grace) delete p.grace
    if (p.buffer && !--p.buffer) delete p.buffer
    if (v.jump && p.vy < 0) p.buffer = 3
  }
  if (hypot(ux, uz) > 0.1) {
    const a = atan2(ux, uz) - p.angle
    p.angle += atan2(sin(a), cos(a)) * 0.54
  }
  const oldX = p.x,
    oldZ = p.z
  // Sweep even the fastest jet in short steps. Keep the tangent when a wall blocks one axis.
  const distance = hypot(x - oldX, z - oldZ)
  let grip = 0
  if (distance > 0.0001 && p.grounded && !air && !jump) {
    const stone = terrain(g, x, z, p.y + 1.8),
      rise = stone - p.y
    if (rise > distance * 0.67 && abs(floor(g, x, z) - stone) < 0.001)
      grip = clamp((rise / distance - 0.67) * 2.4)
  }
  const pace = 1 - 0.69 * grip,
    steps = Math.ceil((distance * pace) / 0.23)
  const stepX = ((x - oldX) * pace) / max(1, steps),
    stepZ = ((z - oldZ) * pace) / max(1, steps)
  let base = p.y
  const valid = (u, w) => {
    if (obstacle(g, u, base, w)) return false
    const f = floor(g, u, w)
    if (f > max(base, water(g, u, w)) + (air ? 1.32 : g.city && v.run ? 1.5 : 1.1)) return false
    if (grip && f > base && abs(f - terrain(g, u, w, base + 1.8)) < 0.001) base = f
    return true
  }
  for (let j = 0; j < steps; j++) {
    if (stepX && valid(p.x + stepX, p.z)) p.x += stepX
    if (stepZ && valid(p.x, p.z + stepZ)) p.z += stepZ
  }
  if (p.x === oldX) p.vx = 0
  if (p.z === oldZ) p.vz = 0
  const moved = hypot(p.x - oldX, p.z - oldZ)
  p.climb = clamp((p.climb || 0) + clamp((moved > 0.001 ? grip : 0) - (p.climb || 0), -0.22, 0.22))
  p.step += moved * ((v.run ? 2.8 : 4.1) + p.climb * 2)
  if (jump) p.vy = 8
  if (air) {
    p.vy += (18 - p.vy) * 0.24
    g.boost = max(0, g.boost - 5 * dt)
    if (!g.boost) g.exhausted = true
  } else {
    if (!v.fly) g.exhausted = false
    if (p.grounded || p.swim) g.boost = min(100, g.boost + 12 * dt)
  }
  p.vy = max(-18, p.vy - 18 * dt)
  p.y += p.vy * dt
  const ground = floor(g, p.x, p.z),
    h = water(g, p.x, p.z)
  // Stay planted down a walkable ramp, but fall off a ledge normally.
  if (p.grounded && !air && !jump && p.y > ground && p.y - ground <= min(0.62, 0.17 + moved * 1.28))
    p.y = ground
  p.swim = h > ground + (p.swim ? 0.94 : 1.1) && p.y <= h - 0.8
  p.immersion = clamp((p.immersion || 0) + (p.swim ? 0.2 : -0.2))
  p.grounded = !p.swim && p.y <= ground
  if (supported && !jump && !air && !p.swim && !p.grounded) p.grace = 3
  p.impact = max(0, p.impact - 0.16)
  if (p.swim || p.grounded) {
    if (p.vy < -6) p.impact = 1
    p.y = p.swim ? h - 0.8 : ground
    p.vy = 0
  }
}
export function lens(g, aspect = 1, fixedAim, offset = false) {
  const p = g.drone ? g.d : g.p
  let r = p.range,
    lift = 0
  const shoulder = offset ? Math.min(0.447, aspect * 0.255) : 0
  const liftRate = offset ? 0.123 : Math.min(0.13, 0.092 / Math.sqrt(aspect))
  if (!g.drone) {
    for (let t = 0.4; t < r; t += 0.24) {
      const x = p.x - sin(p.yaw) * cos(p.pitch) * t + cos(p.yaw) * shoulder * t
      const z = p.z - cos(p.yaw) * cos(p.pitch) * t - sin(p.yaw) * shoulder * t
      const y = p.y + 1.31 + min(liftRate, 1.1 / r) * t + sin(p.pitch) * t
      const roof = floor(g, x, z, y + t * lift + 0.4)
      // On steep ground a short boom can push the pilot's back over the
      // whole screen. Lift its outer end over the slope before shortening.
      if (t < 3.95 && roof + 0.24 > y + t * lift && roof <= terrain(g, x, z, y + t * lift + 0.4) + 0.001) {
        lift = min(1.48, (roof + 0.25 - y) / t)
        r = min(r, 4.02)
      }
      if (y + t * lift < roof + 0.24 || (fixture(x, z) && y + t * lift < land(x, z) + 8)) {
        r = max(0.55, t - 0.29)
        break
      }
    }
  }
  const shift = g.drone ? 0 : r * shoulder
  const aim = at(
    p.x + cos(p.yaw) * shift,
    g.drone ? (fixedAim ?? Math.max(g.level, land(p.x, p.z, g.dig))) : p.y + 1.31 + Math.min(1.1, r * liftRate),
    p.z - sin(p.yaw) * shift,
  )
  return {
    aim,
    eye: [
      aim[0] - r * sin(p.yaw) * cos(p.pitch),
      aim[1] + r * (sin(p.pitch) + lift),
      aim[2] + r * cos(p.yaw) * cos(p.pitch),
    ],
  }
}
