import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: process.env.SOFTWARE ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [],
})
try {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: process.env.SOFTWARE ? 0.5 : 1,
  })
  const html = readFileSync('examples/p5b/Replay.html')
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await page.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' }))
  await page.goto('http://127.0.0.1/?backend=webgl2')
  await page.waitForFunction('document.querySelector("#stories").options.length===10')
  await page.selectOption('#speed', '12')
  for (const key of [
    'route-entry',
    'route-straight',
    'route-backtrack',
    'route-swim',
    'cart',
    'second',
    'dry',
    'flood',
    'sown',
    'flight',
  ]) {
    if (key === 'second') await page.selectOption('#speed', '60')
    await page.selectOption('#stories', key)
    await page.waitForFunction((k) => document.querySelector('#status').dataset.checked === k, key, {
      timeout: 360000,
    })
    console.log(key, await page.locator('#status').textContent())
  }
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  assert.deepEqual(errors, [])
  // Separate test database. A large record must survive page teardown.
  const code = (
    await build({
      stdin: {
        contents: `
 import {Safe} from './src/basin/safe.js'
 import {Passage} from './src/basin/trail.js'
 window.safe=new Safe(409,false)
 window.fresh=()=>new Passage(409,false)
 `,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
    })
  ).outputFiles[0].text
  await page.addScriptTag({ content: code })
  assert(
    await page.evaluate(async () => {
      await window.safe.load()
      const b = window.fresh()
      for (let n = 0; n < 18000; n++) b.drive({ yaw: n * 0.01 })
      return (await window.safe.write(b)) && localStorage.getItem(window.safe.key + '.0').startsWith('@')
    }),
  )
  await page.reload()
  await page.addScriptTag({ content: code })
  assert.equal(await page.evaluate(async () => (await window.safe.load()).g.tick), 18000)
  console.log('IndexedDB resume passed')
} finally {
  await browser.close()
}
