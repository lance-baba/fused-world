import { glowPoint, meadow, tuckedIn } from './camp.js'
import { lightAt, nearbyAction, bearing, receiving } from './night.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { Quaternion } from 'three/src/math/Quaternion.js'
import { camera } from '../view/lens.js'
import { Mesh, unit, cross, clamp, mul, plus } from '../view/mesh.js'
import { add, distance, tangent } from './surface.js'
import { heading } from './walk.js'
import { ensemble } from './hero.js'
import { ruins, motion, capsule } from './landmarks.js'
import { coast } from './coast.js'

export const IMPACT = 4.1,
  TOUCHDOWN = 5.75
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t, a, b) => {
  const u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const rotation = (n, r) =>
  new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3(...r), new Vector3(...cross(n, r)), new Vector3(...n)),
  )
const axis = (rot, x, y, z) => new Vector3(x, y, z).applyQuaternion(rot).toArray()
function safeRange(site, target, boom, requested, props = []) {
  // Contract the boom before a ridge, ruin or the hull can hide the player.
  for (let l = 0.36; l < requested; l += 0.19) {
    const e = add(target, boom, l),
      n = unit(e),
      r = Math.hypot(...e)
    const sample = site.sample(n)
    if (r < Math.max(sample.ground, sample.water) + 0.23) return Math.max(0.4, l - 0.19)
    for (const o of props) {
      if (
        (o.key === 'camp' || o.key === 'spring') &&
        distance(o.n, n) * 100 < o.r + 0.21 &&
        r < site.sample(o.n).ground + (o.key === 'camp' ? 2.26 : 1.68)
      )
        return Math.max(0.55, l - 0.19)
    }
    for (const o of site.obstacles)
      if (distance(o.n, n) * 100 < o.r + 0.24 && r < site.sample(o.n).ground + 5)
        return Math.max(0.6, l - 0.19)
  }
  return requested
}

export function flight(dev, site, map, land, initial, metrics) {
  const actors = ensemble(dev, site)
  const start = rotation(initial.n, initial.east)
  const u = new Float32Array(960)
  u.set([...cross(site.f, site.n), 0, ...site.f, 0], 48)
  const ground = coast(dev, site, map, land)
  const sky = document.querySelector('#air'),
    glow = document.querySelector('#glow')
  let boomLength = 0,
    oldHeight = -1,
    smoothedR,
    prior = 0
  let revision = -1,
    lamp,
    shoulder = 0,
    pair = 0,
    pairSide = 0
  dev.set('ruins', ruins(site))
  const skybox = new Mesh()
  skybox.rect(0, 0, 0, 2, 2, 2, 0, 11)
  dev.set('skybox', skybox)
  return function draw(p, control, time, t, w, h) {
    const dt = clamp(t - prior, 0, 0.1)
    prior = t
    const { n, f } = p
    const night = lightAt(p.night)
    const sleeping = p.night?.work?.type === 'sleep' ? p.night.work.elapsed / p.night.work.total : 0
    const rest = smooth(sleeping, 0, 0.27) * (1 - smooth(sleeping, 0.81, 1))
    const subject = p.night?.work?.target || (Math.hypot(p.vx, p.vz) < 0.32 && nearbyAction(p, map)?.target)
    const aimDelta = subject ? bearing(p, subject.n) - control.yaw : 0
    // Ease into an over-the-shoulder view only when looking at something in reach.
    const angle = subject
      ? clamp((Math.cos(aimDelta) - 0.68) * 4) * clamp(1 - Math.abs(Math.sin(aimDelta)) * 2.1)
      : 0
    const shoulderSide = subject?.key === 'camp' || Math.sin(aimDelta) > 0.09 ? -1 : 1
    const shoulderGoal = subject?.key === 'visitor' ? 0 : angle * shoulderSide * (1 - rest)
    const other = p.night?.visitor
    const across = other ? bearing(p, other.n) : 0
    const delta = across - control.yaw
    const gap = other ? distance(p.n, other.n) * 100 : 100
    // Find the clear side once, then hold it during the hand-off. The view
    // releases immediately on walking away or deliberately looking past her.
    const talking =
      other &&
      gap < 2.42 &&
      (subject?.key === 'visitor' || receiving(p)) &&
      Math.hypot(p.vx, p.vz) < 0.36 &&
      Math.cos(delta) > 0.45
    if (talking && !pairSide) {
      const middle = plus(mul(n, (p.r + 1.2) * 0.5), mul(other.n, (site.sample(other.n).ground + 1.2) * 0.5))
      const room = (sign) =>
        safeRange(
          site,
          middle,
          add(mul(n, 0.194), heading(n, f, across + sign * 1.17), -0.981),
          3.74,
          p.night.nodes,
        )
      pairSide = room(1) > room(-1) ? 1 : -1
    }
    pair = mix(pair, talking ? 1 : 0, 1 - Math.exp(-dt * 7))
    if (!talking && pair < 0.015) {
      pair = 0
      pairSide = 0
    }
    shoulder = mix(shoulder, shoulderGoal, 1 - Math.exp(-dt * 5.2))
    const bedYaw = subject?.key === 'camp' ? -0.4 : 0.12
    const yaw =
      control.yaw +
      Math.atan2(Math.sin(bedYaw - control.yaw), Math.cos(bedYaw - control.yaw)) * rest +
      pair * (Math.atan2(Math.sin(delta), Math.cos(delta)) + pairSide * 1.17)
    const aim = heading(n, f, yaw),
      right = unit(cross(aim, n))
    const level = smooth(time, 0, 2.8),
      dive = smooth(time, 0.6, TOUCHDOWN),
      turn = smooth(time, 2.65, TOUCHDOWN)
    const groundView = smooth(time, 3.45, 5.15)
    const direction = level < 1 ? start.clone().slerp(rotation(n, right), level) : null
    const up = direction ? axis(direction, 0, 0, 1) : n,
      leftRight = direction ? axis(direction, 1, 0, 0) : right
    const front = cross(up, leftRight)
    const pitch = mix(
      Math.PI / 2,
      mix(mix(control.pitch + 0.18 * Math.abs(shoulder), 0.24, rest), 0.195, pair),
      turn,
    )
    const boom = add(mul(up, Math.sin(pitch)), front, -Math.cos(pitch))
    const cameraUp = add(mul(up, Math.cos(pitch)), front, Math.sin(pitch))
    const impact = Math.max(0, time - IMPACT)
    const rumble = impact < 0.55 ? 0.13 * Math.sin(impact * 44) * Math.exp(-impact * 7) : 0
    const ideal = p.r + 1.52 + rumble - (p.swim ? 0.2 : 0)
    smoothedR =
      smoothedR === undefined ? ideal : mix(smoothedR, ideal, 1 - Math.exp(-dt * (p.grounded ? 19 : 10)))
    let focus = mul(up, smoothedR * smooth(time, 0, 2.7))
    if (rest > 0) {
      const bed = subject.n
      const here = add(
        mul(bed, site.sample(bed).ground + 1.14),
        tangent(bed, site.f),
        subject.key === 'camp' ? -0.54 : -1.95,
      )
      focus = add(
        plus(mul(focus, 1 - rest), mul(here, rest)),
        right,
        subject.key === 'camp' ? 0.21 * rest : 0,
      )
    }
    focus = add(focus, up, -0.31 * Math.abs(shoulder))
    if (pair > 0) {
      const guest = mul(other.n, site.sample(other.n).ground + 1.2)
      focus = plus(mul(add(focus, up, -0.33 * pair), 1 - 0.5 * pair), mul(guest, 0.5 * pair))
    }
    const dist =
      mix(mix(control.range, w > h ? 2.71 : 3.44, pair), subject?.key === 'camp' ? 4.9 : 5.2, rest) +
      0.22 * clamp((Math.hypot(p.vx, p.vz) - 3) * 0.35)
    const range = turn > 0.45 && !rest ? safeRange(site, focus, boom, dist) : dist
    boomLength = !boomLength ? range : Math.min(range, boomLength + dt * 6)
    const distanceToGround = Math.exp(mix(Math.log(395), Math.log(boomLength), dive))
    const eye = add(add(focus, boom, distanceToGround), right, -shoulder * distanceToGround * 0.33)
    const from =
      (h * 100) /
      (2 * Math.min(w * 0.363, h * (w > h ? 0.308 : 0.288)) * initial.zoom) /
      Math.sqrt(395 ** 2 - 100 ** 2)
    const half = mix(from, clamp(0.63 / Math.sqrt(w / h), 0.525, 0.82), smooth(time, 0.7, 4.8))
    const near = mix(1, 0.065, smooth(time, 1.8, 3.9))
    const b = half * near,
      a = (b * w) / h
    const vp = camera(new Matrix4().makePerspective(-a, a, b, -b, near, 900), eye, focus, cameraUp)
    const lighting = level < 1 ? front : f
    const light = unit(
      plus(
        mul(up, mix(0.72, 0.75 - 0.45 * Math.sin(night * Math.PI), level)),
        plus(mul(cross(lighting, up), mix(-0.64, -0.81, level)), mul(lighting, mix(0.61, 0.3, level))),
      ),
    )
    const side = mix(122, 18, smooth(time, 1.95, 5.15))
    const shadowCenter = mul(up, 100 * level)
    const shadow = camera(
      new Matrix4().makeOrthographic(-side, side, side, -side, 1, 420),
      add(shadowCenter, light, 205),
      shadowCenter,
      lighting,
    )
    u.set(vp.elements)
    u.set(shadow.elements, 16)
    u.set([...eye, t, ...light, 0, 1 - night, groundView, 0.72 + 0.16 * groundView, night], 32)
    u.set([...up, 0], 60)
    const height = Math.max(0, IMPACT - time) * 13
    const grass = ground(p, eye)
    if (height !== oldHeight) {
      dev.set('pod', capsule(site, height))
      oldHeight = height
    }
    const layers = ['terrain', 'sea'],
      cast = ['terrain']
    if (time < 3.17) {
      layers.push('trees')
      cast.push('cast')
    } else {
      layers.push('wood')
      cast[0] = 'nearGround'
      cast.push('woodShade')
    }
    if (time < 2.78) layers.push('clouds', 'orbit')
    if (time >= 1.4) {
      layers.push('ruins')
      cast.push('ruins')
    }
    if (time >= 1.4) {
      layers.push('pod')
      cast.push('pod')
    }
    if (p.night && time >= 2.75) {
      if (revision !== p.night.revision) {
        revision = p.night.revision
        dev.set('camp', meadow(site, p.night))
        lamp = glowPoint(site, p.night)
      }
      u.set(lamp, 44)
      if (distance(n, site.n) < 0.52) {
        layers.push('camp')
        cast.push('camp')
      }
    }
    if (time >= 3.17) layers.push(...grass)
    if (time >= IMPACT) {
      dev.set('life', motion(site, p, t, impact))
      layers.push('life')
    }
    if (time >= IMPACT) {
      let arriving = p
      if (impact < 1.47) {
        const k = clamp((impact - 0.09) / 0.93)
        const n = site.at(-2.45 * (1 - k), 3.34 * (1 - k))
        const r = mix(site.sample(site.features[0].n).ground + 1.27, p.r, k) + 3.25 * k * (1 - k)
        arriving = {
          ...p,
          n,
          r,
          f: tangent(n, p.f),
          grounded: k >= 1,
          impact: k < 1 ? 0 : 1 - smooth(impact, 1.02, 1.44),
        }
      }
      const inside = smooth(sleeping, 0.09, 0.28) * (1 - smooth(sleeping, 0.8, 0.96))
      if (inside > 0 && inside < 1) {
        const spot = subject.n
        const n = unit(plus(mul(p.n, 1 - inside), mul(spot, inside)))
        arriving = {
          ...p,
          n,
          f: tangent(n, p.f),
          r: mix(p.r, site.sample(spot).ground, inside),
          stride: inside * 6.3,
          vz: 2.8,
          night: { ...p.night, work: null },
        }
      }
      u.set([...mul(arriving.n, arriving.r), clamp(Math.hypot(arriving.vx, arriving.vz) / 5)], 56)
      if (pair > 0) {
        const turnToLook = across - arriving.angle
        arriving = {
          ...arriving,
          angle: arriving.angle + Math.atan2(Math.sin(turnToLook), Math.cos(turnToLook)) * pair,
        }
      }
      const items = actors(arriving, t, u, layers, cast, inside === 1)
      dev.set('hero', inside === 1 ? tuckedIn(site, subject) : items)
      layers.push('hero')
      cast.push('hero')
    }
    if (time > 3.35) layers.push('skybox')
    Object.assign(metrics, dev.draw(u, layers, cast), {
      range: distanceToGround,
      eye,
      progress: time / TOUCHDOWN,
    })
    glow.style.opacity = 1 - smooth(time, 0.4, 2.2)
    sky.style.opacity = time > 3.35 ? 0 : smooth(time, 2.54, 4.12)
  }
}
