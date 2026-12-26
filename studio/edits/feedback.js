import fs from 'node:fs'
import { join } from 'node:path'
import { summarize } from './report.js'
const folder = process.argv[2] || 'local/compare'
const files = fs.readdirSync(folder).filter((f) => f.endsWith('.json'))
if (!files.length) throw Error('请把本轮反馈放在同一目录')
const { cells, excluded, pairs } = summarize(
  files.map((f) => JSON.parse(fs.readFileSync(join(folder, f), 'utf8'))),
)
console.log('版本　有效份数　到3.5秒　到12.5秒　到23.5秒　片尾　想转发　想追更')
for (const [key, row] of Object.entries(cells))
  console.log(key.toUpperCase(), ...Object.values(row).map((n) => String(n).padStart(7)))
console.log('排除中断或拖动', excluded, '份。以下为前版减后版，单位为百分点。')
for (const [pair, value] of Object.entries(pairs))
  console.log(
    pair[0].toUpperCase(),
    pair[1].toUpperCase(),
    pair === 'ab' || pair === 'cd' ? '开场留存' : '进入中段后抵达片尾段',
    value ?? '暂无可比反馈',
  )
console.log('仅统计自愿导出的记录。请核对重复提交和复述原话。分享意愿与实际分享分别记录。')
