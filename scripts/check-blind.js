// Exercise the blind viewer with simulated clicks. The resulting download
// is discarded immediately and never counted as a person's opinion.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const html = readFileSync('Blind.html', 'utf8')
assert.ok(!/阿野|予安|"scout"|"keeper"|"profile"|\.srt/.test(html))
const server = createServer((req, res) =>
  res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }).end(html),
)
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  // Sample start, middle and end of each clip. Full timing is for reviewers.
  await page.route('**/*', async (route) => {
    const modified = html.replace(/Math\.min\(2,\(\w+-\w+\)\/100\)/, '160')
    assert.notEqual(modified.length, html.length, 'expected a single playback clock')
    await route.fulfill({ contentType: 'text/html;charset=utf-8', body: modified })
  })
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.click('#begin')
  for (let i = 0; i < 10; i++) {
    await page.waitForSelector('#scoring:not([hidden])')
    if (!i) {
      await page.click('#again')
      await page.waitForSelector('#scoring:not([hidden])')
    }
    await page.click('#rating button:first-child')
  }
  await page.fill('textarea', 'automated UI check')
  const download = page.waitForEvent('download')
  await page.click('#save')
  const file = await download
  assert.equal(JSON.parse(readFileSync(await file.path())).ratings.length, 10)
  await file.delete()
  assert.deepEqual(errors, [])
  console.log('OK all ten anonymous clips, replay and local score export')
} finally {
  await browser.close()
  server.close()
}
