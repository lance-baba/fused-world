import { displayKey, preferences, resolution } from './display.js'

export function settings({ desktop, clock, canvas, backend, reset, apply }) {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(displayKey))
  } catch {}
  const profile = preferences(saved, !desktop)
  const panel = document.querySelector('#settings')
  const $ = (query) => panel.querySelector(query)
  const meter = document.querySelector('#meter')
  const range = $('input[type=range]')
  const buttons = [...panel.querySelectorAll('[data-option]')]
  let prior,
    persisted = true
  const dimensions = () =>
    resolution(innerWidth, innerHeight, devicePixelRatio, profile.quality, clock.scale, !desktop)
  function refresh() {
    for (const b of buttons)
      b.setAttribute('aria-pressed', String(b.value === String(profile[b.dataset.option])))
    for (const el of panel.querySelectorAll('input[type=checkbox]')) el.checked = profile[el.name]
    range.value = profile.sensitivity
    $('output').textContent = profile.sensitivity + '%'
    const [w, h] = dimensions()
    $('.qualityHint').textContent =
      w +
      ' × ' +
      h +
      '　' +
      { low: '优先减轻绘制负担', normal: '固定分辨率上限', auto: '随负载调整清晰度', high: '优先保留远景细节' }[
        profile.quality
      ]
    $('.status').textContent = persisted ? '已自动保存' : '本次生效，浏览器未能保存'
    $('.readout').textContent = backend() + '　' + (prior ? prior.toFixed(1) + ' FPS · 打开前' : '游戏已暂停')
  }
  function stats(idle = false) {
    meter.hidden = !profile.meter
    if (profile.meter) {
      const fps = idle ? '已暂停' : clock.fps ? clock.fps.toFixed(1) + ' FPS' : '采样中'
      const s = backend() + '　' + fps + '　' + canvas.width + ' × ' + canvas.height
      if (meter.textContent !== s) meter.textContent = s
    }
  }
  function change(key, value) {
    if (key === 'defaults') Object.assign(profile, preferences(null, !desktop))
    else profile[key] = value
    try {
      localStorage.setItem(displayKey, JSON.stringify(profile))
      persisted = true
    } catch {
      persisted = false
    }
    if (['limit', 'quality', 'defaults'].includes(key)) clock.reset()
    refresh()
    stats(true)
  }
  for (const b of buttons)
    b.onclick = () => change(b.dataset.option, b.dataset.option === 'quality' ? b.value : JSON.parse(b.value))
  range.oninput = () => change('sensitivity', Number(range.value))
  for (const el of panel.querySelectorAll('input[type=checkbox]'))
    el.onchange = () => change(el.name, el.checked)
  $('[data-defaults]').onclick = () => change('defaults')
  function close() {
    if (!panel.open) return
    panel.close()
    reset()
    apply()
  }
  $('[data-done]').onclick = close
  panel.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  panel.onclick = (e) => {
    if (e.target === panel) close()
  }
  return {
    profile,
    dimensions,
    stats,
    get open() {
      return panel.open
    },
    close,
    show() {
      if (panel.open) return
      reset()
      prior = clock.fps
      clock.pause()
      refresh()
      panel.showModal()
      $('section').scrollTop = 0
    },
  }
}
