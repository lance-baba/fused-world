// Load public input recordings through the file picker, then interact in
// the actual game. No time warp, inventory injection or renderer overrides.
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { trip } from './first-night.js'
import { Journey } from '../src/landing/journey.js'
const extended = process.argv.includes('--survivor')
const dir = extended ? 'local/p432/real' : 'local/p43'
mkdirSync(dir, { recursive: true })
const html = readFileSync('LastLand.html')
const { maxTriangles, maxCalls } = JSON.parse(readFileSync('plan.json')).opening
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
  for (const [backend, route, seed = 42] of [
    ['webgpu', 'camp'],
    ['webgl2', 'pod'],
    ...(extended ? [['webgl2', 'camp', 1]] : []),
  ]) {
    const phone = route === 'camp'
    const label = seed === 42 ? route : 'rain-' + route
    const page = await browser.newPage({
      hasTouch: true,
      viewport: phone ? { width: 393, height: 852 } : { width: 852, height: 393 },
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
    const goto = () => page.goto('http://127.0.0.1/?inspect&backend=' + backend + '&seed=' + seed)
    const wait = (expr) => page.waitForFunction(expr, null, { timeout: 75000 })
    await goto()
    await wait('window.land?.metrics.calls')
    assert.equal((await page.evaluate(() => land.metrics.backend)).toLowerCase(), backend)
    const path = extended
      ? 'examples/p432/' + (seed === 42 ? 'meet-' : 'rain-') + route + '.json'
      : 'examples/p43/meet-' + route + '.json'
    const { end } = JSON.parse(readFileSync(path))
    await page.locator('#trailFile').setInputFiles(path)
    await wait('window.trail?.tick>' + (end + 90))
    const metrics = await page.evaluate(() => trail.metrics)
    assert(metrics.range > 2.2 && metrics.calls <= maxCalls && metrics.triangles <= maxTriangles)
    if (extended) {
      if (phone) {
        const cd = await page.context().newCDPSession(page)
        const pinch = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
        const point = (y, id) => ({ id, y, x: 195 })
        await pinch('touchStart', point(380, 1), point(422, 2))
        await pinch('touchMove', point(193, 1), point(616, 2))
        await pinch('touchEnd')
      } else {
        await page.mouse.move(350, 166)
        await page.mouse.wheel(0, -2500)
      }
      await wait('trail.input.range<.9 && trail.metrics.range<1.35')
      const portrait = await page.evaluate(() => trail.export())
      const planet = trip(seed)
      assert(Journey.read(portrait, planet.site, planet.map, seed).input.range < 0.9)
      await page.screenshot({ path: dir + '/' + label + '-portrait.png' })
    }
    const use = page.locator('#use')
    assert(await use.isVisible())
    assert.match(await use.textContent(), phone ? /送她烤果酱/ : /分她一颗星莓/)
    await page.screenshot({ path: dir + '/' + label + '-approach.png' })
    if (phone) await use.tap()
    else await page.keyboard.press('e')
    await wait('trail.night.flower')
    const data = await page.evaluate(() => trail.export())
    const g = trip(seed)
    const restored = Journey.read(data, g.site, g.map, g.seed)
    assert.equal(restored.p.night.flower, phone ? 'blue' : 'gold')
    assert.equal(restored.p.night.cell, +phone)
    assert.equal(restored.p.night.jam + restored.p.night.fruit, 0)
    assert(!(await use.isVisible()))
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.screenshot({ path: dir + '/' + label + '-gift.png' })
    await page.reload()
    await page.locator('#continue').tap()
    await wait('window.trail?.night?.flower')
    const memo = await page.evaluate(() => trail.night.flower)
    assert.equal(memo, restored.p.night.flower)
    assert.deepEqual(errors, [])
    console.log(backend, label, memo, 'no dialog, save and replay OK', metrics.triangles, metrics.calls)
    await page.close()
  }
} finally {
  await browser.close()
}
