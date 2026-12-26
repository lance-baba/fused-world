import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { tailor } from './traveller.js'
import { Mesh, mul, plus, cross, clamp, unit } from '../view/mesh.js'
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
    j.world.premultiply(j.parent?.world || board)
    j.world.toArray(u, 64 + j.slot * 16)
  }
}
function glance(a, t, look) {
  const blink = 1 - 0.97 * clamp((cos(1.83 * t + 0.61 * sin(t) + 1.24) - 0.994) * 170)
  for (const e of a.eyes) e.scale.y = blink
  for (const l of a.locks) l.rotation.x = 0.07 * sin(t * 4.7)
  a.head.rotation.y = look + 0.049 * sin(t * 0.97)
  a.plume.rotation.z = sin(t * 2.6) * 0.086
  a.charm.rotation.z = 0.16 * sin(t * 4.2)
  a.needle.rotation.z = t * 0.09
}
function blossom(m, x, y, z, blue) {
  m.rod([x - 0.039, y - 0.109, z], [x, y, z], 0.008, 0x427450, 4)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    m.ball(x + 0.041 * sin(a), y + 0.041 * cos(a), z, 0.028, 0.029, 0.019, blue ? 0x6edbff : 0xffbe24, 5)
  }
  m.ball(x, y, z + 0.018, 0.029, 0.029, 0.023, blue ? 0xffdf83 : 0x994d1b, 6)
}
function walk(a, p, site, t, u, m) {
  const n = p.n,
    f = heading(n, p.f, p.angle),
    right = cross(f, n)
  const speed = Math.hypot(p.vx, p.vz),
    walk = clamp(speed / 3),
    run = clamp((speed - 3) / 3.35)
  const swim = p.swim,
    air = !p.grounded && !swim
  const job = p.night?.work,
    act = job?.type,
    k = job ? job.elapsed / job.total : 0
  const give = act === 'share' || act === 'preserve'
  const axe = ['split', 'chop', 'pitch', 'patch'].includes(act)
  const reach = clamp(Math.min(k, 1 - k) * 5),
    strike = axe ? sin(2 * PI * k) ** 4 : 0
  const bend = reach * (give ? 0.14 : axe ? 0.1 + 0.28 * strike : act === 'berry' ? 0.32 : 0.82)
  const phase = swim ? t * 5 : p.stride
  const breath = sin(t * 2.42)
  const lean = swim ? -0.89 : -0.035 - 0.13 * run - bend - 0.26 * p.impact
  const hipH =
    0.933 -
    0.049 * walk -
    0.061 * run -
    0.22 * p.impact -
    0.26 * bend +
    0.027 * walk * cos(phase * 2) +
    0.004 * breath
  a.rig.position.y = swim ? 0.902 + 0.048 * sin(t * 4) : hipH
  a.body.rotation.set(
    lean,
    -0.134 * cos(phase) * walk + 0.09 * reach,
    0.043 * walk * sin(phase) + 0.013 * breath,
  )
  a.head.rotation.x = -lean * 0.63 - 0.099 * reach
  a.satchel.rotation.z = 0.032 * walk * sin(phase)
  glance(a, t, 0.038 * walk * sin(phase))
  for (const limb of a.limbs) {
    const { arm, elbow, side, hip, knee, foot } = limb
    const swing = side * sin(phase) * walk,
      lift = Math.max(0, side * cos(phase)) * walk
    const forward = swing * (0.303 + 0.122 * run)
    const sole = unit(add(add(n, right, (0.106 * side) / p.r), f, forward / p.r))
    const rise = clamp(site.sample(sole).ground - p.r, -0.09, 0.17)
    // Two-link leg solve, matching the radial floor on each side of a ridge.
    const down = hipH - 0.115 - rise - lift * (0.124 + 0.159 * run)
    const h = clamp(Math.hypot(down, forward), 0.1, 0.824)
    const fold = Math.acos(clamp((h * h - 0.418 ** 2 - 0.406 ** 2) / (2 * 0.418 * 0.406), -1, 1))
    const angle = Math.atan2(forward, down) + Math.atan2(0.406 * sin(fold), 0.418 + 0.406 * cos(fold))
    hip.rotation.x = swim ? -0.96 + 0.26 * side * sin(phase) : air ? 0.74 + 0.43 * side : angle
    knee.rotation.x = swim ? -0.43 : air ? -1.12 : -fold
    foot.rotation.x = swim ? -0.28 : air ? 0.1 : fold - angle - 0.27 * lift
    foot.rotation.y = -0.064 * side
    arm.rotation.z = side * (air ? 1.17 : 0.12 + 0.08 * walk + 0.084 * reach)
    arm.rotation.x = swim ? 1.37 + side * 1.06 * cos(phase) : air ? 0.28 : -0.43 * swing - 0.13 * walk
    elbow.rotation.x = swim ? 0.45 : air ? 0.19 : 0.24 + 0.34 * walk + 0.78 * run
    if (job) {
      const hitting = axe && side === 1
      arm.rotation.x += reach * (hitting ? 1.87 - 1.51 * strike : give ? 1.06 : 0.74)
      elbow.rotation.x += reach * (hitting ? 0.78 - 0.68 * strike : give ? 0.39 : 0.19)
      arm.rotation.y = side * 0.29 * reach
    } else arm.rotation.y = 0
  }
  pose(a, n, f, p.r, 1, u)
  if (job && (!give || k < 0.57)) {
    local(m, n, f, p.r)
    const q = new Vector3(0, -0.278, 0)
      .applyMatrix4(a.limbs[1].elbow.world)
      .applyMatrix4(board.invert())
      .toArray()
    if (axe) hatchet(m, q, 0.34 * strike, 0.36 - 0.5 * strike)
    else if (act === 'water' || act === 'sleep' || act === 'preserve') {
      const [x, y, z] = q
      m.cone(x, y - 0.083, z, 0.064, 0.155, act === 'preserve' ? 0xcd4432 : 0x52afb5, 9, 0.061)
      m.cone(x, y + 0.072, z, 0.064, 0.026, ice, 9, 0.055)
    } else if (give || act === 'berry') m.ball(...q, 0.063, 0.073, 0.064, 0xda3427, 8)
  }
  const pack = new Vector3(0, 0, 0.164).applyMatrix4(a.satchel.world)
  const pivot = pack.applyMatrix4(board.copy(a.rig.world).invert()).toArray()
  const [x, y, z] = pivot
  const frame = local(m, n, f, p.r + hipH)
  if (p.night?.flower) blossom(m, x + 0.11, y + 0.193, z - 0.031, p.night.flower === 'blue')
  if (p.night?.axe && !axe) hatchet(frame, [x - 0.18, y + 0.024, z - 0.066], 0.01, 0.177)
  for (let i = 0; i < Math.min(3, p.night?.wood || 0); i++)
    m.rod([x - 0.224, y - 0.067 + i * 0.053, z], [x + 0.169, y - 0.067 + i * 0.053, z], 0.029, 0x9c6033, 7)
}
function gardener(a, p, site, t, u, m) {
  const s = p.night,
    n = s.visitor.n
  const f = tangent(n, p.n)
  const d = distance(p.n, n) * 100
  const job = s.work?.target.key === 'visitor' ? s.work : null
  const receive = job ? sin((PI * job.elapsed) / job.total) ** 2 : 0
  const wave = s.flower && d < 5 ? Math.max(0, cos(t * 1.08)) ** 4 : 0
  const dip = (1 - wave) * (0.5 + 0.5 * sin(2.31 * t)) * (s.flower ? 0.06 : 0.18)
  a.rig.position.y = 0.93 - 0.035 * dip
  a.body.rotation.set(-dip - 0.19 * receive, 0, 0.031 * sin(t * 1.53))
  a.head.rotation.x = 0.56 * dip + 0.1 * sin(t * 2.1)
  glance(a, t, 0.08 * sin(t * 1.26))
  for (const { side, arm, elbow, hip, knee, foot } of a.limbs) {
    arm.rotation.z = side * (0.13 + (side === 1 ? wave * 1.59 : 0))
    arm.rotation.x = 0.1 + 0.78 * receive + 0.13 * sin(t * 2.2 + side)
    elbow.rotation.x = 0.49 + 0.22 * receive
    elbow.rotation.z = side === 1 ? wave * (1.05 + 0.46 * sin(t * 11)) : 0
    hip.rotation.x = 0.19 + 0.04 * side
    knee.rotation.x = -0.35
    foot.rotation.x = 0.16
  }
  const step = receive * clamp(d - 1.16, 0, 0.37)
  const stance = unit(add(n, f, step / 100))
  const floor = site.sample(stance).ground
  pose(a, stance, tangent(stance, f), floor, 0.938, u)
  if (job) {
    const delivery = job.elapsed / job.total
    const wrist = new Vector3(0, -0.289, 0).applyMatrix4(a.limbs[0].elbow.world).applyMatrix4(board.invert())
    local(m, stance, tangent(stance, f), floor)
    if (delivery >= 0.57) {
      if (job.type === 'preserve') {
        m.cone(wrist.x, wrist.y - 0.083, wrist.z, 0.064, 0.155, 0xcd4432, 9, 0.061)
        m.cone(wrist.x, wrist.y + 0.072, wrist.z, 0.064, 0.026, ice, 9, 0.055)
      } else m.ball(...wrist.toArray(), 0.065, 0.074, 0.065, 0xe54423, 7)
    }
    const palm = new Vector3(0, -0.289, 0).applyMatrix4(a.limbs[1].elbow.world).applyMatrix4(board)
    blossom(m, palm.x, palm.y + 0.098, palm.z, job.type === 'preserve')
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
  return (p, t, u, layers, cast, asleep) => {
    const props = new Mesh()
    if (!asleep) {
      walk(actor, p, site, t, u, props)
      layers.push('wanderer')
      cast.push('wandererShade')
    }
    if (p.night?.visitor && Math.hypot(...add(p.n, p.night.visitor.n, -1)) < 0.315) {
      gardener(resident, p, site, t, u, props)
      layers.push('gardener')
      cast.push('gardenerShade')
    }
    return props
  }
}
