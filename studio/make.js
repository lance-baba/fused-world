// Workstation tool. Takes contain no paths, commands, executable code or voices.
// This program never opens a server beyond loopback and never uploads a take.
import fs from 'node:fs'
import { resolve, join } from 'node:path'
import { spawnSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { Session } from '../src/core/session.js'
import { RATE, LEGACY, names } from '../src/core/basin.js'
import { temperament } from '../src/core/mind.js'
import { kin, craft, familyOf, familyName } from '../src/core/life.js'
const [op, file, folder, ...argv] = process.argv.slice(2)
const option = (key, d) => (argv.includes('--' + key) ? argv[argv.indexOf('--' + key) + 1] : d)
function requireThat(ok, message) {
  if (!ok) throw Error(message)
}
const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace('.', ',')
function plan(take) {
  const start = Number(option('start', 0)),
    end = Number(option('end', take.end / RATE))
  requireThat(
    start >= 0 && end <= take.end / RATE && end > start && end - start < 86400,
    '检查起止秒，单段须短于 24 小时',
  )
  const fps = Number(option('fps', 30)),
    width = Number(option('width', 1920)),
    height = Number(option('height', 1080))
  const who = Number(option('person', -1)),
    story = Number(option('story', who)),
    view = option('view', 'recorded')
  requireThat(Number.isInteger(story) && story >= -1 && story < 24, '检查家书的居民编号 0 至 23')
  requireThat(
    [fps, width, height, who].every(Number.isInteger) &&
      fps > 0 &&
      fps <= 60 &&
      width >= 240 &&
      height >= 240 &&
      width <= 3840 &&
      height <= 3840 &&
      !(width % 2 || height % 2),
    '帧率须为 1 至 60，边长须是 240 至 3840 的偶数',
  )
  requireThat(
    ['recorded', 'valley', 'orbit', 'player'].includes(view) && who >= -1 && who < 24,
    '检查镜头或居民编号 0 至 23',
  )
  if (view === 'player')
    requireThat(take.pilot && who < 0, '玩家操作镜头需要 AI 试玩录制包，不能叠加居民跟拍')
  return { version: take.version, start, end, fps, width, height, view, who, story, seed: take.seed }
}
// Export the lives as they were at the cut, including references back to
// specific evidence. Keep unfilmed context out of the clip's factual captions.
function profiles(run, cut, path, facts) {
  const state = run.at(Math.ceil(cut.end * RATE) - 1)
  if (!state.life) return
  const relationships = state.life.people.map((p, i) => ({
    id: i,
    name: names[i],
    family: familyName(familyOf(i)),
    role: kin(i),
    work: craft(i),
    ...(state.minds ? { feeling: temperament(state.minds[i]) } : {}),
    completed: p.work,
    meetings: p.meet,
    neighbour: p.close < 0 ? null : names[p.close],
    personal: facts.filter((e) => e.person === i || e.cast?.includes(i)).map((e) => e.id),
    familyEvents: facts.filter((e) => e.family === familyOf(i) || e.host === familyOf(i)).map((e) => e.id),
  }))
  const previous = run.events.filter((e) => e.tick < cut.start * RATE)
  const related = new Set(facts.map((e) => e.cause))
  const recall = new Set(facts.map((e) => e.welcome?.remember))
  // Link the actual delivery for a thank-you. Different villagers may have
  // worked on the same house, and a plot can be reused after a move.
  for (const e of facts.filter((e) => e.type === 'gift')) {
    const house = run.events.find((a) => a.id === e.cause)
    if (house)
      for (const d of previous)
        if (
          d.type === 'deliver' &&
          d.person === e.cast[1] &&
          d.plot === house.plot &&
          house.logs.includes(d.log)
        )
          related.add(d.id)
  }
  const earlier = previous.filter((e) => related.has(e.id) || (recall.has(e.tick) && e.cast))
  fs.writeFileSync(
    path('people.json'),
    JSON.stringify({ tick: state.tick, since: state.since, relationships, earlier }, null, 2),
  )
}
function draft(run, take, cut, path) {
  const facts = take.events.filter((e) => e.tick >= cut.start * RATE && e.tick < cut.end * RATE)
  if (take.version !== LEGACY) profiles(run, cut, path, facts)
  const lines = ['片内秒,世界步,事件编号,类别,居民编号,木材编号,现场记录']
  let srt = '',
    i = 0,
    next = 0
  for (const e of facts) {
    let t = e.tick / RATE - cut.start
    lines.push(
      [
        t.toFixed(2),
        e.tick,
        e.id,
        e.type,
        e.person ?? e.cast?.join('|') ?? '',
        e.log ?? e.logs?.join('|') ?? '',
        e.text,
      ].join(','),
    )
    // Keep the whole timeline for the editor. A resident cut only gets cues
    // the resident experienced, plus changes affecting their own address.
    const focused = take.version !== LEGACY && cut.story >= 0
    if (
      focused &&
      !(
        e.cast?.includes(cut.story) ||
        e.person === cut.story ||
        (['built', 'flood'].includes(e.type) && e.family === familyOf(cut.story))
      )
    )
      continue
    if (
      t < next ||
      (!focused && ['store', 'deliver', 'cut', 'river'].includes(e.type)) ||
      cut.end - cut.start - t < 0.5
    )
      continue
    const finish = Math.min(t + 2.9, cut.end - cut.start)
    srt += ++i + '\n' + stamp(t) + ' --> ' + stamp(finish) + '\n' + e.text + '\n\n'
    next = finish
  }
  fs.writeFileSync(path('events.csv'), '\ufeff' + lines.join('\r\n'))
  fs.writeFileSync(path('timeline.json'), JSON.stringify({ cut, facts }, null, 2))
  fs.writeFileSync(path('guide.srt'), srt)
  if (take.pilot) {
    // Subjective reactions are kept out of the factual event feed.
    const { profile, version, variation, decisions } = take.pilot
    const actions = decisions.filter((d) => d.tick >= cut.start * RATE && d.tick < cut.end * RATE)
    const moments = actions.filter((d) => d.reply.note)
    const reactions = []
    for (const [i, d] of moments.entries()) {
      const start = d.tick / RATE - cut.start
      const end = Math.min(
        start + 3.4,
        (moments[i + 1]?.tick ?? take.end) / RATE - cut.start,
        cut.end - cut.start,
      )
      if (end - start >= 0.5)
        reactions.push(
          reactions.length + 1 + '\n' + stamp(start) + ' --> ' + stamp(end) + '\n' + d.reply.note + '\n',
        )
    }
    const record = actions.map((d) => ({ second: d.tick / RATE - cut.start, ...d }))
    fs.writeFileSync(path('player.json'), JSON.stringify({ profile, version, variation, record }, null, 2))
    fs.writeFileSync(path('reactions.srt'), reactions.join('\n'))
  }
}
async function render(take, cut, path) {
  const { chromium } = await import('playwright-core')
  const game = fs.readFileSync(new URL('../TinyPlanet.html', import.meta.url))
  const server = createServer((req, res) => {
    if (req.url.split('?')[0] !== '/') {
      res.writeHead(404).end()
      return
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(game)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  let browser,
    proc,
    err = ''
  try {
    browser = await chromium.launch({
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
      args: ['--enable-unsafe-swiftshader', '--disable-gpu-watchdog'],
    })
    const { width, height, fps, start, end, view, who } = cut
    const page = await browser.newPage({ viewport: { width, height } })
    await page.goto('http://127.0.0.1:' + server.address().port + '/?studio&backend=webgl2')
    await page.waitForFunction(() => window.tp)
    await page.evaluate((x) => window.tp.load(x), take)
    proc = spawn(
      'ffmpeg',
      [
        '-v',
        'error',
        '-n',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        path('silent.mp4'),
      ],
      { stdio: ['pipe', 'ignore', 'pipe'] },
    )
    proc.stderr.on('data', (s) => {
      err += s
    })
    proc.stdin.on('error', (e) => {
      err += e.message
    })
    let result = null
    const exit = new Promise((r) => {
      proc.on('error', (e) => {
        err += e.message
        r((result = 1))
      })
      proc.on('close', (code) => r((result = code ?? 1)))
    })
    const n = Math.ceil((end - start) * fps)
    for (let i = 0; i < n; i++) {
      const tick = (start + i / fps) * RATE
      await page.evaluate((o) => window.tp.shoot(o), { tick, view, who })
      if (i === 0) {
        const size = await page.evaluate(() => [window.tp.metrics.width, window.tp.metrics.height])
        requireThat(size[0] === width && size[1] === height, '内部渲染尺寸与成片不符')
      }
      const png = await page.screenshot({ type: 'png', timeout: 60000 })
      requireThat(result === null && !proc.stdin.destroyed, 'FFmpeg 提前退出 ' + err)
      if (!proc.stdin.write(png)) await Promise.race([once(proc.stdin, 'drain'), exit])
      if (i % fps === 0) console.log(i + 1, '/', n)
    }
    proc.stdin.end()
    requireThat((await exit) === 0, err)
  } finally {
    if (proc && proc.exitCode === null) proc.kill()
    await browser?.close()
    server.close()
  }
}
function exec(program, args) {
  const r = spawnSync(program, args, { encoding: 'utf8' })
  if (r.error) throw r.error
  requireThat(r.status === 0, r.stderr)
  return r.stdout
}
// Keep old projects editable even when the live rule set moves forward.
// Copy an explicit allowlist only. Never scan folders for recordings.
function archive(folder, take) {
  requireThat(folder && !fs.existsSync(folder), '请使用新目录')
  const root = new URL('../', import.meta.url)
  fs.mkdirSync(folder, { recursive: true })
  for (const p of [
    'studio/make.js',
    'src/core/basin.js',
    'src/core/life.js',
    'src/core/mind.js',
    'src/core/places.js',
    'src/core/routes.js',
    'src/core/session.js',
    'TinyPlanet.html',
    'package-lock.json',
    'package.json',
    'docs/studio.md',
  ]) {
    const target = join(folder, p)
    fs.mkdirSync(join(target, '..'), { recursive: true })
    fs.copyFileSync(new URL(p, root), target)
  }
  fs.writeFileSync(join(folder, 'world.take.json'), JSON.stringify(take))
  fs.writeFileSync(
    join(folder, 'README.txt'),
    '一粒星球 · ' +
      take.version +
      '\n用本目录 TinyPlanet.html 的制作室打开 world.take.json。\n用本目录的 studio/make.js 处理素材，操作见 docs/studio.md。\n',
  )
  console.log('已封存游戏、规则、制作工具与录制包', folder)
}
function mix(video, voice, output) {
  const duration = (f) =>
    Number(exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
  const length = duration(video)
  requireThat(duration(voice) <= length + 0.05, '配音长于画面，请先调整录音或重拍长度')
  exec('ffmpeg', [
    '-v',
    'error',
    '-n',
    '-i',
    video,
    '-i',
    voice,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-af',
    'apad',
    '-t',
    String(length),
    output,
  ])
}
async function main() {
  if (op === 'mix' && file && folder && argv[0]) return mix(resolve(file), resolve(folder), resolve(argv[0]))
  requireThat(
    ['draft', 'render', 'verify', 'archive'].includes(op) && file,
    'node studio/make.js verify 录制包 | archive 或 draft 或 render 录制包 新目录 | mix 无声视频 配音 输出.mp4',
  )
  const raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  const run = Session.read(raw),
    take = run.export(raw.camera)
  if (op === 'verify')
    return console.log(take.version, take.end / RATE, '秒', take.events.length, '个事件，复算一致')
  if (op === 'archive') return archive(folder, take)
  const cut = plan(take)
  requireThat(folder && !fs.existsSync(folder), '请指定未使用的新目录，避免覆盖已有配音')
  fs.mkdirSync(folder, { recursive: true })
  const path = (name) => join(folder, name)
  draft(run, take, cut, path)
  if (op === 'render') await render(take, cut, path)
  console.log('已生成', folder)
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
