import { pelagic } from './sea-life.js'
import { drawHaven } from './haven-art.js'
import { trajectory, tracking, drawArk } from './ark-art.js'
import { gridLights } from './grid-art.js'
import { village } from './vale-art.js'
import { weather } from './surge-art.js'
import { seedHouse, basketRise } from './seed-house.js'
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
import { horizon, bounds, inView } from './horizon.js'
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
function safeRange(site, target, boom, requested, props = [], level = 0, port) {
  // Contract the boom before a ridge, ruin or the hull can hide the player.
  for (let l = 0.36; l < requested; l += 0.19) {
    const e = add(target, boom, l),
      n = unit(e),
      r = Math.hypot(...e)
    const sample = site.sample(n, level)
    if (r < Math.max(sample.ground, sample.water) + 0.23) return Math.max(0.4, l - 0.19)
    if (port?.solids)
      for (const o of port.solids) {
        if (distance(o.n, n) * site.radius < o.r + 0.2 && r < site.radius + level + (o.r > 1 ? 7 : 3.1))
          return Math.max(0.65, l - 0.2)
      }
    for (const o of props) {
      if (
        ['camp', 'spring', 'store', 'winch', 'ridge'].includes(o.key) &&
        distance(o.n, n) * site.radius < o.r + 0.21 &&
        r <
          site.sample(o.n).ground +
            (o.key === 'camp' ? 2.26 : o.key === 'spring' ? 1.68 : o.key === 'ridge' ? 2.08 : 6.9)
      )
        return Math.max(0.55, l - 0.19)
    }
    for (const o of site.obstacles)
      if (distance(o.n, n) * site.radius < o.r + 0.24 && r < site.sample(o.n).ground + 5)
        return Math.max(0.6, l - 0.19)
  }
  return requested
}

export function flight(dev, site, map, land, initial, metrics) {
  const factor = site.radius / 100
  const actors = ensemble(dev, site)
  const start = rotation(initial.n, initial.east)
  const u = new Float32Array(1868)
  u.set([...cross(site.f, site.n), 0, ...site.f, 0], 48)
  const ground = coast(dev, site, map, land),
    surface = horizon(dev, map, land, site.radius)
  const sky = document.querySelector('#air'),
    glow = document.querySelector('#glow')
  let boomLength = 0,
    oldHeight = -1,
    smoothedR,
    prior = 0
  const drawSea = pelagic(dev, site)
  const drawVillage = village(dev, site)
  let coreBox, coreKey
  let storeRevision = -1,
    revision = -1,
    lamp,
    shoulder = 0,
    bench = 0,
    lookout = 0,
    gantry = 0,
    pair = 0,
    pairSide = 0,
    pairTurn = 0,
    lastYaw,
    freeLook = false,
    orbitChange = 0,
    leadX = 0,
    leadZ = 0,
    pace = 0,
    shoulderKey,
    shoulderSide = 1,
    working = 0
  const relics = ruins(site),
    ruinBox = bounds(relics.v)
  let podBox
  dev.set('ruins', relics)
  const skybox = new Mesh()
  skybox.rect(0, 0, 0, 2, 2, 2, 0, 11)
  dev.set('skybox', skybox)
  return function draw(p, control, time, t, w, h) {
    const dt = clamp(t - prior, 0, 0.1)
    prior = t
    const { n, f } = p
    const ride = p.night?.sea?.passage
    if (ride) {
      const q = ride.age / ride.total,
        weight = smooth(q, 0, 0.14) * (1 - smooth(q, 0.81, 1))
      const da = p.angle - control.yaw
      control = {
        ...control,
        yaw: control.yaw + Math.atan2(Math.sin(da), Math.cos(da)) * weight,
        pitch: mix(control.pitch, 0.543, weight),
        range: mix(control.range, 10.2, weight),
      }
    }
    const tide = p.night?.tide
    const flood = p.night?.storm
    const ship = p.night?.launch
    const path = ship?.chart ? trajectory(ship, site) : null
    const shot = ship?.result ? tracking(ship, path, w, h) : null
    const sea = p.night?.sea
    const tint =
      sea?.ports.reduce(
        (v, o) =>
          Math.max(
            v,
            ([0, 0.065, 0.275, 0.137, 0.55][o.id] || 0) *
              (1 - smooth(distance(n, o.n) * site.radius, 20, 85)),
          ),
        0,
      ) || 0
    const night = Math.max(
      tint,
      lightAt(p.night) +
        weather(flood) +
        (p.night?.grid?.night || 0) +
        (ship?.people?.length
          ? 0.48 * smooth(ship.age / ship.deadline, 0.14, 0.82) * (1 - (shot?.space || 0))
          : 0),
    )
    const sleeping = p.night?.work?.type === 'sleep' ? p.night.work.elapsed / p.night.work.total : 0
    const rest = smooth(sleeping, 0, 0.27) * (1 - smooth(sleeping, 0.81, 1))
    const subject = p.night?.work?.target || (Math.hypot(p.vx, p.vz) < 0.32 && nearbyAction(p, map)?.target)
    const aimDelta = subject ? bearing(p, subject.n) - control.yaw : 0
    // Ease into an over-the-shoulder view only when looking at something in reach.
    const angle = subject
      ? clamp((Math.cos(aimDelta) - 0.68) * 4) * clamp(1 - Math.abs(Math.sin(aimDelta)) * 2.1)
      : 0
    // Pick the shoulder once per subject, so crossing the reticle cannot
    // swap sides. Lead movement in the transported tangent frame, not in
    // screen coordinates (turning the camera should not shift the feet).
    if (subject?.key !== shoulderKey) {
      shoulderKey = subject?.key
      shoulderSide = shoulderKey === 'camp' || Math.sin(aimDelta) > 0.09 ? -1 : 1
    }
    const speed = Math.hypot(p.vx, p.vz)
    const damping = 1 - Math.exp(-dt * 6)
    leadX = mix(leadX, p.vx * 0.086, damping)
    leadZ = mix(leadZ, p.vz * 0.086, damping)
    pace = mix(pace, smooth(speed, 2.9, 6.35), damping)
    const job = p.night?.work
    const k = job ? job.elapsed / job.total : 0
    const action = smooth(k, 0, 0.32) * (1 - smooth(k, 0.72, 1))
    working = mix(working, action, damping)
    const shoulderGoal =
      subject?.key === 'visitor' ? 0 : angle * shoulderSide * (1 - rest) * smooth(control.range, 1.35, 2.32)
    const other = p.night?.visitor
    const across = other ? bearing(p, other.n) : 0
    const delta = across - control.yaw
    const gap = other ? distance(p.n, other.n) * site.radius : 100
    // Find the clear side once, then hold it during the hand-off. The view
    // releases immediately on walking away or deliberately looking past her.
    const nearPair = other && gap < 2.42 && (subject?.key === 'visitor' || receiving(p)) && speed < 0.36
    const yawChange = control.yaw - (lastYaw ?? control.yaw)
    lastYaw = control.yaw
    if (!nearPair) {
      orbitChange = 0
      freeLook = false
    } else if (pair > 0.015) {
      orbitChange += Math.atan2(Math.sin(yawChange), Math.cos(yawChange))
      if (Math.abs(orbitChange) > 0.22) freeLook = true
    }
    const talking = nearPair && !freeLook && Math.cos(delta) > 0.45
    if (talking && !pairSide) {
      const middle = plus(
        mul(n, (p.r + 1.2) * 0.5),
        mul(other.n, (site.sample(other.n).ground + (tide?.raft || 0) + 1.2) * 0.5),
      )
      const room = (sign) =>
        safeRange(
          site,
          middle,
          add(mul(n, 0.194), heading(n, f, across + sign * 1.17), -0.981),
          3.74,
          p.night.nodes,
          tide?.level,
        )
      const a = room(1),
        b = room(-1)
      pairSide = Math.abs(a - b) < 0.22 ? (Math.sin(delta) < 0 ? 1 : -1) : a > b ? 1 : -1
      pairTurn = Math.atan2(Math.sin(delta), Math.cos(delta)) + pairSide * 1.17
    }
    pair = mix(pair, talking ? 1 : 0, 1 - Math.exp(-dt * (talking ? 4.3 : 6.6)))
    // Hold the short arc while easing out, even if the drag crosses ±π.
    const framing = smooth(pair, 0, 1)
    if (!talking && pair < 0.015) {
      pair = 0
      pairSide = 0
    }
    // At a stationary workbench give the right hand and the fire their
    // own space. Let go as soon as the player moves or orbits the camera.
    // Widen the view above the ridge while the pilot searches for a signal.
    // Walking, zooming in or turning away gives control straight back.
    const watch = p.night?.grid
    const beacon = watch?.run && watch.age > watch.eye - 14 * 60 && speed < 0.34 ? p.night.storm.haven : null
    const seeing = beacon
      ? clamp((Math.cos(bearing(p, beacon.n) - control.yaw) - 0.83) * 7) *
        clamp((4 - distance(p.n, beacon.n) * site.radius) / 1.5) *
        smooth(control.range, 2.4, 3.8)
      : 0
    lookout = mix(lookout, seeing, 1 - Math.exp(-dt * (seeing > lookout ? 1.9 : 5.8)))
    const smithView = subject?.key === 'forge' || subject?.key === 'vein'
    bench = mix(bench, smithView ? shoulderGoal : 0, 1 - Math.exp(-dt * 5.2))
    shoulder = mix(shoulder, shoulderGoal, 1 - Math.exp(-dt * 5.2))
    // A deliberate pinch-in can follow her expression. Pull back to both
    // palms for the hand-off. Orbit input always releases the framing.
    const detail = 1 - smooth(control.range, 0.74, 2.4)
    const portrait = detail * framing * (1 - working)
    const bedYaw = subject?.key === 'camp' ? -0.4 : 0.12
    const yaw =
      control.yaw -
      bench * (w > h ? 0.81 : 0.63) +
      Math.atan2(Math.sin(bedYaw - control.yaw), Math.cos(bedYaw - control.yaw)) * rest +
      framing * pairTurn -
      pairSide * 0.57 * portrait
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
      mix(
        mix(
          mix(
            control.pitch + 0.148 * Math.abs(shoulder) - 0.036 * pace,
            Math.min(control.pitch, -0.139),
            lookout,
          ),
          0.24,
          rest,
        ),
        0.137 - 0.107 * portrait,
        framing,
      ),
      turn,
    )
    const boom = add(mul(up, Math.sin(pitch)), front, -Math.cos(pitch))
    const cameraUp = shot?.up || add(mul(up, Math.cos(pitch)), front, Math.sin(pitch))
    const impact = Math.max(0, time - IMPACT)
    const rumble = impact < 0.55 ? 0.13 * Math.sin(impact * 44) * Math.exp(-impact * 7) : 0
    const close = detail * (1 - framing) * (1 - rest)
    const ideal = p.r + 1.46 + 0.144 * close + rumble - (p.swim ? 0.23 : 0) - 0.055 * pace - 0.074 * p.impact
    smoothedR =
      smoothedR === undefined ? ideal : mix(smoothedR, ideal, 1 - Math.exp(-dt * (p.grounded ? 13 : 7.2)))
    let focus = mul(up, smoothedR * smooth(time, 0, 2.7))
    const follow = turn * (1 - rest) * (1 - framing)
    focus = add(add(focus, cross(f, n), follow * leadX), f, follow * leadZ)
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
    focus = add(focus, up, -0.26 * Math.abs(shoulder))
    // Shift both the target and the boom. Merely swinging the eye left
    // still leaves the object directly behind the avatar on screen.
    focus = add(focus, right, 0.31 * shoulder * (w > h ? 1 : 0.53) + 0.28 * bench)
    if (pair > 0) {
      const guest = mul(other.n, site.sample(other.n).ground + (tide?.raft || 0) + 1.2)
      focus = plus(mul(add(focus, up, -0.26 * framing), 1 - 0.5 * framing), mul(guest, 0.5 * framing))
      if (portrait > 0) focus = plus(mul(focus, 1 - portrait), mul(add(guest, other.n, 0.28), portrait))
    }
    const twoShot = w > h ? 2.67 - 0.28 * working : 3.39 - 0.19 * working
    const dist =
      mix(
        mix(
          mix(control.range, Math.max(control.range, 7.8), lookout),
          mix(twoShot, w > h ? 0.935 : 1.12, portrait),
          framing,
        ),
        subject?.key === 'camp' ? 4.9 : 5.2,
        rest,
      ) +
      0.32 * pace -
      0.19 * working * Math.abs(shoulder)
    const arm = add(boom, right, -(shoulder - bench) * 0.21)
    const range =
      turn > 0.45 && !rest
        ? safeRange(site, focus, arm, dist, p.night?.nodes, tide?.level, sea?.ports[sea.here])
        : dist
    // Immediate obstruction response, damped extension after clearing it.
    boomLength = boomLength ? Math.min(range, mix(boomLength, range, 1 - Math.exp(-dt * 5.9))) : range
    const distanceToGround = Math.exp(mix(Math.log(395 * factor), Math.log(boomLength), dive))
    let eye = add(focus, arm, distanceToGround)

    if (shot) {
      eye = shot.eye
      focus = shot.focus
    } else if (path && ship.hull) {
      const facing =
        (1 - smooth(speed, 0.24, 1.12)) *
        clamp((Math.cos(bearing(p, ship.pad.n) - control.yaw) - 0.79) * 5) *
        clamp((4.55 - distance(p.n, ship.pad.n) * site.radius) / 1.5) *
        smooth(control.range, 2, 3.55)
      gantry = mix(gantry, facing, 1 - Math.exp(-dt * (facing > gantry ? 4.7 : 7)))
      if (gantry > 0.001) {
        const frame = tracking(ship, path, w, h)
        eye = plus(mul(eye, 1 - gantry), mul(frame.eye, gantry))
        focus = plus(mul(focus, 1 - gantry), mul(frame.focus, gantry))
      }
    }
    const from =
      (h * 100) /
      (2 * Math.min(w * 0.363, h * (w > h ? 0.308 : 0.288)) * initial.zoom) /
      Math.sqrt(395 ** 2 - 100 ** 2)
    const half = mix(
      from,
      clamp(0.63 / Math.sqrt(w / h), 0.525, 0.82) * (1 + 0.046 * pace - 0.044 * framing * working),
      smooth(time, 0.7, 4.8),
    )
    const near = shot?.space > 0.25 ? 0.52 : mix(1, 0.065, smooth(time, 1.8, 3.9))
    const b = half * near,
      a = (b * w) / h
    const vp = camera(new Matrix4().makePerspective(-a, a, b, -b, near, 900 * factor), eye, focus, cameraUp)
    const lighting = level < 1 ? front : f
    const light = unit(
      plus(
        mul(up, mix(0.72, 0.75 - 0.45 * Math.sin(night * Math.PI), level)),
        plus(mul(cross(lighting, up), mix(-0.64, -0.81, level)), mul(lighting, mix(0.61, 0.3, level))),
      ),
    )
    const side = mix(122 * factor, 18, smooth(time, 1.95, 5.15))
    const shadowCenter = mul(up, site.radius * level)
    const sunScale = mix(factor, 1, level)
    const shadow = camera(
      new Matrix4().makeOrthographic(-side, side, side, -side, 1, 420 * sunScale),
      add(shadowCenter, light, 205 * sunScale),
      shadowCenter,
      lighting,
    )
    u.set(vp.elements)
    u.set(shadow.elements, 16)
    u.set(
      [
        ...eye,
        t,
        ...light,
        0,
        1 - night,
        groundView * (1 - (shot?.space || 0)),
        0.72 + 0.16 * groundView,
        night,
      ],
      32,
    )
    u[51] = (tide?.level || 0) * 10
    u[55] = flood ? flood.lift : tide?.raft || 0
    u.set([...up, flood ? flood.dock : tide ? basketRise(site, p.night) : 0], 60)
    if (shot && (path.t >= 3.04 || (ship.result.kind === 'lost' && ship.scene >= 240))) {
      const m = new Mesh()
      drawArk(m, p, site, path)
      dev.set('launch', m)
      u[59] = site.radius
      u.set(path.pole, 60)
      u.fill(0, 1856)
      glow.style.opacity = sky.style.opacity = '0'
      const far = surface(eye, tide)
      if (path.t >= 5.1) far.push('clouds')
      if (shot.space < 0.98) far.push('skybox')
      far.push('launch')
      Object.assign(metrics, dev.draw(u, far, []), { eye, range: distance(eye, focus), progress: 1 })
      return
    }
    const height = Math.max(0, IMPACT - time) * 13
    const woodland = ground(p, eye, vp.elements)
    if (height !== oldHeight) {
      const hull = capsule(site, height)
      if (height === 0) podBox = bounds(hull.v)
      dev.set('pod', hull)
      oldHeight = height
    }
    const layers = time < IMPACT ? ['terrain', 'sea'] : surface(eye, tide),
      cast = ['terrain']
    if (time < 3.17) {
      layers.push('trees')
      cast.push('cast')
    } else {
      cast[0] = 'nearGround'
      cast.push('woodShade')
    }
    if (time < 2.78) layers.push('clouds', 'orbit')
    if (time >= 1.4) {
      if (!flood || inView(vp.elements, ruinBox)) layers.push('ruins')
      if (!p.night?.district || inView(shadow.elements, ruinBox)) cast.push('ruins')
    }
    if (time >= 1.4) {
      if (!flood || inView(vp.elements, podBox)) layers.push('pod')
      if (!p.night?.district || inView(shadow.elements, podBox)) cast.push('pod')
    }
    if (p.night && time >= 2.75) {
      // In the district the landing stores and camp are mostly stationary.
      // Combine their colour and shadow submissions until supplies change.
      const community =
        p.night.district &&
        distance(n, site.n) < 0.52 &&
        (distance(n, tide.ridge.n) < 0.52 || distance(n, tide.store.n) < 0.52)
      if (community) {
        const key = p.night.revision + '-' + tide.revision
        if (key !== coreKey) {
          coreKey = key
          const camp = meadow(site, p.night),
            store = seedHouse(site, p.night)
          const v = new Float32Array(camp.v.length + store.v.length)
          v.set(camp.v)
          v.set(store.v, camp.v.length)
          dev.set('landingCore', { v })
          coreBox = bounds(v)
          lamp = glowPoint(site, p.night)
        }
        if (inView(vp.elements, coreBox)) layers.push('landingCore')
        if (inView(shadow.elements, coreBox)) cast.push('landingCore')
      } else if (revision !== p.night.revision) {
        revision = p.night.revision
        dev.set('camp', meadow(site, p.night))
        lamp = glowPoint(site, p.night)
      }
      u.set(lamp, 44)
      gridLights(u, p, site)
      drawVillage(p, eye, layers, cast, vp.elements, shadow.elements)
      if (
        !community &&
        tide &&
        time >= IMPACT &&
        (distance(n, tide.ridge.n) < 0.52 || distance(n, tide.store.n) < 0.52)
      ) {
        if (storeRevision !== tide.revision) {
          dev.set('seedHouse', seedHouse(site, p.night))
          storeRevision = tide.revision
        }
        layers.push('seedHouse')
        cast.push('seedHouse')
      }
      if (!community && distance(n, site.n) < 0.52) {
        layers.push('camp')
        cast.push('camp')
      }
    }
    if (time >= 3.17) layers.push(...woodland)
    if (time >= IMPACT) {
      const props = motion(site, p, t, impact)
      if (p.night?.sea) drawSea(props, p, layers, cast)
      if (p.night?.haven) drawHaven(props, p, site)
      if (path) drawArk(props, p, site, path)
      dev.set('life', props)
      layers.push('life')
    }
    if (time >= IMPACT && !shot) {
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
          v: 3.25 * (1 - 2 * k),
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
      if (framing > 0 && !job) {
        const turnToLook = across - arriving.angle
        arriving = {
          ...arriving,
          angle: arriving.angle + Math.atan2(Math.sin(turnToLook), Math.cos(turnToLook)) * framing,
        }
      }
      const items = actors(arriving, t, u, layers, cast, inside === 1, vp.elements)
      dev.set('hero', inside === 1 ? tuckedIn(site, subject) : items)
      layers.push('hero')
      cast.push('hero')
    }
    // actor.w is unused by the old orbital and ground materials.
    if (factor > 1) u[59] = site.radius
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
