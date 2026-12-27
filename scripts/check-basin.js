import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = 'local/p5'
mkdirSync(out, { recursive: true })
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
  for (const backend of process.env.ONLY ? [process.env.ONLY] : ['webgpu', 'webgl2']) {
    const phone = backend === 'webgpu'
    const page = await browser.newPage({
      viewport: phone ? { width: 393, height: 852 } : { width: 852, height: 393 },
      hasTouch: true,
      deviceScaleFactor: process.env.SOFTWARE ? 0.5 : 1,
    })
    if (phone)
      await page.addInitScript(() => {
        const request = GPUAdapter.prototype.requestDevice
        GPUAdapter.prototype.requestDevice = async function (...args) {
          const d = await request.apply(this, args)
          window.forceDeviceLoss = () => d.destroy()
          return d
        }
      })
    const errors = []
    page.on('dialog', (d) => d.accept())
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 260))
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text().slice(0, 300))
      }
    })
    page.setDefaultTimeout(165000)
    const html = readFileSync(phone ? 'Valley.html' : 'LastLand.html')
    await page.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
    await page.goto('http://127.0.0.1/?inspect&backend=' + backend)
    if (!phone) await page.locator('#city').tap()
    const wait = (expr) => page.waitForFunction(expr)
    await wait('window.valley?.stats?.calls>0')
    const shot = (k) => page.screenshot({ path: out + '/' + backend + '-' + k + '.png' })
    const tap = (k) => page.locator('#' + k).tap()
    const m = await page.evaluate(() => valley.stats)
    console.log(backend, m)
    assert.equal(m.backend.toLowerCase(), backend)
    await shot('start')
    await tap('craft')
    await wait('window.valley?.preview?.k===0')
    await shot('plan')
    await tap('turn')
    await wait('window.valley.preview.r===1')
    await tap('placeIt')
    await wait('valley.builds===1')
    await shot('built')
    await tap('done')
    await tap('chart')
    await shot('map')
    await tap('predict')
    await wait('document.getElementById("danger").textContent.includes("货箱")')
    await shot('forecast')
    await tap('close')
    await page.reload()
    await wait('window.valley?.builds===1')
    await tap('craft')
    await page.locator('#rack button').last().tap()
    await wait('window.valley?.preview?.k===8')
    await tap('placeIt')
    await wait('valley.builds===0')
    await tap('done')
    if (phone) {
      await tap('craft')
      await page.locator('#rack button').first().tap()
      await wait('valley.preview?.k===0&&!valley.preview.error&&valley.player.pitch>.6')
      const touch = await page.context().newCDPSession(page)
      const send = (type, x) =>
        touch.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 446, id: 1 }] : [] })
      await send('touchStart', 112)
      await page.waitForTimeout(530)
      await send('touchMove', 266)
      await send('touchEnd')
      await wait('valley.preview?.cells?.length===3')
      await shot('row')
      await tap('placeIt')
      await wait('valley.builds===3')
      assert.equal(await page.evaluate(() => valley.stone), 4)
      await tap('done')
      await Promise.all([page.waitForEvent('load'), page.evaluate(() => window.forceDeviceLoss())])
      await wait('window.valley?.builds===3&&valley.stone===4')
      console.log('Touch drag and WebGPU device-loss recovery OK')
      await tap('pause')
      await page.locator('#file').setInputFiles('examples/p5b/gates.json')
      await wait('valley.builds===6&&valley.action==="bell"')
      await tap('weather')
      await wait('valley.weather===1')
      await tap('use')
      await wait('document.getElementById("use").textContent.includes("确认")')
      await tap('use')
      await wait('valley.live')
      await tap('pause')
      await tap('again')
      await wait('!valley.live&&valley.builds===6')
      await tap('pause')
      await tap('mode')
      await wait('window.valley?.builds===0&&document.getElementById("census").textContent.includes("无限")')
      await tap('pause')
      await tap('mode')
      await wait('window.valley?.builds===6')
      console.log('Import → ring twice → undo → creative → regular OK')
    }
    if (!phone) {
      for (let n = 0; n < 5; n++) {
        await page.setViewportSize(n % 2 ? { width: 852, height: 393 } : { width: 393, height: 852 })
        await page.evaluate(() => {
          window.dispatchEvent(new Event('pagehide'))
        })
      }
      await tap('craft')
      await page.locator('#rack button').first().tap()
      await wait('valley.preview?.k===0&&!valley.preview.error')
      await tap('placeIt')
      await wait('valley.builds===1')
      const stone = await page.evaluate(() => valley.stone)
      await Promise.all([
        page.waitForEvent('load'),
        page.evaluate(() => {
          document
            .querySelector('#world')
            .getContext('webgl2')
            .getExtension('WEBGL_lose_context')
            .loseContext()
        }),
      ])
      await wait('window.valley?.builds===1')
      assert.equal(await page.evaluate(() => valley.stone), stone)
      console.log('WebGL2 lost and recovered without double charge')
    }
    assert.deepEqual(errors, [])
    console.log(backend, 'build, rotate, map, restore and recover OK')
    await page.close()
  }
} finally {
  await browser.close()
}
