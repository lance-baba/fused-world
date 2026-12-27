import { arkStrikes } from './ark.js'
import { gridStrikes } from './grid.js'
import { smithStrikes } from './forge.js'
import { inView } from './horizon.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Quaternion } from 'three/src/math/Quaternion.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { tailor, pairBatch } from './traveller.js'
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
function hatchet(m, base, reach, raise, tool) {
  const [x, y, z] = base
  const head = [x, y + raise, z - reach]
  m.rod([x, y - raise * 0.47, z + reach * 0.47], head, 0.031, 0x873e1f, 6)
  if (tool === 'hammer') {
    m.rect(...head, 0.109, 0.119, 0.217, 0x374763)
    m.rect(x, head[1], head[2] - 0.089, 0.122, 0.131, 0.056, 0xb2d2e1)
    return
  }
  if (tool === 'pick') {
    const end = [x, head[1] + 0.085, head[2] - 0.162]
    m.rod([x, head[1] - 0.137, head[2] + 0.135], head, 0.043, 0x52657d, 5)
    m.rod(head, end, 0.048, 0x83a7bc, 5)
    m.rod(end, [x, head[1] + 0.139, head[2] - 0.214], 0.022, 0xe6faff, 5)
    m.rect(...head, 0.089, 0.106, 0.086, 0xe1a74e)
    return
  }
  if (tool === 'steel') {
    m.ball(...head, 0.059, 0.093, 0.143, 0x374763, 6)
    m.rect(x, head[1], head[2] - 0.124, 0.079, 0.204, 0.073, 0xbdeaff)
    return
  }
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
// Keep the same inputs for live play and studio capture. Pose changes are
// visual only. A cancelled task cannot equip the bag or spend a resource.
export function gear(s) {
  return { bag: !!(s?.plate || s?.axe), roll: s?.choice === 'camp', lid: s?.choice === 'pod' }
}
function expression(a, t, look, focus, smile, down, effort) {
  // The pupil leads the head, then settles. Unequal pauses and a much
  // quicker closing phase keep the two performers out of sync.
  const shift = sin(t * 1.37 + 0.76 * sin(t * 0.61))
  const gaze = (1 - focus) * (0.76 * Math.tanh(shift * 4) + 0.22 * sin(t * 2.97))
  const blinkAt = (x) => envelope(x, 0, 0.062, 0.082, 0.194)
  const time = (t + 0.086 * sin(t * 2.13)) % 8.91
  const blink = blinkAt(time - 1.63) + blinkAt(time - 5.39) + blinkAt(time - 5.698)
  const open = (1 - 0.959 * blink) * (1 - 0.27 * effort - 0.205 * smile - 0.14 * down)
  // Let the eyes narrow before the cheek lifts. Relax the jaw on the
  // exhale. The asymmetric smile forms first on the side of the gift.
  const soften = smile * (0.78 + 0.22 * smile)
  const exhale = (0.5 - 0.5 * cos(2.42 * t - 0.61)) * effort
  for (let i = 0; i < 2; i++) {
    const d = 2 * i - 1,
      eye = a.eyes[i],
      pupil = a.pupils[i],
      brow = a.brows[i],
      lip = a.lips[i]
    eye.scale.y = open * (1 + d * (0.046 * effort - 0.043 * smile))
    eye.position.y = 0.118 - 0.005 * (1 - open) + 0.0013 * smile
    // A little shear keeps a visible lash line when the lids meet.
    eye.rotation.z = d * blink * 0.043
    pupil.position.x = 0.004 * gaze
    pupil.position.y = -0.0029 * down + 0.0007 * sin(t * 1.7)
    pupil.position.z = d * pupil.position.x * 0.33
    brow.position.y = 0.146 + 0.003 * smile - 0.002 * effort + 0.003 * d * gaze + 0.001 * sin(t * 2 + d)
    brow.rotation.z = d * (0.158 * effort - 0.107 * smile - 0.075 * down + 0.024 * sin(t * 2.53))
    lip.rotation.z = d * (0.174 * soften - 0.074 * effort + 0.017 * sin(t * 2.2)) + smile * 0.036
    lip.scale.set(1 + 0.15 * smile - 0.12 * effort, 1 + 0.52 * exhale + 0.085 * sin(t * 2.42), 1)
  }
  for (let i = 0; i < a.locks.length; i++) {
    const l = a.locks[i]
    l.rotation.x = 0.058 * sin(t * 3.38 + i * 0.5) + 0.125 * down
    l.rotation.z = 0.062 * sin(t * 2.83 + i * 0.79)
  }
  a.head.rotation.y = look - 0.105 * (1 - focus) * sin(t * 1.37 - 0.38 + 0.76 * sin(t * 0.61))
  a.head.rotation.z = 0.025 * sin(t * 1.33) + 0.066 * smile - 0.083 * down
}
// The pinned flower stays in view for the rest of the game. Build its
// petals once, then move the same positions and normals with the strap.
// Keep the stem in world space to preserve the original rod orientation.
const petals = []
function blossom(m, x, y, z, blue) {
  m.rod([x - 0.039, y - 0.109, z], [x, y, z], 0.008, 0x427450, 4)
  if (!petals[+blue]) {
    const model = new Mesh()
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      model.ball(0.041 * sin(a), 0.041 * cos(a), 0, 0.028, 0.029, 0.019, blue ? 0x6edbff : 0xffbe24, 5)
    }
    model.ball(0, 0, 0.018, 0.029, 0.029, 0.023, blue ? 0xffdf83 : 0x994d1b, 6)
    petals[+blue] = model.v
  }
  const v = petals[+blue]
  const origin = m.f(x, y, z)
  const right = m.f(1, 0, 0),
    up = m.f(0, 1, 0),
    back = m.f(0, 0, 1),
    base = m.f(0, 0, 0)
  for (let j = 0; j < 3; j++) {
    right[j] -= base[j]
    up[j] -= base[j]
    back[j] -= base[j]
  }
  for (let i = 0; i < v.length; i += 10) {
    for (let j = 0; j < 3; j++) m.v.push(origin[j] + v[i] * right[j] + v[i + 1] * up[j] + v[i + 2] * back[j])
    for (let j = 0; j < 3; j++) m.v.push(v[i + 3] * right[j] + v[i + 4] * up[j] + v[i + 5] * back[j])
    m.v.push(v[i + 6], v[i + 7], v[i + 8], v[i + 9])
  }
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
  const motion = p.motion
  const speed = Math.hypot(p.vx, p.vz)
  const walk = motion ? ease(motion.gait, 0, 1) : ease(speed, 0, 2.88)
  const run = motion ? ease(motion.dash, 0, 1) : ease(speed, 3.48, 6.35)
  const turn = motion?.turn ?? 0
  const immersion = ease(motion?.water ?? p.immersion ?? +p.swim, 0, 1)
  const swim = p.swim,
    air = !p.grounded && !swim
  const job = p.night?.work,
    release = motion?.release,
    act = job?.type ?? release?.type,
    k = job ? job.elapsed / job.total : (release?.phase ?? 0)
  const weight = release ? ease(release.until - p.tick, 0, 15) : 1
  const give = act === 'share' || act === 'preserve'
  const axe = [
    'cistern',
    'winchPost',
    'gearFirst',
    'forgeCell',
    ...arkStrikes,
    ...gridStrikes,
    ...smithStrikes,
    'fitPump',
    'fitWind',
    'helpAxle',
    'joinery',
    'weaving',
    'shoreUp',
    'jackUp',
    'lash',
    'raise',
    'packBarn',
    'furrow',
    'split',
    'chop',
    'pitch',
    'patch',
    'craft',
  ].includes(act)
  const reach = weight * envelope(k, 0, 0.205, 0.773, 1)
  // Both impacts meet the simulation's strike events at 1/4 and 3/4.
  const strike = axe ? envelope(k % 0.5, 0.112, 0.25, 0.267, 0.487) : 0
  const low = [
    'bundle',
    'furrow',
    'irrigate',
    'haul',
    'packTools',
    'packCloth',
    'towCrew',
    'stow',
    'tow',
    'leadHome',
    'desalinate',
    'comfort',
    'rescueGrain',
    'launch',
    'provision',
    'restock',
    'gather',
    'water',
    'fire',
    'split',
    'sow',
    'ferry',
    'rinse',
    'shell',
    'reap',
  ].includes(act)
  const bend =
    reach *
    (give ? 0.135 : axe ? (low ? 0.28 : 0.09) + 0.33 * strike : low ? 0.86 : act === 'berry' ? 0.39 : 0.22)
  const phase = p.stride,
    breath = sin(t * 2.42)
  // At contact let the ankle catch first. The knees and shoulders absorb
  // the impact over several ticks instead of snapping down in one frame.
  const touchdown = p.impact * p.impact * (3 - 2 * p.impact)
  const land = touchdown * (1 - 0.72 * ease(p.impact, 0.72, 1)),
    fall = ease(-p.v, -4, 6)
  const calm = 1 - walk
  const age = p.tick / 60
  const groundY = air ? site.sample(p.n).ground : p.r
  const flying = air
    ? (p.tick === 0 ? 1 : ease(6.15 - p.v, 0, 2.63)) * (p.v > 0 ? 1 : ease(p.r - groundY, 0.012, 0.88))
    : 0
  const idle = ease(motion?.rest ?? (job || air || swim ? 0 : calm), 0, 1) * (1 - touchdown)
  const check = envelope(age, 0, 0.65, 1.77, 2.84) * idle
  const dazed = (1 - ease(age, 1.67, 3.9)) * idle
  const s = p.night
  const after = s?.flower ? (p.tick - s.giftTick) / 60 : 999
  const inspect =
    (give ? weight * envelope(k, 0.18, 0.4, 0.82, 1) : 0) + envelope(after, -0.01, 0.25, 0.55, 1.1) * idle
  const pleased = give ? weight * ease(k, 0.51, 0.83) : 1 - ease(after, 1.5, 4.6)
  const exert = clamp(0.74 * dazed + 0.65 * run + 0.47 * reach * (give ? 0 : 1) + 0.87 * land + 0.22 * flying)
  const visitor = s?.storm?.evac || s?.vale?.worker || s?.visitor
  const met = visitor ? 1 - ease(distance(p.n, visitor.n) * site.radius, 3, 4.7) : 0
  const restTime = (age + 2.37 * sin(age * 0.14)) % 24
  // Shift weight, scan the skyline, then check the dead receiver. No
  // scripted pause in the controls. Walking or meeting someone frees the hand.
  const listen = envelope(age, 7.11, 7.95, 9.11, 9.83) * idle * (1 - met)
  const scan = envelope(restTime, 4.04, 5.68, 7.21, 9.42) * idle * (1 - met)
  const stand = idle * (1 - check)
  const stance = idle * (0.4 + 0.6 * sin(0.94 * t + 0.45 * sin(t * 0.83)))
  const onFoot = -0.041 - 0.186 * run - bend - 0.31 * land - 0.095 * dazed + 0.016 * breath * calm
  const spine = onFoot + flying * (-0.21 + 0.18 * fall - onFoot)
  const lean = spine + immersion * (-0.89 - spine)
  const shift = sin(phase + 0.49)
  const hipH =
    0.919 -
    0.034 * dazed -
    0.014 * stand -
    0.069 * walk -
    0.023 * run -
    0.19 * land -
    (low ? 0.293 : give ? 0.013 : 0.058) * reach +
    0.036 * walk * cos(phase * 2 + 0.96) +
    0.005 * breath
  a.rig.position.y = hipH + immersion * (0.902 + 0.048 * sin(t * 4) - hipH)
  a.rig.position.x = (0.018 * walk * shift + 0.034 * stance) * (1 - flying) * (1 - immersion)
  a.rig.rotation.y = 0.078 * walk * shift + 0.077 * stance
  a.rig.rotation.z = 0.026 * stance - 0.034 * walk * shift
  a.body.rotation.set(
    lean - .39*(p.climb || 0),
    -0.21 * sin(phase + 0.38) * walk +
      0.23 * turn -
      0.215 * stance +
      0.237 * check -
      0.132 * scan +
      reach * (axe ? 0.42 * strike - 0.17 : 0.048),
    0.09 * walk * shift -
      0.108 * turn +
      0.017 * breath -
      0.086 * stance +
      0.048 * check +
      (low ? 0.106 * reach : 0),
  )
  a.head.rotation.x =
    -lean * 0.76 -
    (low ? 0.32 : 0.19) * reach +
    0.021 * sin(t * 1.53) -
    0.31 * check -
    0.123 * dazed -
    0.19 * inspect -
    0.092 * land +
    0.16 * scan
  a.satchel.rotation.z = 0.033 * walk * sin(phase - 0.22) + 0.066 * turn
  a.satchel.rotation.x = -0.044 * walk * sin(phase * 2 - 0.39) + 0.09 * land
  const kit = gear(s)
  a.cargo.scale.setScalar(+kit.bag)
  a.shelter.scale.setScalar(+kit.roll)
  a.repair.scale.setScalar(+kit.lid)
  a.tag.rotation.set(
    -0.05 - 0.18 * walk - 0.32 * run + 0.124 * sin(4.21 * t) + 0.11 * sin(phase * 2) * walk,
    0.21 * sin(t * 2.21) + 0.174 * shift * walk + 0.27 * turn,
    -0.047 + 0.07 * sin(3.4 * t),
  )
  a.fringe.rotation.x = 0.049 * sin(t * 3.2) + 0.09 * walk * sin(2 * phase - 0.46) + 0.26 * land
  a.fringe.rotation.z = 0.046 * sin(t * 2.9) + 0.052 * walk * shift + 0.106 * turn
  const focus = clamp(check + reach + pleased + walk)
  expression(
    a,
    t,
    0.097 * walk * shift -
      0.319 * turn +
      0.119 * stance -
      0.31 * check +
      0.21 * inspect -
      0.37 * scan +
      0.164 * listen,
    focus,
    pleased,
    clamp(check + reach * 0.49 + inspect),
    exert,
  )
  a.head.rotation.z -= 0.13 * listen
  for (const limb of a.limbs) {
    const { arm, elbow, side, hip, knee, foot } = limb
    // At heel strike the opposite hand is ahead. The elbow trails the
    // shoulder by a fraction of a stride rather than locking to the pelvis.
    const swing = side * cos(phase + 0.19) * walk * (1 - 0.67 * listen)
    const step = footfall(phase + (side < 0 ? PI : 0), run)
    const forward =
      walk * step.forward + (1 - walk) * side * (0.092 + 0.018 * reach) - 0.106 * side * sin(a.rig.rotation.y)
    const sole = unit(add(add(n, right, (0.106 * side) / p.r), f, forward / p.r))
    const rise = clamp(site.sample(sole).ground - groundY, -0.124, 0.18)
    const roll = step.roll * walk
    const down =
      hipH -
      0.115 +
      0.106 * side * sin(a.rig.rotation.z) -
      rise -
      step.lift * walk -
      0.144 * Math.max(0, -sin(roll))
    leg(limb, down, forward, roll)
    if (immersion) {
      hip.rotation.x += immersion * (-0.96 + 0.26 * side * sin(5 * t) - hip.rotation.x)
      knee.rotation.x += immersion * (-0.43 - knee.rotation.x)
      foot.rotation.x += immersion * (-0.28 - foot.rotation.x)
    } else if (air) {
      hip.rotation.x += flying * (0.72 - 0.32 * fall + side * (0.47 - 0.25 * fall) - hip.rotation.x)
      knee.rotation.x += flying * (-1.21 + 0.56 * fall - knee.rotation.x)
      foot.rotation.x += flying * (-0.38 + 0.55 * fall - foot.rotation.x)
    }
    // Knees follow the pelvis. Counter-roll the planted ankle so the
    // outward weight shift does not tilt the soles or skate the stance.
    const balance =
      -(1 - immersion) *
      (a.rig.rotation.z + Math.asin(clamp(a.rig.position.x / 0.81, -0.1, 0.1))) *
      (1 - flying)
    hip.rotation.z = balance
    foot.rotation.z = -(balance + a.rig.rotation.z)
    foot.rotation.y = -0.118 * side - a.rig.rotation.y
    const swingAngle = -0.49 * swing - 0.32 * walk - 0.16 * run - 0.067 + 0.037 * breath
    const swingOut = 0.105 + 0.099 * walk + 0.084 * reach + 0.31 * land
    const flex = 0.282 + 0.39 * walk + 0.69 * run + 0.11 * swing
    arm.rotation.set(
      swingAngle + flying * (0.28 + 0.43 * side * (1 - fall) - swingAngle),
      0,
      side * (swingOut + flying * (0.72 + 0.36 * fall - swingOut)),
      'YXZ',
    )
    elbow.rotation.set(flex + flying * (0.38 - flex), 0, 0)
    if (immersion < 1) {
      // Relax the shoulder and let the forearm follow its swing a beat later.
      const rest = (1 - reach) * calm * (1 - flying)
      arm.rotation.x += rest * (0.035 * side + 0.067 * sin(1.9 * t + 0.9 * side)) - 0.24 * land
      arm.rotation.z += side * (0.04 * rest + 0.034 * walk * cos(phase - 0.3))
      elbow.rotation.x +=
        rest * (0.08 - 0.07 * side + 0.045 * sin(t * 1.9 - 0.7)) + 0.097 * side * walk * sin(phase - 0.53)
      arm.rotation.y += side * 0.246 * rest
      if (side < 0) elbow.rotation.x += 0.2 * stand
      arm.position.y =
        0.491 + 0.008 * walk * sin(2 * phase - 0.44) + 0.006 * side * stance + 0.009 * breath * calm
      if (side === 1) {
        arm.rotation.x += 0.37 * check
        arm.rotation.y += 0.63 * check
        elbow.rotation.x += 1.13 * check
      }
    } else arm.position.y = 0.491
    if(p.climb){
      const lift = .5 + .5 * side * sin(phase)
      hip.rotation.x += p.climb*(.32+lift*.92-hip.rotation.x)
      knee.rotation.x += p.climb*(-.46-lift*.97-knee.rotation.x)
      arm.rotation.x += p.climb*(2.36-1.31*lift-arm.rotation.x)
      elbow.rotation.x += p.climb*(.41+.62*lift-elbow.rotation.x)
    }
    if (immersion) {
      arm.rotation.x += immersion * (1.37 + side * 1.06 * cos(5 * t) - arm.rotation.x)
      arm.rotation.y *= 1 - immersion
      elbow.rotation.x += immersion * (0.45 - elbow.rotation.x)
    }
    if (
      act === 'towCrew' ||
      act === 'callCrew' ||
      act === 'pedal' ||
      act === 'bail' ||
      act === 'stoke' ||
      act === 'hoist' ||
      act === 'crank' ||
      act === 'pumpDeck' ||
      act === 'helpSail'
    ) {
      arm.rotation.x += reach * (1.11 + side * 0.48 * sin(4 * PI * k))
      elbow.rotation.x += reach * (0.48 + side * 0.31 * cos(4 * PI * k))
      arm.rotation.y += side * reach * 0.22
    } else if (act && !give) {
      const hitting = axe && side === 1
      arm.rotation.x += reach * (hitting ? 2.1 - 1.62 * strike : side === 1 ? (low ? 0.68 : 1.07) : 0.39)
      elbow.rotation.x += reach * (hitting ? 0.73 - 0.72 * strike : side === 1 ? 0.125 : 0.34)
      arm.rotation.y += (side * 0.19 - arm.rotation.y) * reach
    }
    if (p.pushing && !swim) {
      arm.rotation.set(0.52 + 0.043 * walk * sin(phase * 2), side * 0.04, side * 0.13)
      elbow.rotation.set(0.94 - 0.06 * walk * cos(phase * 2), 0, 0)
    }
  }
  pose(a, n, f, p.r, 1, u)
  if (listen > 0) {
    const earpiece = new Vector3(-0.157, 0.092, -0.038).applyMatrix4(a.head.world)
    offer(a, a.limbs[0], earpiece, listen, u)
  }
  if (check > 0) {
    const wound = new Vector3(-0.036, -0.124, -0.052).applyMatrix4(a.limbs[1].elbow.world)
    offer(a, a.limbs[0], wound, check, u)
  }
  if (job && !give) {
    local(m, n, f, p.r)
    const q = new Vector3(0, -0.278, 0)
      .applyMatrix4(a.limbs[1].elbow.world)
      .applyMatrix4(board.invert())
      .toArray()
    if (axe)
      hatchet(
        m,
        q,
        0.05 + 0.302 * strike,
        0.35 - 0.5 * strike,
        act === 'dig'
          ? 'pick'
          : [
                'cistern',
                'winchPost',
                'gearFirst',
                'forgeCell',
                ...arkStrikes,
                ...gridStrikes,
                'edgeAxe',
                'makePick',
                'cog',
                'mountCog',
                'stackKiln',
              ].includes(act)
            ? 'hammer'
            : p.night?.smith?.edge
              ? 'steel'
              : null,
      )
    else if (act === 'water' || act === 'sleep' || act === 'rinse') jar(m, q, 0x52afb5)
    else if (act === 'seedCase' || act === 'fuel') jar(m, q, act === 'seedCase' ? 0xffc346 : 0x3dc3bf)
    else if (act === 'stow') {
      m.ball(...q, 0.144, 0.182, 0.142, 0xd59e5a, 6)
      m.rod([q[0], q[1] + 0.153, q[2]], [q[0], q[1] + 0.201, q[2]], 0.054, 0x5a372b, 6)
    } else if (act === 'towCrew' && k > 0.14) {
      // The end of the line follows the moving raft as water rises.
      const c = job.target,
        pos = mul(c.n, site.sample(c.n).ground + c.lift + 0.39)
      const delta = add(pos, n, -p.r)
      const target = [dot(delta, right), dot(delta, n), -dot(delta, f)]
      const thrown = ease(k, 0.14, 0.51)
      let prev = q
      for (let i = 1; i <= 7; i++) {
        const l = i / 7,
          to = add(q, add(target, q, -1), l * thrown)
        to[1] += Math.sin(l * PI) * (0.55 - 0.81 * thrown) * thrown
        if (distance(prev, to) > 0.001) m.rod(prev, to, 0.018, 0xfbc569, 4)
        prev = to
      }
      m.ball(...prev, 0.097, 0.092, 0.097, 0xe36028, 6)
    } else if (act === 'berry' && k > 0.45) m.ball(...q, 0.063, 0.073, 0.064, 0xda3427, 8)
  }
  const pack = new Vector3(0, 0, kit.bag ? 0.164 : 0.032).applyMatrix4(a.satchel.world)
  const [x, y, z] = pack.applyMatrix4(board.copy(a.rig.world).invert()).toArray()
  const frame = local(m, n, f, p.r + hipH)
  if (p.night?.tide?.carrying) {
    m.ball(x - 0.17, y + 0.18, z + 0.052, 0.14, 0.157, 0.123, 0xd79041, 8)
    m.cone(x - 0.17, y + 0.29, z + 0.052, 0.04, 0.084, 0xffd279, 8, 0.086)
    m.cone(x - 0.17, y + 0.29, z + 0.052, 0.052, 0.036, 0xbb4727, 8, 0.064)
  }
  if (p.night?.flower) {
    const age = (p.tick - p.night.giftTick) / 60
    if (age < 0.316 && !job) offer(a, a.limbs[0], pin(a), 1 - ease(age, 0, 0.316), u)
    const spot = pin(a).applyMatrix4(board.copy(a.rig.world).invert())
    blossom(m, spot.x + 0.036, spot.y + 0.108, spot.z, p.night.flower === 'blue')
  }
  if (p.night?.axe && !axe)
    hatchet(frame, [x + 0.207, y + 0.112, z - 0.065], 0.01, 0.177, p.night?.smith?.edge ? 'steel' : null)
  const smith = p.night?.smith
  if (smith) {
    if (smith.pick && act !== 'dig') hatchet(frame, [x - 0.203, y + 0.099, z + 0.053], 0.01, 0.242, 'pick')
    if (smith.cog && !smith.installed) {
      for (let i = 0; i < 10; i++) {
        const pt = (t) => [x + 0.17 * cos(t), y + 0.084 + 0.17 * sin(t), z + 0.133]
        const a = (i * PI) / 5
        m.rod(pt(a), pt(a + PI / 5), 0.029, 0x8ca9bf, 4)
        if (i % 2 === 0) m.rod([x, y + 0.084, z + 0.133], pt(a), 0.019, 0x446182, 4)
      }
    } else
      for (let i = 0; i < smith.ore; i++)
        m.ball(
          x - 0.12 + 0.077 * i,
          y + 0.218 + (i % 2) * 0.023,
          z + 0.061,
          0.053,
          0.064,
          0.073,
          i % 2 ? 0xda602d : 0x384767,
          5,
        )
  }
  for (let i = 0; i < Math.min(3, p.night?.wood || 0); i++)
    m.rod([x - 0.224, y - 0.067 + i * 0.053, z], [x + 0.169, y - 0.067 + i * 0.053, z], 0.029, 0x9c6033, 7)
}
function jar(m, [x, y, z], c) {
  m.cone(x, y - 0.061, z, 0.052, 0.123, c, 12, 0.053)
  m.cone(x, y - 0.026, z, 0.054, 0.043, 0xffce8b, 12, 0.054)
  m.cone(x, y + 0.061, z, 0.055, 0.023, ice, 12, 0.05)
}
function gardener(a, p, site, t, u, actor, m, wave, neighbour = null) {
  const s = p.night,
    worker = neighbour || s.launch?.people?.[0] || s.storm?.evac || s.vale?.worker,
    n = worker?.n || s.visitor.n,
    d = distance(p.n, n) * site.radius
  const job = !neighbour && s.work?.target.key === 'visitor' ? s.work : null
  const release = neighbour ? null : p.motion?.release
  const leaving = release?.type === 'share' || release?.type === 'preserve'
  const weight = leaving ? ease(release.until - p.tick, 0, 15) : 1
  const k = job ? job.elapsed / job.total : leaving ? release.phase : 0,
    receive = weight * envelope(k, 0.04, 0.338, 0.779, 1)
  const interest = 1 - ease(d, 2.7, 6.8)
  const home = tangent(n, site.f),
    toPlayer = tangent(n, p.n)
  // Look up from gathering as the traveller comes within earshot.
  const angle = Math.atan2(dot(toPlayer, cross(home, n)), dot(toPlayer, home))
  const f = worker ? tangent(n, worker.f) : heading(n, home, angle * interest)
  const pace = worker?.walk ? worker.travel * 5.44 : 0
  const strideMix = worker?.pace ?? 1
  if (worker?.greet) wave = worker.greet
  const cut = worker?.phase === 'cut' ? sin((PI * worker.delay) / 78) ** 2 : 0
  const dip = worker?.walk
    ? 0.088
    : worker?.phase === 'cut'
      ? 0.81 * cut
      : (0.224 + 0.084 * sin(t * 1.9)) * (1 - interest) + 0.023 * sin(t * 2.03)
  const nod = weight * envelope(k, 0.1, 0.38, 0.61, 0.86)
  const shift = sin(t * 1.26 + 1.36)
  const tipHat = worker ? 0 : (1 - wave) * (1 - receive) * envelope(d, 2.74, 3.36, 4.44, 5.49)
  const step = clamp(d - 1.187, 0, 0.842)
  const lead = weight * envelope(k, 0, 0.275, 0.82, 1),
    trail = weight * envelope(k, 0.176, 0.381, 0.721, 0.923)
  const offset = step * (lead + trail) * 0.5
  const stance = unit(add(n, f, offset / site.radius)),
    floor = site.sample(stance).ground + (worker?.lift || s.tide?.raft || 0)
  a.rig.position.y = 0.918 - 0.04 * receive - 0.017 * dip
  a.body.rotation.set(-dip - 0.159 * receive, 0.047 * shift, 0.023 * shift)
  a.head.rotation.x = 0.091 * interest - 0.158 * nod - 0.11 * (1 - interest) + 0.017 * sin(t * 1.75)
  const warmth = s.flower ? 1 - ease((p.tick - s.giftTick) / 60, 1.9, 4) : 0
  a.rig.position.x = 0.024 * shift * (1 - receive)
  a.head.rotation.x -=
    weight * (0.09 * envelope(k, 0.04, 0.22, 0.29, 0.51) + 0.14 * envelope(k, 0.42, 0.62, 0.71, 0.8))
  const delight = warmth && envelope((p.tick - s.giftTick) / 60, 0, 0.33, 0.49, 0.92)
  a.head.rotation.x -= 0.108 * delight
  a.body.rotation.z -= 0.06 * wave
  a.body.rotation.y += 0.057 * wave - 0.036 * receive
  a.hem.rotation.z = 0.029 * shift - 0.035 * wave
  expression(
    a,
    t * 1.103 + 1.237,
    (1 - interest) * 0.22 * shift + 0.036 * sin(t * 1.26),
    interest,
    clamp(0.23 * interest + 0.71 * nod + 0.8 * warmth + 0.42 * wave),
    clamp(1 - interest + nod),
    0,
  )
  for (let i = 0; i < a.locks.length; i++) {
    const curl = a.locks[i].rotation
    curl.x += 0.134 * weight * envelope(k, 0.16, 0.45, 0.65, 0.94) + 0.124 * delight
    curl.z += 0.08 * wave * sin(t * 6.1 + i * 0.66)
  }
  for (const limb of a.limbs) {
    const { arm, side, elbow, foot } = limb
    const moving = side === 1 ? lead : trail
    const forward = worker?.walk
      ? side * 0.272 * sin(pace) * strideMix
      : (moving * step - offset) / 0.938 + 0.06 * side
    const lift = worker?.walk
      ? 0.098 * Math.max(0, side * cos(pace)) * strideMix
      : sin(PI * moving) * clamp(step * 4) * 0.103
    const ground =
      site.sample(
        unit(add(add(stance, f, forward / site.radius), cross(f, stance), side * (0.1 / site.radius))),
      ).ground + (worker?.lift || s.tide?.raft || 0)
    leg(limb, a.rig.position.y - 0.115 - (ground - floor) / 0.938 - lift, forward, 0)
    foot.rotation.y = -0.12 * side
    arm.rotation.set(
      0.062 + 0.057 * sin(t * 2.2 + side) + (1 - interest) * (0.31 + 0.131 * sin(t * 1.76 + side)),
      0,
      side * (0.159 + (side === 1 ? wave * (1.31 + 0.088 * sin(t * 5.3)) : 0)),
      'YXZ',
    )
    arm.position.y = 0.491 + 0.006 * side * shift + 0.022 * (side === 1 ? wave : 0)
    elbow.rotation.set(
      0.43 + 0.064 * side * sin(t * 1.93) + 0.35 * (1 - interest),
      0,
      side === 1 ? wave * wave * (1.16 + 0.377 * sin(t * 9.55 - 0.42)) : 0,
    )
    if (worker) {
      arm.rotation.x =
        worker.lift && s.storm.status === 'moving'
          ? 0.65 + side * 0.2 * sin(t * 4.4)
          : worker.phase === 'back'
            ? 0.67
            : 0.14 - side * 0.31 * sin(pace) * strideMix + 0.61 * cut
      elbow.rotation.x = worker.phase === 'back' ? 1.15 : 0.37 + 0.19 * cut
    }
  }
  if (neighbour) {
    const busy =
      s.wind?.[neighbour.i ? 'sail' : 'axle'] > 0 ||
      neighbour.phase === 'packing' ||
      s.work?.target.key === neighbour.key
    const sewing = neighbour.phase === 'settled'
    const beat = 0.5 + 0.5 * sin(t * (busy ? 5 : 2.75))
    a.body.rotation.x = neighbour.walk
      ? -0.118
      : busy
        ? -0.28 - 0.2 * beat
        : sewing
          ? -0.13 - 0.048 * beat
          : -0.024
    a.head.rotation.x += busy ? -0.24 : 0
    if (neighbour.walk || busy || sewing) {
      for (const { arm, elbow, side } of a.limbs) {
        if (neighbour.walk && !neighbour.cargo) continue
        arm.rotation.x = busy
          ? 0.56 + 0.23 * beat
          : sewing
            ? 0.56 + 0.21 * side * beat
            : 0.68 + 0.035 * side * sin(pace)
        elbow.rotation.x = busy ? 0.89 - 0.43 * beat : sewing ? 0.78 + 0.24 * beat : 1.02
      }
    }
  }
  pose(a, stance, tangent(stance, f), floor, neighbour ? (neighbour.i ? 0.94 : 1.032) : 0.938, u)
  if (tipHat > 0) {
    const brim = new Vector3(-0.209, 0.226, -0.155).applyMatrix4(a.head.world)
    offer(a, a.limbs[0], brim, tipHat, u)
  }
  if (job || leaving)
    exchange(
      actor,
      a,
      job,
      k,
      p.n,
      heading(p.n, p.f, p.angle),
      u,
      m,
      weight,
      leaving ? release : null,
      p.angle,
      site.radius,
    )
}
// Solve the two forearms to a shared point in world space. The food and
// flower follow different pairs of hands and change owners at different
// times. No inventory change until the simulation commits the exchange.
const pin = (actor) => new Vector3(-0.182, 0.423, 0.114).applyMatrix4(actor.body.world)
const hand = (limb) => new Vector3(0, -0.295, 0).applyMatrix4(limb.elbow.world)
function offer(actor, limb, target, amount, u) {
  const delta = target.clone().applyMatrix4(board.copy(actor.body.world).invert()).sub(limb.arm.position)
  const h = clamp(delta.length(), 0.132, 0.595)
  const angle = Math.acos(clamp((h * h - 0.301 ** 2 - 0.295 ** 2) / (2 * 0.301 * 0.295), -1, 1))
  const { arm, elbow, side } = limb
  // Choose an elbow plane separately from the palm target. A reach above
  // the shoulder folds outwards, rather than twisting through the face.
  const aim = delta.normalize()
  const high = ease(aim.y, 0.12, 0.78)
  const pole = new Vector3(side * (0.42 + 0.57 * high), -1, -0.69 * high)
  pole.addScaledVector(aim, -pole.dot(aim)).normalize()
  const along = (h * h + 0.301 ** 2 - 0.295 ** 2) / (2 * 0.301 * h)
  const upper = aim
    .clone()
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, 1 - along * along)))
  const y = upper.negate(),
    x = new Vector3().crossVectors(aim, y).normalize()
  const z = new Vector3().crossVectors(x, y)
  const goal = new Quaternion().setFromRotationMatrix(board.makeBasis(x, y, z))
  const start = new Quaternion().setFromEuler(arm.rotation)
  arm.rotation.setFromQuaternion(start.slerp(goal, amount), 'YXZ')
  elbow.rotation.x += (angle - elbow.rotation.x) * amount
  for (const j of [arm, elbow]) {
    j.world.makeRotationFromEuler(j.rotation).setPosition(j.position).premultiply(j.parent.world)
    j.world.toArray(u, 64 + 16 * j.slot)
  }
  return hand(limb)
}
function exchange(actor, guest, job, k, n, f, u, m, weight, release, angle, radius) {
  local(m, n, f, 0)
  // Work in the tangent frame at the traveller's feet for upright props.
  const basis = board
    .makeBasis(new Vector3(...cross(f, n)), new Vector3(...n), new Vector3(...mul(f, -1)))
    .invert()
    .clone()
  // Pull back from the last contact, not from the moving midpoint.
  // When the player turns away both hands should return to their own
  // bodies. Never attach a prop to the hands after cancellation.
  let undo, up, oldOrigin, origin
  if (release) {
    undo = angle - release.angle
    up = new Vector3(...n)
    oldOrigin = new Vector3(...release.n).multiplyScalar(radius)
    origin = new Vector3(...n).multiplyScalar(radius)
  }
  const saved = (point) => point.sub(origin).applyAxisAngle(up, undo).add(oldOrigin)
  const current = (point) => point.sub(oldOrigin).applyAxisAngle(up, -undo).add(origin)
  for (let i = 0; i < 2; i++) {
    const first = i ? actor : guest,
      last = i ? guest : actor
    const a = first.limbs[1],
      b = last.limbs[0]
    const centre = new Vector3().setFromMatrixPosition(a.arm.world)
    const other = new Vector3().setFromMatrixPosition(b.arm.world)
    if (release) saved(i ? centre : other)
    centre.lerp(other, 0.5)
    centre.addScaledVector(new Vector3(...n), i ? -0.168 : -0.218)
    // Opposite palms hold the sides of the jar or the flower stem.
    const gap = new Vector3(...f).multiplyScalar(i ? 0.051 : -0.036)
    if (release) gap.applyAxisAngle(up, undo)
    const pick = centre.clone().sub(gap)
    const from = offer(
      first,
      a,
      release && i ? current(pick) : pick,
      weight * envelope(k, i ? 0 : 0.186, i ? 0.32 : 0.55, i ? 0.46 : 0.747, i ? 0.716 : 0.97),
      u,
    )
    // After accepting the flower, lift it outside the left elbow and
    // fasten it at the shoulder strap before the simulation saves.
    const target = centre.add(gap)
    if (release && !i) current(target)
    if (!i) {
      const tuck = ease(k, 0.724, 0.985)
      target.lerp(pin(actor), tuck).addScaledVector(new Vector3(...cross(f, n)), -0.216 * sin(PI * tuck))
    }
    const to = offer(
      last,
      b,
      target,
      weight * (i ? envelope(k, 0.132, 0.341, 0.63, 1) : ease(k, 0.29, 0.586)),
      u,
    )
    if (!job) continue
    const gift = from.lerp(to, ease(k, i ? 0.36 : 0.609, i ? 0.46 : 0.725)).applyMatrix4(basis)
    const [x, y, z] = gift.toArray()
    if (!i) blossom(m, x + 0.036 * ease(k, 0.724, 0.985), y + 0.108, z, job.type === 'preserve')
    else if (job.type === 'preserve') jar(m, [x, y, z], 0xc03927)
    else m.ball(x, y + 0.039, z, 0.067, 0.072, 0.064, 0xe54423, 8)
  }
}
function visible(site, vp, a) {
  if (!vp) return true
  const point = mul(a.n, site.sample(a.n).ground + (a.lift || 0) + 1)
  return inView(vp, [...point.map((x) => x - 1.55), ...point.map((x) => x + 1.55)])
}
export function ensemble(dev, site) {
  const actor = tailor(),
    resident = tailor(1, site.identity)
  for (const [name, a] of [
    ['wanderer', actor],
    ['gardener', resident],
  ]) {
    dev.set(name, a.mesh)
    dev.set(name + 'Shade', a.shade)
  }
  let neighbours
  function tradespeople(p, t, u, props, layers, cast, vp) {
    const crew = p.night?.launch?.people
    const homes = crew ? crew.slice(1).filter((c) => !c.boarded) : p.night?.district?.homes
    if (!homes?.length || !homes.some((a) => distance(a.n, p.n) * site.radius < 31.5)) return
    if (!neighbours) {
      const palette = site.identity,
        rain = palette.hat === 'peak'
      neighbours = [
        tailor(2, {
          ...palette,
          skin: rain ? 0x995e46 : 0xc28053,
          hair: 0x412739,
          band: 0xdb6e22,
          mantle: rain ? 0x22566c : 0x304361,
          apron: 0xa46232,
        }),
        tailor(3, {
          ...palette,
          hair: 0x32243c,
          tunic: 0xf0b399,
          band: 0xf15f4a,
          mantle: rain ? 0x534279 : 0x873250,
          apron: 0xf4b954,
        }),
      ]
      dev.set('neighbours', pairBatch(neighbours[0].mesh, neighbours[1].mesh))
      dev.set('neighbourShade', pairBatch(neighbours[0].shade, neighbours[1].shade))
    }
    let present = 0,
      seen = 0
    for (let i = 0; i < 2; i++) {
      const a = homes.find((h) => (crew ? h.index === i + 1 : h.i === i))
      if (!a || distance(a.n, p.n) * site.radius >= 31.5) {
        u.fill(0, 64 + (56 + 28 * i) * 16, 64 + (84 + 28 * i) * 16)
        continue
      }
      if (site.residentSpans) {
        present |= 1 << i
        if (visible(site, vp, a)) seen |= 1 << i
      }
      gardener(
        neighbours[i],
        p,
        site,
        t + 1.96 + i * 1.87,
        u,
        actor,
        props,
        a.phase === 'stuck' || (crew && !a.called) ? 0.91 : 0,
        a,
      )
    }
    if (site.residentSpans) {
      // Keep both actors in one draw if visible. A distant or off-camera
      // partner no longer submits an entire second outfit to the GPU.
      const span = (list, mask, key, part) => {
        if (mask === 3) list.push(key)
        else if (mask)
          list.push({
            key,
            first: mask === 1 ? 0 : neighbours[0][part].count,
            count: neighbours[mask - 1][part].count,
          })
      }
      span(layers, seen, 'neighbours', 'mesh')
      span(cast, present, 'neighbourShade', 'shade')
      return
    }
    if (homes.some((a) => visible(site, vp, a))) layers.push('neighbours')
    cast.push('neighbourShade')
  }
  return (p, t, u, layers, cast, asleep, vp) => {
    const props = new Mesh()
    if (!asleep) {
      walk(actor, p, site, t, u, props)
      layers.push('wanderer')
      cast.push('wandererShade')
    }
    const crew = p.night?.launch?.people
    const guest = crew
      ? crew[0].boarded
        ? null
        : crew[0]
      : p.night?.storm?.evac || p.night?.vale?.worker || p.night?.visitor
    if (guest && Math.hypot(...add(p.n, guest.n, -1)) * site.radius < 31.5) {
      const greeting = p.night.storm?.evac || p.night.vale?.worker ? null : p.motion?.wave
      const wave =
        (crew && !guest.called) || p.night.storm?.status === 'adrift'
          ? 0.8 + 0.17 * sin(t * 3)
          : greeting != null
            ? envelope((p.tick - greeting) / 60, 0.14, 0.58, 1.66, 2.18)
            : 0
      gardener(resident, p, site, t, u, actor, props, wave)
      if (!p.night.district || visible(site, vp, guest)) layers.push('gardener')
      cast.push('gardenerShade')
    }
    tradespeople(p, t, u, props, layers, cast, vp)
    return props
  }
}
