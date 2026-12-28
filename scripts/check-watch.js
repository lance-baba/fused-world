import { colony, restore } from '../src/civil/sim.js'
import { execute } from '../scripts/metro-route.js'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'

const backend = process.env.ONLY || 'webgpu'
const html = readFileSync(process.env.EARLIER || 'Civilization.html')
const folder = 'local/p82/' + (process.env.OUT || 'watch-' + backend)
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
      const boxes = Array.from(document.querySelectorAll('button,#watch input,#info,#stick,#tip,#result'))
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
  const city = execute(colony(0), 'hub garden home wind mill lab 40')
  const install = async (g) =>
    page.evaluate(
      (s) => {
        Object.assign(lab.g, s)
        lab.action('centre')
      },
      restore(JSON.stringify(g)),
    )
  const paint = async () => {
    const stats = await page.evaluate(() => lab.draw())
    assert.equal(stats.backend.toLowerCase(), backend)
    assert.ok(stats.calls <= 46 && stats.triangles <= 190000 && stats.tiles <= 16, JSON.stringify(stats))
    return stats
  }
  const totals = () => page.locator('#watch .totals').innerText()
  const seek = async (key) => {
    await page.locator('#watch input').press(key)
    await paint()
  }
  await act('rise')
  await act('rehearse')
  await snap('drill')
  await act('watch')
  await paint()
  await snap('crest')
  await act('patrol-levee')
  assert.match(await page.locator('#watch .decision').innerText(), /已满/)
  assert.ok(await page.locator('[data-id="patrol-confirm"]').isDisabled())
  await act('patrol-raise')
  assert.match(await totals(), /130 → 124/)
  await act('patrol-all')
  await paint()
  await snap('full')
  await act('patrol-confirm')
  await act('resolveDrill')
  assert.equal((await read()).report[0].moved, 124)
  await act('endDrill')
  await act('build-hub')
  await act('construct')
  await act('catalog')
  await act('build-garden')
  await act('trial')
  await paint()
  assert.ok(await page.locator('#markers .exposed').count())
  await snap('choice')
  await act('construct')
  await install(city)
  const before = await read()
  await act('more')
  await act('guide')
  await act('lesson-auto')
  assert.match(await page.locator('[data-id="lesson-auto"]').innerText(), /已关闭/)
  await act('lesson-auto')
  assert.match(await page.locator('[data-id="lesson-auto"]').innerText(), /已开启/)
  await act('lesson-watch')
  await snap('lesson')
  await act('watch')
  await paint()
  assert.match(await totals(), /3 区/)
  assert.match(await totals(), /10 户/)
  await snap('before')
  await act('patrol-play')
  const playback = page.locator('#watch input')
  const begin = Number(await playback.inputValue())
  await advance(18)
  assert.ok(Number(await playback.inputValue()) > begin)
  await act('patrol-play')
  const stopped = await playback.inputValue()
  await advance(18)
  assert.equal(await playback.inputValue(), stopped)
  await act('patrol-play')
  await advance(360)
  assert.equal(await playback.inputValue(), await playback.getAttribute('max'))
  assert.equal(await page.locator('[data-id="patrol-play"]').getAttribute('aria-pressed'), 'false')
  assert.deepEqual(await read(), before)
  await seek('Home')
  assert.match(await page.locator('#watch output').innerText(), /当前/)
  await snap('start')
  await seek('End')
  assert.match(await page.locator('#watch output').innerText(), /退水/)
  await act('patrol-peak')
  await act('patrol-raise')
  await paint()
  await snap('high')
  assert.match(await totals(), /3 → 2/)
  await act('patrol-levee')
  await paint()
  await snap('wall')
  assert.match(await totals(), /3 → 1/)
  assert.equal(await page.locator('#watch .targets .saved').count(), 2)
  await act('patrol-move')
  await paint()
  await snap('alternate')
  await act('patrol-base')
  assert.ok(await page.locator('[data-id="patrol-confirm"]').isDisabled())
  await act('patrol-all')
  await paint()
  const tap = page.locator('#watch .targets .flood:not(.focusPin) i').first()
  const box = await tap.boundingBox()
  await page.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height * 0.5)
  await paint()
  assert.doesNotMatch(await page.locator('#watch .focus').innerText(), /云庭/)
  await act('patrol-next')
  await advance(160)
  await page.keyboard.press('Escape')
  assert.deepEqual(await read(), before)
  await snap('after')
  await act('watch')
  await act('patrol-levee')
  await act('patrol-confirm')
  const built = await read()
  assert.equal(built.tick, before.tick)
  assert.equal(built.log.length, before.log.length + 1)
  assert.equal(built.stock, before.stock - 26)
  assert.equal(built.city.nodes.at(-1).kind, 'levee')
  assert.equal(built.d.framed.x, built.city.nodes.at(-1).x)
  assert.equal(built.d.framed.z, built.city.nodes.at(-1).z)
  await snap('built')
  await act('watch')
  await act('patrol-back')
  assert.deepEqual(await read(), built)
  await advance(3100)
  const result = (await read()).report[0]
  assert.equal(result.moved, 0)
  assert.equal(result.off, 1)
  if (process.env.LIVE) {
    // Repeat without the inspection harness. Use storage exactly like
    // a returning player. No simulation, input or animation hooks here.
    const slot = 'tiny.civil.rise.1.0'
    const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), slot)
    await page.evaluate(
      ([k, s]) => {
        localStorage.setItem(k, JSON.stringify(s))
        localStorage.setItem('tiny.civil.rise.1.active', '0')
      },
      [slot, before],
    )
    await page.goto('http://127.0.0.1/?backend=' + backend, { timeout: 65000 })
    await page.locator('[data-id="watch"]').waitFor({ timeout: 65000 })
    await act('watch')
    await page.locator('.targets .focusPin').first().waitFor()
    await act('patrol-play')
    await page.waitForFunction(() => document.querySelector('#watch input').valueAsNumber > 66)
    await act('patrol-play')
    await act('patrol-raise')
    await page.setViewportSize({ width: 640, height: 360 })
    await page.waitForFunction(
      () => document.querySelector('#watch .focusPin')?.getBoundingClientRect().x < 333,
    )
    await fit('running-wide')
    await page.screenshot({ path: folder + '/landscape.jpg', quality: 94 })
    await act('patrol-back')
    const cancel = await stored()
    assert.deepEqual(cancel, before)
    await act('watch')
    await act('patrol-levee')
    await act('patrol-confirm')
    const applied = await stored()
    assert.equal(applied.city.nodes.length, before.city.nodes.length + 1)
    assert.equal(applied.city.nodes.at(-1).kind, 'levee')
    assert.equal(applied.tick, before.tick)
    assert.equal(applied.stock, before.stock - 26)
    await page.reload({ timeout: 65000 })
    await page.locator('[data-id="watch"]').waitFor({ timeout: 65000 })
    await act('watch')
    assert.match(await totals(), /1 区/)
    assert.match(await totals(), /0 户/)
    await act('patrol-back')
    assert.deepEqual(await stored(), applied)
    console.log('Retail playback, rotation, cancel, single payment and reload passed')
  }
  assert.deepEqual(errors, [])
  console.log('Passed', backend, '240 blocks | seek | compare | relocate | tap | cancel | commit | flood')
} finally {
  await browser.close()
}
