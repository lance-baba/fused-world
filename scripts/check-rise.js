import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'

const backend = process.env.ONLY || 'webgpu'
const html = readFileSync(process.env.EARLIER || 'Civilization.html')
const folder = 'local/p7/' + (process.env.OUT || 'rise-' + backend)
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
  await snap('entry')
  await act('rise')
  await snap('world')
  await build('hub', 'base')
  await build('home', 'house')
  await build('garden', 'garden')
  await build('sun')
  await build('mill')
  await build('lab')
  await build('levee')
  await snap('outpost')
  await until((g) => g.city.science >= 36)
  await act('science')
  await act('tech-high')
  await snap('research')
  await act('learn')
  assert.equal((await read()).city.skills[0], 'high')
  await build('garden')
  await build('home')
  await build('wind')
  await until((g) => g.city.science >= 30)
  await act('science')
  await act('tech-line')
  await act('learn')
  await until((g) => g.city.live >= 36)
  await build('arch', 'blueprint')
  await act('waterworks')
  await act('model')
  await snap('prediction')
  await page.locator('[data-study=back]').tap()
  await act('close')
  await until((g) => g.wave >= 2)
  await snap('after')
  await until((g) => g.wave >= 3 && g.city.progress >= 120)
  await snap('city')
  await act('openGate')
  assert.ok((await read()).city.opened)
  await advance(88)
  await snap('gate')
  await advance(50)
  await snap('won')
  await act('close')
  await act('census')
  await act('street')
  await advance(36)
  await snap('street')
  await act('centre')
  await act('worlds')
  await snap('stars')
  await act('world-1')
  await act('inherit')
  await build('hub')
  assert.equal((await read()).city.skills[0], 'high')
  await snap('copper')
  const point = async (locate) => {
    const marks = await page.evaluate(() => {
      lab.draw()
      return lab.marks
    })
    const at = marks.find((m) => m.x > 24 && m.y > 160 && m.x < 365 && m.y < 617 && locate(m.n))
    assert.ok(at, 'visible plot')
    await page.touchscreen.tap(at.x, at.y)
    return at.n
  }
  await act('catalog')
  await act('build-home')
  const custom = await point((n) => n.q === 1 && n.r === 0)
  await act('construct')
  assert.equal((await read()).city.nodes[1].q, custom.q)
  await point((n) => n.kind === 'home')
  await snap('district')
  await act('toggle')
  assert.equal((await read()).city.nodes[1].on, false)
  await act('toggle')
  await act('trial')
  await snap('trialRaise')
  await act('raise')
  assert.ok((await read()).city.nodes[1].raised)
  await act('scrap')
  await act('cancelScrap')
  await act('scrap')
  await act('remove')
  assert.equal((await read()).city.nodes.length, 1)
  await act('waterworks')
  await act('dam')
  await snap('dam')
  await act('ok')
  await until((g) => g.wall)
  await act('more')
  await act('worlds')
  await act('world-2')
  await build('hub')
  await build('wind')
  await snap('frost')
  await act('more')
  await act('worlds')
  await act('world-0')
  assert.ok((await read()).city.opened)
  await act('more')
  await act('resetCity')
  await act('confirmResetCity')
  assert.ok((await read()).city.legacy.local)
  assert.equal((await read()).city.nodes.length, 0)
  await act('inherit')
  assert.equal((await read()).city.inherit, 'high')
  await act('more')
  await act('leaveCity')
  assert.ok(!(await read()).city)
  if (process.env.LIVE) {
    await page.setViewportSize({ width: 360, height: 640 })
    await page.goto('http://127.0.0.1/?backend=' + backend, { timeout: 65000 })
    const wait = (id) => page.waitForSelector('[data-id="' + id + '"]', { timeout: 60000 })
    const storage = (key) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
    const tap = async (...ids) => {
      for (const id of ids) await act(id)
    }
    await wait('rise')
    await tap('fly', 'scan', 'mine0', 'close', 'more', 'rise')
    const original = await storage('tiny.civil.6.0')
    assert.ok(original.mine && !original.city)
    await tap('world-2', 'build-hub', 'construct', 'catalog', 'build-wind', 'construct', 'hold')
    const slot = 'tiny.civil.rise.1.2',
      saved = await storage(slot)
    assert.equal(saved.city.nodes[1].kind, 'wind')
    await page.reload({ timeout: 65000 })
    await wait('catalog')
    assert.equal(await page.locator('#hold').innerText(), '继续')
    await tap('census', 'worlds', 'world-0', 'build-hub', 'construct', 'more', 'worlds', 'world-2')
    assert.deepEqual((await storage(slot)).city, saved.city)
    await tap('more', 'leaveCity')
    assert.equal(await storage('tiny.civil.rise.1.active'), null)
    assert.deepEqual((await storage('tiny.civil.6.0')).log, original.log)
    await tap('more', 'rise')
    assert.equal(await storage('tiny.civil.rise.1.active'), 2)
    console.log('Retail: free valley and two independent cities, reload and resume verified')
  }
  assert.deepEqual(errors, [])
  console.log('touch, growth, research, defense, star gate, inheritance and return verified')
} finally {
  await browser.close()
}
