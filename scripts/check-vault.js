// Isolated storage test in an ephemeral browser profile. Exercise the real
// IndexedDB transactions and restore each resulting recording in Journey.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { trip, wait } from './first-night.js'
import { Journey } from '../src/landing/journey.js'
const t = trip(42, true)
t.upgrade(true, true, true, true, true, true)
for (let i = 0; i < 15000; i++) wait(t, 1, { yaw: i % 2 ? 0.04 : 0 })
const large = t.export()
wait(t, 200)
const latest = t.export()
const script = await build({
  entryPoints: ['src/landing/vault.js'],
  format: 'iife',
  globalName: 'StorageTest',
  bundle: true,
  write: false,
})
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  const page = await browser.newPage()
  await page.route('**/*', (r) =>
    r.fulfill({ body: '<!doctype html><title>Storage</title>', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1/')
  const install = () => page.addScriptTag({ content: script.outputFiles[0].text })
  await install()
  const ok = await page.evaluate(
    async ([first, next]) => {
      const vault = new StorageTest.TrailVault('test')
      if (!(await vault.write(first))) return false
      const results = await Promise.all([vault.write(next, true), vault.write(next), vault.write(next)])
      return (
        results.every(Boolean) &&
        vault.previous() &&
        localStorage.test.startsWith('@') &&
        localStorage.test !== localStorage['test.previous']
      )
    },
    [large, latest],
  )
  assert(ok)
  await page.reload()
  await install()
  for (const previous of [false, true]) {
    const data = await page.evaluate((back) => new StorageTest.TrailVault('test').read(back), previous)
    assert.deepEqual(Journey.read(data, t.site, t.map, t.seed).export(), previous ? large : latest)
  }
  console.log('IndexedDB reload, 15000 commands, three queued saves, both recordings verified')
} finally {
  await browser.close()
}
