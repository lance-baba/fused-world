import { lens } from '../src/view/lens.js'
import { pos } from '../src/view/planet.js'
import { checkPilot } from './check-pilot.js'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { Session } from '../src/core/session.js'
import { plots, quote } from '../src/core/basin.js'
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
      await tap('pause')
      await wait('tp.settled()')
      const initial = await js('tp.state()')
      await tap('movie')
      await tap('encounter')
      await wait('tp.state().tick===354 && document.querySelector("#line").textContent.includes("阿禾")')
      assert.match(await js('document.querySelector("#line").textContent'), /小榆.*阿禾/)
      await check('companion')
      await shot('companion')
      await tap('thread')
      await wait('tp.state().tick===925')
      await shot('reciprocity')
      assert.match(await js('document.querySelector("#line").textContent'), /阿禾陪小榆/)
      await tap('chronicle')
      await wait('!!document.querySelector(".heart")')
      await shot('feeling')
      assert.equal(await page.locator('.heart meter').count(), 3)
      await tap('dismiss')
      await tap('thread')
      await wait('tp.state().tick===354 && document.querySelector("#line").textContent.includes("阿禾")')
      await tap('leave')
      await wait('document.querySelector("#scrub").hidden')
      await wait('tp.settled()')
      assert.deepEqual(await js('tp.state()'), initial)
      await tap('pause')
      console.log('OK', gpu, 'encounter, flashback, feelings and resume')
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
      await wait('tp.settled()')
      const beforeRoof = await js('tp.view()')
      const roof = lens(beforeRoof, 393, 852).project(pos(-4, 6, 1.85))
      assert.ok(roof.shown)
      await page.touchscreen.tap(roof.x, roof.y)
      await wait('tp.view().zoom>.735')
      await wait('document.querySelector("#memo")')
      assert.match(await js('document.querySelector("#card").innerText'), /阿禾家/)
      const locked = await js('tp.state().tick')
      await tap('memo')
      await shot('album')
      await page.locator('[data-event="built"]').first().tap()
      await wait('!document.querySelector("#scrub").hidden && tp.state().tick<' + locked)
      await tap('leave')
      await wait('document.querySelector("#scrub").hidden')
      assert.equal(await js('tp.state().tick'), locked)
      await wait('tp.view().zoom>.735')
      await tap('minus')
      await wait('tp.view().zoom<.66')
      await tap('minus')
      await wait('tp.view().zoom<.47')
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
      await tap('movie')
      await page.locator('#file').setInputFiles('examples/p3/move.json')
      await wait('!document.querySelector("#chronicle").hidden')
      await js(
        'document.querySelector("#seek").value=1550;document.querySelector("#seek").dispatchEvent(new Event("input"))',
      )
      await wait('tp.state().tick===1550')
      await tap('chronicle')
      await page.locator('[data-id="2"]').tap()
      assert.equal(await page.locator('[data-event="visit"]').count(), 0)
      await shot('letters')
      assert.equal(await page.locator('[data-event="gift"]').count(), 1)
      await tap('mode')
      assert.ok((await page.locator('[data-event="deliver"]').count()) > 0)
      await tap('mode')
      await page.locator('[data-event="gift"]').first().tap()
      await wait('tp.state().tick===566')
      assert.match(await js('document.querySelector("#line").textContent'), /岚生.*叶秋/)
      await shot('memory')
      await tap('leave')
      await wait('document.querySelector("#scrub").hidden')
      assert.equal(await js('tp.state().tick'), locked)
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
      await page.evaluate((data) => tp.load(data), JSON.parse(fs.readFileSync('examples/p3/move.json')))
      for (const tick of [520, 1166, 1521, 1914]) {
        await page.evaluate((tick) => tp.shoot({ tick, view: 'recorded', who: -1 }), tick)
        const m = await js('tp.metrics')
        assert.equal(m.backend, gpu)
        assert.ok(
          m.triangles > 0 && m.triangles <= plan.opening.maxTriangles && m.calls <= plan.opening.maxCalls,
        )
        console.log('family', tick, m.triangles, m.calls)
        await shot('family-' + tick)
      }
      await page.setViewportSize({ width: 1920, height: 1080 })
      await page.evaluate(() => tp.shoot({ tick: 1070, view: 'recorded', who: -1 }))
      assert.deepEqual(await js('[tp.metrics.width,tp.metrics.height]'), [1920, 1080])
      const full = new Session(42)
      for (let t = 0; t < 7200; t++) {
        const plot = plots.findIndex((_, id) => !quote(full.state, id))
        full.step(plot < 0 ? null : { type: 'build', plot })
      }
      assert.equal(full.state.homes.length, 8)
      await page.evaluate((data) => tp.load(data), full.export())
      await page.evaluate(() => tp.shoot({ tick: 7200, view: 'recorded', who: 0 }))
      const m = await js('tp.metrics')
      console.log('Eight homes', gpu, m.triangles, m.calls)
      assert.ok(m.triangles <= plan.opening.maxTriangles && m.calls <= plan.opening.maxCalls)
      // Test actual storage and worker rejection in this isolated origin.
      if (gpu === 'WebGL2') {
        await page.setViewportSize({ width: 344, height: 667 })
        await page.evaluate(
          (data) => {
            localStorage.clear()
            const key = 'tiny-planet.river-2'
            localStorage.setItem(key, 'a')
            localStorage.setItem(key + '.a', JSON.stringify({ ...data, events: [] }))
            localStorage.setItem(key + '.b', JSON.stringify(data))
          },
          JSON.parse(fs.readFileSync('examples/p3/return.json')),
        )
        await page.goto(url + '&backend=webgl2')
        await wait('window.tp&&tp.state().tick>=2100&&tp.state().portraits')
        assert.deepEqual(await js('tp.state().homes'), [0, 1, 4])
        assert.equal(await js('tp.state().aware'), 2100)
        assert.equal(await js('tp.state().feelings.length'), 24)
        await tap('movie')
        await tap('library')
        await tap('next')
        await tap('prev')
        await tap('find')
        await wait('!!document.querySelector("#memo")')
        await page.goto(url + '&studio&backend=webgl2')
        await wait('!!window.tp')
        await page.evaluate((data) => {
          localStorage.clear()
          localStorage.setItem('tiny-planet.river-1', JSON.stringify(data))
        }, clip)
        await page.goto(url + '&backend=webgl2')
        await wait('window.tp&&tp.state().tick>=1750&&tp.state().portraits')
        assert.equal(await js('tp.state().since'), 1750)
        await tap('pause')
        await wait('localStorage.getItem("tiny-planet.river-3")')
        assert.deepEqual(await js('JSON.parse(localStorage.getItem("tiny-planet.river-1"))'), clip)
        console.log('OK corrupt primary recovery, resident search and legacy migration')
      }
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
