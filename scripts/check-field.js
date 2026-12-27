import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 } })
  const html = readFileSync('examples/p5b/Field.html')
  await page.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' }))
  await page.goto('http://127.0.0.1/')
  const report = () => page.locator('output').innerText()
  assert.match(await report(), /0\/8/)
  assert.equal(await page.locator('fieldset').count(), 22)
  // Synthetic data for the calculator, never persisted to the repo.
  await page.evaluate(() => {
    for (const s of document.querySelectorAll('#people details:last-of-type select')) s.selectedIndex = 1
    document.dispatchEvent(new Event('input'))
  })
  assert.match(await report(), /达到盲测门槛/)
  await page.reload()
  assert.match(await report(), /8\/8/)
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')])
  assert.equal(readFileSync(await download.path(), 'utf8').split('\r\n').length, 167)
  console.log('Offline observer form, persistence and CSV verified with synthetic input.')
} finally {
  await browser.close()
}
