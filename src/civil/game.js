import {
  entry,
  compareWorks,
  readCities,
  blueprints,
  setView,
  cityEvent,
  jumpCity,
  walk,
  design,
  showSurvey,
  inspectAt,
  cityHud,
  cityMenu,
  frameDistrict,
  aimCity,
} from './rise.js'
import {
  homeKey,
  keepLegacy,
  planets,
  discoveries,
  canPlace,
  plotPrice,
  catalog,
  snap,
  findPlot,
  dock,
  platform,
} from './frontier.js'
import { setPattern, startPattern, previewShift, seekPlant } from './metro-ui.js'
import { landmark, policies, isWork, isShop, utilities, serviceArea, runs } from './industry.js'
import { settings } from './settings.js'
import { FrameClock, remember, inBetween, turn } from './display.js'
import { openWatch } from './watch-ui.js'
import { topOf } from './skyline.js'
import {
  openChapter,
  followOn,
  framePad,
  stepChapter,
  skip,
  rewind,
  checkpoint,
  record,
  chapterKey,
  suggestion,
} from './chapter.js'
import { floor as footLevel, move as moveCameraOnly } from './pilot.js'
import { info, nav, controls, ending, chapterMenu } from './helm.js'
import { padAim, pursuit } from './ark.js'
import { ready, parts, flowHint, fields } from './voyage.js'
import { openOutlook } from './outlook-ui.js'
import { issue } from './outlook.js'
import { wards, station, townView, status, contribution } from './ward.js'
import { field } from './atlas.js'
import { device } from '../view/device.js'
import { renderer } from './render.js'
import {
  create,
  colony,
  restore,
  tick,
  command,
  check,
  plan,
  warning,
  onset,
  labels,
  gates,
  economy,
  route,
  crest,
  logistics,
  freightSpeed,
} from './sim.js'
import { edge, trips, land, towns, sites, quarry, wreck, start } from './land.js'
import { clamp } from '../view/mesh.js'
import { coach, handbook, learned, observe, selectLesson } from './coach.js'
const $ = (id) => document.querySelector(id),
  canvas = $('canvas'),
  menu = $('#menu'),
  q = new URLSearchParams(location.search),
  lab = q.has('inspect')
const key = 'tiny.civil.6.'
let drill = null,
  practice = null
let slots = [],
  desk = {},
  returnTo = null,
  lastStar = 0
let book = [],
  records = [],
  free = null,
  other = null,
  held = false
let g = create(),
  inspection = null,
  study = null,
  notice = 0,
  speed = 1,
  tool = '',
  size = 1,
  pos,
  via,
  relay = false,
  stats,
  previousPose = null,
  backend = '',
  revision = 0
const desktop = matchMedia('(pointer:fine)').matches
const clock = new FrameClock()
const display = settings({
  desktop,
  clock,
  canvas,
  backend: () => backend,
  reset: resetInputs,
  apply() {
    previousPose = null
    display.stats()
    revision++
    ui()
  },
})
const prefs = display.profile
function save() {
  if (lab || inspection || study || drill || practice) return
  try {
    if (g.city) {
      slots[g.city.planet] = g
      localStorage.setItem(homeKey + g.city.planet, JSON.stringify(g))
      localStorage.setItem(homeKey + 'active', String(g.city.planet))
      return
    }
    localStorage.removeItem(homeKey + 'active')
    if (g.voyage) {
      localStorage.setItem(chapterKey + 'slot', JSON.stringify({ current: g, book, records }))
      localStorage.setItem(chapterKey + 'active', '1')
      return
    }
    localStorage.setItem(chapterKey + 'active', '0')
    const s = localStorage.getItem(key + 0)
    if (s) localStorage.setItem(key + 1, s)
    localStorage.setItem(key + 0, JSON.stringify(g))
  } catch {
    tell('浏览器无法保存进度')
  }
}
if (!lab)
  for (let i = 0; i < 2; i++)
    try {
      g = restore(localStorage.getItem(key + i))
      break
    } catch {}
if (!lab)
  try {
    const raw = JSON.parse(localStorage.getItem(chapterKey + 'slot'))
    if (raw) {
      const current = restore(JSON.stringify(raw.current))
      if (!current.voyage || !Array.isArray(raw.book) || raw.book.length > 3) throw Error('航程存档异常')
      book = raw.book
      records = Array.isArray(raw.records) ? raw.records : []
      other = current
      if (localStorage.getItem(chapterKey + 'active') === '1' || q.has('voyage')) {
        free = g
        g = current
        held = !!g.mine
      }
    }
  } catch {}
if (!g.voyage && q.has('voyage')) {
  free = g
  g = openChapter()
}
if (!lab)
  try {
    slots = readCities(localStorage)
    const i = localStorage.getItem(homeKey + 'active')
    if (i !== null && slots[+i] && !q.has('voyage')) lastStar = +i
    else
      lastStar = Math.max(
        0,
        slots.findIndex((s) => s?.mine),
      )
    if (!q.has('voyage') && (q.has('rise') || (i !== null && slots[+i]))) {
      returnTo = g
      g = slots[lastStar] || colony(lastStar)
      held = !!g.mine
      desk = { tech: 'high', inherit: g.city.inherit }
    }
  } catch {}
let lastMarkers = ''
const put = (id, text) => {
  const el = $(id)
  if (id === '#menu' && !g.voyage?.end && text.startsWith('<strong>'))
    text =
      '<div class="directory"><button class="guideLink" data-id="guide">✦　玩法教学</button><button data-id="settings">画面设置</button></div>' +
      text
  if (id === '#markers') {
    if (lastMarkers !== text) el.innerHTML = lastMarkers = text
  } else if (el.innerHTML !== text) el.innerHTML = text
}
// Fuel and cargo change mid-gesture. Keep the original button under the
// player's thumb so that a new number cannot cancel a tap.
let lastNav = ''
const buffer = document.createElement('template')
function showNav(html) {
  if (lastNav === html) return
  lastNav = html
  const el = $('#navigation')
  buffer.innerHTML = html
  const next = [...buffer.content.children]
  if (
    next.length !== 3 ||
    el.children.length !== 3 ||
    next.some((b, i) => b.dataset.id !== el.children[i].dataset.id)
  ) {
    el.replaceChildren(buffer.content)
    return
  }
  next.forEach((b, i) => {
    const keep = el.children[i]
    keep.className = b.className
    keep.style.cssText = b.style.cssText
    keep.lastChild.textContent = b.lastChild.textContent
  })
}
function tell(text) {
  $('#result').textContent = text
  notice = performance.now() + 4200
}
const B = (id, t, hot = false) =>
  '<button data-id="' + id + '" class="' + (hot ? 'hot' : '') + '">' + t + '</button>'
// Small silhouettes mirror the three landmarks in the real skyline.
const stamp = (i) => {
  const icon = [
    '<path fill="#b25835" d="M36 40V17H56V40Z"/><path fill="#155863" d="M30 18 46 3 62 18ZM15 39 29 25 36 31V39M56 39V30L68 21 83 39"/> <circle cx="46" cy="25" r="6.3" fill="#fff2af"/><path d="M46 21V25L50 27" stroke="#633e32" stroke-width="2"/>',
    '<path fill="#fff3d0" d="M35 40 40 14H50L55 40Z"/><path fill="#af4633" d="M36 13 45 4 54 13ZM39 19H51L52 25H38ZM37 31H53L54 36H36Z"/><path d="M17 35H30L28 38H20ZM26 21V33H17Z" fill="#ffe2a2"/>',
    '<path fill="#f1fafc" d="M0 38 27 7 54 39 82 13 96 24V44H0Z"/><path fill="#28777c" d="M28 32Q30 13 46 10 62 13 64 32Z"/><path d="M46 4V32M27 31H65" stroke="#fed38a" stroke-width="2"/><path fill="#754236" d="M31 33H61V42H31Z"/>',
  ][i]
  return (
    '<svg aria-hidden="true" viewBox="0 0 92 44"><circle cx="67" cy="12" r="7" fill="#ffefb4"/><path fill="#174452" opacity=".5" d="M0 31 18 15 42 29 61 13 74 25 92 18V44H0Z"/>' +
    icon +
    '<path fill="#123444" d="M0 37Q25 35 47 39T92 35V44H0Z"/></svg>'
  )
}
const camera = () => inspection?.d || study?.d || (g.drone ? g.d : g.p)
const targets = [
  ...sites,
  ...towns,
  wreck,
  { x: -286, z: 48, title: '西洼湖盆' },
  ...quarry,
  { ...start, title: '坠落台地' },
  ...trips,
]
const focus = (p, r = 245) =>
  Object.assign(g.d, {
    x: clamp(p.x, -edge, edge),
    z: clamp(p.z, -edge, edge),
    range: r,
    pitch: 0.91,
    yaw: 0,
    vx: 0,
    vz: 0,
  })
const choose = () => (Object.hasOwn(labels, tool) ? plan(tool, pos, size, via) : null)
function close() {
  tool = ''
  via = null
  relay = false
  menu.hidden = true
}
function finishWatch(message, explored, work) {
  inspection = null
  resetInputs()
  $('#hud').hidden = false
  revision++
  if (explored) learned('watch')
  if (message) {
    close()
    desk.trial = null
    frameDistrict(g, work)
    tell(message)
    save()
  }
  ui()
}
function finishStudy(choice) {
  if (!study) return
  learned('preview')
  study.dispose()
  study = null
  resetInputs()
  $('#hud').hidden = false
  revision++
  if (choice) {
    const msg = issue(g, choice)
    if (!msg) {
      close()
      tell(
        choice.build
          ? '施工蜂群已出发'
          : choice.at != null
            ? '已预排 · ' + Math.ceil((choice.at - g.tick) / 20) + ' 秒后开泵'
            : choice.title + ' · 已执行',
      )
      save()
    } else tell(msg)
  }
  ui()
}
function switchWorld(next) {
  g = next
  revision++
  held = !!g.voyage && !!g.mine
  speed = 1
  notice = 0
  $('#result').textContent = ''
  resetInputs()
  close()
}
function afterEvent(event, wave) {
  if (g.wave !== wave) {
    const r = g.report[0]
    if (g.wave <= 3) checkpoint(book, g)
    event =
      '第 ' +
      wave +
      ' 汛结束 · ' +
      (r.evac ? r.evac + ' 户转移' : '港区平安') +
      '\n安置 ' +
      r.loss +
      ' 粮 · 口粮 ' +
      r.meal +
      ' · 剩 ' +
      g.stores
    speed = 1
    held = true
  }
  if (event) {
    if (!g.voyage.end) tell(event)
    save()
  }
}
// Only an explicit jump to the next event cuts to a new camera. Real-time
// play, the ground pilot and a hand-panned forecast always keep their view.
function advanceToDecision() {
  const wave = g.wave,
    job = g.job,
    armed = ready(g)
  resetInputs()
  held = true
  const event = skip(g)
  if (g.drone) {
    const elapsed = g.clock - onset(g)
    if (g.voyage.end === 'window' || (!armed && ready(g)) || (job && !g.job && job.type === 'ship')) framePad(g)
    else if (!g.voyage.end && g.wave === wave && !(job && !g.job)) {
      if ((g.evac || g.spill > 0.05 || g.level >= 5.3) && elapsed >= 0) {
        focus({ x: 82, z: -19 }, 140)
        Object.assign(g.d, { yaw: -0.66, pitch: 0.47 })
      } else if (elapsed >= -8.01) {
        focus({ x: 33, z: 24 }, innerWidth < innerHeight ? 343 : 294)
        Object.assign(g.d, { yaw: 0.285, pitch: 0.414 })
      }
    }
  }
  afterEvent(event, wave)
}
function goPlanet(i, resetCity = false, inherit = '') {
  if (!planets[i]) return
  if (g.city && g.mine && !resetCity) slots[g.city.planet] = g
  if (!g.city) returnTo = g
  const next = resetCity ? colony(i, inherit) : slots[i] || colony(i)
  if (resetCity && slots[i]) keepLegacy(next.city, slots[i].city)
  slots[i] = next
  lastStar = i
  desk = { tech: 'high', inherit: next.city.inherit }
  switchWorld(next)
  held = !!g.mine
}
function cutToCity() {
  const hub = g.city.nodes[0] || planets[g.city.planet]
  setView(g, hub, g.city.nodes.length > 10 ? 204 : 156, 0.26, 0.56)
}
function waitCity(until) {
  held = true
  resetInputs()
  tell(jumpCity(g, until))
}
function cityAction(id) {
  const c = g.city
  let error = ''
  desk.trial = null
  const issue = (op, arg = {}) => command(g, 'city', { op, ...arg })
  const panel = (name) => {
    close()
    resetInputs()
    tool = name
  }
  const usePlot = (p) => {
    if (tool === 'pattern') setPattern(g, desk, p)
    else {
      desk.plot = p
      desk.invalid = canPlace(g, desk.kind, p, true)
    }
    if (!desk.invalid) showSurvey(g, desk)
  }
  const surveyCamera = (c = g.city) => {
    const x = c.nodes.map((n) => n.x),
      z = c.nodes.map((n) => n.z)
    const w = Math.max(...x) - Math.min(...x) + 80,
      h = Math.max(...z) - Math.min(...z) + 96
    const portrait = innerHeight > innerWidth * 1.22
    const rotate = w > h === portrait
    const aspect = innerWidth / innerHeight
    const half = Math.max(0.444, Math.min(0.82, 0.6 / Math.sqrt(aspect)))
    const boxW = rotate ? h : w,
      boxH = rotate ? w : h
    const range = Math.max(boxW / (half * aspect * 1.7), boxH / (half * (portrait ? 1.12 : 1.23))) + boxH * 0.12
    setView(
      g,
      { x: (Math.max(...x) + Math.min(...x)) / 2, z: (Math.max(...z) + Math.min(...z)) / 2 },
      Math.min(1150, Math.max(220, range)),
      rotate ? Math.PI / 2 : 0,
      1.29,
    )
  }
  if (id === 'rehearse') {
    // Keep the player's world and all slots outside the practice branch.
    if (!drill) drill = { world: g, held, speed, desk, best: Infinity }
    switchWorld(restore(DRILL_SAVE))
    desk = { run: 'export' }
    held = true
    drill.wave = g.wave
    surveyCamera()
    tool = 'trains'
    tell('先试算再发车，争取少转移住户')
    return true
  }
  if (drill) {
    if (id === 'endDrill' || id === 'leaveCity') {
      const previous = drill
      drill = null
      switchWorld(previous.world)
      held = previous.held
      speed = previous.speed
      desk = previous.desk
      return true
    }
    if (id === 'more') {
      menu.hidden = !menu.hidden
      if (!menu.hidden)
        put(
          '#menu',
          '<strong>第七汛 · 240 区演练</strong><p>比较防洪、安置与出口。还能改造两圈内的设施或手动开屏障。演练不写入存档。</p>' +
            B('rehearse', '重新演练') +
            B('endDrill', '返回我的城市') +
            B('more', '继续', true),
        )
      return true
    }
    if (id === 'resolveDrill') {
      panel('')
      while (g.wave === drill.wave) tick(g, null)
      held = true
      surveyCamera()
      return true
    }
    if (g.wave !== drill.wave) return true
    if (
      id === 'worlds' ||
      id === 'inherit' ||
      id === 'resetCity' ||
      id === 'confirmResetCity' ||
      id.startsWith('world-')
    ) {
      tell('演练期间可从航图返回我的城市')
      return true
    }
  }
  if (id === 'panorama') {
    surveyCamera()
    panel('overview')
  } else if (id === 'projects' || id === 'plans' || id === 'industry' || id === 'factory') {
    if (!g.drone) cutToCity()
    if (id === 'projects' && landmark(c)) frameDistrict(g, landmark(c))
    panel(id)
  } else if (id.startsWith('zone-')) {
    error = startPattern(g, desk, id.slice(5))
    if (!error) {
      panel('pattern')
      showSurvey(g, desk)
    }
  } else if (id === 'rotate' && tool === 'pattern') {
    desk.turn = (desk.turn + 1) % (desk.kind === 'infill' ? 7 : 6)
    setPattern(g, desk, desk.plot)
  } else if (id === 'zoneBuild' && tool === 'pattern') {
    const p = desk.plot
    const footprint = () => desk.sites.map((n) => n.q + '/' + n.r).join(',')
    const quoted = footprint()
    if (!desk.invalid && g.stock < desk.cost) {
      waitCity(() => g.stock >= desk.cost)
      setPattern(g, desk, p)
      if (footprint() !== quoted) {
        tell('水位改变了选址，请再确认一次')
        return true
      }
      if (g.stock < desk.cost && !desk.invalid) return true
    }
    error = desk.invalid || issue('pattern', { kind: desk.kind, q: p.q, r: p.r, turn: desk.turn })
    if (!error) {
      panel('')
      held = false
      setView(g, p, 193, 0.34, 0.65)
      learned('zoned')
      tell(desk.sites.length + ' 区已落成 · 点产业调度生产')
    }
  } else if (id === 'policy' || id.startsWith('mode-')) {
    if (!c.industry.active) error = '先建一座产业设施'
    else {
      desk.mode = id === 'policy' ? c.industry.policy : Number(id.slice(5))
      desk.projection = previewShift(g, { op: 'policy', mode: desk.mode })
      panel('policy')
    }
  } else if (id === 'change') {
    if (desk.mode === c.industry.policy) panel('industry')
    else {
      error = issue('policy', { mode: desk.mode })
      if (!error) {
        panel('')
        held = false
        tell('调度生效 · ' + policies[desk.mode])
      }
    }
  } else if (id === 'services' || id === 'station' || id.startsWith('utility-')) {
    const stations = c.nodes.filter((n) => n.kind === 'depot')
    if (!stations.length) error = '先建货运站'
    else {
      if (id === 'services' || id === 'station') {
        const current = stations.indexOf(desk.plot)
        const next =
          id === 'station'
            ? stations[(current + 1) % stations.length]
            : tool === 'district' && current >= 0
              ? desk.plot
              : stations[0]
        desk.plot = next
        desk.service = next.utility || 'dyke'
        setView(g, next, 287, 0.08, 1.18)
      } else desk.service = id.slice(8)
      panel('utilities')
    }
  } else if (id === 'upgrade' && tool === 'utilities') {
    const { q, r } = desk.plot
    error = issue('upgrade', { q, r, type: desk.service })
    if (!error) learned('upgraded')
    if (!error) tell(utilities[desk.service][0] + '已接通 · 作用于周围两圈')
  } else if (id === 'trains' || id.startsWith('run-')) {
    desk.run = id === 'trains' ? c.industry.train || 'arrivals' : id.slice(4)
    panel('trains')
  } else if (id === 'shipmentTrial' && tool === 'trains') {
    const trial = compareWorks(g, { op: 'train', run: desk.run })
    if (trial.error) error = trial.error
    else {
      desk.trial = trial
      if (trial.before.wet.some(Boolean) || trial.after.wet.some(Boolean)) surveyCamera()
    }
  } else if (id === 'depart') {
    error = issue('train', { run: desk.run })
    if (!error) {
      const n = c.nodes.find((n) => n.kind === 'depot' && n.on)
      if (n) frameDistrict(g, n)
      panel('')
      held = false
      tell('班列出发 · ' + runs[desk.run][0])
    }
  } else if (id === 'fund') {
    error = issue('fund')
    if (!error) {
      panel('')
      held = false
      tell('第 ' + (c.industry.tier + 1) + ' 期 · 开始施工')
    }
  } else if (id.startsWith('seek-')) {
    const n = seekPlant(g, id.slice(5))
    if (n) {
      desk.plot = n
      panel('district')
      frameDistrict(g, n)
    }
  } else if (id === 'leaveCity') {
    save()
    switchWorld(returnTo || create())
    returnTo = null
  } else if (id === 'more') {
    menu.hidden = !menu.hidden
    if (!menu.hidden) {
      put('#menu', cityMenu(g))
      menu.scrollTop = 0
    }
  } else if (id === 'resetCity') {
    put(
      '#menu',
      '重建会清空本星的全部工程和人口，已获得的星章、蓝图和其他星球的城市保留。<br>' +
        B('resume', '取消') +
        B('confirmResetCity', '确认重建', true),
    )
    menu.hidden = false
  } else if (id === 'confirmResetCity') goPlanet(c.planet, true)
  else if (id.startsWith('world-')) {
    save()
    goPlanet(Number(id.slice(6)))
  } else if (id === 'inherit') {
    const available = ['', ...blueprints(slots)]
    goPlanet(c.planet, true, available[(available.indexOf(c.inherit) + 1) % available.length])
  } else if (id === 'hold') {
    held = !tool && !held
    close()
    resetInputs()
  } else if (id === 'next' && !tool) waitCity()
  else if (id === 'centre' || id === 'fly') {
    if (g.drone && id === 'fly' && g.mine) error = walk(g, c.nodes[0])
    else cutToCity()
    panel('')
    held = false
  } else if (id === 'street') {
    error = walk(g, tool === 'district' ? desk.plot : c.nodes[0])
    if (!error) {
      panel('')
      held = false
      speed = 1
    }
  } else if (id.startsWith('build-')) {
    const choice = design(g, id.slice(6))
    if (!choice.plot) error = choice.invalid || '无可用地块 · 可回收或研究磁轨'
    else {
      panel('design')
      Object.assign(desk, choice)
      showSurvey(g, desk)
    }
  } else if (id === 'cyclePlot' && (tool === 'design' || tool === 'pattern')) {
    const i = desk.options.indexOf(desk.plot)
    usePlot(desk.options[(i + 1) % desk.options.length])
  } else if (id === 'trial' && desk.plot) {
    const { q, r } = desk.plot
    const trial = compareWorks(g, { op: tool === 'design' ? 'build' : 'raise', kind: desk.kind, q, r })
    if (trial.error) error = trial.error
    else desk.trial = trial
  } else if (id === 'construct' && tool === 'design') {
    const p = desk.plot
    error = canPlace(g, desk.kind, p, true)
    if (!error && plotPrice(desk.kind, p) > g.stock) {
      waitCity(() => g.stock >= plotPrice(desk.kind, p))
      desk.invalid = canPlace(g, desk.kind, p, true)
      if (g.stock < plotPrice(desk.kind, p)) return true
    }
    if (!error) error = issue('build', { kind: desk.kind, q: p.q, r: p.r })
    if (!error) {
      const built = c.nodes.at(-1)
      if (isWork(built.kind)) frameDistrict(g, built)
      else if (c.nodes.length > 18 || isShop(built.kind)) setView(g, built, 181, 0.27, 0.61)
      else cutToCity()
      panel('')
      held = false
      tell(
        desk.kind === 'hub' ? '主控塔落成 · 点建城安置居民' : catalog[desk.kind][0] + '已接入 · 点街区可调度',
      )
    }
  } else if (id === 'science') {
    desk.tech = Object.keys(discoveries).find((k) => !c.skills.includes(k)) || 'high'
    panel(id)
  } else if (id.startsWith('tech-')) desk.tech = id.slice(5)
  else if (id === 'learn') {
    error = issue('learn', { kind: desk.tech })
    if (!error) {
      panel('')
      cutToCity()
      tell('全城应用 · ' + discoveries[desk.tech][0])
    }
  } else if (id === 'toggle' || id === 'remove' || id === 'raise') {
    if (desk.plot) {
      error = issue(id, { q: desk.plot.q, r: desk.plot.r })
      if (!error && id === 'remove') panel('')
      if (!error && id === 'raise') tell('地基升高 6 米 · 已重接电网')
    }
  } else if (id === 'cancelScrap') panel('district')
  else if (id === 'screen') {
    error = issue('shield')
    if (!error) tell('防潮屏障已启动')
  } else if (id === 'openGate') {
    error = issue('open')
    if (!error) {
      panel('')
      speed = 1
      held = false
      frameDistrict(g, dock(c))
      tell('星门已开启 · 蓝图正在升空')
    }
  } else if (id === 'list') panel('waterworks')
  else if (['ledger', 'census', 'catalog', 'waterworks', 'worlds', 'scrap'].includes(id)) {
    if (id === 'catalog' && !g.drone) cutToCity()
    panel(id)
  } else return false
  if (error) tell(error)
  return true
}
function tapCity(pt, x, y) {
  desk.trial = null
  const c = g.city
  if (tool === 'design' || tool === 'pattern') {
    const n = nearestMark(x, y) || findPlot(c.planet, snap(c.planet, pt))
    if (n) {
      if (tool === 'pattern') setPattern(g, desk, n)
      else {
        desk.plot = n
        desk.invalid = canPlace(g, desk.kind, n, true)
      }
      if (!desk.invalid) showSurvey(g, desk)
    } else tell('请点选高亮地块')
  } else if (!tool || tool === 'district' || tool === 'overview') {
    const n = nearestMark(x, y) || inspectAt(g, pt)
    if (n && c.nodes.includes(n)) {
      desk.plot = n
      tool = 'district'
      frameDistrict(g, n)
    } else {
      close()
      focus(pt, g.d.range)
    }
  }
  ui()
}
let marks = []
function nearestMark(x, y) {
  let best,
    limit = 24
  for (const m of marks) {
    const d = Math.hypot(x - m.x, y - m.y)
    if (d < limit) {
      best = m.n
      limit = d
    }
  }
  return best
}
function cityPins(g) {
  marks = []
  const c = g.city
  if (!g.drone || (!g.mine && tool !== 'design')) return ''
  let pins = ''
  const selecting = tool === 'design' || tool === 'pattern'
  const named = []
  const risk = ['trains', 'design', 'district'].includes(tool) ? desk.trial : null
  for (const n of selecting ? desk.options : c.nodes) {
    const y = selecting ? Math.max(g.level, n.y) + 0.6 : platform(c, n) + topOf(c, n) * 0.5
    const uv = stats.project(n.x, y, n.z)
    if (!uv) continue
    const x = Math.round((uv[0] * innerWidth) / canvas.width),
      v = Math.round((uv[1] * innerHeight) / canvas.height)
    marks.push({ n, x, y: v })
    if (
      !tool &&
      !n.on &&
      x > 50 &&
      x < innerWidth - 50 &&
      v > 165 &&
      v < innerHeight - 156 &&
      named.length < 5 &&
      !named.some((p) => Math.abs(x - p.x) < 74 && Math.abs(v - p.v) < 33)
    ) {
      named.push({ x, v })
      pins +=
        '<b style="left:' +
        x +
        'px;top:' +
        v +
        'px">' +
        (n.wetNow ? '受淹' : !n.enabled ? '休眠' : !n.linked ? '断联' : '缺电') +
        '</b>'
    }
  }
  if (risk) {
    // A new design is appended by the city command. Site indicators must
    // never be indexed like street blocks, or taps select the wrong parcel.
    for (let i = 0; i < risk.after.wet.length; i++) {
      if (!risk.before.wet[i] && !risk.after.wet[i]) continue
      const n = c.nodes[i] || desk.plot
      const y = c.nodes[i] ? platform(c, n) + topOf(c, n) * 0.5 : Math.max(n.y, g.level) + 0.6
      const uv = stats.project(n.x, y, n.z)
      if (!uv) continue
      const x = Math.round((uv[0] * innerWidth) / canvas.width),
        v = Math.round((uv[1] * innerHeight) / canvas.height)
      if (x < 5 || v < 0 || x > innerWidth - 5 || v > innerHeight) continue
      const safe = !risk.after.wet[i]
      pins += '<i class="' + (safe ? 'covered' : 'exposed') + '" style="left:' + x + 'px;top:' + v + 'px"></i>'
    }
  }
  return pins
}

// Practice runs the normal physics in a separate valley. Keep the exact
// camera, unconfirmed plan and time controls in memory, never in a practice save.
function exercise(topic) {
  save()
  practice = { topic, g, held, speed, tool, size, pos, via, relay }
  switchWorld(create())
  const [x, z, yaw] = { swim: [-33, 170, Math.PI / 2], climb: [384, -180, 0], motion: [-66, -120, 0.406] }[
    topic
  ]
  Object.assign(g.p, { x, z, y: footLevel(g, x, z), yaw, angle: yaw, range: 5.6 })
  ui()
}
function action(id) {
  if (display.open) return
  if (id === 'beacon') {
    if (g.city || g.voyage || g.mine || (g.drone && g.scan)) return
    id = g.drone ? 'scan' : 'fly'
  }
  if (id === 'settings' || id === 'gear') {
    menu.hidden = true
    display.show()
    return
  }
  if (practice) {
    if (id === 'more') {
      const prev = practice
      practice = null
      switchWorld(prev.g)
      ;({ held, speed, tool, size, pos, via, relay } = prev)
      ui()
    }
    return
  }
  if (!drill && /^try-(motion|swim|climb)$/.test(id)) return exercise(id.slice(4))
  if (study || inspection) return
  if (id === 'watch' && g.city && g.mine && g.drone && (!drill || g.wave === drill.wave)) {
    resetInputs()
    menu.hidden = true
    notice = 0
    const index =
      tool === 'district' ? g.city.nodes.findIndex((n) => n.q === desk.plot.q && n.r === desk.plot.r) : -1
    clock.pause()
    inspection = openWatch(g, index, finishWatch)
    revision++
    $('#hud').hidden = true
    return
  }
  if (!id || g.voyage?.end === 'launch') return
  if (id === 'guide-back') {
    menu.hidden = true
    return action('more')
  }
  if (id === 'guide') {
    resetInputs()
    put('#menu', handbook())
    menu.hidden = false
    menu.scrollTop = 0
    return
  }
  if (id.startsWith('lesson-')) {
    menu.hidden = true
    notice = 0
    selectLesson(id.slice(7), g)
    if (id === 'lesson-auto') {
      menu.hidden = false
      put('#menu', handbook())
    }
    ui()
    return
  }
  if (g.voyage?.end && !/^(more|link|ask[123]|new[01]|fresh[01]|backTo[123]|sandbox|ignite|resume)$/.test(id))
    return
  if (id === 'study' || id === 'model' || id === 'testPower') {
    resetInputs()
    const j = choose()
    clock.pause()
    study = openOutlook(g, j, finishStudy, id === 'testPower')
    revision++
    menu.hidden = true
    $('#hud').hidden = true
    return
  }
  if (!menu.hidden && id !== 'more') menu.hidden = true
  let msg = ''
  if (id === 'rise' && !g.city) {
    save()
    goPlanet(lastStar)
    ui()
    save()
    return
  }
  if (g.city && /^(catalog|factory|industry|plans|science|waterworks|trial|panorama|build-.+)$/.test(id))
    notice = 0
  if (g.city && cityAction(id)) {
    ui()
    if (id !== 'more') save()
    return
  }
  if (id === 'expedition' && !g.voyage) {
    save()
    free = g
    switchWorld(other || openChapter())
  }
  if (id === 'sandbox' && g.voyage) {
    save()
    other = g
    switchWorld(free || create())
  }
  if (g.voyage) {
    const a = g.voyage
    if (id.startsWith('ask') || id.startsWith('new')) {
      const n = Number(id.at(-1)),
        back = id.startsWith('ask')
      menu.hidden = false
      menu.scrollTop = 0
      put(
        '#menu',
        (back ? '回到第 ' + n + ' 汛开始时。' : '重新挑战' + fields[n].name + '。') +
          '将替换本次航程的后续进度，自由建设不受影响。<br>' +
          B('resume', '取消') +
          B((back ? 'backTo' : 'fresh') + n, '确定', true),
      )
      return
    }
    if (id === 'link' && a.end === 'orbit') {
      book = []
      switchWorld(followOn(g))
      tell('上一艘种子舰在轨 · 开矿后可请求 ' + g.voyage.link + ' 次支援')
    }
    if (id.startsWith('fresh')) {
      book = []
      switchWorld(openChapter(Number(id.at(-1))))
    }
    if (id.startsWith('backTo')) {
      try {
        switchWorld(rewind(book, Number(id.at(-1)), a.chart))
      } catch {
        msg = '汛前记录无法读取，请在航图重新挑战'
      }
    }
    if (id === 'hold') {
      held = !tool && !held
      if (!held) close()
      resetInputs()
    }
    if (id === 'next' && g.mine && !tool) advanceToDecision()
    if (['power', 'cargo', 'yard', 'drop'].includes(id)) {
      close()
      if (!g.mine) msg = '先扫描山谷，部署矿机'
      else {
        if (!g.drone) command(g, 'fly')
        if (id === 'yard') framePad(g)
        tool = id
      }
    }
    if (id === 'drop1' || id === 'drop2') {
      msg = command(g, 'drop', Number(id.at(-1)))
      if (!msg) {
        close()
        framePad(g)
        speed = 1
        learned('relief')
        tell((id === 'drop1' ? '已接收 12 能' : '已接收 8 粮') + (held ? ' · 继续后看补给舱降落' : ''))
      }
    }
    if (id.startsWith('ship')) {
      msg = command(g, 'ship', Number(id.at(-1)))
      if (!msg) {
        close()
        held = false
        framePad(g)
        tell('蜂群已前往船坞')
      }
    }
    if (id.startsWith('route')) {
      msg = command(g, 'route', Number(id.at(-1)))
      if (!msg) {
        close()
        tell(flowHint(g))
      }
    }
    if (id === 'unschedule') {
      msg = command(g, 'program', null)
      if (!msg) {
        close()
        tell('已撤销预排，仍可手动开泵')
      }
    }
    if (id === 'shield') {
      msg = command(g, 'shield')
      if (!msg) {
        close()
        tell('应急泵已启动 · 护港 22 秒' + (a.mode ? '' : '，记得充能'))
      }
    }
    if (id === 'ignite') {
      msg = command(g, 'ignite')
      if (!msg) {
        close()
        resetInputs()
        held = false
        speed = 1
        notice = 0
        $('#result').textContent = ''
        revision++
      }
    }
  }
  if (id === 'fly') {
    close()
    msg = command(g, 'fly')
    if (g.drone && !g.mine) focus({ x: 0, z: 24 }, g.scan && innerWidth < innerHeight ? 730 : 505)
  }
  if (id === 'land') {
    msg = command(g, 'land')
    if (!msg) {
      close()
      speed = 1
      dx = dz = 0
    }
  }
  if (id.startsWith('core')) {
    const i = Number(id.slice(4))
    msg = command(g, 'relay', i)
    if (!msg) tell(towns[i].title + '接到信号 · ' + wards[i].name + '启动')
  }
  if (id === 'scan') {
    msg = command(g, id)
    focus({ x: 0, z: 24 }, innerWidth < innerHeight ? 730 : 565)
  }
  if (id.startsWith('mine')) {
    msg = command(g, 'mine', Number(id.slice(4)))
    if (!msg) {
      tool = 'list'
      if (g.voyage) checkpoint(book, g)
    }
  }
  if (id.startsWith('go')) {
    if (!g.drone) command(g, 'fly')
    const a = targets[Number(id.slice(2))]
    close()
    focus(a, towns.includes(a) ? 114 : trips.includes(a) ? 698 : 245)
    if (towns.includes(a)) Object.assign(g.d, { pitch: 0.612, yaw: a === towns[1] ? 0.29 : -0.55 })
    if (trips.includes(a)) Object.assign(g.d, { pitch: 0.53, yaw: a.x > 1000 ? 0.31 : -0.28 })
  }
  if (id === 'list') {
    close()
    tool = 'list'
  }
  if (id in labels) {
    if (g.voyage && g.job) {
      tell('蜂群正在施工')
      return
    }
    close()
    tool = id
    pos =
      id === 'dam'
        ? sites[g.voyage?.chart === 1 ? 1 : 0]
        : id === 'cut'
          ? sites[2]
          : g.voyage
            ? suggestion(g, id)
            : { x: 65, z: 67 }
    size = 1
    focus(pos, tool === 'cut' ? 498 : 399)
  }
  if (id === 'view') {
    close()
    $('#hud').hidden = true
    $('#back').hidden = false
  }
  if (id === 'site') {
    pos = sites[Number(pos.z === 144)]
    focus(pos, tool === 'cut' ? 498 : 399)
  }
  if (id === 'size') size = (size + 1) % 3
  if (id === 'via') {
    if (via) via = null
    else relay = !relay
  }
  if (id === 'ok') {
    msg = command(g, 'build', choose())
    if (!msg) {
      close()
      held = false
      tell('施工蜂群已出发 · 可返回地面观察')
    }
  }
  if (id === 'close') close()
  if (['gate', 'pause', 'cancel'].includes(id)) msg = command(g, id)
  if (id === 'more') {
    menu.hidden = !menu.hidden
    if (!menu.hidden) {
      menu.scrollTop = 0
      if (g.voyage?.end) {
        put('#menu', chapterMenu(g, book, records, !!other) + B('more', '返回', true))
        return
      }
      const e = economy(g)
      put(
        '#menu',
        '<strong>裂谷星　/　航图</strong><small>已暂停 · 点地名俯瞰，选好再启动</small>' +
          (g.voyage?.end
            ? ''
            : '<button class="projection" data-id="study"><b>洪水预演</b><span>先看哪里会被淹　›</span></button>') +
          chapterMenu(g, book, records, !!other) +
          entry(slots.some((s) => s?.mine)) +
          '<div class="wards"><small>三镇协作　·　' +
          (g.relay ? status(g) : '每汛一枚核心') +
          '</small><div>' +
          towns
            .map((t, i) =>
              B(
                'go' + (i + sites.length),
                stamp(i) +
                  '<b>' +
                  t.title +
                  '</b><small>' +
                  (g.relay?.town === i ? '已启动' : ['浮仓护粮', '索道运石', '风轮供电'][i]) +
                  '</small>',
              ),
            )
            .join('') +
          '</div></div><div class="sites">' +
          targets.map((a, i) => (towns.includes(a) ? '' : B('go' + i, a.title))).join('') +
          '</div>' +
          '<details><summary>操作与工程指南</summary><p>点城镇后，可直接调度或选「到街上」。走近发光的协作台，轻点金色按钮或按 E 启动。每汛限一镇，下一汛可重选。</p>' +
          '<p>摇杆移动，拖动画面转向，双指缩放。长按喷射飞行。键盘 WASD 移动，空格跳跃，F 喷射，Tab 切换视角。</p><p>升空勘测后部署矿机，洪水倒计时才开始。下坝址库容大，上坝址省料。分洪渠把洪水引入西洼。智能调蓄会自动泄水。完全开闸会排空水库，闭闸会同时关闭分洪渠。</p><p>光伏加速采石，水坝泄水发电。温室耗电产粮，港口 175 米内的排涝站耗电保护街区。低地设施进水会停机。坝后到 8 米淹没旧矿道，产能下降 38%。西洼到 3 米会淹田，货船开通补回 36%。青色沿岸线表示满水边界。上下拖动工程预览可调规模，左右拖坝体可切换峡口。</p></details><strong>电力 ' +
          e.power.toFixed(1) +
          ' · 蓄电 ' +
          Math.floor(g.charge) +
          ' · 粮食 ' +
          g.stores +
          '</strong><br>港区排涝站 ' +
          e.pumps +
          ' · 温室 ' +
          e.farms +
          ' · 光伏 ' +
          e.panels +
          g.report
            .map(
              (r) =>
                '<br>第 ' +
                r.wave +
                ' 汛　' +
                r.peak +
                ' m　转移 ' +
                r.evac +
                ' 户　损粮 ' +
                r.loss +
                (r.partner == null ? '' : ' · ' + contribution(r)),
            )
            .join('') +
          '<p><small>' +
          backend +
          ' · ' +
          canvas.width +
          ' × ' +
          canvas.height +
          ' · 本地自动保存</small></p>' +
          (g.voyage?.end ? '' : B('view', '净景')) +
          (g.voyage ? '' : B('reset', '重新降落')) +
          B('more', '继续', true),
      )
    }
  }
  if (id === 'reset') {
    menu.hidden = false
    put('#menu', '开始新山谷会覆盖当前进度。<br>' + B('more', '返回') + B('restart', '确认重新降落'))
  }
  if (id === 'restart') {
    g = create()
    speed = 1
    revision++
    notice = 0
    $('#result').textContent = ''
    close()
  }
  if (msg) tell(msg)
  ui()
  if (id !== 'more') save()
}
function guided() {
  return (
    !g.mine &&
    !g.city &&
    !g.voyage &&
    !practice &&
    !study &&
    (!g.drone || !g.scan) &&
    !$('#coach').hidden &&
    $('#coach').classList.contains('mission')
  )
}
function ui() {
  if (study || inspection) return
  const j = choose(),
    w = g.job
  const net = logistics(g)
  const n = warning(g),
    a = n ? '涨水前 ' + Math.ceil(n) + ' 秒' : '汛期 · ' + g.level.toFixed(1) + ' m'
  put(
    '#info',
    g.voyage
      ? info(g, held || !!tool)
      : g.mine
        ? '<strong>第 ' +
          g.wave +
          ' 汛　' +
          a +
          '</strong><small>石料 ' +
          Math.floor(g.stock) +
          ' · 粮 ' +
          g.stores +
          ' · ' +
          (g.evac ? g.evac + ' 户转移' : !net.oldRoad ? '矿道淹没' : net.ferry ? '西洼通航' : '港区通行') +
          '</small>'
        : '<strong>裂谷星　/　' +
          (station(g) >= 0 ? towns[station(g)].title : g.drone ? '勘测' : '裂谷地表') +
          '</strong><small>' +
          (g.drone
            ? '北峡水系 · 预计峰值 11 m'
            : '推进剂 ' + Math.round(g.boost) + '%　·　' + Math.round(g.p.y) + ' m') +
          '</small>',
  )
  const aShip = g.voyage || g.city
  $('#hud').classList.toggle('chapter', !!aShip)
  $('#hud').classList.toggle('finale', !!aShip?.end)
  $('#hud').classList.toggle('launching', aShip?.end === 'launch')
  $('#hud').classList.toggle('air', g.drone)
  $('#hold').hidden = $('#next').hidden = !aShip || !g.mine || !!aShip.end
  $('#next').disabled = !!tool
  $('#hold').textContent = held || tool ? '继续' : '暂停'
  if (!g.city && !practice)
    showNav((!g.mine && !g.drone && !g.voyage ? entry(slots.some((s) => s?.mine)) : '') + nav(g, !!other))
  put('#finish', ending(g, book))
  put('#speed', speed + '×')
  let tip = '',
    actions = '',
    tools = ''
  if (!g.drone) {
    actions = B('jump', '跳跃') + B('jet', '喷射') + B('fly', '无人机', !g.mine)
    if (!g.mine && g.tick < 220)
      tip = desktop ? 'WASD 移动 · 鼠标拖动转向 · C 回正' : '长按喷射越过山谷 · 升起无人机勘测洪水'
    else if (!g.relay && g.tick < 460 && !g.mine && station(g) < 0) tip = '航图可直达三镇，选择本汛的协作工程'
    else if (flying) tip = '推进剂 ' + Math.round(g.boost) + '%'
  } else {
    if (!g.scan) {
      tip = '扫描北方来水，寻找矿脉和可用的峡口'
      actions = B('scan', '扫描山谷', true)
    } else if (!g.mine) {
      tip = '选矿点后开始计时。西矿靠近古河道，东矿出料快 24%。'
      actions = B('mine0', '西矿 · 分洪', true) + B('mine1', '东矿 · 筑坝', true)
    } else if (tool === 'list') {
      tip = '选工程，再到地形上定址'
      tools = Object.entries(labels)
        .map(([id, n]) => B(id, n))
        .join('')
      actions = B('close', '收起')
    } else if (j) {
      const msg = check(g, j),
        waterwork = j.type === 'dam' || j.type === 'cut'
      tip =
        '<strong>' +
        labels[j.type] +
        ' · ' +
        j.cost +
        ' 石 · 约 ' +
        Math.ceil(
          Math.max(((j.cost / 4) * (1.2 + route(g, j).len / 98)) / freightSpeed(g), j.cost / economy(g).power),
        ) +
        ' 秒</strong><small>' +
        (relay
          ? '点地面设置航线中转点'
          : msg ||
            (j.type === 'dam'
              ? (j.z === 144 ? '下坝址' : '上坝址') + ' · 坝高 ' + j.h + ' m · 满库淹没矿道'
              : j.type === 'cut'
                ? '西洼上限 ' + (6 + size * 3) + ' m · 淹田通船'
                : '点地面选址 · 海拔 ' +
                  Math.round(land(j.x, j.z)) +
                  ' m' +
                  (j.type === 'pump'
                    ? Math.hypot(j.x - 115, j.z + 52) < 175
                      ? ' · 覆盖港区'
                      : ' · 港区外'
                    : ''))) +
        '</small>'
      tools =
        (j.type === 'dam' ? B('site', '换坝址') : '') +
        (waterwork ? B('size', ['小型', '中型', '大型'][size]) : '') +
        B('via', via ? '直飞' : relay ? '取消选点' : '设航点')
      actions = B('list', '返回') + B('ok', '开工', !msg)
    } else if (w) {
      tip =
        (w.type === 'ship' ? parts[w.size] : labels[w.type]) +
        '　' +
        w.done +
        ' / ' +
        w.cost +
        ' 石 · ' +
        (g.pause ? '停运' : g.freight ? '运送中' : '采矿中')
      actions = B('cancel', '撤建') + B('pause', g.pause ? '复运' : '停运')
    } else {
      tip =
        g.wall || g.dig
          ? '坝后 ' +
            g.pool.toFixed(1) +
            ' m　西洼 ' +
            g.lake.toFixed(1) +
            ' m' +
            (g.spill > 0.1 ? ' · 溢流' : '')
          : '预计峰值 ' + crest(g).toFixed(1) + ' m　·　港区警戒 6 m'
      actions = B('list', '新建工程', true)
    }
    if (!tool && (g.wall || g.works.some((w) => w.type === 'cut'))) tools = B('gate', gates[g.gate])
    if ((j && !check(g, j)) || (!tool && (g.mine || g.scan))) tools += B('model', '预演')
    if (!tool) actions += B('fly', townView(g) >= 0 ? '回原地' : '落地')
  }
  let dispatch = ''
  const district = tool ? -1 : station(g)
  if (district >= 0) {
    if (!g.drone || !g.mine) tip = ''
    const a = wards[district]
    if (g.drone) dispatch += B('land', '到街上')
    if (!g.relay) {
      dispatch += B(
        'core' + district,
        '<i></i>' + a.job + '<small>' + a.effect + '</small><small>每汛只能选一镇</small>',
        true,
      )
    } else if (g.relay.town === district) dispatch += '<strong>' + status(g) + '</strong>'
    else if (g.drone) dispatch += '<strong>本汛已选' + towns[g.relay.town].title + '</strong>'
  }
  if (g.voyage) {
    const active = { tip, actions, tools }
    controls(g, tool, active)
    ;({ tip, actions, tools } = active)
  }
  $('#hud').classList.toggle('rising', !!g.city)
  $('#hud').classList.toggle('placing', !!g.city && !!tool)
  $('#hud').classList.toggle('shelf', !!g.city && tool === 'catalog')
  $('#hud').classList.toggle(
    'production',
    !!g.city &&
      [
        'factory',
        'industry',
        'policy',
        'utilities',
        'trains',
        'plans',
        'projects',
        'pattern',
        'overview',
      ].includes(tool),
  )
  if (g.city) {
    const view = cityHud(g, tool, desk, slots, held)
    put('#info', view.info)
    showNav(view.nav)
    if (!j) ({ tip, actions, tools } = view)
    dispatch = ''
    $('#hold').hidden = $('#next').hidden = !g.mine
    $('#next').disabled = !!tool
    if (tool === 'trains') tools += B('watch', '巡城')
    if (drill) {
      const over = g.wave !== drill.wave
      put(
        '#info',
        '<strong>第七汛 · 演练</strong><small>' +
          (over
            ? '已退水'
            : Math.ceil(warning(g)) > 0
              ? '来水 ' + Math.ceil(warning(g)) + ' 秒'
              : g.level.toFixed(1) + ' 米') +
          ' · 不存档</small>',
      )
      if (over) {
        const report = g.report[0]
        held = true
        drill.best = Math.min(drill.best, report.moved)
        tip =
          '<strong>转移 ' +
          report.moved +
          ' 户 · 最好 ' +
          drill.best +
          ' 户</strong><small>受淹 ' +
          report.off +
          ' 区　用掉 ' +
          report.kits +
          ' 餐包　' +
          (g.city.industry.rank === 3 ? '晋级行星之都' : '未晋级') +
          '</small>'
        tools = ''
        actions = B('endDrill', '返回我的城市') + B('rehearse', '换个方案', true)
        $('#hold').hidden = $('#next').hidden = true
      } else if (!tool && g.drone) {
        tools =
          B('endDrill', '退出演练') +
          B('watch', '巡城') +
          (!g.city.shield && !g.city.used ? B('screen', '防潮 −28 电') : '') +
          B('resolveDrill', '推演至退水', true)
      }
    }
  }
  if (practice) {
    showNav('')
    tip =
      '安全练习 · ' +
      {
        motion: '轻点跳跃，长按喷射，松手降落',
        swim: desktop ? '按住 W，一直游到对岸' : '向前推摇杆，一直游到对岸',
        climb: desktop ? '按住 W，沿山坡向上' : '向前推摇杆，沿山坡向上',
      }[practice.topic]
    actions = B('jump', '跳跃') + B('jet', '喷射')
    dispatch = tools = ''
    put('#info', '<strong>安全练习</strong><small>原世界已暂停</small>')
  }
  put('#more', practice ? '返回原地' : '航图')
  $('#speed').hidden = !!practice
  $('#coach button').hidden = !!practice
  put('#dispatch', dispatch)
  put('#tip', tip)
  put('#actions', actions)
  put('#tools', tools)
  $('#hud').classList.toggle('landing', !aShip && !practice && !g.mine)
  coach(g, { desktop, tool, desk, held, drill, relay, exercise: practice?.topic, bad: j && check(g, j) })
  if (!guided()) $('#beacon').hidden = true
  if (!g.mine && !aShip && !practice && !g.drone && $('#coach').hidden) {
    put(
      '#info',
      '<strong>裂谷星 · 守住桥西港</strong><small>' +
        (desktop ? '按 Tab 放飞无人机' : '点无人机勘测河谷') +
        '</small>',
    )
  }
  if (performance.now() > notice) $('#result').textContent = ''
  $('#hud').classList.toggle(
    'learning',
    !practice &&
      !flying &&
      ((!g.city && !g.voyage && !g.mine && (!g.drone || $('#coach').classList.contains('mission'))) ||
        (g.city && g.drone && !tool && !drill)),
  )
}
const keys = new Set(),
  touch = new Map()
let dx = 0,
  dz = 0,
  flying = false,
  jump = false,
  stickId,
  jetId
const zoom = (r) => {
  const p = camera()
  p.range = clamp(p.range * r, study?.boat ? 18 : g.drone || study ? 78 : 3, g.drone || study ? 1150 : 16)
}
$('#back').onclick = () => {
  $('#hud').hidden = false
  $('#back').hidden = true
}
window.onkeydown = (e) => {
  if (display.open) return
  if (menu.hidden && !study && !inspection && !e.repeat && !g.voyage?.end && !$('#hud').hidden) {
    if (e.code === 'KeyO' || (e.code === 'Escape' && !tool && !practice)) {
      e.preventDefault()
      return action('gear')
    }
    if (e.code === 'KeyE' && g.drone && !g.city && !g.scan && !g.mine) return action('scan')
    if (e.code === 'KeyC' && !g.drone) {
      Object.assign(g.p, { yaw: g.p.angle, pitch: 0.166, range: 7.82 })
      previousPose = null
      return
    }
  }
  if (inspection) {
    if (e.code === 'Escape') inspection.close()
    return
  }
  if (practice && e.code === 'Escape') return action('more')
  if (!menu.hidden && e.code !== 'Escape') return
  if (g.voyage?.end) {
    if (e.code === 'Escape') menu.hidden = true
    return
  }
  if (study) {
    if (e.code === 'Escape') finishStudy()
    return
  }
  if ((g.voyage || g.city) && g.mine && !e.repeat && menu.hidden && ['KeyT', 'KeyN'].includes(e.code)) {
    action(e.code === 'KeyT' ? 'hold' : 'next')
    return
  }
  if ((!g.city || g.mine) && e.code === 'KeyR' && !e.repeat && !$('#hud').hidden) {
    action('study')
    return
  }
  if ((e.code === 'Tab' || e.code === 'Space') && menu.hidden) e.preventDefault()
  if (e.repeat) return
  keys.add(e.code)
  if (!g.city && e.code === 'KeyE' && !tool && menu.hidden && !$('#hud').hidden && station(g) >= 0 && !g.relay)
    action('core' + station(g))
  if (e.code === 'Tab') action('fly')
  if (e.code === 'Space') jump = true
  if (e.code === 'Escape') {
    close()
    ui()
    $('#back').click()
  }
}
window.onkeyup = (e) => keys.delete(e.code)
$('#hud').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const id = b.dataset.id || b.id
  if (id === 'speed') {
    speed = speed === 1 ? 4 : speed === 4 ? 12 : 1
    if (!tool) held = false
    ui()
  } else if (id === 'jump') jump = true
  else if (id !== 'jet') action(id)
}
$('#hud').onpointerdown = (e) => {
  if (e.target.dataset.id === 'jet') {
    jetId = e.pointerId
    flying = true
    e.target.setPointerCapture(jetId)
  }
}
function stick(e) {
  const b = $('#stick').getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    z = b.top + b.height / 2 - e.clientY,
    d = Math.max(34, Math.hypot(x, z))
  dx = x / d
  dz = z / d
  $('#stick i').style.transform = 'translate(' + dx * 31 + 'px,' + -dz * 31 + 'px)'
}
$('#stick').onpointerdown = (e) => {
  stickId = e.pointerId
  e.currentTarget.setPointerCapture(stickId)
  stick(e)
}
$('#stick').onpointermove = (e) => {
  if (e.pointerId === stickId) stick(e)
}
canvas.onwheel = (e) => zoom(Math.exp(e.deltaY * 0.001))
canvas.onpointerdown = (e) => {
  if (!menu.hidden) {
    menu.hidden = true
    return
  }
  canvas.setPointerCapture(e.pointerId)
  const shape =
    !study &&
    !inspection &&
    (tool === 'dam' || tool === 'cut') &&
    Math.abs(e.clientX - innerWidth / 2) < innerWidth * 0.28 &&
    Math.abs(e.clientY - innerHeight / 2) < innerHeight * 0.25
  touch.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
    drift: 0,
    shape,
    startX: e.clientX,
    startY: e.clientY,
    z: pos?.z,
    size,
  })
}
canvas.onpointermove = (e) => {
  const a = touch.get(e.pointerId)
  if (!a) return
  const x = e.clientX,
    y = e.clientY,
    p = camera()
  if (touch.size === 1 && a.shape) {
    const dy = y - a.startY
    size = clamp(a.size - Math.round(dy / 54), 0, 2)
    if (tool === 'dam' && Math.abs(x - a.startX) > 38) pos = sites[Number(x > a.startX)]
    if (a.size !== size || a.z !== pos.z) ui()
  } else if (touch.size === 1) {
    p.yaw += turn(x - a.x, e.pointerType === 'mouse', prefs)
    p.pitch = clamp(
      p.pitch + ((y - a.y) * 0.004 * prefs.sensitivity) / 100,
      study?.boat ? 0.175 : g.drone || study ? 0.36 : -0.58,
      1.49,
    )
  } else {
    const b = [...touch.values()].find((b) => a !== b)
    zoom(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, Math.hypot(b.x - x, b.y - y)))
    a.drift = b.drift = 20
  }
  a.drift += Math.hypot(x - a.x, y - a.y)
  a.x = x
  a.y = y
}
window.onpointerup = window.onpointercancel = (e) => {
  const i = e.pointerId,
    a = touch.get(i)
  if (stickId === i) {
    dx = dz = 0
    stickId = null
    $('#stick i').style.transform = ''
  }
  if (jetId === i) flying = false
  if (inspection) {
    if (e.type === 'pointerup' && a && a.drift < 9) inspection.tap(a.x, a.y)
    touch.delete(i)
    return
  }
  if (!study && e.type === 'pointerup' && a && g.drone && a.drift < 9 && stats) {
    const pt = stats.pick((a.x * canvas.width) / innerWidth, (a.y * canvas.height) / innerHeight)
    if (pt && choose()) {
      if (relay) {
        via = pt
        relay = false
      } else pos = tool === 'dam' ? sites[Number(pt.z > 178)] : pt
      ui()
    } else if (pt && g.city) tapCity(pt, a.x, a.y)
    else if (pt) focus(pt, g.d.range)
  }
  touch.delete(i)
}
function resetInputs() {
  keys.clear()
  flying = jump = false
  touch.clear()
  dx = dz = 0
  stickId = null
  $('#stick i').style.transform = ''
}
function reset() {
  resetInputs()
  save()
}
window.onblur = reset
window.onpagehide = reset
function update() {
  if (display.open) return
  if (inspection) return inspection.advance(50)
  if (study) {
    study.step()
    return
  }
  const v = {
    x: dx + keys.has('KeyD') - keys.has('KeyA'),
    z: dz + keys.has('KeyW') - keys.has('KeyS'),
    fly: flying || keys.has('KeyF'),
    jump,
    run: keys.has('ShiftLeft') || Math.hypot(dx, dz) > 0.78,
  }
  const wave = g.wave
  if (g.city) {
    const c = g.city
    if (held || tool || !menu.hidden) {
      if (g.drone && (v.x || v.z)) moveCameraOnly(g, v)
      return
    }
    if (!g.mine) {
      if (g.drone) moveCameraOnly(g, v)
      return
    }
    for (let i = 0; i < speed; i++) {
      const event = cityEvent(g, i ? null : v)
      jump = false
      if (c.opened && g.tick === c.opened + 129) {
        tool = 'triumph'
        held = true
        save()
        ui()
        break
      }
      if (event) {
        if (speed > 1 || g.wave !== wave) held = true
        tell(event)
        save()
        ui()
        break
      }
    }
    return
  }
  if (g.voyage) {
    const a = g.voyage
    if (a.end === 'launch') {
      tick(g, null)
      if (a.end === 'orbit') {
        record(records, g)
        ui()
        save()
      }
      return
    }
    if (held || tool || a.end || !menu.hidden) {
      if (!a.end && g.drone && (v.x || v.z)) moveCameraOnly(g, v)
      return
    }
    for (let i = 0; i < (g.mine ? speed : 1); i++) {
      const event = stepChapter(g, i ? null : v)
      jump = false
      if (event) {
        if (speed > 1) held = true
        afterEvent(event, wave)
        ui()
        break
      }
    }
    return
  }
  tick(g, v)
  jump = false
  for (let i = 1; i < speed && g.mine; i++) tick(g, null)
  if (g.wave !== wave) {
    const r = g.report[0]
    speed = 1
    tell(
      '第 ' +
        r.wave +
        ' 汛结束　峰值 ' +
        r.peak +
        ' m\n' +
        (r.evac ? r.evac + ' 户转移 · 损失 ' + r.loss + ' 粮' : '港区安然无恙 · 粮食全部保住') +
        (r.partner == null ? '' : '\n' + contribution(r)) +
        '\n新一汛 · 航图可调度三镇',
    )
    save()
  }
}
canvas.addEventListener('webglcontextlost', () => {
  save()
  fail('图形上下文已丢失')
})
function fail(e) {
  $('#result').textContent = '画面中断 · ' + String(e).slice(0, 85)
  $('#result').appendChild(
    Object.assign(document.createElement('button'), {
      textContent: '用 WebGL2 重载',
      onclick: () => (location.search = '?backend=webgl2'),
    }),
  )
}
async function main() {
  const dev = await device(canvas, q.get('backend'), fail, field())
  backend = dev.name
  const render = renderer(dev)
  const steady = matchMedia('(prefers-reduced-motion: reduce)')
  function draw(alpha = 1) {
    const [w, h] = display.dimensions()
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    if (inspection) {
      const scene = inspection.scene()
      stats = render(scene, w, h, {
        key: ['watch', revision, scene.key, scene.wall?.h, scene.dig, scene.job?.type, scene.works.length].join(
          ':',
        ),
        steady: true,
        fixedAim: aimCity(scene),
        draft: inspection.draft(scene),
        preview: null,
      })
      inspection.pins(stats, canvas)
      return { backend, calls: stats.calls, triangles: stats.triangles, tiles: stats.tiles }
    }
    const preview = study ? null : choose()
    const scene = study
      ? study.scene()
      : g.voyage?.lift || g.voyage?.end === 'launch'
        ? pursuit(g, steady.matches)
        : inBetween(g, previousPose, alpha)
    stats = render(scene, w, h, {
      owner: g,
      shoulder: prefs.shoulder,
      key: [
        revision,
        study?.index,
        scene.city
          ? [scene.mine?.x, scene.wall?.z, scene.wall?.h, scene.dig, scene.job?.type, scene.works.length]
          : scene.key,
      ].join(':'),
      steady: steady.matches || speed > 1 || !!study,
      fixedAim: study?.aimHeight ?? padAim(scene) ?? aimCity(scene),
      draft:
        g.city &&
        !study &&
        (tool === 'design' || tool === 'district' || tool === 'pattern' || tool === 'utilities')
          ? {
              plot: desk.plot,
              options: tool === 'design' || tool === 'pattern' ? desk.options : [],
              service:
                tool === 'utilities'
                  ? { type: desk.service, targets: serviceArea(g.city, desk.plot, desk.service) }
                  : null,
              sites: tool === 'pattern' ? desk.sites : null,
              kind: tool === 'design' || tool === 'pattern' ? desk.kind : null,
              invalid: (tool === 'design' || tool === 'pattern') && desk.invalid,
            }
          : null,
      preview,
      invalid: preview && check(g, preview),
    })
    let pins = ''
    if (!study && g.city && !choose()) pins = cityPins(g)
    else if (!study && g.drone && (g.scan || guided()) && !g.voyage?.end) {
      const used = []
      for (const p of g.mine
        ? [...towns, sites[g.voyage?.chart === 1 ? 1 : 0], sites[2], wreck, g.mine]
        : g.voyage
          ? quarry
          : g.scan
            ? [...quarry, towns[0]]
            : [towns[0]]) {
        const a = stats.project(p.x, Math.max(land(p.x, p.z) + 24, p.type === 'dam' ? 65 : 18), p.z)
        if (!a) continue
        const x = (a[0] * innerWidth) / w,
          y = (a[1] * innerHeight) / h
        if (
          x < 40 ||
          x > innerWidth - 40 ||
          y < 109 ||
          y > innerHeight - 130 ||
          used.some((b) => Math.abs(x - b.x) < 100 && Math.abs(y - b.y) < 36)
        )
          continue
        used.push({ x, y })
        const name = !g.mine && !g.voyage && quarry.includes(p) ? (p === quarry[0] ? '西矿' : '东矿') : p.title
        const top =
          !g.mine && !g.voyage && x < 390 && y < 232 && !$('#coach').hidden
            ? Math.min(224, innerHeight - 116)
            : y
        pins += '<b style="left:' + Math.round(x) + 'px;top:' + Math.round(top) + 'px">' + name + '</b>'
      }
    }
    put('#markers', pins)
    if (guided()) {
      const button = $('#beacon')
      const proj = g.drone ? stats.project(0, 12, 100) : stats.dronePin
      const x = proj?.[0] / w,
        y = proj?.[1] / h
      // Reserve space for the objective, controls and the hero's face.
      const nearPilot = !g.drone && Math.abs(x - 0.5) * innerWidth < 74
      const hide =
        !proj ||
        x * innerWidth < 72 ||
        (1 - x) * innerWidth < 72 ||
        y * innerHeight < (x * innerWidth < 410 ? 228 : 123) ||
        y * innerHeight > innerHeight - 112 ||
        nearPilot ||
        innerHeight < 480
      if (button.hidden !== hide) button.hidden = hide
      if (!hide) {
        const caption = g.drone ? '扫描山谷' : '勘测河谷'
        if (button.textContent !== caption) button.textContent = caption
        button.style.left = x * 100 + '%'
        button.style.top = y * 100 + '%'
      }
    }
    return { backend, calls: stats.calls, triangles: stats.triangles, tiles: stats.tiles }
  }
  ui()
  if (lab) {
    window.lab = {
      draw,
      action,
      get marks() {
        return marks
      },
      get g() {
        return g
      },
      advance(n) {
        for (let i = 0; i < n; i++) {
          update()
          observe(g)
        }
        ui()
      },
    }
    return
  }
  let prev = 0,
    last = 0,
    debt = 0,
    wasPaused = true,
    auto = 0,
    frozen = ''
  document.addEventListener('visibilitychange', () => {
    wasPaused = true
    clock.pause()
    resetInputs()
  })
  function loop(now) {
    requestAnimationFrame(loop)
    if (document.hidden || !menu.hidden || display.open) {
      prev = now
      wasPaused = true
      clock.pause()
      return
    }
    if (wasPaused) {
      prev = now
      wasPaused = false
    }
    if (!clock.due(now, prefs.limit)) return
    if (inspection) {
      inspection.advance(Math.min(now - prev, 120))
      const { yaw, pitch, x, z, range } = inspection.d
      const tag = [
        'watch',
        revision,
        inspection.change,
        x,
        z,
        yaw,
        pitch,
        range,
        innerWidth,
        innerHeight,
        devicePixelRatio,
      ].join('/')
      if (frozen !== tag) draw()
      frozen = tag
      prev = now
      return
    }
    const delta = now - prev
    prev = now
    debt += Math.min(delta, 210)
    while (debt >= 50) {
      previousPose = study || speed !== 1 ? null : remember(g)
      update()
      observe(g)
      debt -= 50
    }
    if (study && !study.playing) {
      const { yaw, pitch, x, z, range } = study.d
      const tag = [
        revision,
        study.index,
        study.change,
        study.scene().tick,
        x,
        z,
        yaw,
        pitch,
        range,
        innerWidth,
        innerHeight,
        devicePixelRatio,
      ].join('/')
      if (frozen !== tag) draw()
      frozen = tag
      return
    }
    if (
      !study &&
      (g.voyage || g.city) &&
      g.voyage?.end !== 'launch' &&
      (held || tool || g.voyage?.end || (g.city && !g.mine))
    ) {
      if (notice && now > notice) {
        $('#result').textContent = ''
        notice = 0
      }
      const c = camera()
      const tag = [
        'stop',
        revision,
        g.drone,
        g.key,
        g.tick,
        g.gate,
        g.pause,
        g.relay?.town,
        g.voyage?.mode,
        g.voyage?.fuel,
        g.voyage?.drops,
        desk.kind,
        desk.turn,
        desk.service,
        desk.run,
        !!desk.trial,
        desk.plot?.q,
        desk.plot?.r,
        tool,
        pos?.x,
        pos?.z,
        size,
        via?.x,
        via?.z,
        c.x,
        c.z,
        c.yaw,
        c.pitch,
        c.range,
        innerWidth,
        innerHeight,
        devicePixelRatio,
      ].join('/')
      if (frozen !== tag) {
        ui()
        draw()
        display.stats(true)
        clock.pause(true)
      }
      frozen = tag
      return
    }
    if (frozen) display.stats()
    frozen = ''
    if (now - last > 165) {
      ui()
      last = now
    }
    if (!study && now - auto > 9000) {
      save()
      auto = now
    }
    if (dev.busy?.()) return
    draw(debt / 50)
    if (clock.present(now, prefs) || !clock.fps) display.stats()
  }
  requestAnimationFrame(loop)
}
main().catch((e) => {
  console.error(e)
  fail(e)
})
