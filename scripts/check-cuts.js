import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { variants, seconds, fps, edit } from '../studio/edits/plan.js'
import { titles } from '../studio/director/titles.js'

for (const key of Object.keys(variants)) {
  const file = 'examples/p37/' + key
  const { srt, ass } = titles(key, edit(key))
  assert.equal(fs.readFileSync(file + '.srt', 'utf8'), srt)
  assert.equal(fs.readFileSync(file + '.ass', 'utf8'), ass)
  const [v, a] = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file + '.mp4']),
  ).streams
  assert.deepEqual(
    [v.codec_name, v.pix_fmt, v.width, v.height, v.avg_frame_rate, +v.nb_frames],
    ['h264', 'yuv420p', 720, 1280, '24/1', seconds * fps],
  )
  assert.ok(a.codec_name === 'aac' && Math.abs(+a.duration - seconds) < 0.05)
  execFileSync('ffmpeg', ['-xerror', '-v', 'error', '-i', file + '.mp4', '-f', 'null', '-'], {
    stdio: 'inherit',
  })
  console.log(key, v.nb_frames, '帧与音轨完整')
}
const server = spawn(process.execPath, ['scripts/serve.js'], { env: { ...process.env, PORT: '0' } })
let browser
try {
  const url = String((await once(server.stdout, 'data'))[0]).split(' ')[0]
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  )
  for (const [width, height] of [
    [390, 844],
    [1280, 850],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(5000)
    await page.goto(url + '/compare')
    await page.click('#compare')
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0.15)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await page.click('#hook')
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0.2)
    assert.ok(await page.locator('[data-cut=b][aria-pressed=true]').count())
    await page.click('#order')
    await page.waitForFunction(() => document.querySelector('video').currentTime > 12.52)
    assert.ok(await page.locator('[data-cut=d][aria-pressed=true]').count())
    if (process.env.SCREENING_SNAPSHOT)
      await page.screenshot({ path: process.env.SCREENING_SNAPSHOT + width + '.png' })
    await page.click('#end')
    await page.waitForFunction(() => document.querySelector('video').currentTime > 23.5)
    await page.click('#editor .home')
    for (const end of [false, true]) {
      await page.click('#blind')
      assert.ok(await page.locator('#editor').isHidden())
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0.15)
      if (end) await page.locator('video').evaluate((v) => (v.currentTime = 29.75))
      else await page.click('#skip')
      await page.waitForSelector('dialog[open]')
      assert.equal(await page.isChecked('[name=share]'), false)
      await page.check('[name=share]')
      const download = page.waitForEvent('download')
      await page.click('dialog .accent')
      const data = JSON.parse(fs.readFileSync(await (await download).path()))
      assert.equal(data.interrupted, end)
      assert.equal(data.ended, end)
      assert.equal(data.share, true)
      await page.waitForSelector('#entry')
    }
    assert.deepEqual(errors, [])
    await page.close()
    console.log(width, '播放、跳转、盲看、反馈与拖动标记通过')
  }
} finally {
  server.kill()
  await browser?.close()
}
