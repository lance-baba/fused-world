import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'

const backend = process.env.ONLY || 'webgpu'
const html = readFileSync(process.env.EARLIER || 'Civilization.html')
const folder = 'local/p83/' + (process.env.OUT || 'display-' + backend)
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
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
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1100, height: 680 }, hasTouch: false })
  page.on('pageerror', (e) => {
    errors.push(e)
    console.log(e.message.slice(0, 550))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 550))
    }
  })
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  // Count real vertex layout calls, not a theoretical cost or a frame rate.
  await page.addInitScript(() => {
    window.setupCount = 0
    window.streams = new Set()
    const upload = WebGL2RenderingContext.prototype.bufferData
    WebGL2RenderingContext.prototype.bufferData = function (target, data, usage, ...rest) {
      if (usage === this.STREAM_DRAW) window.streams.add(data.buffer)
      return upload.call(this, target, data, usage, ...rest)
    }
    const gl = WebGL2RenderingContext.prototype,
      setup = gl.vertexAttribPointer
    gl.vertexAttribPointer = function (...args) {
      window.setupCount++
      return setup.apply(this, args)
    }
  })
  const entry = 'http://127.0.0.1/?inspect&backend=' + backend
  const load = async () => {
    await page.goto(entry)
    await page.waitForFunction(() => window.lab, undefined, { timeout: 60000 })
  }
  await load()
  const draw = async (name) => {
    const result = await page.evaluate(() => {
      const before = window.setupCount
      const info = lab.draw()
      return {
        ...info,
        layout: window.setupCount - before,
        streams: window.streams.size,
        width: document.querySelector('canvas').width,
      }
    })
    assert.equal(result.backend.toLowerCase(), backend)
    assert.ok(result.calls <= 46 && result.triangles <= 190000 && result.tiles <= 16)
    console.log(name, JSON.stringify(result))
    if (process.env.TAKE?.split(',').includes(name)) await snap(name)
    return result
  }
  const snap = (name) => page.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
  const read = () => page.evaluate(() => lab.g)
  const press = (key) => page.keyboard.press(key)
  const act = (id) =>
    page
      .locator('#' + id + ':visible,[data-id="' + id + '"]:visible')
      .first()
      .click()
  const right = async () => {
    await page.mouse.move(440, 380)
    await page.mouse.down()
    await page.mouse.move(530, 380)
    await page.mouse.up()
  }
  const hint = async (re) => assert.match(await page.locator('#coach').innerText(), re)
  const option = (key, v) => page.locator('[data-option="' + key + '"][value="' + v + '"]')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('tiny.civil.display.1')))
  const fit = async () => {
    const bad = await page.evaluate(() => {
      const dlg = document.querySelector('#settings')
      return [
        ...document.querySelectorAll(
          dlg.open ? '#settings [data-option],#settings header button' : '#hud button',
        ),
      ]
        .filter((b) => b.offsetWidth && b.offsetHeight)
        .filter((b) => {
          const r = b.getBoundingClientRect()
          if (
            dlg.open &&
            (r.bottom > innerHeight - 25 ||
              (r.top < dlg.getBoundingClientRect().top + 62 && b.closest('fieldset')))
          )
            return false
          return (
            r.left < 0 ||
            r.right > innerWidth + 1 ||
            r.top < 0 ||
            r.bottom > innerHeight + 1 ||
            b.scrollWidth > b.clientWidth + 2 ||
            !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
        })
        .map((b) => b.outerHTML.slice(0, 82))
    })
    assert.deepEqual(bad, [])
  }
  await draw('arrival')
  const second = await draw('stationary')
  const before = await read()
  await right()
  const delta = (await read()).p.yaw - before.p.yaw
  console.log('Horizontal delta', delta)
  if (!process.env.EARLIER) {
    assert.ok(delta > 0)
    if (backend === 'webgl2') {
      assert.equal(second.layout, 0)
      assert.equal(second.streams, 1)
    }
    await fit()
    await hint(/Tab/)
    await press('c')
    assert.equal((await read()).p.yaw, before.p.angle)
    await act('gear')
    assert.equal(await option('limit', 60).getAttribute('aria-pressed'), 'true')
    await fit()
    await snap('settings')
    const hold = await read()
    await press('w')
    await press('Tab')
    await page.evaluate(() => lab.advance(120))
    assert.deepEqual(await read(), hold)
    await option('limit', 0).click()
    await option('quality', 'low').click()
    await option('shoulder', true).click()
    await page.locator('[name=reverse]').check()
    await page.locator('[name=meter]').check()
    await page.locator('[name=sensitivity]').press('End')
    await press('Escape')
    await page.locator('#settings').waitFor({ state: 'hidden' })
    assert.equal((await saved()).sensitivity, 180)
    await right()
    assert.ok((await read()).p.yaw < hold.p.yaw - 0.75)
    const low = await draw('economy')
    assert.equal(low.width, 768)
    await load()
    await press('o')
    assert.equal(await option('limit', 0).getAttribute('aria-pressed'), 'true')
    assert.equal(await option('quality', 'low').getAttribute('aria-pressed'), 'true')
    assert.equal(await option('shoulder', true).getAttribute('aria-pressed'), 'true')
    await page.locator('[data-defaults]').click()
    await page.locator('[data-done]').click()
    assert.equal((await saved()).limit, 60)
    assert.equal((await saved()).reverse, false)
    await press('Tab')
    await draw('scout')
    await hint(/扫描/)
    await fit()
    await press('e')
    await draw('ores')
    await hint(/才开始计时/)
    assert.equal((await read()).clock, 0)
    for (const name of ['东矿', '西矿', '桥西港']) {
      const tag = page.locator('#markers b').filter({ hasText: name })
      assert.equal(await tag.count(), 1)
      const a = await tag.boundingBox(),
        b = await page.locator('#coach').boundingBox()
      assert.ok(a.x > b.x + b.width || a.y > b.y + b.height, name)
    }
    await act('mine1')
    await hint(/拦洪/)
    await act('dam')
    await hint(/开工/)
    await act('ok')
    assert.equal((await read()).job.type, 'dam')
    await page.evaluate(() => lab.advance(1))
    assert.ok((await read()).clock > 0)
    await page.setViewportSize({ width: 320, height: 568 })
    await act('more')
    await act('settings')
    await fit()
    await option('limit', 30).click()
    await page.locator('[data-done]').click()
    assert.equal((await saved()).limit, 30)
    const phone = await browser.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true })
    phone.on('pageerror', (e) => errors.push(e))
    await phone.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
    await phone.goto(entry)
    await phone.waitForFunction(() => window.lab, undefined, { timeout: 60000 })
    await phone.evaluate(() => lab.draw())
    await phone.screenshot({ path: folder + '/mobile.jpg', quality: 92 })
    await phone.locator('#gear').tap()
    assert.equal(await phone.locator('[data-option=limit][value="30"]').getAttribute('aria-pressed'), 'true')
    await phone.screenshot({ path: folder + '/mobile-settings.jpg', quality: 92 })
    await phone.locator('[data-done]').tap()
    await phone.locator('#beacon').tap()
    assert.equal(await phone.evaluate(() => lab.g.drone), true)
    await phone.evaluate(() => lab.draw())
    await phone.locator('[data-id=scan]').tap()
    await phone.evaluate(() => lab.draw())
    if (process.env.TAKE?.includes('ores'))
      await phone.screenshot({ path: folder + '/mobile-ores.jpg', quality: 92 })
    const names = await phone.locator('#markers b').allTextContents()
    assert.deepEqual(names, ['西矿', '东矿', '桥西港'])
    await phone.locator('[data-id=mine0]').tap()
    await phone.locator('[data-id=cut]').tap()
    await phone.locator('[data-id=ok]').tap()
    assert.equal(await phone.evaluate(() => lab.g.job?.type), 'cut')
    await phone.close()
    if (process.env.LIVE) {
      await page.setViewportSize({ width: 720, height: 440 })
      await page.evaluate(() => {
        localStorage.clear()
        localStorage.setItem('tiny.civil.display.1', JSON.stringify({ limit: 60, quality: 'low', meter: true }))
      })
      await page.goto('http://127.0.0.1/?backend=' + backend)
      await page.waitForFunction(
        () => document.querySelector('#meter')?.textContent.includes(' FPS'),
        undefined,
        { timeout: 90000 },
      )
      assert.equal(await page.evaluate(() => typeof window.lab), 'undefined')
      const meter = await page.locator('#meter').innerText()
      console.log('Live meter', meter)
      assert.match(meter, /[0-9]+[.][0-9] FPS.*576 × 352/)
      assert.ok(meter.toLowerCase().includes(backend))
      await press('Escape')
      await page.locator('#settings[open]').waitFor()
      await option('quality', 'normal').click()
      await page.locator('[data-done]').click()
      await page.waitForFunction(() => document.querySelector('canvas').width === 720)
      await press('Tab')
      await page.locator('[data-id=scan]').waitFor()
      await press('e')
      await page.locator('[data-id=mine1]').waitFor()
      await hint(/才开始计时/)
      console.log('Live entry, settings and survey complete')
    }
  }
  assert.deepEqual(errors, [])
  console.log('Display checks complete')
} finally {
  await browser.close()
}
