// Local, read-only selection. Paths in the report are portable names, never workstation paths.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { Session } from '../src/core/session.js'
import { RATE } from '../src/core/basin.js'
import { inspect } from './director/find.js'
import { shortlist } from './director/select.js'

const [out, ...args] = process.argv.slice(2)
function main() {
  if (!out || out.startsWith('-') || existsSync(out))
    throw Error(
      '用法：node studio/direct.js 新目录 录制包… [--worlds 起始编号 局数] [--history 上一次的单子.json] [--limit 3]',
    )
  const reports = [],
    keys = new Set(),
    generated = new Set()
  let history = [],
    limit = 3,
    allow
  const add = (take, name) => {
    if (keys.has(name)) throw Error('重复文件名，请分开处理或重命名：' + name)
    keys.add(name)
    reports.push(inspect(take, name))
  }
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--history') {
      const prev = JSON.parse(readFileSync(args[++i], 'utf8'))
      if (
        prev.format !== 'tiny.director/1' ||
        !Array.isArray(prev.history) ||
        prev.history.some((h) => typeof h !== 'string')
      )
        throw Error('需要上一轮的选材单')
      history = prev.history
    } else if (args[i] === '--limit') limit = Number(args[++i])
    else if (args[i] === '--genres') allow = args[++i].split(',')
    else if (args[i] === '--worlds') {
      const start = Number(args[++i]),
        count = Number(args[++i])
      if (
        !Number.isInteger(start) ||
        start < 1 ||
        !Number.isInteger(count) ||
        count < 1 ||
        count > 500 ||
        start + count > 4294967296
      )
        throw Error('每批 1 到 500 个有效世界')
      for (let seed = start; seed < start + count; seed++) {
        const run = new Session(seed)
        run.run(360 * RATE)
        const file = 'world-' + seed + '.take.json'
        add(run.export(), file)
        generated.add(file)
      }
    } else {
      const name = basename(args[i])
      if (!/^[^<>\[\]\x00-\x1f]+\.json$/i.test(name)) throw Error('请使用普通 JSON 文件名')
      add(JSON.parse(readFileSync(args[i], 'utf8')), name)
    }
  }
  if (!reports.length) throw Error('至少传入一个录制包或 --worlds')
  const manifest = shortlist(reports, { limit, history, allow })
  const lines = [
    '# 一粒星球 · 本轮选材',
    '',
    reports.length +
      ' 份回放，入选 ' +
      manifest.selected.length +
      ' 条。分数用于比较剪辑条件，不能估算播放量。',
    '',
  ]
  for (const [i, c] of manifest.selected.entries()) {
    lines.push(
      '## ' + (i + 1) + '　' + c.hooks[0],
      '',
      '另一种开头　' + c.hooks[1],
      '',
      '来源　' + c.source + '　·　' + c.version + '　·　' + c.total + ' 分',
      '',
      c.note,
      '',
    )
    if (c.compare)
      lines.push(
        '在 ' +
          c.compare.omit.tick / RATE +
          ' 秒分叉。对照在 ' +
          c.compare.soloTick / RATE +
          ' 秒独坐。两侧至少 ' +
          c.compare.hold +
          ' 秒没有其他人进入 3 米范围。',
        '',
      )
    for (const b of c.beats)
      lines.push('- ' + b.in / RATE + '–' + b.out / RATE + ' 秒　' + b.text + '（' + b.tick / RATE + ' 秒）')
    lines.push('')
  }
  if (!manifest.selected.length) lines.push('本轮没有足够清楚且不重复的故事。保留原片，不补写结局。')
  mkdirSync(out, { recursive: true })
  const save = (f, data) => writeFileSync(join(out, f), data, { flag: 'wx' })
  for (const c of manifest.selected)
    if (generated.has(c.source) && !existsSync(join(out, c.source))) {
      const r = new Session(c.seed)
      r.run(360 * RATE)
      save(c.source, JSON.stringify(r.export()) + '\n')
    }
  save('selection.json', JSON.stringify(manifest, null, 2) + '\n')
  save('guide.md', lines.join('\n').trimEnd() + '\n')
  console.log(lines[2], out)
}
try {
  main()
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
