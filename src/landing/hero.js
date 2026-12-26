import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { tailor } from './traveller.js'
import { Mesh, mul, plus, cross, clamp, unit, dot } from '../view/mesh.js'
import { add, tangent, distance } from './surface.js'
import { heading } from './walk.js'

// In local modelling space +X is right, +Y up, -Z the direction of travel.
export function local(m, n, f, r, roll = 0) {
  const R = cross(f, n),
    right = plus(mul(R, Math.cos(roll)), mul(n, Math.sin(roll)))
  const up = plus(mul(n, Math.cos(roll)), mul(R, -Math.sin(roll)))
  const a = mul(n, r)
  m.up = n
  m.f = (x, y, z) => add(add(add(a, right, x), up, y), f, -z)
  return m
}
const ice = 0xffdfad
function hatchet(m, base, reach, raise) {
  const [x, y, z] = base
  const head = [x, y + raise, z - reach]
  m.rod([x, y - raise * 0.47, z + reach * 0.47], head, 0.031, 0x873e1f, 6)
  m.ball(...head, 0.041, 0.074, 0.131, 0x7291a1, 6)
  m.rect(x, head[1], head[2] - 0.115, 0.062, 0.171, 0.056, ice)
}
// One immutable vertex batch per actor. Every frame only the joint matrices
// and the props actually held by the hands change.
const { sin, cos, PI } = Math
const board = new Matrix4()
function pose(a, n, f, r, scale, u) {
  const x = cross(f, n)
  board.makeBasis(new Vector3(...x), new Vector3(...n), new Vector3(...mul(f, -1)))
  board.setPosition(...mul(n, r))
  a.rig.scale.setScalar(scale)
  a.rig.position.y *= scale
  for (const j of a.joints) {
    j.world.makeRotationFromEuler(j.rotation).scale(j.scale).setPosition(j.position)
    if (j === a.hem) {
      // Share a single deformation across outer folds, apron, embroidery
      // and shadow. Anchor it at the belt, let the leading knee push the
      // lower fabric out and lift the front edge on the return step.
      const front = 0.418 * Math.max(sin(a.limbs[0].hip.rotation.x), sin(a.limbs[1].hip.rotation.x))
      const pull = clamp((front - 0.148) / 0.167, 0, 1.48)
      const e = j.world.elements
      e[6] = 0.342 * pull
      e[10] += 0.42 * pull
      e[9] = -0.104 * pull
    }
    j.world.premultiply(j.parent?.world || board)
    j.world.toArray(u, 64 + j.slot * 16)
  }
}
function glance(a, t, look) {
  const blink = 1 - 0.97 * clamp((cos(1.83 * t + 0.61 * sin(t) + 1.24) - 0.994) * 170)
  for (const e of a.eyes) e.scale.y = blink
  for (const l of a.locks) l.rotation.x = 0.07 * sin(t * 4.7)
  a.head.rotation.y = look + 0.049 * sin(t * 0.97)
}
function blossom(m, x, y, z, blue) {
  m.rod([x - 0.039, y - 0.109, z], [x, y, z], 0.008, 0x427450, 4)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    m.ball(x + 0.041 * sin(a), y + 0.041 * cos(a), z, 0.028, 0.029, 0.019, blue ? 0x6edbff : 0xffbe24, 5)
  }
  m.ball(x, y, z + 0.018, 0.029, 0.029, 0.023, blue ? 0xffdf83 : 0x994d1b, 6)
}
const ease = (x, a, b) => {
  const v = clamp((x - a) / (b - a))
  return v * v * (3 - 2 * v)
}
const envelope = (x, a, b, c, d) => ease(x, a, b) * (1 - ease(x, c, d))
// Phase advances with metres travelled. During stance the sole travels
// backwards by exactly the distance walked, then rolls off the toe and
// returns above the ground. Shorter support and a higher heel at speed.
export function footfall(phase, run) {
  const cycle = (((phase / (PI * 2)) % 1) + 1) % 1
  const support = 0.314 - 0.103 * run
  const length = (PI * support) / (2.52 - 0.67 * run)
  const swing = clamp((cycle - support) / (1 - support))
  const lift = sin(swing * PI) ** 2
  const forward =
    cycle < support ? length * (1 - (2 * cycle) / support) : length * (2 * ease(swing, 0.09, 0.94) - 1)
  const roll =
    0.102 * envelope(cycle, -0.13, 0, 0, 0.09) -
    (0.32 + 0.59 * run) * envelope(cycle, support - 0.1, support + 0.063, support + 0.12, 0.9) +
    0.102 * ease(cycle, 0.87, 1)
  return { forward, lift: lift * (0.153 + 0.208 * run) * (1 + 0.39 * cos(swing * PI)), roll }
}
function leg(limb, down, forward, roll) {
  const h = clamp(Math.hypot(down, forward), 0.1, 0.824)
  const fold = Math.acos(clamp((h * h - 0.418 ** 2 - 0.406 ** 2) / (2 * 0.418 * 0.406), -1, 1))
  const angle = Math.atan2(forward, down) + Math.atan2(0.406 * sin(fold), 0.418 + 0.406 * cos(fold))
  limb.hip.rotation.x = angle
  limb.knee.rotation.x = -fold
  limb.foot.rotation.x = fold - angle + roll
}
function walk(a, p, site, t, u, m) {
  const n = p.n,
    f = heading(n, p.f, p.angle),
    right = cross(f, n)
  const speed = Math.hypot(p.vx, p.vz),
    walk = ease(speed, 0, 2.88),
    run = ease(speed, 3.48, 6.35)
  const swim = p.swim,
    air = !p.grounded && !swim
  const job = p.night?.work,
    act = job?.type,
    k = job ? job.elapsed / job.total : 0
  const give = act === 'share' || act === 'preserve'
  const axe = ['split', 'chop', 'pitch', 'patch', 'craft'].includes(act)
  const reach = envelope(k, 0, 0.18, 0.79, 1)
  // Both impacts meet the simulation's strike events at 1/4 and 3/4.
  const strike = axe ? envelope(k % 0.5, 0.112, 0.25, 0.267, 0.487) : 0
  const low = ['gather', 'water', 'fire', 'split'].includes(act)
  const bend =
    reach *
    (give ? 0.135 : axe ? (low ? 0.28 : 0.09) + 0.33 * strike : low ? 0.86 : act === 'berry' ? 0.39 : 0.22)
  const phase = swim ? t * 5 : p.stride,
    breath = sin(t * 2.42)
  const land = p.impact * p.impact * (3 - 2 * p.impact),
    fall = ease(-p.v, -4, 6)
  const lean = swim ? -0.89 : air ? -0.21 + 0.18 * fall : -0.041 - 0.186 * run - bend - 0.31 * land
  const shift = sin(phase + 0.49)
  const hipH =
    0.919 -
    0.069 * walk -
    0.023 * run -
    0.19 * land -
    (low ? 0.293 : give ? 0.013 : 0.058) * reach +
    0.036 * walk * cos(phase * 2 + 0.96) +
    0.005 * breath
  a.rig.position.y = swim ? 0.902 + 0.048 * sin(t * 4) : hipH
  a.rig.position.x = (0.018 * walk * shift + 0.009 * sin(t * 1.06) * (1 - walk)) * (air || swim ? 0 : 1)
  a.body.rotation.set(
    lean,
    -0.155 * shift * walk + reach * (axe ? 0.42 * strike - 0.17 : 0.048),
    0.048 * walk * shift + 0.013 * breath + (low ? 0.106 * reach : 0),
  )
  a.head.rotation.x = -lean * 0.76 - (low ? 0.32 : 0.19) * reach + 0.021 * sin(t * 1.53)
  a.satchel.rotation.z = 0.025 * walk * sin(phase)
  a.satchel.rotation.x = -0.036 * walk * sin(phase * 2 + 0.16)
  glance(a, t, 0.083 * walk * shift + (1 - walk) * (1 - reach) * 0.19 * sin(t * 0.91) * sin(t * 0.37))
  for (const limb of a.limbs) {
    const { arm, elbow, side, hip, knee, foot } = limb
    const swing = side * shift * walk
    const step = footfall(phase + (side < 0 ? PI : 0), run)
    const forward = walk * step.forward + (1 - walk) * side * (0.065 + 0.045 * reach)
    const sole = unit(add(add(n, right, (0.106 * side) / p.r), f, forward / p.r))
    const rise = clamp(site.sample(sole).ground - p.r, -0.124, 0.18)
    const roll = step.roll * walk
    const down = hipH - 0.115 - rise - step.lift * walk - 0.144 * Math.max(0, -sin(roll))
    leg(limb, down, forward, roll)
    if (swim || air) {
      hip.rotation.x = swim
        ? -0.96 + 0.26 * side * sin(phase)
        : 0.72 - 0.32 * fall + side * (0.47 - 0.25 * fall)
      knee.rotation.x = swim ? -0.43 : -1.21 + 0.56 * fall
      foot.rotation.x = swim ? -0.28 : -0.38 + 0.55 * fall
    }
    foot.rotation.y = -0.084 * side
    arm.rotation.set(
      swim
        ? 1.37 + side * 1.06 * cos(phase)
        : air
          ? 0.28 + 0.43 * side * (1 - fall)
          : -0.49 * swing - 0.32 * walk - 0.16 * run - 0.067 + 0.037 * breath,
      0,
      side * (air ? 0.72 + 0.36 * fall : 0.102 + 0.099 * walk + 0.084 * reach + 0.31 * land),
      'YXZ',
    )
    elbow.rotation.set(swim ? 0.45 : air ? 0.38 : 0.282 + 0.39 * walk + 0.69 * run + 0.11 * swing, 0, 0)
    if (job && !give) {
      const hitting = axe && side === 1
      arm.rotation.x += reach * (hitting ? 2.1 - 1.62 * strike : side === 1 ? (low ? 0.68 : 1.07) : 0.39)
      elbow.rotation.x += reach * (hitting ? 0.73 - 0.72 * strike : side === 1 ? 0.125 : 0.34)
      arm.rotation.y = side * 0.19 * reach
    }
  }
  pose(a, n, f, p.r, 1, u)
  if (job && !give) {
    local(m, n, f, p.r)
    const q = new Vector3(0, -0.278, 0)
      .applyMatrix4(a.limbs[1].elbow.world)
      .applyMatrix4(board.invert())
      .toArray()
    if (axe) hatchet(m, q, 0.05 + 0.302 * strike, 0.35 - 0.5 * strike)
    else if (act === 'water' || act === 'sleep') jar(m, q, 0x52afb5)
    else if (act === 'berry' && k > 0.45) m.ball(...q, 0.063, 0.073, 0.064, 0xda3427, 8)
  }
  const pack = new Vector3(0, 0, 0.164).applyMatrix4(a.satchel.world)
  const [x, y, z] = pack.applyMatrix4(board.copy(a.rig.world).invert()).toArray()
  const frame = local(m, n, f, p.r + hipH)
  if (p.night?.flower) {
    const age = (p.tick - p.night.giftTick) / 60
    if (age < 0.316 && !job) offer(a, a.limbs[0], pin(a), 1 - ease(age, 0, 0.316), u)
    const spot = pin(a).applyMatrix4(board.copy(a.rig.world).invert())
    blossom(m, spot.x + 0.036, spot.y + 0.108, spot.z, p.night.flower === 'blue')
  }
  if (p.night?.axe && !axe) hatchet(frame, [x + 0.207, y + 0.112, z - 0.065], 0.01, 0.177)
  for (let i = 0; i < Math.min(3, p.night?.wood || 0); i++)
    m.rod([x - 0.224, y - 0.067 + i * 0.053, z], [x + 0.169, y - 0.067 + i * 0.053, z], 0.029, 0x9c6033, 7)
}
function jar(m, [x, y, z], c) {
  m.cone(x, y - 0.061, z, 0.052, 0.123, c, 12, 0.053)
  m.cone(x, y - 0.026, z, 0.054, 0.043, 0xffce8b, 12, 0.054)
  m.cone(x, y + 0.061, z, 0.055, 0.023, ice, 12, 0.05)
}
function gardener(a, p, site, t, u, actor, m, wave) {
  const s = p.night,
    n = s.visitor.n,
    d = distance(p.n, n) * 100
  const job = s.work?.target.key === 'visitor' ? s.work : null
  const k = job ? job.elapsed / job.total : 0,
    receive = envelope(k, 0.04, 0.338, 0.779, 1)
  const interest = 1 - ease(d, 2.7, 6.8)
  const home = tangent(n, site.f),
    toPlayer = tangent(n, p.n)
  // Look up from gathering as the traveller comes within earshot.
  const angle = Math.atan2(dot(toPlayer, cross(home, n)), dot(toPlayer, home))
  const f = heading(n, home, angle * interest)
  const dip = (0.224 + 0.084 * sin(t * 1.9)) * (1 - interest) + 0.023 * sin(t * 2.03)
  const nod = envelope(k, 0.1, 0.38, 0.61, 0.86)
  const shift = sin(t * 1.26 + 1.36)
  const step = clamp(d - 1.187, 0, 0.842)
  const lead = envelope(k, 0, 0.275, 0.82, 1),
    trail = envelope(k, 0.176, 0.381, 0.721, 0.923)
  const offset = step * (lead + trail) * 0.5
  const stance = unit(add(n, f, offset / 100)),
    floor = site.sample(stance).ground
  a.rig.position.y = 0.918 - 0.04 * receive - 0.017 * dip
  a.body.rotation.set(-dip - 0.159 * receive, 0.047 * shift, 0.023 * shift)
  a.head.rotation.x = 0.091 * interest - 0.158 * nod - 0.11 * (1 - interest) + 0.017 * sin(t * 1.75)
  glance(a, t + 1.294, (1 - interest) * 0.22 * shift + 0.036 * sin(t * 1.26))
  for (const limb of a.limbs) {
    const { arm, side, elbow, foot } = limb
    const moving = side === 1 ? lead : trail
    const forward = (moving * step - offset) / 0.938 + 0.06 * side
    const lift = sin(PI * moving) * clamp(step * 4) * 0.103
    const ground = site.sample(
      unit(add(add(stance, f, forward / 100), cross(f, stance), side * 0.001)),
    ).ground
    leg(limb, a.rig.position.y - 0.115 - (ground - floor) / 0.938 - lift, forward, 0)
    foot.rotation.y = -0.12 * side
    arm.rotation.set(
      0.062 + 0.047 * sin(t * 2.2 + side),
      0,
      side * (0.159 + (side === 1 ? wave * 1.53 : 0)),
      'YXZ',
    )
    elbow.rotation.set(0.51 + 0.29 * (1 - interest), 0, side === 1 ? wave * (1.03 + 0.326 * sin(t * 10)) : 0)
  }
  pose(a, stance, tangent(stance, f), floor, 0.938, u)
  if (job) exchange(actor, a, job, k, p.n, heading(p.n, p.f, p.angle), u, m)
}
// Solve the two forearms to a shared point in world space. The food and
// flower follow different pairs of hands and change owners at different
// times. No inventory change until the simulation commits the exchange.
const pin = (actor) => new Vector3(-0.249, 0.458, 0.174).applyMatrix4(actor.body.world)
const hand = (limb) => new Vector3(0, -0.295, 0).applyMatrix4(limb.elbow.world)
function offer(actor, limb, target, amount, u) {
  const delta = target.clone().applyMatrix4(board.copy(actor.body.world).invert()).sub(limb.arm.position)
  const h = clamp(delta.length(), 0.19, 0.595)
  const angle = Math.acos(clamp((h * h - 0.301 ** 2 - 0.295 ** 2) / (2 * 0.301 * 0.295), -1, 1))
  const reach =
    Math.atan2(Math.hypot(delta.x, delta.z), -delta.y) -
    Math.atan2(0.295 * sin(angle), 0.301 + 0.295 * cos(angle))
  const { arm, elbow } = limb
  arm.rotation.x += (reach - arm.rotation.x) * amount
  arm.rotation.y = Math.atan2(-delta.x, -delta.z) * amount
  arm.rotation.z *= 1 - amount
  elbow.rotation.x += (angle - elbow.rotation.x) * amount
  for (const j of [arm, elbow]) {
    j.world.makeRotationFromEuler(j.rotation).setPosition(j.position).premultiply(j.parent.world)
    j.world.toArray(u, 64 + 16 * j.slot)
  }
  return hand(limb)
}
function exchange(actor, guest, job, k, n, f, u, m) {
  local(m, n, f, 0)
  // Work in the tangent frame at the traveller's feet for upright props.
  const basis = board
    .makeBasis(new Vector3(...cross(f, n)), new Vector3(...n), new Vector3(...mul(f, -1)))
    .invert()
    .clone()
  for (let i = 0; i < 2; i++) {
    const first = i ? actor : guest,
      last = i ? guest : actor
    const a = first.limbs[1],
      b = last.limbs[0]
    const centre = new Vector3()
      .setFromMatrixPosition(a.arm.world)
      .lerp(new Vector3().setFromMatrixPosition(b.arm.world), 0.5)
    centre.addScaledVector(new Vector3(...n), i ? -0.168 : -0.218)
    // Opposite palms hold the sides of the jar or the flower stem.
    const gap = new Vector3(...f).multiplyScalar(i ? 0.051 : -0.036)
    const from = offer(
      first,
      a,
      centre.clone().sub(gap),
      envelope(k, i ? 0 : 0.186, i ? 0.32 : 0.55, i ? 0.46 : 0.747, i ? 0.716 : 0.97),
      u,
    )
    // After accepting the flower, lift it outside the left elbow and
    // fasten it at the shoulder strap before the simulation saves.
    const target = centre.add(gap)
    if (!i) {
      const tuck = ease(k, 0.724, 0.985)
      target.lerp(pin(actor), tuck).addScaledVector(new Vector3(...cross(f, n)), -0.216 * sin(PI * tuck))
    }
    const to = offer(last, b, target, i ? envelope(k, 0.132, 0.341, 0.63, 1) : ease(k, 0.29, 0.586), u)
    const gift = from.lerp(to, ease(k, i ? 0.36 : 0.609, i ? 0.46 : 0.725)).applyMatrix4(basis)
    const [x, y, z] = gift.toArray()
    if (!i) blossom(m, x + 0.036 * ease(k, 0.724, 0.985), y + 0.108, z, job.type === 'preserve')
    else if (job.type === 'preserve') jar(m, [x, y, z], 0xc03927)
    else m.ball(x, y + 0.039, z, 0.067, 0.072, 0.064, 0xe54423, 8)
  }
}
export function ensemble(dev, site) {
  const actor = tailor(),
    resident = tailor(1)
  for (const [name, a] of [
    ['wanderer', actor],
    ['gardener', resident],
  ]) {
    dev.set(name, a.mesh)
    dev.set(name + 'Shade', a.shade)
  }
  let greeted = false,
    greeting = 0
  return (p, t, u, layers, cast, asleep) => {
    const props = new Mesh()
    if (!asleep) {
      walk(actor, p, site, t, u, props)
      layers.push('wanderer')
      cast.push('wandererShade')
    }
    if (p.night?.visitor && Math.hypot(...add(p.n, p.night.visitor.n, -1)) < 0.315) {
      const gap = distance(p.n, p.night.visitor.n) * 100
      if (gap > 5.8 || !p.night.flower) greeted = false
      if (gap < 4.6 && p.night.flower && !greeted) {
        greeted = true
        greeting = t
      }
      const wave = greeted ? envelope(t - greeting, 0.14, 0.54, 1.66, 2.11) : 0
      gardener(resident, p, site, t, u, actor, props, wave)
      layers.push('gardener')
      cast.push('gardenerShade')
    } else greeted = false
    return props
  }
}
