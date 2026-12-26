import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { films, duration } from './cuts.js'
import { words } from './words.js'

const folder = process.argv[2] ?? 'local/screening'
const reports = readdirSync(folder)
  .filter((n) => n.endsWith('.json'))
  .map((file) => {
    const r = JSON.parse(readFileSync(join(folder, file), 'utf8'))
    if (
      r.format !== 'tiny.screening/1' ||
      !Object.hasOwn(films, r.key) ||
      ![r.ended, r.follow, r.share].every((v) => typeof v === 'boolean') ||
      !Number.isFinite(r.stoppedAt) ||
      r.stoppedAt < 0 ||
      r.stoppedAt > duration(films[r.key]) + 0.1 ||
      typeof r.recall !== 'string' ||
      r.recall.length > 240
    )
      throw Error('反馈格式有误 ' + file)
    return r
  })
if (!reports.length) throw Error('没有找到反馈文件')
for (const key of Object.keys(films)) {
  const rows = reports.filter((r) => r.key === key)
  if (!rows.length) continue
  const count = (k) => rows.filter((r) => r[k]).length
  const drop = rows
    .filter((r) => !r.ended)
    .map((r) => r.stoppedAt)
    .sort((a, b) => a - b)
  console.log(
    words[key].title,
    rows.length,
    '份反馈，抵达片尾',
    count('ended'),
    '想看后续',
    count('follow'),
    '想转发',
    count('share'),
  )
  if (drop.length) console.log('主动划走位置（秒）', drop.join('、'))
}
console.log('只统计导出的反馈。请核对重复提交和原话。到达片尾可包含拖动，转发意愿不等于实际分享。')
