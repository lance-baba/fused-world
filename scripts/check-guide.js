import { create } from '../src/civil/sim.js'
import { floor } from '../src/civil/pilot.js'
import { river } from '../src/civil/land.js'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'

const backend = process.env.ONLY || 'webgpu'
const html = readFileSync(process.env.EARLIER || 'Civilization.html')
const folder = 'local/p9/' + (process.env.OUT || 'guide-' + backend)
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
  const label = async (re) => assert.match(await page.locator('#coach').innerText(), re)
  const lesson = async (id) => {
    const g = await read()
    await act('more')
    await act('guide')
    await act('lesson-' + id)
    assert.deepEqual(await read(), g)
  }
  const drive = async (key, ticks) => {
    await page.keyboard.down(key)
    await advance(ticks)
    await page.keyboard.up(key)
  }
  // Fixture positioning only. Draw once to stage actual tree bins for each walk.
  const place = async (x, z, yaw = 0, range = 7.82, pitch = 0.166) => {
    const y = floor(create(), x, z)
    await page.evaluate(
      (o) => {
        Object.assign(lab.g.p, o, {
          angle: o.yaw,
          vx: 0,
          vy: 0,
          vz: 0,
          swim: false,
          grounded: true,
          climb: 0,
          immersion: 0,
        })
        lab.draw()
      },
      { x, y, z, yaw, range, pitch },
    )
  }
  await label(/摇杆/)
  await snap('arrival')
  const pad = await page.locator('#stick').boundingBox()
  await page.mouse.move(pad.x + pad.width * 0.5, pad.y + pad.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(pad.x + pad.width * 0.95, pad.y + pad.height * 0.5)
  await advance(9)
  await page.mouse.up()
  assert.ok((await read()).p.step > 2)
  await label(/无人机/)
  await act('lesson-dismiss')
  assert.ok(await page.locator('#coach').isHidden())
  await act('more')
  await act('guide')
  await snap('manual')
  await act('lesson-camera')
  await page.mouse.move(103, 350)
  await page.mouse.down()
  await page.mouse.move(198, 355)
  await page.mouse.up()
  await advance(1)
  await label(/滚轮/)
  const old = (await read()).p.range
  await page.mouse.wheel(0, 200)
  await page.waitForFunction((r) => lab.g.p.range > r, old)
  await advance(1)
  await label(/调整好/)
  await lesson('motion')
  await place(-66, -120)
  await act('jump')
  await advance(3)
  assert.ok((await read()).p.vy > 0)
  await label(/喷射/)
  const jet = await page.locator('[data-id=jet]').boundingBox()
  await page.mouse.move(jet.x + 10, jet.y + 10)
  await page.mouse.down()
  await advance(10)
  await page.mouse.up()
  assert.ok((await read()).boost < 100)
  await label(/落地/)
  await advance(60)
  await label(/着陆成功/)
  await lesson('swim')
  await place(river(0) + 14, 0, Math.PI / 2, 5)
  await drive('w', 16)
  assert.ok((await read()).p.swim)
  await snap('swim')
  await drive('w', 80)
  assert.ok((await read()).p.grounded)
  await label(/上岸了/)
  await lesson('climb')
  await place(384, -180, 0, 5)
  await drive('w', 18)
  assert.ok((await read()).p.climb > 0.45)
  await snap('climb')
  await label(/爬上来/)
  const tx = -56.323307543992996,
    tz = -166.83956336975098
  await place(tx, tz + 3, Math.PI)
  await drive('w', 22)
  assert.ok((await read()).p.z > tz + 0.31)
  // Put the same trunk directly on the line from shoulder camera to face.
  const skew = (0.255 * 393) / 852
  await place(tx - 3 * skew, tz + 3, 0, 6, 0.03)
  await snap('forest')
  await page.evaluate(() => {
    lab.g.p.yaw += 0.93
  })
  await snap('clear')
  await lesson('start')
  await act('fly')
  await label(/扫描/)
  await act('scan')
  await label(/东西|西矿/)
  await act('mine1')
  await label(/水坝/)
  await act('dam')
  await label(/开工/)
  await act('ok')
  assert.equal((await read()).job.type, 'dam')
  await advance(2000)
  assert.ok((await read()).wall)
  await label(/水工已完成/)
  await lesson('towns')
  await act('more')
  await act('go3')
  await act('core0')
  assert.ok((await read()).relay)
  await label(/已启动/)
  await act('more')
  await act('expedition')
  assert.ok((await read()).voyage)
  await lesson('yard')
  await label(/扫描/)
  await act('scan')
  await act('mine0')
  await label(/船坞/)
  await act('yard')
  await label(/修船体/)
  await act('close')
  await act('more')
  await act('rise')
  await label(/主控塔/)
  await act('build-hub')
  await label(/点地面/)
  await act('construct')
  await label(/穹田/)
  await lesson('zones')
  await label(/5 区/)
  for (const kind of ['garden', 'home', 'wind', 'mill']) {
    await act('catalog')
    await act('build-' + kind)
    const count = (await read()).city.nodes.length
    for (let i = 0; i < 20 && (await read()).city.nodes.length === count; i++) await act('construct')
    assert.equal((await read()).city.nodes.length, count + 1)
  }
  await act('catalog')
  await act('plans')
  await label(/试摆/)
  await act('zone-town')
  await snap('pattern')
  for (let i = 0; i < 30 && (await read()).city.nodes.length === 5; i++) await act('zoneBuild')
  assert.equal((await read()).city.nodes.length, 12)
  await label(/新区落成/)
  await act('more')
  await act('rehearse')
  await label(/试算/)
  await act('shipmentTrial')
  await label(/确认发车/)
  await act('depart')
  await act('resolveDrill')
  await label(/退水了/)
  await act('endDrill')
  for (const [name, n, ok] of [
    ['swim', 310, /上岸了/],
    ['climb', 18, /爬上来/],
    ['motion', 1, /跳跃/],
  ]) {
    const saved = await read()
    await act('more')
    await act('guide')
    await act('try-' + name)
    await fit(name + '-practice')
    assert.ok(!(await read()).city)
    await drive('w', n)
    await label(ok)
    await act('more')
    assert.deepEqual(await read(), saved)
  }
  assert.deepEqual(errors, [])
  console.log('Passed: guidance, controls, terrain, real trunk, works, relay, voyage, zoning and drill')
} finally {
  await browser.close()
}
