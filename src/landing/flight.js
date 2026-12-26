import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { Quaternion } from 'three/src/math/Quaternion.js'
import { camera } from '../view/lens.js'
import { unit, cross, clamp, mul, plus } from '../view/mesh.js'
import { add, distance, tangent } from './surface.js'
import { heading } from './walk.js'
import { explorer } from './hero.js'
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
function safeRange(site, target, boom, requested) {
  // Contract the boom before a ridge, ruin or the hull can hide the player.
  for (let l = 0.36; l < requested; l += 0.19) {
    const e = add(target, boom, l),
      n = unit(e),
      r = Math.hypot(...e)
    const sample = site.sample(n)
    if (r < Math.max(sample.ground, sample.water) + 0.23) return Math.max(0.4, l - 0.19)
    for (const o of site.obstacles)
      if (distance(o.n, n) * 100 < o.r + 0.24 && r < site.sample(o.n).ground + 5)
        return Math.max(0.6, l - 0.19)
  }
  return requested
}

export function flight(dev, site, map, land, initial, metrics) {
  const start = rotation(initial.n, initial.east)
  const u = new Float32Array(44)
  const ground = coast(dev, site, map, land)
  const sky = document.querySelector('#air'),
    glow = document.querySelector('#glow')
  let boomLength = 0,
    oldHeight = -1,
    smoothedR,
    prior = 0
  dev.set('ruins', ruins(site))
  return function draw(p, control, time, t, w, h) {
    const dt = clamp(t - prior, 0, 0.1)
    prior = t
    const { n, f } = p
    const aim = heading(n, f, control.yaw),
      right = unit(cross(aim, n))
    const level = smooth(time, 0, 2.8),
      dive = smooth(time, 0.6, TOUCHDOWN),
      turn = smooth(time, 2.65, TOUCHDOWN)
    const groundView = smooth(time, 3.45, 5.15)
    const direction = level < 1 ? start.clone().slerp(rotation(n, right), level) : null
    const up = direction ? axis(direction, 0, 0, 1) : n,
      leftRight = direction ? axis(direction, 1, 0, 0) : right
    const front = cross(up, leftRight)
    const pitch = mix(Math.PI / 2, control.pitch, turn)
    const boom = add(mul(up, Math.sin(pitch)), front, -Math.cos(pitch))
    const cameraUp = add(mul(up, Math.cos(pitch)), front, Math.sin(pitch))
    const impact = Math.max(0, time - IMPACT)
    const rumble = impact < 0.55 ? 0.13 * Math.sin(impact * 44) * Math.exp(-impact * 7) : 0
    const ideal = p.r + 1.52 + rumble - (p.swim ? 0.2 : 0)
    smoothedR =
      smoothedR === undefined ? ideal : mix(smoothedR, ideal, 1 - Math.exp(-dt * (p.grounded ? 19 : 10)))
    const focus = mul(up, smoothedR * smooth(time, 0, 2.7))
    const dist = control.range + 0.22 * clamp((Math.hypot(p.vx, p.vz) - 3) * 0.35)
    const range = turn > 0.45 ? safeRange(site, focus, boom, dist) : dist
    boomLength = !boomLength ? range : Math.min(range, boomLength + dt * 6)
    const distanceToGround = Math.exp(mix(Math.log(395), Math.log(boomLength), dive))
    const eye = add(focus, boom, distanceToGround)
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
        mul(up, mix(0.72, 0.75, level)),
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
    u.set([...eye, t, ...light, 0, 1, groundView, 0.72 + 0.16 * groundView, 0], 32)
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
      cast.push('wood')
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
    if (time >= 2.75) layers.push(...grass)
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
      dev.set('hero', explorer(arriving, site, t))
      layers.push('hero')
      cast.push('hero')
    }
    Object.assign(metrics, dev.draw(u, layers, cast), {
      range: distanceToGround,
      eye,
      progress: time / TOUCHDOWN,
    })
    glow.style.opacity = 1 - smooth(time, 0.4, 2.2)
    sky.style.opacity = smooth(time, 2.54, 4.12)
    sky.style.setProperty('--sky-y', Math.round(h * (0.51 - Math.sin(control.pitch) / (2 * half))) + 'px')
    sky.style.setProperty('--sky-x', Math.round((-control.yaw * 1080) / (2 * Math.PI)) + 'px')
  }
}
