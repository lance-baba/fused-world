// Recreate the P4.3.1 comparison images and motion reel from ordinary
// controls. No save access, model overrides, filters or synthetic frames.
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { trip, wait, approach, complete } from '../scripts/first-night.js'
import { bearing } from '../src/landing/night.js'
import { TOUCHDOWN } from '../src/landing/flight.js'
import assert from 'node:assert/strict'
const [mode = 'proof', out = 'local/coast', backend = 'webgpu', source = 'LastLand.html'] =
  process.argv.slice(2)
const html = readFileSync(source)
const { maxTriangles, maxCalls } = JSON.parse(readFileSync('plan.json')).opening
const film = mode === 'reel'
mkdirSync(out, { recursive: true })
const fade = (t) => t * t * (3 - 2 * t)
function walk(key) {
  const g = trip()
  switch (key) {
    case 'meeting': {
      complete(g, 'camp')
      approach(g, 'visitor')
      const yaw = bearing(g.p, g.p.night.visitor.n)
      wait(g, 90, { yaw })
      wait(g, 1, { yaw, use: true })
      wait(g, 164, { yaw })
      break
    }
    case 'path': {
      wait(g, 79)
      for (let i = 0; i < 147; i++)
        wait(g, 1, {
          z: i < 119 ? 1 : 0,
          run: i >= 37 && i < 108,
          jump: i === 50,
          yaw: 0.11,
          pitch: 0.224,
          range: 4.47,
        })
      break
    }
    case 'portrait': {
      const cam = (t) => ({ yaw: 3.61 - 0.966 * fade(t), pitch: 0.092, range: 2.45 + 0.66 * fade(t) })
      wait(g, 60, cam(0))
      for (let i = 0; i < 120; i++) wait(g, 1, cam(i / 119))
      break
    }
    case 'dusk':
      wait(g, 60 * 85, { yaw: 0, range: 4.65, pitch: 0.212 })
      break
    case 'front':
      wait(g, 60, { yaw: 2.84, range: 2.95, pitch: 0.18 })
      break
    default:
      wait(g, 60)
  }
  return g.export()
}
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: process.env.SOFTWARE
    ? [
        '--enable-unsafe-webgpu',
        '--enable-unsafe-swiftshader',
        '--use-angle=swiftshader',
        '--use-vulkan=swiftshader',
        '--enable-features=Vulkan',
        '--disable-gpu-watchdog',
      ]
    : [],
})
try {
  const p = await browser.newPage({ deviceScaleFactor: 1 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
  await p.goto('http://127.0.0.1/?studio&backend=' + backend)
  await p.waitForFunction(() => window.trailStudio)
  let frames = 0,
    peak = 0,
    calls = 0
  const clips = film
    ? [
        ['portrait', 48],
        ['path', 60],
        ['meeting', 78],
        ['dusk', 30],
      ]
    : [
        ['wide', 1],
        ['front', 1],
        ['first', 1],
        ['meeting', 1],
        ['path', 1],
        ['dusk', 1],
      ]
  for (const [key, count] of clips) {
    const size = film
      ? { width: 864, height: 486 }
      : key === 'first'
        ? { width: 393, height: 852 }
        : { width: 1056, height: 604 }
    await p.setViewportSize({ width: Math.round(size.width / 6), height: Math.round(size.height / 6) })
    const time = await p.evaluate((data) => trailStudio.load(data), walk(key))
    const start = film
      ? time - count / 24
      : key === 'meeting'
        ? time - 99 / 60
        : key === 'path'
          ? TOUCHDOWN + (79 + 67) / 60
          : time
    // A sequential warm-up also fills all 72 local grass patches.
    await p.evaluate((t) => {
      for (let i = 0; i < 13; i++) trailStudio.frame(t - 0.68 + i * 0.05)
    }, start)
    await p.setViewportSize(size)
    for (let i = 0; i < count; i++) {
      const [metrics, data] = await p.evaluate(
        ({ t, film }) => {
          const frame = trailStudio.frame(t)
          return [
            frame,
            film ? document.getElementById('globe').toDataURL('image/jpeg', 0.955).split(',')[1] : null,
          ]
        },
        { t: start + i / 24, film },
      )
      assert.equal(metrics.backend.toLowerCase(), backend)
      peak = Math.max(peak, metrics.triangles)
      calls = Math.max(calls, metrics.calls)
      assert(peak <= maxTriangles && calls <= maxCalls)
      if (film)
        writeFileSync(join(out, String(frames).padStart(4, '0') + '.jpg'), Buffer.from(data, 'base64'))
      else await p.screenshot({ path: join(out, key + '.png') })
      if (i % 24 === 0) console.log(key, frames, metrics.backend, metrics.triangles, metrics.calls)
      frames++
    }
  }
  console.log({ frames, peak, calls })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
