import { metropolis, capital, seconds } from './metro-route.js'
import { restore } from '../src/civil/sim.js'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'

const backend = process.env.ONLY || 'webgpu'
const html = readFileSync(process.env.EARLIER || 'Civilization.html')
const folder = 'local/p8/' + (process.env.OUT || 'metro-' + backend)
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
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, hasTouch: true })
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
  await page.waitForFunction(() => window.lab, undefined, { timeout: 55000 })
  const read = () => page.evaluate(() => lab.g)
  const act = (id) =>
    page
      .locator('[data-id="' + id + '"]:visible,button[id="' + id + '"]:visible')
      .first()
      .tap({ timeout: 35000 })
  const fit = async (tag) => {
    const bad = await page.evaluate(() => {
      const visible = (e) => e.offsetWidth && e.offsetHeight && !e.closest('[hidden]')
      const boxes = Array.from(document.querySelectorAll('button,#info,#stick,#tip,#result'))
        .filter(visible)
        .filter((e) => !e.closest('#menu') && document.querySelector('#menu').hidden)
      return boxes.flatMap((e) => {
        const a = e.getBoundingClientRect()
        const id = e.dataset.id || e.id
        const text = []
        if (
          a.left < -0.2 ||
          a.top < -0.2 ||
          a.bottom > innerHeight + 0.3 ||
          a.right > innerWidth + 0.3 ||
          e.scrollWidth > e.clientWidth + 2
        )
          text.push(id + ' clipped')
        if (e.tagName === 'BUTTON') {
          const hit = document.elementFromPoint(a.x + a.width * 0.5, a.y + a.height * 0.5)
          if (!e.contains(hit)) text.push(id + ' blocked by ' + hit?.outerHTML.slice(0, 50))
        }
        return text
      })
    })
    if (bad.length) console.log('layout', tag, bad)
    assert.deepEqual(bad, [], tag)
  }
  const snap = async (name, wide = false) => {
    if (process.env.FIT && !wide) {
      for (const [width, height] of [
        [320, 568],
        [360, 640],
        [640, 360],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height })
        await fit(name + '-' + width)
      }
      await page.setViewportSize({ width: 393, height: 852 })
    }
    await fit(name)
    if (process.env.TAKE && !process.env.TAKE.split(',').includes(name)) return
    const stats = await page.evaluate(() => lab.draw())
    assert.equal(stats.backend.toLowerCase(), backend)
    console.log(name, stats)
    assert.ok(stats.calls <= 46 && stats.triangles <= 190000 && stats.tiles <= 16)
    await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
  }
  const advance = async (n) => page.evaluate((n) => lab.advance(n), n)
  const until = async (ok) => {
    for (let i = 0; i < 70; i++) {
      if (ok(await read())) return
      await act('next')
    }
    throw Error('objective did not change')
  }
  const build = async (k, tag) => {
    const count = (await read()).city.nodes.length
    if (count) await act('catalog')
    if (k === 'home' && count === 1) await snap('palette')
    await act('build-' + k)
    if (tag) await snap(tag)
    if (tag === 'garden') {
      const before = await read()
      await act('trial')
      assert.match(await page.locator('#tip').innerText(), /安置.*→/)
      assert.deepEqual(await read(), before)
      await snap('trial')
    }
    for (let i = 0; i < 25; i++) {
      await act('construct')
      if ((await read()).city.nodes.length > count) return
    }
    throw Error(k + ' ' + (await page.locator('#tip').innerText()))
  }
  const learn = async (k, cost) => {
    await until((g) => g.city.science >= cost)
    await act('science')
    await act('tech-' + k)
    await act('learn')
    assert.ok((await read()).city.skills.includes(k))
  }
  const area = async (k, tag) => {
    const before = (await read()).city.nodes.length
    await act('catalog')
    await act('plans')
    if (tag) await snap('plans')
    await act('zone-' + k)
    if (tag) {
      const state = await read()
      await act('cyclePlot')
      await act('rotate')
      await snap(tag)
      for (let i = 1; i < 6; i++) await act('rotate')
      const after = await read()
      assert.deepEqual(after.city, state.city)
      assert.equal(after.tick, state.tick)
      assert.equal(after.stock, state.stock)
    }
    for (let i = 0; i < 35; i++) {
      await act('zoneBuild')
      const count = (await read()).city.nodes.length
      if (count !== before) {
        assert.equal(count, before + 7)
        console.log(k, count)
        return
      }
    }
    throw Error(await page.locator('#tip').innerText())
  }
  await act('rise')
  const owning = await read()
  await snap('launch')
  await act('rehearse')
  await snap('start')
  assert.equal((await read()).city.nodes.length, 240)
  await act('run-export')
  await act('depart')
  await snap('dispatch')
  await act('resolveDrill')
  assert.equal((await read()).report[0].moved, 130)
  await snap('before')
  await act('rehearse')
  await act('run-fortify')
  await act('shipmentTrial')
  await snap('alert')
  assert.equal((await read()).city.industry.train, '')
  await act('depart')
  await act('resolveDrill')
  assert.equal((await read()).report[0].moved, 30)
  await snap('after')
  await act('endDrill')
  assert.deepEqual(await read(), owning)
  console.log('Practice: export 130, fortify 30, original city restored')
  if (!process.env.LATE) {
    for (const k of ['hub', 'home', 'garden', 'sun', 'mill', 'lab']) await build(k)
    await act('waterworks')
    await act('dam')
    await act('size')
    await act('ok')
    assert.ok((await read()).job)
    await learn('high', 36)
    await build('mill')
    await learn('line', 30)
    await build('wind')
    await area('town')
    await area('park', 'blueprint')
    await area('coast')
    await learn('lift', 32)
    await act('industry')
    await snap('supply')
    await act('seek-logic')
    await snap('foundry')
    await act('close')
    await act('industry')
    await act('policy')
    await act('mode-1')
    await snap('policy')
    await act('change')
    assert.equal((await read()).city.industry.policy, 1)
    await build('arch')
    await until((g) => g.city.industry.cool === 0 && g.city.industry.steel >= 8 && g.city.industry.chip >= 2)
    await act('industry')
    await act('trains')
    await act('run-fortify')
    await snap('train')
    const beforeTrain = await read()
    await act('shipmentTrial')
    assert.match(await page.locator('#tip').innerText(), /本汛试算/)
    assert.deepEqual(await read(), beforeTrain)
    await snap('trial')
    await act('depart')
    assert.equal((await read()).city.industry.train, 'fortify')
    await act('industry')
    await act('policy')
    await act('mode-0')
    await act('change')
    await area('town')
    await build('levee')
    const projects = async () => {
      await act('industry')
      await act('projects')
    }
    await projects()
    await snap('projects')
    await act('build-breakwater')
    for (let i = 0; i < 20 && !(await read()).city.industry.plan; i++) await act('construct')
    assert.equal((await read()).city.industry.plan, 1)
    for (const [i, [steel, chip, kits]] of [
      [10, 2, 0],
      [18, 6, 4],
      [28, 10, 8],
    ].entries()) {
      await until((g) => {
        const f = g.city.industry
        return g.city.live >= [60, 88, 120][i] && f.steel >= steel && f.chip >= chip && f.kits >= kits
      })
      await projects()
      await snap('stage' + i)
      await act('fund')
      assert.ok((await read()).city.industry.building > 0)
      await until((g) => g.city.industry.tier > i)
    }
    await projects()
    await snap('landmark')
    await act('panorama')
    await snap('overview')
    console.log('finished', backend, (await read()).tick / 20)
    await act('close')
    await area('infill')
  }
  // Reuse saves reached by construction orders for long-run camera and
  // touch checks. Never grant missing inventory or bypass a settlement.
  const resume = async (g) => {
    const saved = restore(JSON.stringify(g))
    await page.evaluate((s) => {
      Object.assign(lab.g, s)
      lab.action('centre')
    }, saved)
    assert.equal((await read()).city.nodes.length, saved.city.nodes.length)
  }
  let atRisk
  const result = metropolis((state) => {
    if (!atRisk && state.city.nodes.length === 240) atRisk = structuredClone(state)
  })
  while (atRisk.wave < 7) seconds(atRisk)
  await resume(atRisk)
  await act('industry')
  await act('trains')
  await act('run-fortify')
  await act('shipmentTrial')
  await snap('forecast')
  assert.match(await page.locator('#tip').innerText(), /130→30/)
  await page.evaluate(() => lab.draw())
  assert.ok((await page.locator('#markers i.covered').count()) > 0)
  assert.ok((await page.locator('#markers i.exposed').count()) > 0)
  assert.deepEqual((await read()).city, atRisk.city)
  await act('industry')
  await act('close')
  assert.equal(result.city.industry.rank, 3)
  seconds(result, 100)
  await resume(result)
  await act('census')
  await snap('ledger')
  await act('panorama')
  await snap('city')
  await act('centre')
  await act('industry')
  await snap('supplies')
  await act('trains')
  await act('services')
  await snap('utility')
  await act('utility-grid')
  await snap('battery')
  await act('upgrade')
  assert.equal((await read()).city.nodes.find((n) => n.kind === 'depot').utility, 'grid')
  await act('station')
  await act('industry')
  await act('close')
  await act('census')
  await act('street')
  await advance(15)
  await snap('avenue')
  await act('centre')
  await page.setViewportSize({ width: 932, height: 430 })
  await page.evaluate(() => {
    Object.assign(lab.g.d, { range: 354, yaw: 0.82, pitch: 0.54 })
  })
  await snap('skyline', true)
  await page.setViewportSize({ width: 1360, height: 790 })
  await act('more')
  await act('view')
  await page.evaluate(() => Object.assign(lab.g.d, { range: 302, yaw: 0.4, pitch: 0.46 }))
  await snap('capital', true)
  await act('back')
  await page.setViewportSize({ width: 393, height: 852 })
  for (const id of [1, 2]) {
    await resume(capital(id))
    await act('industry')
    await act('projects')
    await snap(id === 1 ? 'canopy' : 'orbital')
    await act('close')
  }
  if (process.env.LIVE) {
    await page.evaluate((g) => {
      localStorage.setItem('tiny.civil.rise.1.0', JSON.stringify(g))
      localStorage.setItem('tiny.civil.rise.1.active', '0')
    }, result)
    await page.goto('http://127.0.0.1/?backend=' + backend, { timeout: 65000 })
    await act('industry')
    await act('trains')
    await act('services')
    await act('upgrade')
    await page.reload({ timeout: 65000 })
    await act('census')
    assert.match(await page.locator('#tip').innerText(), /户联网/)
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tiny.civil.rise.1.0')))
    assert.equal(saved.city.nodes.find((n) => n.kind === 'depot').utility, 'dyke')
    assert.equal(saved.city.nodes.length, 240)
    assert.equal(saved.city.industry.rank, 3)
    await act('close')
    await act('more')
    await act('rehearse')
    await act('run-fortify')
    await act('depart')
    await act('resolveDrill')
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('tiny.civil.rise.1.0'))), saved)
    await act('endDrill')
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('tiny.civil.rise.1.0'))), saved)
    console.log('Retail: 240 districts, upgraded station, rank, reload and exercise isolation verified')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
