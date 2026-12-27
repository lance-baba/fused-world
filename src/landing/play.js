import { extraJob, dispatch } from './haven.js'
import { waitFor } from './watch.js'
import { TrailVault } from './vault.js'
import { chapters } from './chapters.js'
import { arkNotes, arkLine, endTitles } from './ark.js'
import { gridNotes, gridLine, gridStop } from './grid.js'
import { smithNotes } from './forge.js'
import { windNotes } from './wind.js'
import { familyNotes } from './households.js'
import { stormNotes } from './surge.js'
import { nightHud } from './hud.js'
import { secondaryAction, nearbyAction } from './night.js'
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
  const trailKey =
    (sampler
      ? typeof HAVEN_SAMPLE !== 'undefined' && HAVEN_SAMPLE
        ? 'tiny.sample.p489.'
        : typeof ARK_SAMPLE !== 'undefined' && ARK_SAMPLE
          ? 'tiny.sample.p48.'
          : 'tiny.sample.p475.'
      : 'tiny.trail.v1.') + seed
  const vault = new TrailVault(trailKey)
  let restoring = false,
    rotate = false,
    savedAt = -1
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
  let waiting = ''
  const restButton = $('#watchTime')
  function watch() {
    if (!flying || paused || restoring || time < TOUCHDOWN) return
    waiting = waiting ? '' : waitFor(game.p)
    input.neutral()
  }
  restButton.onclick = watch
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && !e.repeat) watch()
  })
  function save() {
    if (!game?.p.tick || savedAt === game.p.tick || restoring) return
    const data = game.export()
    savedAt = data.end
    const owner = game
    vault.write(data, rotate).then((ok) => {
      if (owner !== game) return
      if (!ok) {
        savedAt = -1
        title('本机存储不足，暂停后请导出足迹')
      }
      $('#savedState').textContent = ok ? '进度已保存在本机' : '保存失败，请先导出足迹'
      $('#restoreTrail').hidden = !vault.previous()
    })
    rotate = false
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
  function launchHint(s) {
    const a = s.launch
    if (!arkLine(s)) return
    if (a.result) return endTitles[a.result.kind]
    if (!a.chart) return '去山坡风标，查看回家的路'
    if (a.active) {
      if (a.moor?.blocked) return '回到台边摇柄排水'
      if (s.haven?.flag && !a.people[0].called) return '避难台敲钟，信旗会通知全村'
      if (!a.people[0].called) return a.people[0].lift ? '靠近采花人，放下救生索' : '先接采花人，再去塔边敲钟'
      if (a.food > 1 && !a.expanded && a.age >= a.close) return '在发射台边展开双舱'
      if (a.moor && a.age >= a.close && a.age < a.late && a.moor.limit - a.moor.wear <= a.late - a.age + 120)
        return '浮台撑不到开窗，趁现在摇柄排水'
      if (a.people.every((c) => c.boarded)) return '人齐了。趁云层散开，点火升空'
      return '钟能叫来木匠和织娘'
    }
    if (!a.core) return '靠近坠落舱，回收旧零件'
    if (!a.shell) return '去石炉，把旧舱壳压成耐热板'
    if (!a.fuel) return '在风帆井旁制燃料，再装干粮'
    if (a.weld) return '焊臂会自己把舱壳封好'
    if (a.hull) return '选好潮速再动手。启动后海水会一直涨'
    return '带着零件到发射台铆合飞船'
  }
  async function start(resume = false, data = null) {
    if (restoring) return
    restoring = true
    const text = $('#brief').textContent
    const original = data
    if (data === true) data = await vault.read(true)
    if (original === true && !data) {
      restoring = false
      $('#brief').textContent = '备份暂时无法读取'
      return
    }
    input.neutral()
    try {
      audio.start()
    } catch {
      $('#sound').disabled = true
    }
    let next
    try {
      next = resume
        ? await Journey.restore(data || latest, scene.site, scene.map, seed, (n) => {
            $('#brief').textContent = '还原旅程 · ' + n + '%'
          })
        : new Journey(scene.site, scene.map, seed)
    } catch (e) {
      restoring = false
      $('#brief').textContent = e.message
      return
    }
    restoring = false
    $('#brief').textContent = text
    rotate = !!data || !resume
    savedAt = -1
    game = next
    $('#savedState').textContent = ''
    waiting = ''
    game.upgrade(true, true, true, true, true, true)
    if (game.havenAt != null) game.seaAt ??= game.p.tick
    hud.reset(game.p.night)
    shown = game.p.events.length
    Object.assign(input.live, game.input, {
      x: 0,
      z: 0,
      run: false,
      jump: false,
      use: false,
      build: false,
      extra: false,
    })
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
    $('#homeward').hidden = true
    $('#find').hidden = false
    $('#pad').hidden = !resume
    $('#skip').hidden = resume
    $('#find').textContent = ''
    if (resume && game.p.night.done) {
      const { storm, wind, smith, grid } = game.p.night
      title(
        grid
          ? launchHint(game.p.night) || gridLine(game.p.night, gridStop(game.p.night))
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
    waiting = ''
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
  const fork = $('#fork')
  fork.onchange = () => {
    $('#again').textContent = fork.value ? '重走这段路' : '回到撤离前'
  }
  $('#again').onclick = async () => {
    if (restoring) return
    await start(true, fork.value ? game.forkAt(Number(fork.value)) : game.beforeDeparture())
    save()
  }
  $('#lastExit').onclick = stop
  function homeward(a) {
    const e = a.result,
      lost = e.kind === 'lost'
    $('#pad').hidden = $('#find').hidden = true
    if (!$('#homeward').hidden || a.scene < (lost ? 4 : 9) * HZ) return
    $('#lastLabel').textContent =
      (e.extreme ? '急潮' : '长潮') +
      '　/　' +
      (lost ? '错过了两道云隙' : e.window === 1 ? '第一道云隙' : '最后一道云隙')
    $('#lastTitle').textContent = endTitles[e.kind]
    $('#manifest').textContent = lost
      ? '没能发射。造好的船和备好的口粮都还在上一次存档里。'
      : (e.saved.length ? '同船的有' + e.saved.join('、') + '。' : '只有你登上了飞船。') +
        (e.left.length ? e.left.join('、') + '留在了原来的星球。' : '') +
        (e.seed ? '一罐麦种也穿过了云层。' : '')
    if (e.gear)
      $('#manifest').textContent +=
        ' 带走余粮 ' + e.food + ' 袋。' + (e.source ? '种源为' + e.source + '。' : '') + e.gear + '。'
    if (e.waiting?.length) $('#manifest').textContent += ' ' + e.waiting.join('、') + '已到舷梯，未能上船。'
    if (e.fleet?.length) $('#manifest').textContent += ' ' + e.fleet.join('、') + '的鳐群也起航了。'
    if (e.help) $('#manifest').textContent += ' 木匠争取了八秒。'
    fork.replaceChildren(new Option('撤离前 · 改选另一班船', ''))
    for (const { tick, label } of game.decisions().reverse()) fork.add(new Option(label, String(tick)))
    fork.onchange()
    const record = trailKey + '.routes'
    try {
      const prior = JSON.parse(localStorage.getItem(record) || '{}')
      const lines = [
        ['保住备用机', e.window === 1 && !!e.saved.length],
        ['不落一人', e.saved.length === 3],
        ['急潮护种', e.seed && e.extreme && e.saved.length === 3],
        ['带走耐盐麦', e.source === '耐盐麦'],
      ]
      const earned = lines.filter(([k, hit]) => hit && !prior[k]).map(([k]) => k)
      for (const k of earned) prior[k] = true
      localStorage.setItem(record, JSON.stringify(prior))
      const challenge = lines.find(([k]) => !prior[k])
      $('#manifest').textContent +=
        (earned.length ? ' 初次达成「' + earned.join('」「') + '」。' : '') +
        (challenge ? ' 下次试试「' + challenge[0] + '」。' : ' 四条航记已集齐。')
    } catch {}
    $('#homeward').hidden = false
    save()
  }
  $('#drop').onclick = () => start()
  $('#restoreTrail').onclick = () => start(true, true)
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
      if (f.size > 256 * 1024 * 1024) throw Error()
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
    if (!flying || paused || restoring) return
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
          ? '左手移动 · 靠近坠落舱，点金色动作'
          : 'WASD 移动　·　拖动环视　·　空格跳跃',
      )
    }
    if (time >= TOUCHDOWN) {
      acc += Math.min(24, dt * HZ * (waiting ? 10 : 1))
      while (acc >= 1) {
        if (p.night.launch?.scene >= 13 * HZ) {
          acc = 0
          break
        }
        const cmd = input.sample()
        if (
          waiting &&
          (cmd.x || cmd.z || cmd.use || cmd.extra || cmd.jump || cmd.build || waitFor(p) !== waiting)
        ) {
          waiting = ''
          acc = Math.min(acc, 1)
        }
        if (cmd.use || cmd.build || cmd.extra) {
          const action = cmd.extra
            ? extraJob(p)
            : cmd.build
              ? secondaryAction(p, game.map)
              : nearbyAction(p, game.map)
          if (action?.reason) title(action.reason)
        }
        game.advance(cmd)
        if (waiting && waitFor(p) !== waiting) {
          waiting = ''
          acc = 1
        }
        acc--
      }
      const target = waitFor(p)
      restButton.hidden = !target
      const caption = waiting ? '停止守候' : target ? '守候 · ' + target : ''
      if (restButton.textContent !== caption) restButton.textContent = caption
      while (shown < p.events.length) {
        const event = p.events[shown++]
        if (
          !(
            (p.night.grid?.run && ['millReady', 'watered', 'groundMeal'].includes(event.type)) ||
            (event.type === 'millReady' && p.night.smith && !p.night.smith.installed)
          )
        ) {
          hud.notify(event)
          if ((event.type === 'departure' || event.type === 'tempest') && p.night.haven?.flag)
            title('到避难台敲钟，信旗能同时通知三个人。')
          if (event.type === 'callCrew' && p.night.haven?.flag)
            title('信旗升起。等三个人走到舷梯，再决定哪一班走。')
          if (event.type === 'reserve') title('粮仓保留 ' + p.night.haven.reserve + ' 捆，余粮交给吊篮。')
        }
        if (event.type === 'landfallSea') {
          input.live.yaw = p.angle
          input.live.pitch = 0.09
          input.live.range = 5.4
          title('抵达 ' + event.name + (event.wind ? ' · 风种助跑 ' + event.wind + ' 秒' : ''))
        }
        if (event.type === 'dawn' && p.night.sea) title('天亮了。前方石门的鳐群可以带你去海城。')
        if (event.type === 'answerSea') title('海城点亮，带回' + event.reward)
        if (event.line) title((event.name ? event.name + ' · ' : '') + event.line)
        audio.event(event)
        if (
          ['landfallSea', 'answerSea'].includes(event.type) ||
          Object.hasOwn(stormNotes, event.type) ||
          Object.hasOwn(familyNotes, event.type) ||
          Object.hasOwn(dispatch, event.type) ||
          Object.hasOwn(arkNotes, event.type) ||
          event.type === 'embarked' ||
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
      if (p.tick - Math.max(0, savedAt) > 60 * 45) save()
      if (p.night.launch?.result) homeward(p.night.launch)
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
    const interval = p.night.launch?.scene >= 13 * HZ ? 1 / 8 : clock - lastMotion > 4 ? 1 / 30 : 1 / 60
    if (clock - previousDraw >= interval - 0.0004 || look !== previousLook) {
      draw(p, input.live, time, clock)
      if (time >= TOUCHDOWN && !p.night.launch?.result) hud.draw(p, game.map, input.live.yaw)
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
        $('#restoreTrail').hidden = !vault.previous()
        vault.read().then((t) => {
          if (t && !game) {
            latest = t
            $('#continue').hidden = false
          }
        })
        ready = true
      }
      cover()
    },
  }
}
