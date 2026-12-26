import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { complete, trip, wait as idle } from './first-night.js'
import { Journey } from '../src/landing/journey.js'
import { NIGHT } from '../src/landing/night.js'
const dir = 'local/p42'
mkdirSync(dir, { recursive: true })
const html = readFileSync('LastLand.html')
const files = {}
const smoke = process.argv.includes('--smoke')
const selection = process.argv.find((arg) => arg.startsWith('--backend='))?.slice(10)
const backends = ['webgl2', 'webgpu']
if (selection !== undefined) assert(backends.includes(selection), 'unknown browser backend')
for (const route of ['camp', 'pod']) {
  complete(trip(), route, (g, type) => {
    files[route + '-' + type] = g.export()
  })
}
const atNight = trip()
idle(atNight, NIGHT + 60)
files.night = atNight.export()
files.build = JSON.parse(readFileSync('examples/p42/build.json'))
files.legacy = JSON.parse(readFileSync('examples/p41/walk.json'))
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
  for (const backend of selection ? [selection] : backends) {
    const p = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 852 } })
    const fail = []
    p.setDefaultTimeout(45000)
    p.on('pageerror', (e) => {
      console.error(e)
      fail.push(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        fail.push(m.text())
        console.error(m.text())
      }
    })
    await p.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
    const tap = (selector) => p.locator(selector).tap({ timeout: 12000 })
    // Sleep covers 480 simulation ticks. CPU-only Vulkan may need more wall
    // time for those frames. Keep every input, simulation tick and assertion.
    const wait = (expr) =>
      p.waitForFunction(expr, null, {
        timeout: process.env.SOFTWARE && expr === 'trail.night.done' ? 150000 : 45000,
      })
    const shot = (label) => p.screenshot({ path: dir + '/' + backend + '-' + label + '.png' })
    await p.goto('http://127.0.0.1/?inspect&backend=' + backend)
    await wait('window.land?.metrics.calls')
    assert.equal((await p.evaluate(() => land.metrics.backend)).toLowerCase(), backend)
    let peak = 0,
      calls = 0
    async function load(label) {
      const data = files[label]
      await p.locator('#trailFile').setInputFiles({
        name: 'qa.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
      await wait(
        'document.body.dataset.screen==="ground" && window.trail?.tick>' +
          data.end +
          ' && trail.tick<' +
          (data.end + 160),
      )
      await wait('trail.metrics.calls>9 && trail.tick>' + (data.end + 48))
      const m = await p.evaluate(() => trail.metrics)
      peak = Math.max(peak, m.triangles)
      calls = Math.max(calls, m.calls)
    }
    async function back() {
      await tap('#pauseTrail')
      await tap('#mapExit')
      await wait('document.body.dataset.screen==="orbit"')
    }
    // Small repeatable end-to-end check for a camera/UI-only revision.
    // No clock override or direct access to grants, and no other imports
    // between raising the tent and waking up.
    if (smoke) {
      await load('build')
      await wait('!document.querySelector("#use").hidden')
      for (const state of ['trail.night.choice==="camp"', 'trail.night.lit', 'trail.night.done']) {
        await tap('#use')
        await wait(state)
        console.log(backend, state, await p.evaluate(() => trail.tick))
      }
      const take = await p.evaluate(() => trail.export())
      const g = trip()
      const s = Journey.read(take, g.site, g.map, 42).p.night
      assert(s.done && s.jam === 1 && !s.water && s.cell === 1 && s.wood === 0)
      assert.deepEqual(fail, [])
      console.log(backend, 'tent to fire to sunrise verified in one take')
      await p.close()
      continue
    }
    await load('night')
    await shot('night')
    await back()
    await load('legacy')
    assert.equal(await p.evaluate(() => trail.export().nightAt), files.legacy.end)
    await back()
    for (const key of [
      'camp-salvage',
      'camp-berry',
      'camp-gather',
      'camp-water',
      'camp-split',
      'camp-pitch',
      'camp-fire',
      'camp-sleep',
      'pod-patch',
      'pod-sleep',
    ]) {
      const [route, type] = key.split('-')
      await load(key)
      await wait('!document.querySelector("#use").hidden')
      const overlap = await p.evaluate(() => {
        const rect = document.getElementById('use').getBoundingClientRect()
        return ['leap', 'dash', 'stick'].some((id) => {
          const b = document.getElementById(id).getBoundingClientRect()
          return b.left < rect.right && b.right > rect.left && b.top < rect.bottom && b.bottom > rect.top
        })
      })
      assert(!overlap)
      if (type === 'water') {
        await p.setViewportSize({ width: 852, height: 393 })
        await shot('landscape')
        await p.setViewportSize({ width: 393, height: 852 })
      }
      await shot(key)
      if (type === 'salvage') {
        await p.keyboard.press('e')
        await wait('trail.night.plate===1')
        await tap('#use')
        await wait('trail.night.axe')
        await tap('#choose')
        await wait('document.querySelector("#choose").textContent.includes("搭棚")')
      } else {
        await tap('#use')
        if (type === 'sleep') {
          await wait('trail.night.work?.elapsed>190')
          await shot(route + '-midnight')
          await wait('trail.night.done')
          await shot(route + '-dawn')
          const take = await p.evaluate(() => trail.export())
          const g = trip()
          const check = Journey.read(take, g.site, g.map, 42)
          assert(check.p.night.done && check.p.night.choice === route)
          await back()
          await p.reload()
          await wait('window.land?.metrics.calls')
          await tap('#continue')
          await wait('window.trail?.night.done')
          assert.equal(await p.evaluate(() => trail.night.choice), route)
        } else await wait('trail.events.some(e=>e.type==="' + type + '")')
      }
      await back()
      console.log(backend, key, 'ok')
    }
    assert.deepEqual(fail, [])
    console.log(backend, 'peak on arrival', peak, 'calls', calls)
    assert(peak <= 190000 && calls <= 46)
    await p.close()
  }
} finally {
  await browser.close()
}
