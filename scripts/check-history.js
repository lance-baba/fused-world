import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { historyRun } from './history-run.js'
const source = await build({
  entryPoints: ['scripts/history-run.js'],
  platform: 'browser',
  format: 'iife',
  globalName: 'checks',
  bundle: true,
  write: false,
})
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const engine = [],
    desktop = []
  let events = 0
  for (let seed = 1; seed <= 100; seed++) {
    const remote = page.evaluate((i) => checks.historyRun(i), seed)
    const { ms, ...expected } = historyRun(seed)
    const { ms: elapsed, ...actual } = await remote
    desktop.push(ms)
    engine.push(elapsed)
    assert.deepEqual(actual, expected, 'Node / Browser difference in seed ' + seed)
    events += actual.events.length
    if (seed % 20 === 0) console.log('Matched', seed, 'of 100')
  }
  const stats = (values) => {
    const sorted = values.slice().sort((a, b) => a - b)
    return { medianMsPer10k: sorted[49], p95MsPer10k: sorted[94] }
  }
  console.log({
    events,
    node: stats(desktop),
    browser: stats(engine),
    engine: browser.version(),
    runtime: process.version,
  })
} finally {
  await browser.close()
}
