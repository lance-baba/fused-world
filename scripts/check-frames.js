// Compare two builds of this repo, using exactly the same renderer, browser
// and recorded inputs. Pin the CSS rain phase, including on the older page.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { Session } from '../src/core/session.js'
import { plots, quote } from '../src/core/basin.js'
// Also exercise the fully populated district at noon, with the shadow pass.
const full = new Session(42)
for (let tick = 0; tick < 10000; tick++) {
  const plot =
    full.state.homes.length === 8 && !full.state.homes.some((i) => plots[i][0] < 0)
      ? -1
      : plots.findIndex((_, i) => !quote(full.state, i))
  full.step(plot < 0 ? null : { type: 'build', plot })
}
assert.equal(full.state.homes.length, 8)
const budget = JSON.parse(readFileSync('plan.json')).opening
const baseline = execFileSync('git', ['show', '0519603d8cac64fd3c9826f843e6ae2f4b77801b:TinyPlanet.html'])
const today = readFileSync('TinyPlanet.html')
const clip = JSON.parse(readFileSync('examples/river.json'))
const family = JSON.parse(readFileSync('examples/p3/move.json'))
const args = process.env.SOFTWARE
  ? [
      '--enable-unsafe-webgpu',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader',
      '--use-vulkan=swiftshader',
      '--enable-features=Vulkan',
      '--disable-gpu-watchdog',
    ]
  : []
const browser = await chromium.launch({
  args,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
})
const dir = 'local/frames'
mkdirSync(dir, { recursive: true })
try {
  for (const backend of ['webgl2', 'webgpu']) {
    const expected = []
    for (const html of [baseline, today]) {
      const page = await browser.newPage({ viewport: { width: 852, height: 393 } })
      await page.route('**/*', (route) =>
        route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }),
      )
      await page.goto('http://127.0.0.1/?studio&backend=' + backend)
      await page.waitForFunction(() => !!window.tp)
      await page.evaluate((take) => tp.load(take), clip)
      for (const [tick, view, who] of [
        [0, 'orbit', -1],
        [99, 'valley', 5],
        [1070, 'recorded', -1],
        [1420, 'recorded', -1],
        [520, 'recorded', -1],
        [1166, 'recorded', -1],
        [1521, 'recorded', -1],
        [1914, 'recorded', -1],
      ]) {
        if (tick === 520) await page.evaluate((data) => tp.load(data), family)
        const m = await page.evaluate(
          (spec) => {
            tp.shoot(spec)
            for (const effect of document.querySelector('#rain').getAnimations()) {
              effect.pause()
              effect.currentTime = 0
            }
            return tp.metrics
          },
          { tick, view, who },
        )
        assert.equal(m.backend.toLowerCase(), backend)
        const frame = await page.screenshot()
        const label = backend + '-' + tick
        if (html === baseline) expected.push(frame)
        else {
          const old = expected.shift()
          writeFileSync(dir + '/' + label + '-p3.png', old)
          writeFileSync(dir + '/' + label + '-p35.png', frame)
          assert.ok(old.equals(frame), 'image difference ' + label)
          console.log('Identical', label, m.triangles, m.calls)
        }
      }
      if (html === today) {
        await page.evaluate((take) => tp.load(take), full.export())
        const m = await page.evaluate(() => {
          tp.shoot({ tick: 10000, view: 'recorded', who: 0 })
          return tp.metrics
        })
        console.log('Noon', backend, m.triangles, m.calls)
        assert.ok(m.calls > 10 && m.calls <= budget.maxCalls && m.triangles <= budget.maxTriangles)
      }
      await page.close()
    }
  }
} finally {
  await browser.close()
}
