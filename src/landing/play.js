import { chapters } from './chapters.js'
import { gridJob, gridNotes, gridLine, gridStop } from './grid.js'
import { smithJob, smithNotes } from './forge.js'
import { windNotes, windSwitch } from './wind.js'
import { familyNotes } from './households.js'
import { stormNotes, defence } from './surge.js'
import { nightHud } from './hud.js'
import { nearbyAction } from './night.js'
import { Journey } from './journey.js'
import { landfall, LARGE } from './surface.js'
import { controls } from './input.js'
import { soundscape } from './sound.js'
import { TOUCHDOWN, IMPACT } from './flight.js'
import { HZ } from './walk.js'
import { create } from '../land/world.js'
const $ = (s) => document.querySelector(s)
function smithWelcome(m, action) {
  if (m.hot) return m.pick && m.edge ? '炉里的铁可以取出来了' : '砧上有一块铁等你锻打'
  if (m.remaining) return '炉火还在烧，橙火时拉风箱'
  if (m.cog && !m.installed) return '带铁轮回田边'
  if (action === 'dig') return '试试用铁镐挖矿心'
  if (action === 'chip') return '锈壳已开，沿着矿纹敲'
  if (m.installed) return m.stock ? '铁架上有铁锭，去绕发电机转子' : '下一炉铁能用来做发电机'
  if (m.ore >= 2) return !m.built ? '到石圈旁垒炉' : m.saved ? '余炭够再炼一炉' : '两块矿配一份木料就能点火'
  if (action === 'provisions') return '带上干粮，去山坡找锈色山岩'
  return '敲开锈色岩石，收集铁矿'
}
export function playLanding(seed, view, inspect) {
  const sampler = typeof CHAPTERS !== 'undefined' && seed === 42
  const trailKey = (sampler ? 'tiny.sample.p475.' : 'tiny.trail.v1.') + seed
  const audio = soundscape()
  const hud = nightHud(title)
  const pause = $('#trailBook')
  let game,
    draw,
    time = 0,
    last,
    acc = 0,
    shown = 0,
    clock = 0,
    paused = false,
    flying = false,
    scene,
    notice = 0
  let latest,
    ready = false,
    previousDraw = -1,
    lastMotion = 0,
    previousLook = ''
  const input = controls($('#globe'), () => flying && time >= TOUCHDOWN && !paused)
  function save() {
    if (game?.p.tick)
      try {
        localStorage.setItem(trailKey, JSON.stringify(game.export()))
      } catch {}
  }
  function cover() {
    document.body.dataset.screen = 'orbit'
    $('#drop').disabled = false
    $('#continue').hidden = !latest
  }
  function title(text) {
    $('#find').textContent = text
    notice = clock + 3
  }
  function start(resume = false, data = null) {
    input.neutral()
    try {
      audio.start()
    } catch {
      $('#sound').disabled = true
    }
    let next
    try {
      next = resume
        ? Journey.read(data || latest, scene.site, scene.map, seed)
        : new Journey(scene.site, scene.map, seed)
    } catch (e) {
      $('#brief').textContent = e.message
      return
    }
    game = next
    game.upgrade(true, true, true, true)
    hud.reset(game.p.night)
    shown = game.p.events.length
    Object.assign(input.live, game.input, { x: 0, z: 0, run: false, jump: false, use: false, build: false })
    previousDraw = -1
    lastMotion = 0
    previousLook = ''
    time = resume ? TOUCHDOWN : 0
    clock = 0
    last = null
    acc = 0
    notice = 0
    flying = true
    paused = false
    audio.on(true)
    draw = view.launch(game.site)
    document.body.dataset.screen = 'ground'
    $('#pad').hidden = !resume
    $('#skip').hidden = resume
    $('#find').textContent = ''
    if (resume && game.p.night.done) {
      const { storm, wind, smith, grid } = game.p.night
      title(
        grid
          ? gridLine(game.p.night, gridStop(game.p.night))
          : smith
            ? smithWelcome(smith, nearbyAction(game.p, game.map)?.type)
            : wind
              ? wind.folded
                ? '去田边展帆，继续上次的活'
                : wind.grinding
                  ? '石碾还在磨麦'
                  : wind.bags
                    ? '田边有磨好的干粮'
                    : wind.rotor
                      ? '风帆井 · 仓满停浇'
                      : wind.pump
                        ? '摇柄提水，也可以加装风帆'
                        : wind.axle === -2
                          ? '带轮轴去田边架井'
                          : '木匠车轮轴，织娘缝风帆'
              : storm
                ? storm.done
                  ? '潮水已退，去看看村子吧'
                  : storm.status === 'adrift'
                    ? '红旗下的木筏在等你解缆'
                    : !storm.signal
                      ? '带两捆麦去避难台升旗'
                      : '第二场洪水 · 留意水位'
                : game.p.night.tide?.age
                  ? '继续探索'
                  : '第二天　·　清晨',
      )
    }
  }
  function stop() {
    save()
    if (game.p.tick) latest = game.export()
    input.neutral()
    flying = false
    audio.on(false)
    pause.close()
    $('#glow').style.opacity = '1'
    $('#air').style.opacity = '0'
    cover()
  }
  function menu() {
    if (!flying || pause.open) return
    paused = true
    input.neutral()
    audio.on(false)
    save()
    $('#visited').textContent = game.site.features
      .map((f, i) => (game.p.found & (1 << i) ? f.name : '未发现'))
      .join('　·　')
    hud.pause(game.p.night)
    pause.showModal()
  }
  pause.onclose = () => {
    paused = false
    last = null
    audio.on(flying)
  }
  $('#resume').onclick = () => pause.close()
  $('#mapExit').onclick = stop
  $('#pauseTrail').onclick = menu
  $('#sound').onclick = () => {
    $('#sound').textContent = audio.toggle() ? '声音 · 开' : '声音 · 关'
  }
  $('#skip').onclick = () => {
    time = TOUCHDOWN
    $('#skip').hidden = true
    $('#pad').hidden = false
    title('拖动左侧摇杆，右侧环视')
  }
  $('#drop').onclick = () => start()
  $('#continue').onclick = () => start(true)
  if (typeof CHAPTERS !== 'undefined' && sampler) chapters(CHAPTERS, start)
  $('#exportTrail').onclick = () => {
    const a = document.createElement('a')
    a.download = 'shore-' + seed + '-' + game.p.tick + '.json'
    a.href = URL.createObjectURL(new Blob([JSON.stringify(game.export())], { type: 'application/json' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  $('#readTrail').onclick = () => $('#trailFile').click()
  $('#trailFile').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    e.target.value = ''
    try {
      if (f.size > 32 * 1024 * 1024) throw Error()
      start(true, JSON.parse(await f.text()))
    } catch {
      $('#brief').textContent = '无法读取足迹文件'
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && flying && !pause.open) {
      e.preventDefault()
      menu()
    }
  })
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) menu()
  })
  function tick(now) {
    if (!flying || paused) return
    const dt = last == null ? 0 : Math.min(0.1, (now - last) * 0.001)
    last = now
    clock += dt
    const prev = time
    time = Math.min(TOUCHDOWN, time + dt)
    const p = game.p
    if (prev < IMPACT && time >= IMPACT) audio.impact()
    if (prev < TOUCHDOWN && time >= TOUCHDOWN) {
      $('#skip').hidden = true
      $('#pad').hidden = false
      title(
        matchMedia('(pointer:coarse)').matches
          ? '左侧移动　·　右侧环视'
          : 'WASD 移动　·　拖动环视　·　空格跳跃',
      )
    }
    if (time >= TOUCHDOWN) {
      acc += dt * HZ
      while (acc >= 1) {
        if (p.tick >= 3600 * HZ) {
          menu()
          return
        }
        const cmd = input.sample()
        if (cmd.use || cmd.build) {
          const action = cmd.build
            ? defence(p) || windSwitch(p) || gridJob(p, true) || smithJob(p, game.map, true)
            : nearbyAction(p, game.map)
          if (action?.reason) title(action.reason)
        }
        game.advance(cmd)
        acc--
      }
      while (shown < p.events.length) {
        const event = p.events[shown++]
        if (
          !(
            (p.night.grid?.run && ['millReady', 'watered', 'groundMeal'].includes(event.type)) ||
            (event.type === 'millReady' && p.night.smith && !p.night.smith.installed)
          )
        )
          hud.notify(event)
        audio.event(event)
        if (
          Object.hasOwn(stormNotes, event.type) ||
          Object.hasOwn(familyNotes, event.type) ||
          Object.hasOwn(gridNotes, event.type) ||
          Object.hasOwn(smithNotes, event.type) ||
          Object.hasOwn(windNotes, event.type) ||
          [
            'dawn',
            'raise',
            'packBarn',
            'furrow',
            'bundle',
            'deliver',
            'invite',
            'irrigate',
            'millReady',
            'bake',
            'collect',
            'haul',
            'preserve',
            'share',
            'shell',
            'rings',
            'hoist',
            'ferry',
            'sow',
            'memory',
            'lowered',
            'soaked',
            'saved',
            'drained',
            'rinse',
            'reap',
          ].includes(event.type)
        )
          save()
        if (event.type === 'discover') {
          title('✦　' + game.site.features[event.which].name)
          audio.signal()
        }
        if (event.type === 'land' || event.type === 'splash') audio.touch()
      }
      if (clock > notice && notice > 0) {
        notice = 0
        $('#find').textContent = ''
      }
    }
    audio.update(
      p,
      time >= IMPACT ? 0 : Math.sin((time / IMPACT) * Math.PI),
      Math.min(1, Math.max(0, 1 - (p.r - game.site.radius) * 0.22)),
    )
    const look = [input.live.yaw, input.live.pitch, input.live.range, innerWidth, innerHeight].join()
    if (time < TOUCHDOWN || p.night.work || p.swim || !p.grounded || p.vx || p.vz || look !== previousLook)
      lastMotion = clock
    // Preserve every physics step. Stop sending duplicate geometry to
    // 120 Hz displays, and let a quiet shore settle to 30 Hz.
    const interval = clock - lastMotion > 4 ? 1 / 30 : 1 / 60
    if (clock - previousDraw >= interval - 0.0004 || look !== previousLook) {
      draw(p, input.live, time, clock)
      if (time >= TOUCHDOWN) hud.draw(p, game.map, input.live.yaw)
      previousDraw = Math.min(clock, Math.max(previousDraw + interval, clock - interval * 0.75))
      previousLook = look
    }
    if (inspect)
      window.trail = {
        time,
        paused,
        tick: p.tick,
        n: p.n,
        r: p.r,
        air: !p.grounded,
        travel: p.travel,
        swim: p.swim,
        events: p.events,
        night: p.night,
        metrics: view.metrics,
        input: { ...input.live },
        export: () => game.export(),
      }
  }
  return {
    tick,
    active: () => flying,
    cover,
    prepare(surface) {
      // The worker sends only the public surface arrays, not its seed.
      const map = surface ? { ...surface, seed } : create(seed, 'survival')
      scene = { site: landfall(map, LARGE), map }
      if (!surface) view.set({ surface: map, sea: 0, probe: map.probe, reset: true })
      if (!ready) {
        try {
          latest = JSON.parse(localStorage.getItem(trailKey))
        } catch {}
        ready = true
      }
      cover()
    },
  }
}
