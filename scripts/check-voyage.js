import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'

const backend = process.env.ONLY || 'webgpu'
const html = readFileSync(process.env.EARLIER || 'Civilization.html')
const folder = 'local/p6/' + (process.env.OUT || 'voyage-' + backend)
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
  await page.waitForFunction(() => window.lab, undefined, { timeout: 20000 })
  const read = () => page.evaluate(() => lab.g)
  const act = (id) =>
    page
      .locator('[data-id="' + id + '"],button[id="' + id + '"]')
      .first()
      .tap({ timeout: 12000 })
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
  const snap = async (name) => {
    if (process.env.FIT) {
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
  const until = async (test) => {
    for (let i = 0; i < 50; i++) {
      const state = await read()
      if (test(state)) return
      if (state.voyage.end) throw Error('Unexpected result ' + state.voyage.end)
      await act('next')
    }
    throw Error('No decision point')
  }
  const yard = async (part) => {
    await act('yard')
    await snap(part ? 'fit' : 'cradle')
    await act('ship' + part)
    await until((g) => !g.job)
  }
  await snap('enter')
  await act('expedition')
  await snap('pad')
  await act('scan')
  await act('mine1')
  await snap('choose')
  await act('dam')
  await snap('dam')
  await act('ok')
  await until((g) => !g.job)
  await act('power')
  await snap('power')
  await act('testPower')
  await actStudy('case2')
  async function actStudy(id) {
    await page.locator('[data-study="' + id + '"]').tap()
  }
  await snap('danger')
  assert.match(await page.locator('#outcome').innerText(), /16 户/)
  await actStudy('program')
  await snap('trial')
  assert.equal((await read()).voyage.at, null)
  await actStudy('apply')
  assert.ok((await read()).voyage.at > (await read()).tick)
  await act('power')
  await act('unschedule')
  assert.equal((await read()).voyage.at, null)
  await act('power')
  await act('testPower')
  await actStudy('case1')
  await actStudy('apply')
  assert.equal((await read()).voyage.mode, 1)
  await yard(0)
  await yard(1)
  await snap('complete')
  await act('cargo')
  await act('farm')
  await snap('farm')
  await act('ok')
  await until((g) => g.wave === 3 && g.voyage.fuel === 100 && g.stores >= 44)
  await act('yard')
  await snap('ready')
  await act('testPower')
  await snap('risk')
  assert.match(await page.locator('#outcome').innerText(), /21 户/)
  await actStudy('case1')
  await snap('safe')
  assert.match(await page.locator('#outcome').innerText(), /0 户/)
  await actStudy('back')
  assert.equal((await read()).voyage.mode, 0)
  await act('ignite')
  await advance(43)
  await snap('lift')
  await advance(82)
  await snap('climb')
  await advance(130)
  await snap('orbit')
  assert.equal((await read()).voyage.end, 'orbit')
  await act('more')
  await act('ask3')
  await act('backTo3')
  await until((g) => g.voyage.fuel === 100 && g.stores >= 44)
  await act('yard')
  await act('testPower')
  await actStudy('case1')
  await actStudy('apply')
  await until((g) => g.level >= 5.3)
  await snap('flood')
  assert.equal(await page.locator('#tools [data-id=shield]').count(), 0)
  await until((g) => g.voyage.end === 'window')
  await snap('window')
  assert.equal((await read()).stores, 49)
  await act('ignite')
  await advance(240)
  await snap('perfect')
  await act('link')
  assert.equal((await read()).voyage.link, 2)
  await act('scan')
  await act('mine0')
  await act('close')
  await act('drop')
  await snap('drop')
  await act('drop2')
  assert.equal((await read()).stores, 40)
  await advance(38)
  await snap('resupply')
  await until((g) => g.voyage.end === 'miss')
  await snap('miss')
  await act('backTo2')
  assert.equal((await read()).wave, 2)
  assert.equal((await read()).clock, 0)
  await snap('replay')
  await act('more')
  await act('sandbox')
  assert.ok(!(await read()).voyage)
  await act('expedition')
  assert.equal((await read()).wave, 2)
  console.log('Flight, missed window, rewind and separate world verified')
  if (process.env.LIVE) {
    await page.setViewportSize({ width: 360, height: 640 })
    await page.goto('http://127.0.0.1/?backend=' + backend, { timeout: 65000 })
    const wait = (id) => page.waitForSelector('[data-id="' + id + '"]', { timeout: 60000 })
    const storage = (key) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
    const free = () => storage('tiny.civil.6.0')
    const slot = () => storage('tiny.civil.voyage.1.slot')
    const tap = async (...ids) => {
      for (const id of ids)
        await page
          .locator('[data-id="' + id + '"]:visible,button[id="' + id + '"]:visible')
          .first()
          .tap({ timeout: 65000 })
    }
    await wait('expedition')
    await tap('fly', 'scan', 'mine0', 'close', 'more', 'expedition')
    const prior = await free()
    assert.ok(prior.mine && !prior.voyage)
    await tap('scan', 'mine1', 'dam', 'ok', 'next')
    const saved = await slot()
    assert.equal(saved.book.length, 1)
    assert.equal(saved.current.works[0].type, 'dam')
    assert.notEqual(saved.current.mine.x, prior.mine.x)
    await page.reload({ timeout: 65000 })
    await wait('power')
    assert.equal(await page.locator('#hold').innerText(), '继续')
    await tap('power', 'route1')
    const reread = await slot()
    assert.equal(saved.current.tick, reread.current.tick)
    assert.equal(reread.current.voyage.mode, 1)
    await tap('more', 'ask1', 'backTo1')
    assert.equal((await slot()).current.clock, 0)
    await tap('more', 'sandbox')
    assert.deepEqual((await free()).mine, prior.mine)
    assert.deepEqual((await free()).log, prior.log)
    await page.reload({ timeout: 65000 })
    await wait('list')
    await tap('more', 'expedition')
    assert.equal((await slot()).current.clock, 0)
    assert.equal((await slot()).current.works.length, 0)
    console.log('Retail: both mine choices, pause, reload, rewind and both saves verified')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
