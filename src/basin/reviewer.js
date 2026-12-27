// Read-only player for the public recordings. No storage and no game input.
import { device } from '../view/device.js'
import { scene } from './scene.js'
import { Passage } from './trail.js'
import { bell, dist } from './world.js'
const el = (id) => document.getElementById(id)
const canvas = el('view'),
  menu = el('stories'),
  status = el('status'),
  bar = el('time')
async function play() {
  const dev = await device(canvas, new URLSearchParams(location.search).get('backend'), () => {
    status.textContent = '画面已断开，请刷新'
  })
  const draw = scene(dev, 42)
  const stories = JSON.parse(el('trails').textContent)
  const titles = {
    'route-entry': '南坡 · 初来',
    'route-straight': '南坡 · 靠左直行',
    'route-backtrack': '南坡 · 回头找路',
    'route-swim': '游过桥底',
    cart: '禾音的谷车',
    second: '第二波来水',
    dry: '双闸守城',
    flood: '同镜头 · 漫堤',
    sown: '南坡播种',
    flight: '四汛 · 最后一程',
  }
  for (const [key, title] of Object.entries(titles)) menu.add(new Option(title, key))
  let game, n, cmd, record, paused, clock, last, dirty
  function start() {
    record = stories[menu.value]
    status.textContent = '准备回放'
    status.dataset.checked = ''
    game = new Passage(record.seed, record.creative)
    n = clock = 0
    cmd = {}
    dirty = true
    paused = false
    last = performance.now()
    el('toggle').textContent = '暂停'
  }
  menu.onchange = start
  el('reset').onclick = start
  el('toggle').onclick = () => {
    if (game.g.tick === record.end) return start()
    paused = !paused
    el('toggle').textContent = paused ? '播放' : '暂停'
  }
  function run(now) {
    if (document.hidden) {
      last = now
      requestAnimationFrame(run)
      return
    }
    if (!paused) {
      clock += Math.max(0, Math.min(0.25, (now - last) / 1000)) * 60 * Number(el('speed').value)
      const goal = Math.min(record.end, Math.floor(clock))
      while (game.g.tick < goal) {
        const v = record.track[n]
        if (v?.[0] === game.g.tick) {
          n++
          cmd = {
            x: v[1],
            z: v[2],
            yaw: v[3],
            pitch: v[4],
            range: v[5],
            run: v[6],
            jump: v[7],
            use: v[8] === 1,
            weather: v[8] === 2,
            place: v.length === 12 ? v.slice(9) : null,
          }
        }
        game.drive(cmd)
        dirty = true
      }
    }
    last = now
    if (dirty) {
      const g = game.g
      draw(g, canvas.width, canvas.height)
      bar.value = g.tick / record.end
      status.textContent =
        (g.tick / 60).toFixed(1) +
        ' 秒　' +
        (g.live
          ? '汛中 ' + Math.floor(g.clock) + ' 秒'
          : g.met
            ? '已找到铜钟'
            : (g.p.swim ? '游泳中 · ' : '') + '铜钟 ' + Math.round(dist(g.p, bell)) + ' m')
      if (g.tick === record.end) {
        paused = true
        el('toggle').textContent = '重播'
        const valid = JSON.stringify(game.export()) === JSON.stringify(record)
        status.textContent += valid ? '　✓ 已复算' : '　复算不符'
        if (!valid) throw Error('Replay mismatch')
        status.dataset.checked = menu.value
      }
      dirty = false
    }
    requestAnimationFrame(run)
  }
  window.onresize = () => {
    const scale = Math.min(devicePixelRatio, 1.5, 1280 / Math.max(innerWidth, innerHeight))
    canvas.width = Math.round(innerWidth * scale)
    canvas.height = Math.round(innerHeight * scale)
    dirty = true
  }
  window.onresize()
  start()
  requestAnimationFrame(run)
}
play().catch((e) => (status.textContent = e.message))
