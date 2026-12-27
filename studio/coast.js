import { walk as approachWheel, face } from '../scripts/second-flood.js'
import { seaRun } from '../scripts/first-sea.js'
import { havenRun } from '../scripts/first-haven.js'
import { arkRun } from '../scripts/first-ark.js'
import { gridRun } from '../scripts/first-grid.js'
import { ironRun } from '../scripts/first-iron.js'
import { windRun } from '../scripts/first-wind.js'
import { moveRun } from '../scripts/first-homes.js'
import { surgeRun } from '../scripts/second-flood.js'
import { valeRun } from '../scripts/first-vale.js'
// Recreate the coast comparison images and motion reel from ordinary
// controls. No save access, model overrides, filters or synthetic frames.
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { trip, wait, approach, complete } from '../scripts/first-night.js'
import { tideRun } from '../scripts/first-tide.js'
import { bearing } from '../src/landing/night.js'
import { TOUCHDOWN } from '../src/landing/flight.js'
import assert from 'node:assert/strict'
const [mode = 'proof', out = 'local/coast', backend = 'webgpu', source = 'LastLand.html'] =
  process.argv.slice(2)
const html = readFileSync(source)
const { maxTriangles, maxCalls } = JSON.parse(readFileSync('plan.json')).opening
const portrait = mode.startsWith('portrait-')
const survivor = mode.startsWith('survivor-') || portrait
const film = mode.endsWith('reel')

mkdirSync(out, { recursive: true })
const fade = (t) => t * t * (3 - 2 * t)
function walk(key) {
  if (mode === 'sea') return seaRun(key).export()
  if (mode === 'haven') return havenRun(key).export()
  if (mode.startsWith('ark')) return arkRun(key).export()
  if (mode.startsWith('grid')) return gridRun(key).export()
  // Same crop and weather, looking across several grass batch boundaries.
  if (mode === 'wind' && key === 'grass') {
    const g = windRun('harvest')
    wait(g, 1, { ...g.input, yaw: (88 * Math.PI) / 60 })
    return g.export()
  }
  if (mode === 'iron' && key === 'rim') {
    const g = ironRun('wheel')
    approachWheel(g, g.site.at(-1.04, -9.48))
    face(g, g.p.night.vale.field.n, 3.48, 0.22)
    wait(g, 354, g.input)
    return g.export()
  }
  if (mode.startsWith('iron')) return ironRun(key).export()
  if (mode.startsWith('wind')) return windRun(key).export()
  if (mode.startsWith('homes')) return moveRun(key).export()
  if (mode.startsWith('surge')) return surgeRun(key).export()
  if (mode.startsWith('vale') && !['first', 'wide', 'camp'].includes(key)) return valeRun(key).export()
  if (mode === 'tide' || mode === 'tide-reel') return tideRun(key).export()
  const g = trip(key.startsWith('rain') ? 1 : 42, mode === 'vale')
  switch (key) {
    case 'eyes':
      wait(g, 225, { yaw: 3.58, pitch: 0.077, range: 0.796 })
      for (let i = 1; i <= 150; i++)
        wait(g, 1, { yaw: 3.58 - 0.68 * fade(i / 150), pitch: 0.077, range: 0.796 })
      break
    case 'turn':
      wait(g, 432, { yaw: 2.77, pitch: 0.116, range: 1.16 })
      for (let i = 0; i < 150; i++) {
        const s = fade(Math.max(0, (i - 62) / 87))
        wait(g, 1, { z: i >= 103 ? -1 : 0, yaw: 2.77 + 0.39 * s, pitch: 0.116, range: 1.16 + s * 1.67 })
      }
      break
    case 'profile':
      wait(g, 311, { yaw: 2.05, pitch: 0.113, range: 1.22 })
      break
    case 'injury':
      wait(g, film ? 177 : 81, { yaw: 3.26, pitch: 0.16, range: 1.36 })
      break
    case 'listen':
      wait(g, film ? 600 : 489, { yaw: 2.57, pitch: 0.114, range: 0.99 })
      break
    case 'near':
      wait(g, 291, { yaw: 3.28, pitch: 0.087, range: 0.756 })
      break
    case 'back':
      wait(g, 311, { yaw: 0, pitch: 0.146, range: 1.92 })
      break
    case 'rain-wide':
      wait(g, film ? 180 : 60)
      break
    case 'pod':
    case 'camp':
      complete(g, key)
      wait(g, 105, { yaw: g.p.angle, pitch: 0.16, range: 1.57 })
      break
    case 'smile':
    case 'rain-smile':
    case 'meeting': {
      complete(g, 'camp')
      approach(g, 'visitor')
      const yaw = bearing(g.p, g.p.night.visitor.n)
      if (key !== 'meeting') {
        const lens = { yaw, range: 0.74 }
        wait(g, 118, lens)
        wait(g, 1, { ...lens, use: true })
        wait(g, film ? 241 : 175, lens)
        break
      }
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
  if (mode === 'sea' || mode === 'haven') p.setDefaultTimeout(150000)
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
  const clips = portrait
    ? film
      ? [
          ['eyes', 60],
          ['turn', 60],
          ['path', 48],
          ['meeting', 72],
          ['smile', 48],
          ['rain-smile', 48],
        ]
      : [
          'near',
          'smile',
          'rain-smile',
          'profile',
          'back',
          'listen',
          'meeting',
          'path',
          'injury',
          'front',
          'first',
        ].map((key) => [key, 1])
    : survivor
      ? film
        ? [
            ['injury', 60],
            ['listen', 72],
            ['path', 48],
            ['meeting', 72],
            ['smile', 36],
            ['rain-wide', 36],
            ['rain-smile', 36],
          ]
        : [
            'near',
            'injury',
            'listen',
            'back',
            'front',
            'path',
            'meeting',
            'smile',
            'rain-wide',
            'rain-smile',
            'camp',
            'pod',
            'first',
          ].map((key) => [key, 1])
      : film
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
  const selected = process.argv.slice(6)
  const tideShots = selected.length
    ? selected
    : ['before', 'crest', 'crop', 'dawn', 'carry', 'pulley', 'rain', 'swim']
  const shots =
    mode === 'ark-reel'
      ? [
          ['weld', 24],
          ['rescue', 24],
          ['fast', 24],
          ['safe', 132],
        ]
      : mode === 'grid-reel'
        ? [
            ['basket', 36],
            ['dusk', 36],
            ['dark', 36],
            ['calm', 36],
            ['shore', 48],
          ]
        : mode === 'iron-reel'
          ? [
              ['hard', 32],
              ['blast', 26],
              ['pick', 32],
              ['empty', 30],
            ]
          : mode === 'wind-reel'
            ? [
                ['launch', 44],
                ['water', 36],
                ['harvest', 48],
                ['stone', 40],
              ]
            : mode === 'homes-reel'
              ? [
                  ['release', 43],
                  ['light', 48],
                  ['home', 41],
                ]
              : mode === 'surge-reel'
                ? [
                    ['overtop', 72],
                    ['all', 72],
                    ['meal', 48],
                  ]
                : mode === 'vale-reel'
                  ? [['harvest', 216]]
                  : mode === 'sea' ||
                      mode === 'haven' ||
                      mode === 'ark' ||
                      mode === 'grid' ||
                      mode === 'iron' ||
                      mode === 'wind' ||
                      mode === 'homes' ||
                      mode === 'surge' ||
                      mode === 'vale' ||
                      mode === 'archive'
                    ? selected.map((k) => [k, 1])
                    : mode === 'tide-reel'
                      ? [['crest', 168]]
                      : mode === 'tide'
                        ? tideShots.map((k) => [k, 1])
                        : clips
  for (const [key, count] of shots) {
    const speed =
      mode === 'ark-reel' && key === 'safe'
        ? 2.2
        : mode === 'surge-reel' && key !== 'meal'
          ? 12
          : mode === 'tide-reel'
            ? 6
            : 1
    const size = film
      ? { width: 864, height: 486 }
      : key === 'first' || key === 'pulley'
        ? { width: 393, height: 852 }
        : { width: 1056, height: 604 }
    await p.setViewportSize({ width: Math.round(size.width / 6), height: Math.round(size.height / 6) })
    const time = await p.evaluate((data) => trailStudio.load(data), walk(key))
    const start = film
      ? time - (speed * count) / 24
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
        { t: start + (speed * i) / 24, film },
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
