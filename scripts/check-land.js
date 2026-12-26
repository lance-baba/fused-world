import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { Expedition } from '../src/land/record.js'
import { dryCount } from '../src/land/world.js'
const html = readFileSync('LastLand.html')
const limits = JSON.parse(readFileSync('plan.json')).opening
assert(html.length <= limits.maxHtmlBytes)
const path = 'local/land'
mkdirSync(path, { recursive: true })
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
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 393, height: 852 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
    const wait = (expr) => page.waitForFunction(expr, null, { timeout: 45000 })
    const tap = (selector) => page.locator(selector).tap()
    const shot = (label) => page.screenshot({ path: path + '/' + backend + '-' + label + '.png' })
    const snapshot = () => page.evaluate(() => window.land)
    await page.goto('http://127.0.0.1/land?inspect&backend=' + backend)
    await wait('window.land?.metrics.calls')
    await tap('#lab')
    const first = await snapshot()
    assert.equal(first.metrics.backend.toLowerCase(), backend)
    assert(first.metrics.triangles <= limits.maxTriangles && first.metrics.calls <= limits.maxCalls)
    assert.equal(first.dry, dryCount(new Expedition(42, 'survival').state))
    await shot('orbit')
    await tap('#act')
    await wait('land.seen.wood===1')
    await tap('#act')
    await wait('land.seen.gauge && !land.seen.gauge.wet')
    await tap('#speed')
    await tap('#speed')
    await tap('#play')
    await wait('land.seen.gauge.wet')
    await tap('#play')
    await shot('flood')
    await tap('#book')
    const download = page.waitForEvent('download')
    await tap('#save')
    const data = JSON.parse(readFileSync(await (await download).path()))
    const checked = Expedition.read(data)
    assert(checked.events.some((e) => e.type === 'covered'))
    await tap('#close')
    await tap('#sandbox')
    await wait("land.mode==='sandbox' && land.tick===0")
    await page.touchscreen.tap(196, 426)
    await wait('land.revision===1')
    assert((await snapshot()).dry > first.dry)
    await tap('#lower')
    await page.touchscreen.tap(196, 426)
    await wait('land.revision===2')
    assert.equal((await snapshot()).dry, first.dry)
    await tap('#survival')
    await wait("land.mode==='survival'")
    assert.equal((await snapshot()).tick, data.end)
    await tap('#hop')
    await tap('#edges button:first-child')
    await wait('land.tick===' + String(data.end + 1))
    await tap('#book')
    await page.locator('#file').setInputFiles('examples/p40/planet.json')
    await wait('land.tick===900')
    assert.deepEqual(
      (await snapshot()).seen,
      Expedition.read(JSON.parse(readFileSync('examples/p40/planet.json'))).observe(),
    )
    await tap('#plus')
    await page.setViewportSize({ width: 852, height: 393 })
    await wait('document.querySelector("#globe").width===852')
    await shot('wide')
    assert.deepEqual(errors, [])
    console.log(
      backend,
      first.metrics,
      'touch, flood, isolate, edit, export, restore, cross-engine history OK',
    )
    await page.close()
  }
} finally {
  await browser.close()
}
