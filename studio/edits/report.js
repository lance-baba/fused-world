import { variants, seconds } from './plan.js'

// Never promote a winner from a single viewer. Report observed counts and
// paired differences only. Numbers describe responses, not platform reach.
export function summarize(rows) {
  const cells = Object.fromEntries(
    Object.keys(variants).map((k) => [
      k,
      { n: 0, opening: 0, middle: 0, tail: 0, ended: 0, share: 0, follow: 0 },
    ]),
  )
  let excluded = 0
  for (const r of rows) {
    if (
      r?.format !== 'tiny.cuts/1' ||
      typeof r.key !== 'string' ||
      !Object.hasOwn(variants, r.key) ||
      ![r.ended, r.share, r.follow, r.interrupted].every((x) => typeof x === 'boolean') ||
      !Number.isFinite(r.stoppedAt) ||
      r.stoppedAt < 0 ||
      r.stoppedAt > seconds ||
      (r.ended && r.stoppedAt !== seconds) ||
      typeof r.recall !== 'string' ||
      r.recall.length > 240
    )
      throw Error('反馈字段有误或版本不符')
    if (r.interrupted) {
      excluded++
      continue
    }
    const c = cells[r.key]
    c.n++
    if (r.stoppedAt >= 3.5) c.opening++
    if (r.stoppedAt >= 12.5) c.middle++
    if (r.stoppedAt >= 23.5) c.tail++
    for (const k of ['ended', 'share', 'follow']) if (r[k]) c[k]++
  }
  const pairs = {}
  for (const [a, b] of ['ab', 'cd', 'ac', 'bd']) {
    const hook = variants[a].hook !== variants[b].hook
    const rate = (c) => (hook ? c.opening / c.n : c.tail / c.middle)
    const delta = rate(cells[a]) - rate(cells[b])
    pairs[a + b] = Number.isFinite(delta) ? Math.round(1000 * delta) / 10 : null
  }
  return { cells, excluded, pairs }
}
