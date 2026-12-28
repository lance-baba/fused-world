import { patrol } from './watch.js'
import { catalog, platform, maxBlocks } from './frontier.js'
import { topOf } from './skyline.js'

const btn = (id, text) => '<button data-id="patrol-' + id + '">' + text + '</button>'
const min = Math.min,
  max = Math.max
const crestGraph = (frames) => {
  const height = max(1, ...frames.map((f) => f.level))
  const line = frames
    .map((f, i) => [(1000 * i) / (frames.length - 1), 35 - (32 * f.level) / height].map(Math.round).join(','))
    .join(' ')
  return (
    '<svg viewBox="0 0 1000 38" preserveAspectRatio="none" aria-hidden="true"><g></g><polygon fill="#70dace36" points="0,38 ' +
    line +
    ' 1000,38"/><polyline points="' +
    line +
    '" stroke="#81dcce" vector-effect="non-scaling-stroke" stroke-width="1.6" fill="none"/></svg>'
  )
}
const change = (a, b) => (a === b ? String(a) : a + ' → ' + b)

export function openWatch(g, selected, finish) {
  const root = document.querySelector('#watch')
  const $ = (s) => root.querySelector(s)
  const control = (id) => $('[data-id="patrol-' + id + '"]')
  const session = patrol(g),
    { base, route } = session
  const nodes = g.city.nodes
  let i = selected >= 0 ? selected : (route[0] ?? min(1, nodes.length - 1))
  let option,
    current = base,
    sites,
    raise,
    site = 0,
    all = false,
    step = base.crest,
    cached,
    playing = false,
    elapsed = 0,
    touched = false,
    hits = []
  const d = { ...g.d, framed: null, yaw: 0.18, pitch: 1.01 }
  root.innerHTML = `
    <div class="targets" aria-hidden="true"></div>
    <header>
      <div>${btn('back', '‹ 返回')}<strong>第 ${g.wave} 汛 · 预演</strong>${btn('all', '全城')}${btn('next', '下一处')}</div>
      <div class="totals" role="status"></div>
    </header>
    <footer>
      <div class="focus"></div>
      <div class="tide">
        <button data-id="patrol-play" aria-label="播放汛情" aria-pressed="false"><i></i></button>
        <output></output>
        <label>${crestGraph(base.frames)}<span></span><input type="range" aria-label="拖动查看洪水" min="0" max="${base.frames.length - 1}"></label>
        ${btn('peak', '洪峰')}
      </div>
      <div class="plans">${btn('base', '原状')}${btn('raise', '垫高')}${btn('levee', '潮墙')}${btn('move', '换址')}</div>
      <div class="decision"><small></small>${btn('confirm', '确认')}</div>
    </footer>`
  const slider = $('input')
  const next = control('next')
  const panel = $('footer')
  const api = {
    d,
    change: 0,
    advance(ms) {
      if (!playing) return
      elapsed += ms
      if (elapsed < 120) return
      elapsed %= 120
      seek(min(current.frames.length - 1, step + 2))
      if (step === current.frames.length - 1) play(false)
    },
    scene() {
      cached = current.seek(step, cached)
      const n = nodes[i]
      const shift = innerHeight <= 480 && innerWidth >= 580
      const offset = shift ? (min(innerWidth * 0.26, 154) / innerHeight) * 0.91 * d.range : 0
      const lift = shift ? 0 : min(0.21, (66 / innerHeight) * 1.6) * d.range
      const x = d.x + Math.cos(d.yaw) * offset - Math.sin(d.yaw) * lift
      const z = d.z - Math.sin(d.yaw) * offset - Math.cos(d.yaw) * lift
      return {
        ...cached,
        drone: true,
        d: { ...d, x, z, framed: { x, z, y: all ? 16 : max(cached.level, n.y) + 8 } },
      }
    },
    draft(scene) {
      return { plot: scene.city.nodes[option?.order.kind === 'levee' ? nodes.length : i], options: [] }
    },
    pins(stats, canvas) {
      const c = cached.city
      const target = c.nodes[i],
        first = current.first[i],
        when = cached.tick - g.tick
      const toFlood = first > when ? Math.ceil((first - when) / 20) : 0
      const title = $('.focus strong')
      title.textContent =
        catalog[target.kind][0] + (target.kind === 'home' ? ' · ' + target.people + ' 户' : '')
      const status = $('.focus span')
      const rescued = base.wet[i] && !current.wet[i]
      status.className = target.wetNow || toFlood ? 'flood' : !target.linked ? 'cut' : 'saved'
      status.textContent =
        (target.wetNow
          ? '受淹'
          : !target.linked
            ? '断联'
            : toFlood
              ? '再过 ' + toFlood + ' 秒受淹'
              : rescued
                ? '免于受淹'
                : first < 0
                  ? '保持干燥'
                  : '已退水') +
        (target.away ? ' · 避险 ' + target.away + ' 户' : rescued && !target.linked ? ' · 未进水' : '')
      hits = []
      const keys = [i]
      if (option?.order.kind === 'levee') keys.push(nodes.length)
      for (const j of route) if (j !== i) keys.push(j)
      for (let j = 0; j < nodes.length; j++) if (j !== i && !base.wet[j] && !base.cut[j]) keys.push(j)
      const labels = [],
        top = $('header').getBoundingClientRect(),
        bottom = panel.getBoundingClientRect()
      for (const j of keys) {
        const n = c.nodes[j],
          isSite = j === nodes.length
        const p = stats.project(n.x, max(platform(c, n) + topOf(c, n) * 0.57, cached.level + 2), n.z)
        if (!p) continue
        const x = Math.round((p[0] * innerWidth) / canvas.width),
          y = Math.round((p[1] * innerHeight) / canvas.height)
        if (
          x < 7 ||
          x > innerWidth - 7 ||
          y < 10 ||
          y > innerHeight - 10 ||
          (y < top.bottom + 12 && x < top.right + 6 && x > top.left - 6) ||
          (y > bottom.top - 12 && x > bottom.left - 8 && x < bottom.right + 8)
        )
          continue
        if (!isSite) hits.push({ x, y, j })
        const color = isSite
          ? 'site'
          : current.wet[j]
            ? 'flood'
            : base.wet[j]
              ? 'saved'
              : current.cut[j]
                ? 'cut'
                : 'ok'
        if (color === 'ok' && j !== i) continue
        const key = j === i || isSite
        if (
          !key &&
          labels.some((t) => Math.abs(x - t.x) < (t.key ? 48 : 19) && Math.abs(y - t.y) < (t.key ? 32 : 20))
        )
          continue
        const title = key ? '<em>' + catalog[n.kind][0] + '</em>' : ''
        labels.push({
          x,
          y,
          key,
          html:
            '<span data-node="' +
            j +
            '" class="' +
            color +
            (color === 'flood' && !n.wetNow ? ' future' : '') +
            (key ? ' focusPin' : '') +
            '" style="left:' +
            x +
            'px;top:' +
            y +
            'px"><i></i>' +
            title +
            '</span>',
        })
      }
      $('.targets').innerHTML = labels.map((l) => l.html).join('')
    },
    tap(x, y) {
      let pick = null,
        distance = 25
      for (const hit of hits) {
        const r = Math.hypot(hit.x - x, hit.y - y)
        if (r < distance) {
          pick = hit.j
          distance = r
        }
      }
      if (pick != null && (pick !== i || all)) select(pick)
    },
    close(message) {
      root.hidden = true
      root.innerHTML = ''
      root.onclick = null
      finish(
        message,
        touched || !!message,
        message && (option.order.kind === 'levee' ? nodes.at(-1) : nodes[i]),
      )
    },
  }
  function play(on) {
    playing = on
    elapsed = 0
    control('play').setAttribute('aria-pressed', String(on))
    control('play').setAttribute('aria-label', on ? '暂停汛情' : '播放汛情')
  }
  function seek(t) {
    step = t
    slider.value = t
    const f = current.frames[t],
      s = Math.ceil((f.tick - g.tick) / 20)
    const time = t === 0 ? '当前' : t === current.frames.length - 1 ? '退水' : '+' + s + ' 秒'
    $('output').innerHTML = '<b>' + time + '</b>' + f.level.toFixed(1) + ' 米'
    slider.setAttribute('aria-valuetext', time + '，水位 ' + f.level.toFixed(1) + ' 米')
    $('.tide span').style.left = (t / (current.frames.length - 1)) * 100 + '%'
    api.change++
  }
  function center() {
    const n = nodes[i]
    const xs = nodes.map((p) => p.x),
      zs = nodes.map((p) => p.z)
    const radius = max(max(...xs) - min(...xs), max(...zs) - min(...zs))
    d.x = all ? (max(...xs) + min(...xs)) / 2 : n.x
    d.z = all ? (max(...zs) + min(...zs)) / 2 : n.z
    d.range = all
      ? min(1150, max(265, radius * (innerWidth < innerHeight ? 1.68 : 1.48)))
      : innerHeight <= 480
        ? 153
        : 174
    control('all').textContent = all ? '近看' : '全城'
    api.change++
  }
  function select(j) {
    i = j
    ;({ sites, raise } = session.options(i))
    site = 0
    all = false
    center()
    tryIt()
  }
  function tryIt(choice) {
    play(false)
    cached = null
    const result = session.tryOrder(choice)
    if (choice && !result.error) touched = true
    option = result.error ? null : choice
    current = result.error ? base : result
    const wall = option?.order.kind === 'levee'
    const index = route.indexOf(i)
    // The red bands show every flood interval, including a second peak.
    // Keep the original risk faintly visible when comparing a construction plan.
    const bands = (times, color) => {
      const total = base.frames.at(-1).tick - g.tick
      let html = ''
      for (let j = 0; j < times.length; j += 2) {
        const start = times[j],
          end = times[j + 1] ?? total
        html +=
          '<rect fill="' +
          color +
          '" x="' +
          (1000 * start) / total +
          '" y="0" width="' +
          max(1, (1000 * (end - start)) / total) +
          '" height="38"/>'
      }
      return html
    }
    $('.tide g').innerHTML =
      (option ? bands(base.intervals[i], '#8bbaca1a') : '') + bands(current.intervals[i], '#ff896149')
    $('.focus').innerHTML =
      '<strong></strong><span></span><small>' +
      (index >= 0 ? index + 1 + ' / ' + route.length : '点选街区') +
      '</small>'
    $('.totals').innerHTML =
      '<span>最多受淹 <b>' +
      change(base.off, current.off) +
      '</b> 区</span><span>累计转移 <b>' +
      change(base.moved, current.moved) +
      '</b> 户</span>'
    control('move').disabled = !wall || sites.length < 2
    control('move').textContent = wall ? '换址 ' + (site + 1) + '/' + sites.length : '换址'
    for (const id of ['raise', 'base', 'levee'])
      control(id).setAttribute('aria-pressed', String((wall ? 'levee' : option ? 'raise' : 'base') === id))
    const confirm = control('confirm')
    confirm.disabled = !option
    confirm.textContent = option ? '修建 · ' + option.cost + ' 石' : '有 ' + Math.floor(g.stock) + ' 石'
    const protectedCount = base.wet.reduce((sum, w, j) => sum + Number(w && !current.wet[j]), 0)
    $('.decision small').textContent =
      result.error ||
      (option
        ? (protectedCount
            ? '保住 ' + protectedCount + ' 区'
            : current.moved < base.moved
              ? '少转移 ' + (base.moved - current.moved) + ' 户'
              : '受淹区未减少') +
          ' · 安置 ' +
          change(base.aid, current.aid) +
          ' 粮'
        : route.length
          ? '拖动水位线 · 红段受淹 · 黄点断联'
          : '暂无险情 · 拖动水位线看变化')
    next.disabled = route.length === 0 || (route.length === 1 && index === 0)
    seek(step)
  }
  root.onclick = (e) => {
    const id = e.target.closest('button')?.dataset.id
    if (id === 'patrol-back') return api.close()
    if (id === 'patrol-next') select(route[(route.indexOf(i) + 1) % route.length])
    if (id === 'patrol-all') {
      all = !all
      center()
    }
    if (id === 'patrol-base') tryIt()
    if (id === 'patrol-play') {
      if (!playing && (step === current.frames.length - 1 || (step === current.crest && !touched))) {
        // Skip the long dry season, keep a few seconds before the first risk.
        const start = base.first[i] >= 0 ? base.first[i] / 20 : base.crest - 56
        seek(max(0, Math.floor(start) - 8))
      }
      touched = true
      play(!playing)
    }
    if (id === 'patrol-peak') {
      play(false)
      touched = true
      seek(current.crest)
    }
    if (id === 'patrol-raise') tryIt(raise)
    if (id === 'patrol-levee')
      tryIt(sites[site] || { reason: nodes.length >= maxBlocks ? '城区已满 · 试试垫高' : '周围没有可建的空地' })
    if (id === 'patrol-move') {
      site = (site + 1) % sites.length
      tryIt(sites[site])
    }
    if (id === 'patrol-confirm' && option) {
      const error = session.confirm()
      if (error) $('.decision small').textContent = error
      else
        api.close(
          (option.order.kind === 'levee' ? '潮墙已落成' : catalog[nodes[i].kind][0] + '已垫高') +
            ' · 预计转移 ' +
            current.moved +
            ' 户',
        )
    }
  }
  slider.onpointerdown = () => play(false)
  slider.oninput = () => {
    play(false)
    touched = true
    seek(Number(slider.value))
  }
  root.hidden = false
  select(i)
  return api
}
