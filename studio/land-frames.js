import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { shots } from './land.js'

const [file = 'examples/p40/planet.json', out = 'local/land/stills'] = process.argv.slice(2)
const take = JSON.parse(readFileSync(file, 'utf8'))
const list = shots(take)
const html = readFileSync('LastLand.html')
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: process.env.SOFTWARE ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [],
})
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } })
  await page.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
  await page.goto('http://127.0.0.1/land?studio' + (process.env.SOFTWARE ? '&backend=webgl2' : ''))
  await page.waitForFunction(() => window.landStudio)
  await page.evaluate((data) => landStudio.load(data), take)
  const facts = new Map(take.events.map((e) => [e.id, e]))
  for (const shot of list) {
    const event = facts.get(shot.event)
    // Commands occur before increment, while natural tides settle on the tick.
    const tick = Math.min(shot.to, event.tick + 1)
    const info = await page.evaluate(([t, id]) => landStudio.shoot(t, id), [tick, event.id])
    const path = join(out, shot.event + '-' + event.type + '.png')
    await page.screenshot({ path })
    console.log(path, info.backend, tick)
  }
} finally {
  await browser.close()
}
