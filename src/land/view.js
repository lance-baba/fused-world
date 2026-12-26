import { flight } from '../landing/flight.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import { device } from '../view/device.js'
import { camera } from '../view/lens.js'
import { clamp, unit, mul, dot, sub, plus, cross, rng, TAU } from '../view/mesh.js'
import { above, normals, terrainBuilder, atmosphere, waterBuilder, gauge } from './art.js'

function stars(canvas, w, h) {
  const ctx = canvas.getContext('2d'),
    r = rng(57)
  canvas.width = w
  canvas.height = h
  for (let i = 0; i < (w * h) / 650; i++) {
    const x = r() * w,
      y = r() * h,
      R = r() ** 4 * 1.1 + 0.25
    ctx.globalAlpha = 0.22 + r() * 0.73
    ctx.fillStyle = i % 7 === 0 ? '#ffe6af' : '#efffff'
    ctx.beginPath()
    ctx.arc(x, y, R, 0, TAU)
    ctx.fill()
    if (i % 49 === 0) {
      ctx.fillRect(x - 0.45, y - 4, 0.9, 8)
      ctx.fillRect(x - 3, y - 0.45, 6, 0.9)
    }
  }
}

export async function renderer(canvas, backend, fail) {
  const dev = await device(canvas, backend, fail)
  for (const [name, mesh] of Object.entries(atmosphere())) dev.set(name, mesh)
  const terrain = terrainBuilder(),
    water = waterBuilder(),
    u = new Float32Array(1856)
  let map,
    land,
    sea,
    flag,
    focus,
    eye,
    vp,
    yaw,
    pitch,
    zoom = 1,
    w,
    h
  const metrics = { backend: dev.name }
  function set(frame) {
    const { surface, marker, probe } = frame
    focus = probe
    if (surface) {
      map = surface
      land = terrain(surface)
      if (land.dirty) dev.set('terrain', land.ground)
    }
    if (surface || frame.sea !== sea) {
      sea = frame.sea
      dev.set('sea', water(map, sea))
      const { trees, cast } = land.vegetation(sea)
      dev.set('trees', trees)
      dev.set('cast', cast)
    }
    if (surface || flag !== marker?.id) {
      flag = marker?.id
      if (marker) dev.set('gauge', gauge(flag, map.height[flag]))
      else dev.drop('gauge')
    }
    if (frame.reset) {
      home()
      zoom = 1
    }
  }
  function home(id = focus) {
    const [x, y, z] = normals[id]
    yaw = Math.atan2(x, z)
    pitch = Math.asin(y)
  }
  function rotate(dx, dy) {
    yaw -= (dx * 3) / (Math.min(w, h) * zoom)
    pitch = clamp(pitch + (dy * 3) / (Math.min(w, h) * zoom), -1.57, 1.57)
  }
  function scale(f) {
    zoom = clamp(zoom * f, 0.83, 3.8)
  }
  function project(id) {
    const h0 = map.spill[id] <= sea ? sea : map.height[id]
    const p = above(id, h0)
    if (dot(normals[id], sub(eye, p)) <= 0) return null
    const v = new Vector3(...p).applyMatrix4(vp)
    return { x: ((v.x + 1) * w) / 2, y: ((1 - v.y) * h) / 2, depth: v.z }
  }
  function pick(x, y) {
    let chosen = -1,
      best = Infinity
    for (let i = 0; i < normals.length; i++) {
      const q = project(i)
      if (!q) continue
      const d = (q.x - x) ** 2 + (q.y - y) ** 2
      if (d < best) {
        best = d
        chosen = i
      }
    }
    return best < (Math.min(w, h) * zoom * 0.05) ** 2 ? chosen : -1
  }
  function resize() {
    if (w !== innerWidth || h !== innerHeight) {
      w = innerWidth
      h = innerHeight
      const ratio = Math.min(1.75, devicePixelRatio, 1680 / Math.max(w, h))
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      stars(document.querySelector('#stars'), w, h)
    }
  }
  function launch(site) {
    const n = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]
    const render = flight(dev, site, map, land, { n, east: unit(cross([0, 1, 0], n)), zoom }, metrics)
    return (p, input, time, t) => {
      resize()
      render(p, input, time, t, w, h)
    }
  }
  function draw(t) {
    if (!map) return
    resize()
    const n = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]
    eye = mul(n, 395)
    const radius = Math.min(w * 0.363, h * (w > h ? 0.308 : 0.288)) * zoom
    const half = ((h / (2 * radius)) * 100) / Math.sqrt(395 ** 2 - 100 ** 2)
    const width = (w / h) * half
    vp = camera(new Matrix4().makePerspective(-width, width, half, -half, 1, 900), eye, [0, 0, 0])
    const east = unit(cross([0, 1, 0], n))
    const light = unit(plus(mul(n, 0.72), plus(mul(east, -0.64), mul(cross(n, east), 0.61))))
    const lightVP = camera(
      new Matrix4().makeOrthographic(-122, 122, 122, -122, 1, 420),
      mul(light, 205),
      [0, 0, 0],
    )
    u.set(vp.elements)
    u.set(lightVP.elements, 16)
    u.set([...eye, t, ...light, 0, 1, 0, 0.72, 0], 32)
    const layers = ['terrain', 'trees', 'sea', 'gauge']
    if (zoom < 1.5) layers.push('orbit', 'clouds')
    Object.assign(metrics, dev.draw(u, layers, ['terrain', 'cast', 'gauge']))
    document.querySelector('#glow').style.width = radius * 3.5 + 'px'
    return project(focus)
  }
  return { launch, set, home, rotate, scale, draw, pick, metrics, project }
}
