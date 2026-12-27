import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = 'local/p6'
mkdirSync(out, { recursive: true })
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
  for (const backend of process.env.ONLY ? [process.env.ONLY] : ['webgl2', 'webgpu']) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true })
    const errors = []
    page.on('pageerror', (e) => {
      console.log(e)
      errors.push(e)
    })
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 350))
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.route('**/*', (r) =>
      r.fulfill({ contentType: 'text/html', body: readFileSync('Civilization.html') }),
    )
    await page.goto('http://127.0.0.1/?inspect&backend=' + backend)
    await page.waitForFunction(() => window.lab, undefined, { timeout: 15000 })
    const shot = async (name, steps = 0) => {
      const a = await page.evaluate((steps) => {
        lab.advance(steps)
        if (steps) document.querySelector('#result').textContent = ''
        return lab.draw()
      }, steps)
      console.log(name, a)
      assert.equal(a.backend.toLowerCase(), backend)
      assert.ok(a.calls <= 46 && a.triangles < 190000 && a.tiles <= 16)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      await page.screenshot({ path: 'local/p6/' + backend + '-' + name + '.jpg', quality: 92 })
    }
    const press = async (id) => page.locator('[data-id="' + id + '"]').tap()
    await shot('land')
    await press('fly')
    await press('scan')
    await shot('scan')
    await press('mine1')
    await press('dam')
    await shot('preview')
    await press('ok')
    await shot('works', 860)
    await press('fly')
    await shot('sun', 1600)
    await shot('dam', 1790)
    assert.ok(await page.evaluate(() => lab.g.wall?.h === 44 && lab.g.pool > 8 && lab.g.evac === 0))
    await page.evaluate(() => (document.querySelector('#hud').hidden = true))
    await shot('vista')
    await page.setViewportSize({ width: 393, height: 852 })
    await shot('ridgePhone')
    await page.setViewportSize({ width: 960, height: 540 })
    await page.evaluate(() => Object.assign(lab.g.p, { yaw: 0.411, pitch: 0.085, range: 9.4 }))
    await shot('comparison')
    await page.evaluate(() => Object.assign(lab.g.p, { yaw: 0.406, pitch: 0.166, range: 7.82 }))
    await page.evaluate(() => (document.querySelector('#hud').hidden = false))
    if (process.env.FAST) {
      await page.close()
      continue
    }
    await page.evaluate(() => {
      Object.assign(lab.g.p, { x: 83, z: -52, y: 6, yaw: 1.55, pitch: 0.085, angle: 1.55 })
    })
    await shot('street')
    await page.evaluate(() =>
      Object.assign(lab.g.p, { x: 90, z: -51, yaw: 0.32, angle: 0.32, pitch: 0.03, range: 5 }),
    )
    await shot('porch')
    await page.evaluate(() => {
      document.querySelector('#hud').hidden = true
      Object.assign(lab.g.p, { x: 90, z: -55, y: 6, yaw: 2.19, angle: 2.19, pitch: -0.17, range: 5 })
    })
    await shot('maple')
    await page.setViewportSize({ width: 393, height: 852 })
    await shot('maplePhone')
    await page.setViewportSize({ width: 960, height: 540 })
    await page.evaluate(() =>
      Object.assign(lab.g.p, { x: 56, z: -62, y: 6, yaw: 1.98, angle: 1.98, pitch: -0.072, range: 5 }),
    )
    await shot('arcade')
    await page.evaluate(() =>
      Object.assign(lab.g.p, {
        x: 159,
        z: -52,
        y: 20.96,
        yaw: -1.571,
        angle: -1.571,
        pitch: 0.302,
        range: 7.82,
      }),
    )
    await shot('east')
    // Freeze the same first flood and compare the three town centres,
    // the new facades and the raised shoreline without changing the save.
    const beforeTown = await page.evaluate(() => ({
      pilot: { ...lab.g.p },
      survey: { ...lab.g.d },
      drone: lab.g.drone,
    }))
    for (const [name, pose] of Object.entries({
      cloister: { x: 68, z: -53, y: 6, yaw: 1.37, angle: 1.37, pitch: -0.1, range: 5 },
      star: { x: -442, z: 347, y: 104, yaw: 0.195, angle: 0.195, pitch: -0.035, range: 5 },
      wharf: { x: 388, z: -485.8, y: 8.13, yaw: -1.31, angle: -1.31, pitch: 0.037, range: 6 },
      market: { x: 91, z: -55, y: 6, yaw: 2.33, angle: 2.33, pitch: -0.044, range: 5 },
      winter: { x: -477, z: 337, y: 102, yaw: 1.5, angle: 1.5, pitch: -0.11, range: 7 },
      square: { drone: true, x: 115, z: -52, yaw: -1.38, pitch: 0.67, range: 84 },
      tide: { drone: true, x: 364, z: -443, yaw: 0.396, pitch: 0.39, range: 108 },
      pass: { drone: true, x: -437, z: 337, yaw: 0.99, pitch: 0.55, range: 66 },
      peak: { drone: true, x: -461, z: 357, yaw: 0.12, pitch: 0.366, range: 46 },
      quay: { drone: true, x: 365, z: -463, yaw: 0.446, pitch: 0.236, range: 77 },
    })) {
      await page.evaluate(({ drone = false, ...pose }) => {
        lab.g.drone = drone
        Object.assign(drone ? lab.g.d : lab.g.p, pose)
      }, pose)
      await shot(name)
    }
    await page.evaluate(({ pilot, survey, drone }) => {
      Object.assign(lab.g.p, pilot)
      Object.assign(lab.g.d, survey)
      lab.g.drone = drone
    }, beforeTown)
    await page.evaluate(() => (document.querySelector('#hud').hidden = false))
    await page.evaluate(() =>
      Object.assign(lab.g.p, { x: 83, z: -52, y: 6, yaw: 1.55, angle: 1.55, pitch: 0.085, range: 7.82 }),
    )
    await press('fly')
    await shot('high')
    for (const [i, name] of ['cedar', 'crater', 'ice', 'isles'].entries()) {
      await page.evaluate((i) => lab.action('go' + (11 + i)), i)
      await shot(name)
    }
    await page.evaluate(() => lab.action('go0'))
    await shot('lake')
    await shot('after', 830)
    assert.equal(await page.evaluate(() => lab.g.report[0].evac), 0)
    await page.setViewportSize({ width: 393, height: 852 })
    await shot('phone')
    await page.evaluate(() => lab.action('fly'))
    await shot('streetPhone')
    await page.evaluate(() => {
      lab.action('restart')
      for (const id of ['fly', 'scan', 'mine0', 'cut', 'ok']) lab.action(id)
    })
    await shot('canal', 4250)
    assert.ok(await page.evaluate(() => lab.g.dig === 1 && lab.g.lake > 3 && lab.g.evac === 0))
    await page.evaluate(() => lab.action('go3'))
    await shot('town')
    await page.evaluate(() => lab.action('restart'))
    for (const id of ['fly', 'scan', 'mine0', 'farm']) await press(id)
    await shot('farm')
    await press('ok')
    await page.evaluate(() => lab.advance(900))
    assert.equal(await page.evaluate(() => lab.g.works[0]?.type), 'farm')
    // Play the same route as a new touch player. No direct teleport or
    // granting a core from the test harness.
    for (const [i, name] of ['pontoon', 'freight', 'rotor'].entries()) {
      await page.evaluate(() => lab.action('restart'))
      await page.locator('#more').tap()
      if (!i) await shot('map')
      await press('go' + (i + 3))
      if (!i) await shot('approach')
      await press('land')
      await page.evaluate(() => lab.advance(28))
      if (!i) await shot('arrival')
      await press('core' + i)
      await shot(name, i === 0 ? 1100 : 158)
      assert.equal(await page.evaluate(() => lab.g.relay.town), i)
      assert.equal(await page.locator('#dispatch button.hot').count(), 0)
    }
    // The same device viewed dry and at peak water. Use E for a
    // second path and keep the food report as an end-to-end assertion.
    await page.evaluate(() => {
      lab.action('restart')
      lab.action('go3')
    })
    await page.keyboard.press('e')
    await press('land')
    await page.evaluate(() => {
      lab.advance(28)
      for (const action of ['fly', 'scan', 'mine0', 'fly']) lab.action(action)
    })
    await shot('floodRaft', 4230)
    assert.ok(await page.evaluate(() => lab.g.level > 10 && lab.g.p.swim))
    await page.evaluate(() => lab.advance(840))
    assert.equal(await page.evaluate(() => lab.g.report[0].saved), 16)
    await shot('recover')
    if (backend === 'webgl2') {
      await page.goto('http://127.0.0.1/?backend=webgl2')
      for (const id of ['fly', 'scan', 'mine1', 'dam', 'ok']) await press(id)
      await page.reload()
      await page.locator('[data-id="pause"]').waitFor({ timeout: 20000 })
      assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('tiny.civil.6.0')).job.cost === 76))
    }
    await page.close()
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
