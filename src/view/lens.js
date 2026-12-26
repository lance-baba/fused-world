// Rendering, touch picking and a simulated player's viewport share one lens.
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { sin, cos, min, max, unit, mul, plus, sub, dot, clamp } from './mesh.js'
import { pos } from './planet.js'
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
const vec = (v) => new Vector3(...v)
const mix = (a, b, k) => a + (b - a) * k
export function camera(matrix, eye, target, up = [0, 1, 0]) {
  const inv = new Matrix4()
    .lookAt(vec(eye), vec(target), vec(up))
    .setPosition(...eye)
    .invert()
  return matrix.multiply(inv)
}

export function lens(c, width, height) {
  const w = width,
    h = height
  let eye, center, vp
  const { zoom, yaw, tilt, x, z } = c,
    A = w / h
  const k = smooth((zoom - 0.03) / 0.5)
  const f = 0.374 / max(0.64, min(A, 1)),
    v = 0.374 / min(A, 1)
  const distance = Math.sqrt(10000 + (100 / (v * min(A, 1) * (A > 1 ? 0.61 : 0.7))) ** 2)
  const d = Math.exp(mix(Math.log(distance - 100), Math.log(6.3), zoom))
  const spin = mix(c.orbit, yaw, k),
    a = mix(c.polar, tilt, k)
  const n = [sin(a) * sin(spin), cos(a), sin(a) * cos(spin)]
  const aim = pos(x, z, 1.05),
    offset = mul(aim, k)
  eye = plus(offset, mul(n, d + 100 * (1 - k)))
  center = offset
  const up = [-cos(a) * sin(spin), sin(a), -cos(a) * cos(spin)]
  const near = zoom < 0.46 ? 1 : 0.09
  const y = mix(v, f, k) * near
  vp = camera(new Matrix4().makePerspective(-y * A, y * A, y, -y, near, 1200), eye, center, up)
  function project(p) {
    const q = vec(p).applyMatrix4(vp)
    return {
      x: ((q.x + 1) * width) / 2,
      y: ((1 - q.y) * height) / 2,
      shown: q.z < 1 && q.z > 0 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && dot(unit(p), sub(eye, p)) > 0,
    }
  }
  return { project, eye, vp, distance, d }
}
