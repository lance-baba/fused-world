import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: process.env.SOFTWARE
    ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog']
    : [],
})
const base = resolve(process.argv[2] ?? 'local/p433/unpacked')
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 }, offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const assets = []
  await p.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== 'http://127.0.0.1' || !['/Rain.html', '/LastLand.html'].includes(url.pathname))
      return route.abort()
    assets.push(url.pathname)
    return route.fulfill({ path: base + url.pathname, contentType: 'text/html; charset=utf-8' })
  })
  await p.goto('http://127.0.0.1/Rain.html')
  await p.locator('a').click()
  await p.waitForURL('**/LastLand.html?seed=1')
  await p.waitForFunction(() => !document.getElementById('drop').disabled)
  await p.locator('#trailFile').setInputFiles(base + '/rain-camp.json')
  await p.waitForFunction(
    () => document.body.dataset.screen === 'ground' && !document.querySelector('#use').hidden,
  )
  await p.keyboard.press('e')
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem('tiny.trail.v1.1'))?.events.some((e) => e.type === 'preserve'),
    null,
    { timeout: 70000 },
  )
  await p.locator('#pauseTrail').click({ timeout: 25000 })
  const download = p.waitForEvent('download')
  await p.locator('#exportTrail').click()
  const data = JSON.parse((await import('node:fs')).readFileSync(await (await download).path()))
  assert.equal(data.seed, 1)
  assert(data.events.some((e) => e.type === 'preserve'))
  assert.deepEqual(errors, [])
  console.log('offline ZIP, local response fixture, rain #1, share jam and export OK', assets)
} finally {
  await b.close()
}
