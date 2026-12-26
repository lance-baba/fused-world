import { flowerBits } from '../core/life.js'
import { outskirts, animated } from './valley.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Mesh, sin, cos, PI, TAU, min, max, unit, mul, plus, sub, dot, clamp, rng, surface } from './mesh.js'
import { world, fields, pos } from './planet.js'
import { district, people, current, camp } from './village.js'
import { device } from './device.js'
import { raining, CYCLE } from '../core/basin.js'
import { camera, lens } from './lens.js'
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
function space(canvas) {
  const r = rng(2027),
    ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  ctx.fillStyle = '#081427'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 120; i++) {
    const x = r() * w,
      y = h * 0.77 - (x / w) * h * 0.62 + (r() - 0.5) * h * 0.48
    const g = ctx.createRadialGradient(x, y, 0, x, y, w * (0.08 + r() * 0.33))
    g.addColorStop(0, i % 3 ? '#1d929e17' : '#7345df15')
    g.addColorStop(1, '#08142700')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  for (let i = 0; i < 1000; i++) {
    const x = r() * w,
      y = r() * h,
      a = r() ** 3
    ctx.fillStyle = i % 6 ? '#e9fbff' : '#ffe69e'
    ctx.globalAlpha = 0.15 + a * 0.8
    ctx.beginPath()
    ctx.arc(x, y, 0.4 + 0.93 * a, 0, TAU)
    ctx.fill()
    if (i % 43 === 2) {
      ctx.fillRect(x - 0.6, y - 4, 0.94, 8)
      ctx.fillRect(x - 3, y - 0.6, 6, 0.94)
    }
  }
}
export async function createScene(canvas, backend, fail, offline = false) {
  const dev = await device(canvas, backend, fail)
  const backdrop = document.querySelector('#stars'),
    halo = document.querySelector('#halo'),
    sky = document.querySelector('#sky')
  let width,
    height,
    project,
    size,
    close = false,
    key = '',
    lastLevel = 0,
    installed = false
  const info = new Float32Array(44)
  function terrain(detailed) {
    const chunks = world(detailed)
    for (const k of ['ground', 'trees', 'sea']) dev.set(k, chunks[k])
    if (!installed) {
      for (const k of ['clouds', 'orbit']) dev.set(k, chunks[k])
      dev.set('camp', camp())
      installed = true
    }
    if (detailed) {
      dev.set('fields', fields())
      dev.set('valley', outskirts())
    } else {
      dev.drop('fields')
      dev.drop('valley')
    }
  }
  terrain(false)
  const metrics = { backend: dev.name, why: dev.why }
  function frame(state, c, t, selection = -1, scale = 1) {
    // The recorder requests physical pixels. Keep only live interaction under the mobile cap.
    const w = innerWidth,
      h = innerHeight,
      ratio = offline ? 1 : min(1.75, window.devicePixelRatio || 1, 1680 / max(w, h)) * scale
    if (w !== width || h !== height || canvas.width !== Math.round(w * ratio)) {
      width = w
      height = h
      size = min(w, h)
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      backdrop.width = w
      backdrop.height = h
      space(backdrop)
    }
    const { zoom } = c,
      A = w / h
    const { project: pick, eye, vp, distance, d } = lens(c, w, h)
    project = pick
    const local = smooth((zoom - 0.34) / 0.29)
    // Seeking must not depend on the preceding shot.
    const goClose = zoom > (!offline && close ? 0.355 : 0.4)
    if (goClose !== close) {
      terrain(goClose)
      close = goClose
    }
    const rain = state.tick % CYCLE,
      storm = smooth((rain - 640) / 140) * smooth((1380 - rain) / 120)
    const day = (state.tick / 4800) * TAU
    const sun = clamp(0.69 + 0.62 * cos(day - 0.34))
    const light = unit([-0.8 * cos(day * 0.5), sun * 1.51 - 0.41, -0.74])
    const lightEye = plus([0, 100, 0], mul(light, 65))
    const sunVP = camera(
      new Matrix4().makeOrthographic(-28, 28, 28, -28, 1, 128),
      lightEye,
      [0, 100, 0],
      [0, 0, -1],
    )
    const sh = local * smooth((sun - 0.23) * 5)
    info.set(vp.elements)
    info.set(sunVP.elements, 16)
    info.set([...eye, t, ...light, storm, sun, local, sh, 0], 32)
    const radius = (size * (A > 1 ? 0.305 : 0.35) * distance) / (100 + d)
    halo.style.width = radius * 3.7 + 'px'
    halo.style.opacity = 1 - local
    sky.style.opacity = local
    sky.style.filter = 'brightness(' + (0.31 + 0.69 * sun - 0.22 * storm) + ')'
    if (state.level !== lastLevel) {
      dev.set('river', current(state.level))
      lastLevel = state.level
    }
    const signature = [
      ...state.homes,
      ':',
      selection,
      +(!!state.life || !!state.portraits),
      state.flowers ?? flowerBits(state),
      ':',
      ...state.trees.map((q) => +(q > state.tick)),
      ':',
      ...state.jobs.map((j) => [j.id, j.delivered, j.progress > 16]),
    ].join()
    if (key !== signature) {
      dev.set('district', district(state, selection))
      key = signature
    }
    if (close) {
      dev.set('people', people(state, t, zoom > 0.67))
      dev.set('wheel', animated(t, state))
    }
    const objects = ['ground', 'trees', 'sea', 'river', 'district', 'camp']
    if (close) objects.push('valley', 'fields', 'people', 'wheel')
    if (zoom < 0.34) objects.push('orbit', 'clouds')
    const shadows = sh > 0 ? ['ground', 'fields', 'camp', 'district', 'people', 'valley', 'wheel'] : []
    Object.assign(metrics, dev.draw(info, objects, shadows), {
      width: canvas.width,
      height: canvas.height,
      distance: d,
    })
  }
  return { frame, project: (p) => project(p), metrics }
}
