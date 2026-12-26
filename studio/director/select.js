import { genres } from './find.js'

// Cast and premise are more useful than world ID for avoiding repeated jokes.
export function shortlist(reports, { limit = 3, history = [], allow = genres } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > genres.length)
    throw Error('每轮可选 1 到 ' + genres.length + ' 条')
  if (!allow.length || allow.some((g) => !genres.includes(g))) throw Error('不支持的选题栏目')
  const used = new Set(history)
  const selected = [],
    skipped = []
  const all = reports
    .flatMap((r) => r.found)
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.seed - b.seed ||
        a.beats[0].tick - b.beats[0].tick ||
        (a.source < b.source ? -1 : a.source > b.source ? 1 : 0),
    )
  for (const item of all) {
    const { source, key, event, genre, total } = item
    const reason = !allow.includes(genre)
      ? '未选这个栏目'
      : total < 60
        ? '画面太杂或铺垫不足'
        : used.has(key)
          ? '同人物或同地块已有同类故事'
          : selected.some((s) => s.genre === genre)
            ? '本轮已有同类转折'
            : selected.some(
                  (s) => s.source === source && s.beats.some((b) => item.beats.some((c) => c.id === b.id)),
                )
              ? '复用同一关键事件'
              : selected.length >= limit
                ? '已够本轮条数'
                : null
    if (reason) skipped.push({ source, key, event, total, reason })
    else {
      selected.push(item)
      used.add(key)
    }
  }
  return {
    format: 'tiny.director/1',
    allow,
    limit,
    sources: reports.map(({ source, stats, found }) => ({ source, ...stats, candidates: found.length })),
    selected,
    skipped,
    history: [...used],
  }
}
