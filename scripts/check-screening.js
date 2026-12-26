import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
const server = spawn(process.execPath, ['scripts/serve.js'], { env: { ...process.env, PORT: '0' } })
let browser
try {
  const url = String((await once(server.stdout, 'data'))[0]).split(' ')[0]
  assert.equal((await fetch(url + '/local/secret.json')).status, 404)
  const ranged = await fetch(url + '/examples/p36/rain.mp4', { headers: { Range: 'bytes=0-1' } })
  assert.equal(ranged.status, 206)
  assert.equal((await ranged.arrayBuffer()).byteLength, 2)
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 850 } })
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    await page.goto(url + '/screening')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    if (process.env.SCREENING_SNAPSHOT)
      await page.screenshot({ path: process.env.SCREENING_SNAPSHOT + width + '.png' })
    for (const [key, sec] of Object.entries({ rain: 22, cabin: 19, flowers: 24 })) {
      await page.click('[data-key=' + key + ']')
      await page.waitForFunction((end) => document.querySelector('video').duration === end, sec, {
        timeout: 5000,
      })
      await page.locator('video').evaluate((v) => v.play())
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0.15, null, {
        timeout: 5000,
      })
    }
    await page.click('#mode')
    assert.ok(await page.locator('nav').isHidden())
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0.2)
    await page.click('#mode')
    await page.check('[name=follow]')
    const download = page.waitForEvent('download')
    await page.click('dialog .primary')
    const data = JSON.parse(fs.readFileSync(await (await download).path()))
    assert.equal(data.ended, false)
    assert.equal(data.follow, true)
    assert.ok(data.stoppedAt >= 0.1)
    await page.waitForSelector('nav')
    await page.click('#mode')
    await page.waitForFunction(() => document.querySelector('video').readyState >= 2)
    await page.locator('video').evaluate((v) => (v.currentTime = v.duration - 0.25))
    await page.waitForSelector('dialog[open]', { timeout: 5000 })
    assert.equal(await page.isChecked('[name=follow]'), false)
    await page.click('#back')
    assert.deepEqual(errors, [])
    console.log(width, '三片播放、拖动、试映、导出、清空通过')
    await page.close()
  }
} finally {
  server.kill()
  await browser?.close()
}
