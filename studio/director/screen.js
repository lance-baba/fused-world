import { createScene } from '../../src/view/scene.js'
import { raining, RATE } from '../../src/core/basin.js'
import { replay } from './replay.js'
import { shot } from './cuts.js'

// Browser-only offline composition. Nothing here enters the game bundle.
window.prepare = async (take, film, omit) => {
  const canvas = document.querySelector('#view')
  const scene = await createScene(
    canvas,
    'webgl2',
    (e) => {
      throw e
    },
    true,
  )
  const output = document.createElement('canvas')
  const w = (output.width = innerWidth),
    h = (output.height = innerHeight)
  const ctx = output.getContext('2d', { alpha: false })
  const paths = [{}, {}]
  function sample(path, tick, fork) {
    const t = Math.floor(tick)
    if (!path.run || path.run.s.tick > t + 1) {
      path.run = replay(take, fork)
      path.base = null
    }
    if (path.base?.tick !== t) {
      path.base = structuredClone(path.run.seek(t))
      if (t < take.end) path.run.step()
    }
    const s = structuredClone(path.base)
    s.people.forEach((p, i) => {
      for (const k of ['x', 'z']) p[k] += (path.run.s.people[i][k] - p[k]) * (tick - t)
    })
    return s
  }
  function draw({ tick, camera, split, solo }, i) {
    const branch = solo || i
    if (branch && !omit) throw Error('缺少对照记录')
    const s = sample(paths[branch ? 1 : 0], tick, branch ? omit : null)
    scene.frame(s, camera, tick / RATE)
    const sh = split ? h / 2 : h,
      sy = split ? h * 0.29 : 0
    ctx.save()
    ctx.translate(0, i * sh)
    ctx.beginPath()
    ctx.rect(0, 0, w, sh)
    ctx.clip()
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#338ac1')
    sky.addColorStop(0.33, '#9bdeec')
    sky.addColorStop(0.58, '#fdecbb')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, sh)
    ctx.drawImage(canvas, 0, sy, w, sh, 0, 0, w, sh)
    if (raining(s)) {
      ctx.lineWidth = (w / 720) * 1.6
      for (let j = 0; j < 145; j++) {
        const x = ((((j * 0.61803 + 1 - tick * 0.007) % 1) + 1) % 1) * w
        const y = ((Math.sin(j * 56.123) * 352 + 400 + tick * (0.075 + 0.007 * (j % 5))) % 1) * h
        ctx.strokeStyle = 'rgba(231,249,255,' + (0.12 + 0.035 * (j % 5)) + ')'
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - w * 0.002, y + h * 0.012)
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  window.paint = (t) => {
    const frame = shot(film, t)
    draw(frame, 0)
    if (frame.split) {
      draw(frame, 1)
      ctx.fillStyle = '#ffebbc'
      ctx.fillRect(0, h * 0.5 - 2, w, 4)
    }
    return output.toDataURL('image/jpeg', 0.97).split(',')[1]
  }
}
