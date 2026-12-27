// Render real action logs at a known simulation tick. No debug pose or time skip.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const code = (
  await build({
    stdin: {
      contents: `
import {Passage} from './src/basin/trail.js'
import {scene} from './src/basin/scene.js'
import {device} from './src/view/device.js'
window.init=async mode=>{
const canvas=document.querySelector('canvas')
const dev=await device(canvas,mode,console.warn)
const draw=scene(dev,42)
window.show=async data=>{
 const b=data?await Passage.restore(data):new Passage()
 return draw(b.g,canvas.width,canvas.height)
}
}`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    define: { LAND_LIGHTS: 'true', BASIN: 'true' },
  })
).outputFiles[0].text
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/*', (r) =>
    r.fulfill({ body: '<body style="margin:0"><canvas width="1280" height="720"></canvas></body>' }),
  )
  await page.goto('http://127.0.0.1/')
  await page.addScriptTag({ content: code })
  await page.evaluate((k) => window.init(k), process.argv[2] || 'webgpu')
  mkdirSync('local/p5', { recursive: true })
  for (const k of ['entry', 'cart', 'sown', 'second', 'gates', 'dry', 'flood', 'flight']) {
    if (process.env.SHOT && process.env.SHOT !== k) continue
    const data = k === 'entry' ? null : JSON.parse(readFileSync('examples/p5b/' + k + '.json'))
    console.log(k, await page.evaluate((a) => window.show(a), data))
    await page.waitForTimeout(220)
    await page.screenshot({ path: 'local/p5/p5b-' + k + '.jpg', type: 'jpeg', quality: 94 })
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
