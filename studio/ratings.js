// Local, anonymous responses only. A reviewer must still assess the written
// evidence of a difference. Never infer the number of people from filenames.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
const folder = process.argv[2] || 'local/ratings'
try {
  const paths = readdirSync(folder)
    .filter((p) => p.endsWith('.rating.json'))
    .sort()
  if (!paths.length) throw Error('未找到评分文件')
  const all = []
  for (const path of paths) {
    const { version, ratings, comment } = JSON.parse(readFileSync(join(folder, path), 'utf8'))
    if (
      version !== 'P2-A' ||
      !Array.isArray(ratings) ||
      ratings.length !== 10 ||
      !ratings.every((x) => Number.isInteger(x) && x >= 1 && x <= 5) ||
      typeof comment !== 'string' ||
      !comment.trim()
    )
      throw Error('评分格式或版本不符，请检查文件')
    console.log('第', all.length / 10 + 1, '份', ratings.join(' '), JSON.stringify(comment))
    all.push(...ratings)
  }
  all.sort((a, b) => a - b)
  const middle = all.length / 2
  console.log(paths.length, '份评分，逐段自然度中位数', (all[middle - 1] + all[middle]) / 2)
  console.log('请独立核对参与人数、重复提交和原话。此工具不自动判定通过。')
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
}
