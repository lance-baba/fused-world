import { seaFloor } from './shoal.js'
import { add, distance, tangent, nearbyObstacles, face } from './surface.js'
import { unit, cross, mul, plus, dot, sub, clamp } from '../view/mesh.js'

export const HZ = 60
export const heading = (n, f, a) => plus(mul(f, Math.cos(a)), mul(cross(f, n), Math.sin(a)))

export function walker(site) {
  const n = unit(site.n),
    f = tangent(n, site.f)
  return {
    tick: 0,
    radius: site.radius,
    n,
    f,
    r: site.sample(n).ground,
    v: 0,
    vx: 0,
    vz: 0,
    angle: 0,
    grounded: true,
    stride: 0,
    travel: 0,
    jumpQueue: 0,
    grace: 0,
    swim: false,
    impact: 0,
    zone: -1,
    found: 0,
    events: [],
  }
}

// Input samples are already quantised by the common recording boundary.
export function step(p, site, map, control) {
  const { x, z, run, jump, yaw } = control
  const dt = 1 / HZ
  const event = (type, which = -1) => p.events.push({ tick: p.tick + 1, type, which })
  if (jump) p.jumpQueue = 9
  if (p.grounded) p.grace = 6
  if (p.jumpQueue > 0 && p.grace > 0 && !p.swim) {
    p.v = 6.15
    p.grace = 0
    p.jumpQueue = 0
    p.grounded = false
    event('jump')
  }
  p.jumpQueue = Math.max(0, p.jumpQueue - 1)
  p.grace = Math.max(0, p.grace - 1)
  const speed = p.swim
    ? 2.25
    : run
      ? p.night?.vale?.boost || p.night?.wind?.road
        ? 8.15
        : p.night?.district?.sling && p.night.vale.load
          ? 7.45
          : 6.35
      : 3.48
  if (run && (x || z) && p.grounded && !p.swim && p.night?.wind?.road && !p.night.vale.boost)
    p.night.wind.road--
  const gain = speed / Math.max(1, Math.hypot(x, z))
  const tx = (x * Math.cos(yaw) + z * Math.sin(yaw)) * gain
  const tz = (z * Math.cos(yaw) - x * Math.sin(yaw)) * gain
  const acc = (p.swim ? 14 : p.grounded ? (x || z ? 29 : 38) : 11) * dt
  const amount = Math.min(1, acc / (Math.hypot(tx - p.vx, tz - p.vz) || 1))
  p.vx += (tx - p.vx) * amount
  p.vz += (tz - p.vz) * amount
  if (x || z) {
    const diff = Math.atan2(tx, tz) - p.angle
    p.angle += clamp(Math.atan2(Math.sin(diff), Math.cos(diff)) * 0.32, -0.27, 0.27)
  }
  const right = cross(p.f, p.n)
  // Re-normalising a stationary unit vector can alternate between two
  // neighbouring floats. Preserve exact rest without changing legacy trails.
  let next =
    site.groves && !p.vx && !p.vz
      ? p.n
      : unit(add(add(p.n, right, (p.vx * dt) / p.r), p.f, (p.vz * dt) / p.r))
  const k = face(next).k
  if (k !== p.zone) {
    p.zone = k
    p.colliders = nearbyObstacles(site, map, next)
    if (p.night) p.colliders.push(...p.night.nodes.slice(1))
  }
  // Ease the swimmer to the gunwale as the raft lifts. Resolve buildings
  // afterwards so a moving boat can never force the player into the barn.
  const flood = p.night?.storm,
    evac = flood?.evac
  if (evac?.lift && flood.status !== 'safe') {
    const d = distance(next, evac.n) * site.radius
    const reach = 1.69 * Math.min(1, evac.lift * 1.8)
    if (d < reach) {
      const away = d > 0.001 ? tangent(evac.n, sub(next, evac.n)) : cross(evac.f, evac.n)
      next = unit(add(evac.n, away, Math.min(d + 0.045, reach) / site.radius))
    }
  }
  if (p.night?.district)
    for (const a of p.night.district.homes) {
      const base = a.phase === 'settled' ? a.lot : a.phase === 'home' || a.phase === 'packing' ? a.old : null
      for (const o of p.night.launch?.people ? [base] : [base, a]) {
        if (!o || (a.walk && o === a)) continue
        const d = distance(next, o.n) * site.radius,
          reach = o === a ? (a.lift ? 1.49 : 0.61) : 1.31
        if (d < reach)
          next = unit(
            add(
              o.n,
              d > 0.0001 ? tangent(o.n, sub(next, o.n)) : o.f,
              Math.min(d + 0.09, reach) / site.radius,
            ),
          )
      }
    }
  for (const c of p.colliders) {
    if (c.key === 'visitor' && (p.night?.launch?.people || p.night?.storm?.evac)) continue
    if (p.night && (p.night.cut[c.id] || (p.night.empty[c.key] && c.key !== 'bush'))) continue
    const d = distance(next, c.n)
    if (d >= c.r / site.radius || (c.rock && p.r > site.sample(c.n).ground + 1.15)) continue
    const away = tangent(c.n, sub(next, c.n))
    next = unit(add(c.n, away, c.r / site.radius))
    const inward = Math.min(0, dot(away, right) * p.vx + dot(away, p.f) * p.vz)
    p.vx -= inward * dot(away, right)
    p.vz -= inward * dot(away, p.f)
  }
  const level = p.night?.tide?.level || 0,
    deck = p.night?.sea?.here && seaFloor(p, next, level)
  if (deck) next = deck.n
  let { ground, water } = site.sample(next, level)
  if (deck) {
    ground = deck.ground
    if (p.swim || p.r < ground - 0.15) {
      p.r = ground
      p.grounded = true
    }
  }
  const travelled = distance(next, p.n) * p.r
  // Tangent transport rather than polar coordinates. The right vector
  // never flips at a chart boundary or at either pole.
  p.f = tangent(next, p.f)
  p.n = next
  p.travel += travelled
  p.impact = Math.max(0, p.impact - dt * 4.2)
  if (p.grounded && ground >= p.r - 0.25) p.r = ground
  else {
    p.v = Math.max(-24, p.v - dt * (p.v > 0 ? 15.6 : 20.2))
    p.r += p.v * dt
  }
  const inWater = water - ground > 0.8 && p.r <= water - 0.74
  if (inWater && !p.swim) event('splash')
  p.swim = inWater
  if (p.swim) {
    p.r = water - 0.76
    p.v = 0
    p.grace = 0
    p.grounded = false
  } else if (p.r <= ground) {
    if (!p.grounded && p.v < -2) {
      p.impact = clamp(-p.v / 7)
      event('land')
    }
    p.r = ground
    p.v = 0
    p.grounded = true
  } else p.grounded = false
  if (p.grounded || p.swim) p.stride += travelled * (run ? 1.85 : 2.52)
  for (let i = 0; i < site.features.length; i++) {
    const area = site.features[i]
    if (!(p.found & (1 << i)) && distance(next, area.n) * site.radius < area.r + 0.65) {
      p.found |= 1 << i
      event('discover', i)
    }
  }
  p.tick++
}
