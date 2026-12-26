import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { join } from 'node:path'
const [out = 'local/trail', take = 'examples/p41/walk.json', format = 'film', start = '0'] =
  process.argv.slice(2)
const quick = format === 'proof'
const html = readFileSync('LastLand.html')
const data = JSON.parse(readFileSync(take))
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: process.env.SOFTWARE ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [],
})
try {
  const p = await browser.newPage({
    viewport: quick ? { width: 360, height: 640 } : { width: 540, height: 960 },
  })
  p.on('pageerror', (e) => console.error(e.message))
  await p.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
  await p.goto('http://127.0.0.1/land?studio' + (process.env.SOFTWARE ? '&backend=webgl2' : ''))
  await p.waitForFunction(() => window.trailStudio)
  const seconds = await p.evaluate((data) => trailStudio.load(data), data)
  const from = Number(start)
  if (!Number.isFinite(from) || from < 0 || from >= seconds || (quick && from))
    throw Error('起始秒数超出了可拍范围')
  if (!quick && data.end <= data.rate * 120) {
    const pcm = await p.evaluate(() => trailStudio.audio())
    writeFileSync(join(out, 'room.s16le'), Buffer.from(pcm, 'base64').subarray(Math.round(from * 44100) * 2))
  }
  const times =
    format === 'audio'
      ? []
      : quick
        ? [
            0, 1, 1.5, 2, 2.32, 2.45, 2.55, 2.85, 3, 3.34, 3.67, 3.9, 4.12, 4.5, 5, 5.7, 6.2, 7.4, 8.16, 9.5,
            10, 10.67, 11.32, 12,
          ]
        : Array.from({ length: Math.floor((seconds - from) * 24) }, (_, i) => from + i / 24)
  // Prime streaming patches and camera smoothing before an excerpt.
  if (times.length && from)
    for (let i = 24; i > 0; i--) await p.evaluate((t) => trailStudio.frame(t), Math.max(0, from - i / 24))
  let count = 0
  for (const t of times) {
    if (t > seconds) break
    const frame = await p.evaluate((t) => trailStudio.frame(t), t)
    if ((!frame.tick && !count) || count % 24 === 0) console.log(count, t, frame.backend, frame.triangles)
    await p.screenshot({
      type: 'jpeg',
      quality: 94,
      path: join(out, String(count++).padStart(4, '0') + '.jpg'),
    })
  }
  console.log('frames', count)
} finally {
  await browser.close()
}
