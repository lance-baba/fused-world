// Fixed input series and camera cuts for comparing storm art across releases.
// Set EARLIER to an exported, previous HTML and run the same shots against it.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'

const backend = process.env.ONLY || 'webgpu'
const html = readFileSync(process.env.EARLIER || 'Civilization.html')
const folder = 'local/p6/' + (process.env.OUT || 'tempest-' + backend)
mkdirSync(folder, { recursive: true })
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
  const errors = []
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true })
  page.on('pageerror', (e) => {
    errors.push(e)
    console.log(e.message.slice(0, 550))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 550))
    }
  })
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await page.goto('http://127.0.0.1/?inspect&backend=' + backend)
  await page.waitForFunction(() => window.lab, undefined, { timeout: 20000 })
  const take = async (name) => {
    const stats = await page.evaluate(() => lab.draw())
    assert.equal(stats.backend.toLowerCase(), backend)
    console.log(name, stats)
    assert.ok(stats.calls <= 46 && stats.triangles <= 190000 && stats.tiles <= 16)
    await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 93 })
  }
  const shots = {
    boat: ['bare', 4250, [-6.63, -72.19, 1.22, 0.307, 23]],
    escort: ['dam', 3300, [-10, -22.8, 0.667, 0.263, 28]],
    remote: ['spill', 4240, [1320, 1600, 0.74, 0.41, 225]],
    clear: ['dam', 2400],
    wall: ['dam', 2840],
    strike: ['dam', 3384],
    lull: ['dam', 3660],
    deluge: ['dam', 4250],
    sluice: ['dam', 4250, [0, 147, 0, 0.435, 131]],
    flood: ['bare', 4250],
    pier: ['bare', 4250, [106, -50, -0.65, 0.46, 84]],
    silver: ['bare', 4870],
    sunbreak: ['bare', 5040],
    intake: ['cut', 4240, [-154, 61, 1.215, 0.244, 72]],
    full: ['cut', 9390, [-154, 61, 1.215, 0.244, 72]],
    fan: ['cut', 4240, [-136, 52, 1.24, 0.376, 224]],
    spill: ['spill', 4240, [0, 209, 0.258, 0.365, 134]],
    over: ['spill', 4220],
    road: ['bare', 3280, 'street'],
    silt: ['bare', 4930, 'street'],
  }
  for (const [name, [path, step, pose]] of Object.entries(shots)) {
    if (process.env.TAKE && !process.env.TAKE.split(',').includes(name)) continue
    await page.evaluate(
      ({ path, step, pose }) => {
        lab.action('restart')
        for (const id of ['fly', 'scan', 'mine1']) lab.action(id)
        if (path !== 'bare') {
          lab.action(path === 'cut' ? 'cut' : 'dam')
          if (path === 'spill') for (const id of ['site', 'size', 'size']) lab.action(id)
          lab.action('ok')
        }
        lab.action('fly')
        if (path === 'spill') {
          lab.advance(2760)
          lab.action('gate')
          lab.action('gate')
          step -= 2760
        }
        lab.advance(step)
        if (pose === 'street')
          Object.assign(lab.g.p, { x: 68, z: -53, y: 6, yaw: 1.37, angle: 1.37, pitch: -0.1, range: 5 })
        else if (pose) {
          const [x, z, yaw, pitch, range] = pose
          lab.action('fly')
          Object.assign(lab.g.d, { x, z, yaw, pitch, range })
        }
        document.querySelector('#hud').hidden = true
      },
      { path, step, pose },
    )
    await take(name)
  }
  if (!process.env.EARLIER && (!process.env.TAKE || process.env.TAKE.includes('plan'))) {
    const saved = () => page.evaluate(() => JSON.stringify(lab.g))
    const tap = (id) => page.locator('[data-study="' + id + '"]').tap()
    const action = (id) => page.locator('[data-id="' + id + '"]').tap()
    const fit = async () => {
      const bad = await page.evaluate(() =>
        Array.from(document.querySelectorAll('#outlook :is(button,input,section,header)'))
          .filter((e) => {
            const b = e.getBoundingClientRect()
            return (
              b.width &&
              (b.x < 0 ||
                b.y < 0 ||
                b.right > innerWidth + 0.5 ||
                b.bottom > innerHeight + 0.5 ||
                e.scrollWidth > e.clientWidth + 2)
            )
          })
          .map((e) => e.outerHTML.slice(0, 90)),
      )
      assert.deepEqual(bad, [])
    }
    await page.setViewportSize({ width: 393, height: 852 })
    await page.evaluate(() => {
      lab.action('restart')
      document.querySelector('#hud').hidden = false
    })
    const before = await saved()
    await page.locator('#more').tap()
    await action('study')
    await fit()
    await take('plan')
    assert.match(await page.locator('#outcome').innerText(), /损粮 32/)
    await tap('view')
    await take('planPort')
    await tap('case1')
    await take('planDam')
    assert.match(await page.locator('#outcome').innerText(), /损粮 0/)
    assert.equal(await page.locator('[data-study="apply"]').isVisible(), false)
    await tap('case2')
    await tap('view')
    await tap('view')
    await take('planCut')
    await tap('cycle')
    await fit()
    assert.match(await page.locator('#outcome').innerText(), /8.5 m/)
    assert.match(await page.locator('#outcome').innerText(), /两汛损粮 32/)
    await take('planNext')
    await tap('play')
    await page.evaluate(() => lab.advance(45))
    await tap('play')
    await tap('cycle')
    await tap('view')
    await take('planBoat')
    await tap('view')
    await take('planLock')
    await tap('cycle')
    assert.match(await page.locator('#profile small').innerText(), /西洼已满/)
    await take('planFull')
    await tap('cycle')
    await tap('first')
    await tap('play')
    await page.evaluate(() => lab.advance(18))
    assert.match(await page.locator('#reading').innerText(), /174 秒/)
    await tap('play')
    await page.locator('#phase').press('End')
    await page.keyboard.press('Escape')
    assert.equal(await saved(), before)
    for (const id of ['fly', 'scan', 'mine1', 'dam', 'site', 'size', 'size']) await action(id)
    const unbuilt = await saved()
    await action('model')
    await fit()
    await tap('case0')
    await tap('back')
    assert.equal(await saved(), unbuilt)
    await action('model')
    await tap('apply')
    assert.equal(await page.evaluate(() => lab.g.job.z), 210)
    assert.equal(await page.evaluate(() => lab.g.job.size), 0)
    await page.evaluate(() => lab.advance(2760))
    await action('model')
    const snapshot = await saved()
    await tap('case2')
    await tap('cycle')
    assert.equal(await page.locator('[data-study="apply"]').isVisible(), false)
    await tap('cycle')
    await tap('view')
    await tap('view')
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [844, 390],
      [640, 360],
      [393, 852],
    ]) {
      await page.setViewportSize({ width, height })
      await fit()
      if (width === 844) await take('planGate')
    }
    await page.evaluate(() => lab.advance(80))
    assert.equal(await saved(), snapshot)
    await tap('apply')
    assert.equal(await page.evaluate(() => lab.g.gate), 2)
    await page.evaluate(() => lab.advance(1460))
    assert.ok(await page.evaluate(() => lab.g.spill > 0 && lab.g.gate === 2))
    await take('liveGate')
    console.log('Proposal, rewind, touch, resume, overtopping and camera isolation verified')
  }
  if (process.env.LIVE && !process.env.EARLIER) {
    // Re-enter without the inspection harness. Let the normal render loop
    // paint a frozen projection and verify what actually reaches storage.
    await page.setViewportSize({ width: 393, height: 852 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('http://127.0.0.1/?backend=' + backend, { timeout: 65000 })
    const ready = () => page.waitForSelector('[data-id="fly"]', { timeout: 65000 })
    await ready()
    const key = 'tiny.civil.6.0'
    const journal = () => page.evaluate((key) => localStorage.getItem(key), key)
    await page.evaluate(() => {
      for (const id of ['fly', 'scan', 'mine1', 'dam', 'model'])
        document.querySelector('[data-id="' + id + '"]').click()
    })
    const file = await journal()
    assert.ok(JSON.parse(file).mine)
    assert.equal(JSON.parse(file).job, null)
    assert.equal(await page.locator('#outlook').isVisible(), true)
    await page.locator('[data-study="view"]').tap({ timeout: 65000 })
    await page.locator('[data-study="first"]').tap({ timeout: 65000 })
    await page.screenshot({ path: folder + '/resume.jpg', quality: 93, timeout: 65000 })
    assert.equal(file, await journal())
    await page.locator('[data-study="apply"]').tap({ timeout: 65000 })
    const applied = JSON.parse(await journal())
    assert.equal(applied.job.cost, 76)
    assert.equal(applied.log.filter((a) => a[1] === 'build').length, 1)
    await page.reload({ timeout: 65000 })
    await page.waitForSelector('[data-id="pause"]', { timeout: 65000 })
    assert.equal(JSON.parse(await journal()).job.cost, 76)
    console.log('Retail page: projected frames not saved, one authorized job survives reload')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
