import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { Session } from '../src/core/session.js'
import { inspect } from '../studio/director/find.js'
import { shortlist } from '../studio/director/select.js'
import { duration, films } from '../studio/director/cuts.js'
import { titles } from '../studio/director/titles.js'

function batch(start, count) {
  const reports = []
  for (let i = start; i < start + count; i++) {
    const r = new Session(i)
    r.run(3600)
    reports.push(inspect(r.export(), 'world-' + i))
  }
  const list = shortlist(reports)
  const totals = Object.fromEntries(
    ['responses', 'samePlace', 'alone', 'clear'].map((key) => [
      key,
      reports.reduce((n, r) => n + r.stats[key], 0),
    ]),
  )
  const memory = reports.flatMap((r) =>
    r.found.filter((c) => c.genre === 'memory').map((c) => [c.seed, c.event, c.key]),
  )
  assert.equal(memory.length, totals.clear)
  return { start, count, totals, memory, selected: list.selected.map((c) => [c.seed, c.event, c.key]) }
}
const report = { ticks: 3600, inputs: 0, reference: batch(1, 100), additional: batch(101, 30) }
assert.deepEqual(report.reference.totals, { responses: 213, samePlace: 15, alone: 13, clear: 9 })
const record = 'examples/p36/audit.json'
if (process.argv.includes('--record'))
  writeFileSync(record, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
assert.deepEqual(report, JSON.parse(readFileSync(record)))
console.log('回放与对照', report.reference.totals, report.additional.totals)
for (const [key, film] of Object.entries(films)) {
  const name = 'examples/p36/' + key
  const data = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', name + '.mp4']),
  )
  const [v, a] = data.streams
  const end = duration(film)
  assert.deepEqual(
    [v.width, v.height, v.codec_name, v.pix_fmt, v.avg_frame_rate, +v.nb_frames],
    [720, 1280, 'h264', 'yuv420p', '24/1', 24 * end],
  )
  assert.equal(a.codec_name, 'aac')
  assert.equal(a.channels, 2)
  assert.ok(Math.abs(+a.duration - end) < 0.05)
  assert.equal(readFileSync(name + '.srt', 'utf8'), titles(key).srt)
  assert.equal(readFileSync(name + '.ass', 'utf8'), titles(key).ass)
  const mp4 = readFileSync(name + '.mp4')
  assert.ok(mp4.indexOf('moov') > 0 && mp4.indexOf('moov') < mp4.indexOf('mdat'))
  execFileSync('ffmpeg', ['-xerror', '-v', 'error', '-i', name + '.mp4', '-f', 'null', '-'], {
    stdio: 'inherit',
  })
  console.log(key, v.nb_frames, '帧', end, '秒')
}
