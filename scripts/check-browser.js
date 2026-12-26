import { lens } from '../src/view/lens.js'
import { pos } from '../src/view/planet.js'
import { checkPilot } from './check-pilot.js'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Session } from '../src/core/session.js'
const html = fs.readFileSync('TinyPlanet.html'),
  plan = JSON.parse(fs.readFileSync('plan.json'))
assert.ok(html.length <= plan.opening.maxHtmlBytes)
const path = 'local/qa'
fs.mkdirSync(path, { recursive: true })
const srv = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(html)
})
srv.listen(0, '127.0.0.1')
await once(srv, 'listening')
const url = 'http://127.0.0.1:' + srv.address().port + '/?inspect'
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
  for (const gpu of ['WebGPU', 'WebGL2']) {
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 393, height: 852 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const shot = (id) => page.screenshot({ path: path + '/' + gpu + '-' + id + '.png' })
    const tap = (id) => {
      console.log('tap', id)
      return page.locator('#' + id).tap()
    }
    const js = (code) => page.evaluate(code)
    const wait = (code) => page.waitForFunction(code, null, { timeout: 60000 })
    const check = async (label) => {
      const m = await js('tp.metrics')
      console.log(label, gpu, m)
      assert.equal(m.backend, gpu)
      assert.equal(m.width, 393)
      assert.equal(m.height, 852)
      assert.ok(
        m.triangles > 0 && m.triangles <= plan.opening.maxTriangles && m.calls <= plan.opening.maxCalls,
      )
    }
    try {
      await page.goto(url + (gpu === 'WebGL2' ? '&backend=webgl2' : ''))
      await wait('window.tp&&document.querySelector("#load").hidden')
      await check('orbit')
      await shot('orbit')
      await checkPilot(page, gpu, path, tap, wait, shot, js)
      await tap('visit')
      await wait('tp.view().zoom>.54')
      await check('valley')
      await shot('valley')
      await tap('visit')
      await wait('document.querySelectorAll(".lot:not([hidden])").length>=6')
      await page.locator('[data-key="lot-4-6"]').tap()
      await wait('document.querySelector("#place")')
      assert.equal(await js('tp.state().jobs.length'), 0)
      await tap('visit')
      assert.equal(await js('tp.state().jobs.length'), 0)
      await tap('visit')
      await page.locator('[data-key="lot-4-6"]').tap()
      await tap('place')
      await tap('speed')
      await tap('speed')
      await wait('tp.state().homes.includes(0)')
      await tap('pause')
      const beforeRoof = await js('tp.view()')
      const roof = lens(beforeRoof, 393, 852).project(pos(-4, 6, 1.85))
      assert.ok(roof.shown)
      await page.touchscreen.tap(roof.x, roof.y)
      await wait('tp.view().zoom>.735')
      assert.equal(await js('document.querySelector("#card").hidden'), true)
      await tap('visit')
      await wait('tp.view().zoom<.58')
      await tap('movie')
      const download = page.waitForEvent('download')
      await tap('export')
      const save = await download
      const file = path + '/' + gpu + '.take.json'
      await save.saveAs(file)
      const data = JSON.parse(fs.readFileSync(file))
      const run = Session.read(data)
      assert.equal(run.state.homes[0], 0)
      await page.locator('#file').setInputFiles('examples/river.json')
      await wait('!document.querySelector("#scrub").hidden')
      await js(
        'document.querySelector("#seek").value=1250;document.querySelector("#seek").dispatchEvent(new Event("input"))',
      )
      await wait('tp.state().tick===1250')
      await shot('playback')
      await tap('leave')
      await wait('document.querySelector("#scrub").hidden')
      assert.equal(await js('tp.state().homes[0]'), 0)
      await page.reload()
      await wait('window.tp&&tp.state().homes.includes(0)')
      assert.ok(Math.abs((await js('tp.view().zoom')) - data.camera.at(-1)[1]) < 0.02, 'restored camera')
      await tap('settings')
      await tap('orbit')
      await wait('tp.view().zoom<.1')
      await tap('visit')
      await wait('tp.view().zoom>.54')
      await page.setViewportSize({ width: 852, height: 393 })
      await wait('tp.metrics.width===852')
      await shot('wide')
      // Lock representative footage positions without the HUD. Use the same
      // renderer and the same verified take as the local editor.
      const clip = JSON.parse(fs.readFileSync('examples/river.json'))
      await page.goto(url + '&studio' + (gpu === 'WebGL2' ? '&backend=webgl2' : ''))
      await wait('!!window.tp')
      await page.evaluate((data) => window.tp.load(data), clip)
      for (const [name, tick, view, who] of [
        ['planet', 0, 'orbit', -1],
        ['builder', 99, 'valley', 5],
        ['rain', 1070, 'recorded', -1],
        ['new-home', 1420, 'recorded', -1],
      ]) {
        await page.evaluate((v) => window.tp.shoot(v), { tick, view, who })
        const m = await js('tp.metrics')
        assert.equal(m.backend, gpu)
        assert.ok(m.triangles <= plan.opening.maxTriangles && m.calls <= plan.opening.maxCalls)
        console.log(name, m.triangles, m.calls)
        await shot(name)
      }
      await page.setViewportSize({ width: 1920, height: 1080 })
      await page.evaluate(() => tp.shoot({ tick: 1070, view: 'recorded', who: -1 }))
      assert.deepEqual(await js('[tp.metrics.width,tp.metrics.height]'), [1920, 1080])
      assert.deepEqual(errors, [])
      console.log(
        'OK',
        gpu,
        'touch, preview, cancel, build, save, export, import, seek, return, reload, resize',
      )
    } catch (e) {
      await shot('fail')
      console.error(errors, await js('document.body.innerText'))
      throw e
    }
    await page.close()
  }
} finally {
  await browser.close()
  srv.close()
}
