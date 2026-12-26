import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Journey } from '../src/landing/journey.js'
import { create } from '../src/land/world.js'
import { landfall } from '../src/landing/surface.js'
const html = readFileSync('LastLand.html'),
  map = create(42, 'survival'),
  site = landfall(map)
const dir = 'local/p41'
mkdirSync(dir, { recursive: true })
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
  for (const backend of ['webgl2', 'webgpu']) {
    const p = await browser.newPage({ hasTouch: true, viewport: { width: 393, height: 852 } })
    const fail = []
    p.on('pageerror', (e) => fail.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') fail.push(m.text())
    })
    await p.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
    const tap = (s) => p.locator(s).tap({ timeout: 13000 })
    const wait = (s) => p.waitForFunction(s, null, { timeout: 65000 })
    const shot = (s) => p.screenshot({ path: dir + '/' + backend + '-' + s + '.png' })
    await p.goto('http://127.0.0.1/?inspect&backend=' + backend)
    await wait('window.land?.metrics.calls')
    await tap('#drop')
    await p.evaluate(() => {
      window.crossing = []
      const sample = () => {
        if (window.trail) {
          const { progress, eye, triangles, calls, range } = trail.metrics
          crossing.push({ progress, eye, triangles, calls, range })
          if (progress === 1) return
        }
        requestAnimationFrame(sample)
      }
      sample()
    })
    await wait('window.trail?.metrics.progress===1')
    const frames = await p.evaluate(() => crossing)
    assert.equal((await p.evaluate(() => trail.metrics.backend)).toLowerCase(), backend)
    assert(frames.length > 20)
    assert(
      frames.every(
        (f, i) =>
          f.eye.every(Number.isFinite) &&
          f.triangles > 0 &&
          f.triangles <= 190000 &&
          f.calls <= 46 &&
          (!i || f.range <= frames[i - 1].range + 0.001),
      ),
    )
    const peak = Math.max(...frames.map((f) => f.triangles))
    console.log(
      backend,
      'descent samples',
      frames.length,
      'peak',
      peak,
      'calls',
      Math.max(...frames.map((f) => f.calls)),
    )
    await wait('trail.tick>180')
    await shot('first')
    const cd = await p.context().newCDPSession(p)
    const touch = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
    const point = async (s, id) => {
      const b = await p.locator(s).boundingBox()
      return { id, x: Math.floor(b.x + b.width / 2), y: Math.floor(b.y + b.height / 2) }
    }
    const a = await point('#stick', 1),
      b = { x: 288, y: 444, id: 2 },
      c = await point('#leap', 3)
    await touch('touchStart', a)
    a.y -= 87
    await touch('touchMove', a)
    await wait('trail.travel>.15')
    await touch('touchStart', a, b)
    b.x -= 33
    await touch('touchMove', a, b)
    await wait('trail.input.yaw>.17')
    await touch('touchStart', a, b, c)
    await wait('trail.events.some(e=>e.type==="jump")')
    await touch('touchEnd')
    await wait('trail.events.some(e=>e.type==="land")')
    await tap('#pauseTrail')
    const end = await p.evaluate(() => trail.tick)
    await p.waitForTimeout(300)
    assert.equal(await p.evaluate(() => trail.tick), end)
    const download = p.waitForEvent('download')
    await tap('#exportTrail')
    const data = JSON.parse(readFileSync(await (await download).path()))
    const copy = Journey.read(data, site, map, 42)
    assert(copy.p.travel > 0.1)
    assert(data.track.some((x) => x.z > 0.6 && x.yaw > 0.1 && x.run))
    await tap('#mapExit')
    await tap('#continue')
    await wait('trail.tick>' + end)
    assert((await p.evaluate(() => trail.travel)) >= copy.p.travel)
    await p.setViewportSize({ width: 852, height: 393 })
    await wait('document.getElementById("globe").width===852')
    await p.keyboard.down('w')
    await p.keyboard.down('Shift')
    await wait('trail.travel>' + String(copy.p.travel + 3))
    await p.keyboard.up('w')
    await p.keyboard.up('Shift')
    await shot('walk')
    await tap('#pauseTrail')
    await tap('#mapExit')
    await tap('#drop')
    await tap('#skip')
    await wait('trail.metrics.progress===1&&trail.travel===0')
    assert.deepEqual(fail, [])
    console.log(backend, 'multi-touch + desktop + save + resume + skip verified')
    await p.close()
  }
} finally {
  await browser.close()
}
