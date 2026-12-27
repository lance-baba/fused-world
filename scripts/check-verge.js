// Load public input recordings through the file picker, then interact in
// the actual game. No time warp, inventory injection or renderer overrides.
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { surgeRun } from './second-flood.js'
import { valeRun } from './first-vale.js'
import { tideRun } from './first-tide.js'
import { trip } from './first-night.js'
import { Journey } from '../src/landing/journey.js'
import { moveRun } from './first-homes.js'
import { windRun } from './first-wind.js'
import { ironRun } from './first-iron.js'
import { gridRun } from './first-grid.js'
const haven = process.argv.includes('--haven')
const launch = process.argv.includes('--launch'),
  ark = launch || process.argv.includes('--ark')
const sample = process.argv.includes('--sampler')
const grid = sample || process.argv.includes('--grid')
const iron = process.argv.includes('--iron')
const wind = process.argv.includes('--wind')
const homes = process.argv.includes('--homes')
const surge = process.argv.includes('--surge')
const extended = process.argv.includes('--survivor')
const vale = process.argv.includes('--vale')
const tide = process.argv.includes('--tide')
const dir = haven
  ? 'local/p489/live'
  : ark
    ? 'local/p48/live'
    : grid
      ? 'local/p475/live'
      : iron
        ? 'local/p471/live'
        : wind
          ? 'local/p47/live'
          : homes
            ? 'local/p461/live'
            : surge
              ? 'local/p46/live'
              : vale
                ? 'local/p45/live'
                : tide
                  ? 'local/p44/live'
                  : extended
                    ? 'local/p433/real'
                    : 'local/p43'
mkdirSync(dir, { recursive: true })
const html = readFileSync(
  haven
    ? 'examples/p489/Harbor.html'
    : launch
      ? 'examples/p48/Launch.html'
      : sample
        ? 'examples/p475/Watch.html'
        : 'LastLand.html',
)
const { maxTriangles, maxCalls } = JSON.parse(readFileSync('plan.json')).opening
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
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
  for (const [backend, route, seed = 42] of [
    ['webgpu', 'camp'],
    ['webgl2', 'pod'],
    ...(extended ? [['webgl2', 'camp', 1]] : []),
  ]) {
    const phone = route === 'camp'
    if (ark && phone && process.argv.includes('--landscape')) continue
    const label = seed === 42 ? route : 'rain-' + route
    const page = await browser.newPage({
      hasTouch: true,
      viewport: phone ? { width: 393, height: 852 } : { width: 852, height: 393 },
    })
    if (ark) page.setDefaultTimeout(180000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.route('**/*', (r) => r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }))
    const goto = () => page.goto('http://127.0.0.1/?inspect&backend=' + backend + '&seed=' + seed)
    const wait = (expr) => page.waitForFunction(expr, null, { timeout: ark || haven ? 360000 : 75000 })
    await goto()
    await wait('window.land?.metrics.calls')
    assert.equal((await page.evaluate(() => land.metrics.backend)).toLowerCase(), backend)
    if (haven) {
      page.setDefaultTimeout(180000)
      const menu = page.locator('#chapters')
      assert.equal(await menu.locator('option').count(), 12)
      if (process.argv.includes('--sea')) {
        await menu.selectOption({ index: phone ? 0 : 1 })
        await page.locator('#drop').tap()
        await wait('window.trail?.night?.sea&&trail.metrics.calls')
        const btn = page.locator(phone ? '#extra' : '#build')
        assert.match(await btn.textContent(), phone ? /鲸脊埠/ : /回家/)
        await page.screenshot({ path: dir + '/sea-' + backend + '.png' })
        await btn.tap()
        await wait('window.trail?.night?.sea?.passage?.age>32')
        assert.equal(await page.evaluate(() => trail.night.sea.passage.dest), phone ? 1 : 0)
        assert.deepEqual(errors, [])
        console.log(backend, 'ray departure', phone ? 'outbound' : 'homebound', 'OK')
        await page.close()
        continue
      }
      await menu.selectOption({ index: phone ? 9 : 10 })
      await page.locator('#drop').tap()
      await wait('window.trail?.night?.haven&&trail.metrics.calls')
      const special = page.locator('#extra')
      assert.match(await special.textContent(), phone ? /先造铁轮/ : /摇柄排水/)
      await page.screenshot({ path: dir + '/' + backend + '.png' })
      await special.tap()
      const check = phone ? 'window.trail?.night?.haven?.rush' : 'window.trail?.night?.launch?.moor?.pumps'
      await wait(check)
      await page.locator('#pauseTrail').tap()
      await wait('document.getElementById("savedState").textContent.includes("保存在本机")')
      const data = await page.evaluate(() => {
        if (
          ['tiny.trail.v1.42', 'tiny.sample.p48.42', 'tiny.sample.p475.42'].some((k) =>
            localStorage.getItem(k),
          )
        )
          throw Error('wrong slot')
        return JSON.parse(localStorage.getItem('tiny.sample.p489.42'))
      })
      const ref = trip(42, true)
      assert.equal(data.version, 'haven-1')
      const s = Journey.read(data, ref.site, ref.map, 42).p.night
      assert(phone ? s.haven.rush : s.launch.moor.pumps)
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      await page.reload()
      await page.locator('#continue').tap()
      await wait(check)
      if (phone) {
        await page.locator('#pauseTrail').tap()
        await page.locator('#mapExit').tap()
        await page.locator('#trailFile').setInputFiles('examples/p489/crew.json')
        await wait("!document.getElementById('homeward').hidden")
        assert.equal(await page.locator('#fork option').count(), 6)
        await page.screenshot({ path: dir + '/ending.png' })
        await page.locator('#fork').selectOption({ index: 2 })
        await page.locator('#again').tap()
        await wait('window.trail?.night?.smith?.hot&&!trail.night.launch')
        await page.locator('#pauseTrail').tap()
        await page.locator('#mapExit').tap()
        await page.locator('#restoreTrail').tap()
        await wait("trail.night?.launch?.result?.kind==='seed'&&!document.getElementById('homeward').hidden")
        console.log('crew manifest, return to forge, restore original ending OK')
      }
      assert.deepEqual(errors, [])
      console.log(
        backend,
        phone ? 'forge' : 'pump',
        'tap, isolated save, replay, reload OK',
        m.triangles,
        m.calls,
      )
      await page.close()
      continue
    }
    if (ark) {
      const key = launch ? (phone ? 'fast' : 'surge') : phone ? 'lost' : 'ready'
      if (launch) {
        const menu = page.locator('#chapters')
        assert.equal(await menu.locator('option').count(), 8)
        await page.evaluate(() => {
          for (const k of ['tiny.trail.v1.42', 'tiny.sample.p475.42']) localStorage.setItem(k, 'existing')
        })
        await menu.selectOption({ index: phone ? 7 : 6 })
        await page.screenshot({ path: dir + '/intro-' + route + '.png' })
        await page.locator('#drop').tap()
      } else {
        await page.locator('#trailFile').setInputFiles('examples/p48/' + key + '.json')
      }
      await wait('window.trail?.night?.launch&&trail.metrics.calls')
      const use = page.locator('#use'),
        alt = page.locator('#build')
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      if (phone) {
        if (launch) {
          assert.match(await use.textContent(), /点火升空/)
          await page.screenshot({ path: dir + '/phone.png' })
          await use.tap()
          await wait("trail.night.launch.result?.kind==='seed'")
        }
        await wait("!document.getElementById('homeward').hidden")
        assert.match(await page.locator('#lastTitle').textContent(), launch ? /把春天带走/ : /潮水越过山顶/)
        assert(await page.locator('#pad').isHidden())
        await page.screenshot({ path: dir + '/' + key + '-end.png' })
        await page.locator('#again').tap()
        await wait('trail.night.launch.hull&&!trail.night.launch.people')
        assert.match(await use.textContent(), /启动撤离/)
        await page.screenshot({ path: dir + '/retry-' + key + '.png' })
        if (!launch) {
          await use.tap()
          await wait('trail.night.launch.active&&!trail.night.launch.extreme')
        }
      } else {
        assert.match(await alt.textContent(), launch ? /展开双舱/ : /迎战急潮/)
        await page.screenshot({ path: dir + '/' + key + '-before.png' })
        await alt.tap()
        await wait(
          launch ? 'trail.night.launch.expanded' : 'trail.night.launch.active&&trail.night.launch.extreme',
        )
      }
      await page.locator('#pauseTrail').tap()
      assert.match(await page.locator('#memo').textContent(), /舷梯|云隙/)
      const data = await page.evaluate((launch) => {
        if (launch)
          for (const k of ['tiny.trail.v1.42', 'tiny.sample.p475.42'])
            if (localStorage.getItem(k) !== 'existing') throw Error('wrong slot')
        return JSON.parse(localStorage.getItem(launch ? 'tiny.sample.p48.42' : 'tiny.trail.v1.42'))
      }, launch)
      const ref = trip(42, true)
      const a = Journey.read(data, ref.site, ref.map, 42).p.night.launch
      assert(a.hull && !a.result)
      assert.equal(a.active, !(launch && phone))
      assert.equal(a.expanded, launch && !phone)
      await page.reload()
      await page.locator('#continue').tap()
      await wait('window.trail?.night?.launch?.hull&&!trail.night.launch.result')
      assert.equal(await page.evaluate(() => trail.night.launch.active), a.active)
      assert.deepEqual(errors, [])
      console.log(backend, key, 'touch, re-import, pause and resume OK', m.triangles, m.calls)
      await page.close()
      continue
    }
    if (sample) {
      const menu = page.locator('#chapters')
      assert.equal(await menu.locator('option').count(), 8)
      await page.evaluate(() => localStorage.setItem('tiny.trail.v1.42', 'existing'))
      if (!phone) await menu.selectOption({ label: '第二晚 · 请织娘守镜' })
      await page.screenshot({ path: dir + '/chapters-' + route + '.png' })
      await page.locator('#drop').tap()
      await wait('window.trail?.night?.grid && trail.metrics.calls')
      const use = page.locator('#use')
      assert.match(await use.textContent(), phone ? /点灯守夜/ : /请织娘守镜/)
      await use.tap()
      await wait(phone ? 'trail.night.grid.run' : 'trail.night.grid.parcel>0')
      await page.locator('#pauseTrail').tap()
      const data = await page.evaluate(() => {
        if (localStorage.getItem('tiny.trail.v1.42') !== 'existing') throw Error('wrong save slot')
        return JSON.parse(localStorage.getItem('tiny.sample.p475.42'))
      })
      const ref = trip(42, true),
        q = Journey.read(data, ref.site, ref.map, ref.seed).p.night.grid
      assert(phone ? q.run : q.parcel > 0)
      assert.deepEqual(errors, [])
      console.log(backend, 'chapter selected, action performed, independent slot verified', data.end)
      await page.close()
      continue
    }
    if (grid) {
      const key = phone ? 'switch' : 'watch',
        data = gridRun(key).export()
      await page.locator('#trailFile').setInputFiles({
        name: key + '.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
      await wait('window.trail?.tick>' + (data.end + 46))
      const use = page.locator('#use'),
        alt = page.locator('#build')
      assert.match(await use.textContent(), phone ? /接通山脊/ : /点灯守夜/)
      if (!phone) {
        assert.match(await alt.textContent(), /保引航灯/)
        await alt.tap()
        await wait('trail.night.grid.mode===1')
      }
      await use.tap()
      const state = phone ? 'trail.night.grid.lit' : 'trail.night.grid.run&&trail.night.grid.mode===1'
      await wait(state)
      assert.match(await use.textContent(), phone ? /架起测风塔/ : /手摇发电/)
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      await page.screenshot({ path: dir + '/' + key + '.png' })
      await page.locator('#pauseTrail').tap()
      assert.match(await page.locator('#memo').textContent(), /风舟|引航/)
      const tick = await page.evaluate(() => trail.tick)
      await page.waitForTimeout(350)
      assert.equal(await page.evaluate(() => trail.tick), tick)
      await page.reload()
      await page.locator('#continue').tap()
      await wait('window.trail?.night?.grid&&' + state)
      assert.deepEqual(errors, [])
      console.log(backend, key, 'touch, pause, autosave and resume OK', m.triangles, m.calls)
      await page.close()
      continue
    }
    if (iron) {
      const key = phone ? 'vein' : 'choice'
      const data = ironRun(key).export()
      await page.locator('#trailFile').setInputFiles({
        name: key + '.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
      await wait('window.trail?.tick>' + (data.end + 46))
      const use = page.locator('#use'),
        alt = page.locator('#build')
      assert.match(await use.textContent(), phone ? /敲开锈壳/ : /锻打铁镐/)
      if (!phone) assert.match(await alt.textContent(), /重锻斧刃/)
      await page.screenshot({ path: dir + '/' + key + '.png' })
      if (phone) await use.tap()
      else await alt.tap()
      const state = phone ? 'Object.keys(trail.night.smith.seen).length===1' : 'trail.night.smith.edge'
      await wait(state)
      if (phone) {
        assert.match(await use.textContent(), /敲下浮矿/)
        await use.tap()
        await wait('trail.night.smith.ore===1')
      }
      assert.equal(await page.locator('dialog[open]').count(), 0)
      const saved = await page.evaluate(() => trail.export())
      const ref = trip(seed, true)
      const s = Journey.read(saved, ref.site, ref.map, seed).p.night
      assert(!s.smith.pick && (phone ? s.smith.ore === 1 : s.smith.edge && !s.smith.hot))
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      await page.reload()
      await page.locator('#continue').tap()
      await wait('window.trail?.night?.smith && ' + state)
      assert.equal(await page.evaluate(() => trail.night.smith.ore), s.smith.ore)
      await page.locator('#pauseTrail').tap()
      assert.match(await page.locator('#memo').textContent(), /铁矿/)
      const tick = await page.evaluate(() => trail.tick)
      await page.waitForTimeout(300)
      assert.equal(await page.evaluate(() => trail.tick), tick)
      assert.deepEqual(errors, [])
      console.log(backend, key, 'touch, save, resume, pause OK', m.triangles, m.calls)
      await page.close()
      continue
    }
    if (wind) {
      const key = phone ? 'install' : 'grind'
      const data = windRun(key).export()
      await page.locator('#trailFile').setInputFiles({
        name: key + '.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
      await wait('window.trail?.tick>' + (data.end + 36))
      const use = page.locator('#use'),
        build = page.locator('#build')
      assert.match(await use.textContent(), phone ? /架起风帆井/ : /送麦入碾/)
      await page.screenshot({ path: dir + '/' + key + '.png' })
      if (phone) await use.tap()
      else await page.keyboard.press('e')
      await wait(phone ? 'trail.night.wind.rotor' : 'trail.night.wind.grinding>0')
      assert.equal(await page.locator('dialog[open]').count(), 0)
      assert.match(await build.textContent(), /收帆/)
      if (phone) await build.tap()
      else await page.keyboard.press('b')
      await wait('trail.night.wind.folded')
      const saved = await page.evaluate(() => trail.export())
      const reference = trip(seed, true)
      const s = Journey.read(saved, reference.site, reference.map, seed).p.night
      assert(s.wind.rotor && s.wind.folded && !s.vale.load)
      if (!phone) assert(s.wind.grinding > 0)
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      await page.reload()
      await page.locator('#continue').tap()
      await wait('window.trail?.night?.wind?.folded')
      assert.equal(await page.evaluate(() => trail.night.wind.grinding), s.wind.grinding)
      assert.match(await build.textContent(), /迎风展帆/)
      if (phone) await build.tap()
      else await page.keyboard.press('b')
      await wait('!trail.night.wind.folded')
      await page.locator('#pauseTrail').tap()
      assert.match(await page.locator('#memo').textContent(), /井存两份水/)
      const tick = await page.evaluate(() => trail.tick)
      await page.waitForTimeout(300)
      assert.equal(await page.evaluate(() => trail.tick), tick)
      assert.deepEqual(errors, [])
      console.log(backend, key, 'use, furl, save, resume, pause OK', m.triangles, m.calls)
      await page.close()
      continue
    }
    if (surge || homes) {
      const key = homes ? (phone ? 'pack' : 'cloth') : phone ? 'timber' : 'rope'
      const take = (homes ? moveRun(key) : surgeRun(key)).export()
      await page.locator('#trailFile').setInputFiles({
        name: key + '.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(take)),
      })
      await wait('window.trail?.tick>' + (take.end + 36))
      const button = page.locator(!homes && phone ? '#build' : '#use')
      assert(await button.isVisible())
      assert.match(
        await button.textContent(),
        homes ? (phone ? /木匠的工具/ : /织布坊/) : phone ? /垫高粮仓.*木 2/ : /解缆救人/,
      )
      await page.screenshot({ path: dir + '/' + key + '.png' })
      if (phone) await button.tap()
      else await page.keyboard.press('e')
      const result = homes
        ? phone
          ? 'trail.night.district.homes[0].helped'
          : 'trail.night.district.finished'
        : phone
          ? 'trail.night.storm.tier===1'
          : 'trail.night.storm.rescued'
      await wait(result)
      const data = await page.evaluate(() => trail.export())
      const g = trip(seed, true)
      const saved = Journey.read(data, g.site, g.map, g.seed).p.night
      assert(
        homes
          ? phone
            ? saved.district.homes[0].helped
            : saved.district.finished && saved.district.sling
          : phone
            ? saved.storm.tier === 1 && saved.wood === 5
            : saved.storm.rescued && saved.storm.signal,
      )
      assert.equal(await page.locator('dialog[open]').count(), 0)
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      await page.reload()
      await page.locator('#continue').tap()
      await wait('window.trail?.night?.storm && ' + result)
      await page.locator('#pauseTrail').tap()
      assert.match(
        await page.locator('#memo').textContent(),
        homes ? /织娘/ : phone ? /仓底高 1.6/ : /采花人/,
      )
      const tick = await page.evaluate(() => trail.tick)
      await page.waitForTimeout(300)
      assert.equal(await page.evaluate(() => trail.tick), tick)
      assert.deepEqual(errors, [])
      console.log(backend, key, 'actions, replay, autosave, pause OK', m.triangles, m.calls)
      await page.close()
      continue
    }
    if (vale) {
      const key = phone ? 'survey' : 'soil'
      const take = valeRun(key).export()
      await page.locator('#trailFile').setInputFiles({
        name: key + '.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(take)),
      })
      await wait('window.trail?.tick>' + (take.end + 36))
      const choose = page.locator('#choose'),
        build = page.locator('#build'),
        use = page.locator('#use')
      await choose.tap()
      await wait("document.querySelector('#cue').textContent.includes('林场')")
      if (phone) await build.tap()
      else await page.keyboard.press('b')
      await wait('trail.night.vale.plan')
      await page.waitForFunction(() => document.querySelector('#use').hidden === false)
      assert.match(await use.textContent(), phone ? /立起粮仓.*木料/ : /开田铺路.*金穗/)
      await page.screenshot({ path: dir + '/' + key + '.png' })
      if (phone) await use.tap()
      else await page.keyboard.press('e')
      const result = 'trail.night.vale.' + (phone ? 'barn' : 'field')
      await wait(result)
      const data = await page.evaluate(() => trail.export())
      const g = trip(seed, true),
        saved = Journey.read(data, g.site, g.map, g.seed).p.night
      assert.equal(saved.wood, 0)
      assert.equal(saved.vale.spent, phone ? 0 : 1)
      assert.equal(await page.locator('dialog[open]').count(), 0)
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      await page.reload()
      await page.locator('#continue').tap()
      await wait('window.trail?.night && ' + result)
      await page.locator('#pauseTrail').tap()
      assert.match(await page.locator('#memo').textContent(), phone ? /粮仓旁/ : /收麦/)
      const tick = await page.evaluate(() => trail.tick)
      await page.waitForTimeout(300)
      assert.equal(await page.evaluate(() => trail.tick), tick)
      assert.deepEqual(errors, [])
      console.log(
        backend,
        key,
        'waypoint, placement, inventory, replay, autosave, pause OK',
        m.triangles,
        m.calls,
      )
      await page.close()
      continue
    }
    if (tide) {
      const key = phone ? 'pulley' : 'recovery'
      const take = tideRun(key).export()
      await page.locator('#trailFile').setInputFiles({
        name: key + '.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(take)),
      })
      await wait('window.trail?.tick>' + (take.end + 36))
      const use = page.locator('#use')
      assert(await use.isVisible())
      assert.match(await use.textContent(), phone ? /修好绞盘.*电芯/ : /洗掉盐壳.*清泉/)
      await page.screenshot({ path: dir + '/' + key + '.png' })
      if (phone) await use.tap()
      else await page.keyboard.press('e')
      const result = phone ? 'trail.night.tide.lifted' : 'trail.night.tide.carrying'
      await wait(result)
      const data = await page.evaluate(() => trail.export())
      const g = trip(seed)
      const saved = Journey.read(data, g.site, g.map, g.seed).p.night
      assert(phone ? saved.cell === 0 && saved.tide.lifted : saved.water === 0 && saved.tide.lost === 2)
      assert.equal(await page.locator('dialog[open]').count(), 0)
      if (!phone) assert.match(await page.locator('#guide').textContent(), /苗床/)
      const m = await page.evaluate(() => trail.metrics)
      assert(m.triangles <= maxTriangles && m.calls <= maxCalls)
      await page.reload()
      await page.locator('#continue').tap()
      await wait('window.trail?.night && ' + result)
      await page.locator('#pauseTrail').tap()
      assert.match(await page.locator('#memo').textContent(), phone ? /种篮吊在高处/ : /泡坏了/)
      const tick = await page.evaluate(() => trail.tick)
      await page.waitForTimeout(300)
      assert.equal(await page.evaluate(() => trail.tick), tick)
      assert.deepEqual(errors, [])
      console.log(backend, key, 'controls, replay, autosave, pause OK', m.triangles, m.calls)
      await page.close()
      continue
    }
    const path = extended
      ? 'examples/p432/' + (seed === 42 ? 'meet-' : 'rain-') + route + '.json'
      : 'examples/p43/meet-' + route + '.json'
    const { end } = JSON.parse(readFileSync(path))
    await page.locator('#trailFile').setInputFiles(path)
    await wait('window.trail?.tick>' + (end + 90))
    const metrics = await page.evaluate(() => trail.metrics)
    assert(metrics.range > 2.2 && metrics.calls <= maxCalls && metrics.triangles <= maxTriangles)
    if (extended) {
      if (phone) {
        const cd = await page.context().newCDPSession(page)
        const pinch = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
        const point = (y, id) => ({ id, y, x: 195 })
        await pinch('touchStart', point(380, 1), point(422, 2))
        await pinch('touchMove', point(193, 1), point(616, 2))
        await pinch('touchEnd')
      } else {
        await page.mouse.move(350, 166)
        await page.mouse.wheel(0, -2500)
      }
      await wait('trail.input.range<.9 && trail.metrics.range<1.35')
      const portrait = await page.evaluate(() => trail.export())
      const planet = trip(seed)
      assert(Journey.read(portrait, planet.site, planet.map, seed).input.range < 0.9)
      await page.screenshot({ path: dir + '/' + label + '-portrait.png' })
    }
    const use = page.locator('#use')
    assert(await use.isVisible())
    assert.match(await use.textContent(), phone ? /送她烤果酱/ : /分她一颗星莓/)
    await page.screenshot({ path: dir + '/' + label + '-approach.png' })
    if (phone) await use.tap()
    else await page.keyboard.press('e')
    await wait('trail.night.flower')
    const data = await page.evaluate(() => trail.export())
    const g = trip(seed)
    const restored = Journey.read(data, g.site, g.map, g.seed)
    assert.equal(restored.p.night.flower, phone ? 'blue' : 'gold')
    assert.equal(restored.p.night.cell, +phone)
    assert.equal(restored.p.night.jam + restored.p.night.fruit, 0)
    assert(!(await use.isVisible()))
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.screenshot({ path: dir + '/' + label + '-gift.png' })
    await page.reload()
    await page.locator('#continue').tap()
    await wait('window.trail?.night?.flower')
    const memo = await page.evaluate(() => trail.night.flower)
    assert.equal(memo, restored.p.night.flower)
    assert.deepEqual(errors, [])
    console.log(backend, label, memo, 'no dialog, save and replay OK', metrics.triangles, metrics.calls)
    await page.close()
  }
} finally {
  await browser.close()
}
