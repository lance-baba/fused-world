import { RATE, names, plots, risk } from '../../src/core/basin.js'
import { corners } from '../../src/core/mind.js'
import { Session } from '../../src/core/session.js'
import { replay } from './replay.js'

// No opinions from the player, thumbnails or filenames enter the story evidence.
export const genres = ['memory', 'comedy', 'gift', 'discovery']
const point = (e) => e.spot || plots[e.plot].map((n) => n * 100)
function clear(s, e, cast) {
  const [x, z] = point(e)
  return s.people.every((p, i) => cast.includes(i) || (p.x - x) ** 2 + (p.z - z) ** 2 > 300 ** 2)
}

function context(take, run) {
  const byId = new Map(take.events.map((e) => [e.id, e]))
  // Session snapshots are taken every 600 ticks. Use the input commands from
  // the original take, including legacy non-build commands.
  const at = (t, omit = null) => {
    const anchor = run.snapshots[Math.floor(Math.min(t, omit?.tick ?? t) / 600)]
    const r = replay(take, omit, anchor)
    r.seek(t)
    return r
  }
  return { byId, at }
}

// Look up the actual invitation for this encounter. An earlier, interrupted
// invitation involving the same memory must not serve as the intervention.
function compare(ctx, e, starts, stats, end) {
  const [who, peer] = e.cast,
    past = ctx.byId.get(e.cause)
  if (past?.type !== 'listen' || past.cast[0] !== peer || past.cast[1] !== who) return
  const original = ctx.at(e.tick)
  const g = original.s.life.pending.find(
    (p) => p.done && p.cause === e.cause && p.cast[0] === who && p.cast[1] === peer,
  )
  const tick = starts.get(g?.id)
  if (tick === undefined) return
  const omit = { tick, who, cause: e.cause }
  const alt = ctx.at(tick, omit)
  alt.step()
  const plan = alt.s.life.plans[who]
  const solo = alt.s.life.pending.find((p) => p.id === plan?.id)
  if (solo?.type !== 'rest' || solo.outing?.site !== e.site) return
  stats.samePlace++
  let rest
  while (alt.s.tick < e.tick) {
    const events = alt.step()
    rest ??= events.find((q) => q.type === 'rest' && q.cast[0] === who && q.site === e.site)
  }
  if (!rest || alt.s.people[who].pose !== 'rest') return
  stats.alone++
  if (e.type !== 'listen' || end < e.tick + 2 * RATE) return
  let hold = 0
  for (; hold <= 4 * RATE && e.tick + hold <= end; hold++) {
    if (hold) {
      original.step()
      alt.step()
    }
    if (
      alt.s.people[who].pose !== 'rest' ||
      e.cast.some((i) => original.s.people[i].pose !== 'listen') ||
      !clear(alt.s, e, [who]) ||
      !clear(original.s, e, e.cast)
    )
      break
  }
  // The first sample is at t=0. Twenty intervals require 21 samples.
  if (hold <= 2 * RATE) return
  stats.clear++
  return { omit, soloTick: rest.tick, hold: (hold - 1) / RATE }
}

export function inspect(take, source) {
  const run = Session.read(take)
  const ctx = context(take, run)
  const found = []
  const stats = { responses: 0, samePlace: 0, alone: 0, clear: 0 }
  const starts = new Map()
  if (take.events.some((e) => e.reason === 'kindness')) {
    const replayed = replay(take)
    while (replayed.s.tick < take.end) {
      replayed.step()
      for (const g of replayed.s.life?.pending ?? []) {
        if (g.outing?.reason === 'kindness' && !starts.has(g.id)) starts.set(g.id, replayed.s.tick - 1)
      }
    }
  }

  function offer(genre, event, chain, faces, hooks, note, extra = {}) {
    if (chain.some((e, i) => i && e.tick <= chain[i - 1].tick) || chain.at(-1).tick + RATE > take.end) return
    const beats = chain.map((e) => {
      const [x, z] = point(e)
      return {
        id: e.id,
        tick: e.tick,
        type: e.type,
        text: e.text,
        at: [x / 100, z / 100],
        in: Math.max(0, e.tick - (e.type === 'built' ? 55 : 32)),
        out: Math.min(take.end, e.tick + 36),
      }
    })
    // Distinguish a shot with room to read from a busy or abruptly cut one.
    // Scores rank editing leads only. They have no probabilistic interpretation.
    let clean = 0,
      total = 0
    for (const e of chain) {
      const track = ctx.at(e.tick)
      const cast = e.cast ?? (e.person !== undefined ? [e.person] : [])
      for (let j = 0; j <= 20; j += 5) {
        total++
        if (e.tick + j <= take.end && clear(track.seek(e.tick + j), e, cast)) clean++
      }
    }
    const last = chain.at(-1),
      span = last.tick - chain[0].tick
    const score = {
      contrast: { memory: 30, comedy: 26, gift: 26, discovery: 15 }[genre],
      clarity: Math.round((25 * clean) / total),
      continuity: Math.min(20, chain.length * 5 + (extra.compare ? 10 : 0)),
      breathing: Math.min(
        15,
        Math.floor((take.end - last.tick) / 2),
        Math.round((extra.compare?.hold ?? 3) * 5),
      ),
      pacing: span >= 50 && span <= 1200 ? 10 : 5,
    }
    const key =
      genre +
      '/' +
      (genre === 'comedy'
        ? chain.map((q) => q.plot).join('-')
        : faces
            .slice()
            .sort((a, b) => a - b)
            .join('-'))
    found.push({
      source,
      seed: take.seed,
      version: take.version,
      genre,
      event: event.id,
      key,
      cast: faces.map((i) => names[i]),
      score,
      total: Object.values(score).reduce((s, v) => s + v, 0),
      hooks,
      beats,
      note,
      ...extra,
    })
  }

  const built = new Map(),
    flooded = new Map(),
    gifts = new Map(),
    deliveries = new Map()
  for (const e of take.events) {
    if (e.reason === 'kindness') {
      stats.responses++
      const check = compare(ctx, e, starts, stats, take.end)
      if (!check) continue
      const [a, b] = e.cast.map((i) => names[i])
      offer(
        'memory',
        e,
        [ctx.byId.get(e.cause), e],
        e.cast,
        [a + '要是忘了上次谁陪过自己，还会等' + b + '吗？', '同一个地方，为什么这一次少了个人？'],
        '标明对照重放。只取消这一条感谢记录对后续决定的影响。',
        { compare: check },
      )
    }
    if (e.type === 'deliver') deliveries.set(e.log, e)
    if (e.type === 'built') {
      const flood = flooded.get(e.from),
        home = built.get(e.from)
      if (flood && home && risk(e.from) && !risk(e.plot) && home.logs.length < e.logs.length) {
        const initial = home.logs.length,
          again = e.logs.length
        offer(
          'comedy',
          flood,
          [home, flood, e],
          [],
          ['河景房只花了' + initial + '份木头，猜猜搬家又花了多少？', '想住得离河近点，结果河自己搬来了。'],
          '确认同一间屋迁居。先建、进水、再搬，不能把相邻新房算成搬家。',
          { wood: [initial, again] },
        )
      }
      if (e.from >= 0) {
        flooded.delete(e.from)
        built.delete(e.from)
      }
      built.set(e.plot, e)
    }
    if (e.type === 'flood' && built.has(e.plot)) flooded.set(e.plot, e)
    if (e.type === 'gift') {
      const house = ctx.byId.get(e.cause)
      if (house?.type !== 'built' || house.family !== e.family) continue
      const delivery = house.logs
        .map((id) => deliveries.get(id))
        .find((d) => d?.person === e.cast[1] && d.plot === house.plot)
      if (delivery) gifts.set(e.family + '/' + e.cast[1], { delivery, gift: e })
    }
    if (e.type === 'haven') {
      const flood = ctx.byId.get(e.cause)
      if (flood?.type !== 'flood' || flood.family !== e.family) continue
      for (const host of e.cast) {
        const pair = gifts.get(e.family + '/' + host)
        if (!pair || !e.cast.includes(pair.gift.cast[0]) || pair.gift.host !== e.host) continue
        const [a, b] = pair.gift.cast.map((i) => names[i])
        offer(
          'gift',
          e,
          [pair.delivery, pair.gift, flood, e],
          pair.gift.cast,
          ['还记得' + a + '送出去的花吗？后来下雨了。', '家里进了水，猜猜谁在门口接他们？'],
          '送木料、收花和接待的是同一个人（' + b + '）。不能推断是花换来接待。',
        )
      }
    }
    if (e.type === 'share') {
      const past = ctx.byId.get(e.cause)
      if (past?.type !== 'discover' || past.cast[0] !== e.cast[0] || past.site !== e.site) continue
      const [a, b] = e.cast.map((i) => names[i])
      offer(
        'discovery',
        e,
        [past, e],
        e.cast,
        [
          '上次' + a + '独自来的地方，这回带上了谁？',
          a + '又去了' + corners[e.site][0] + '。这回，身边多了' + b + '。',
        ],
        '同一人回到同一地点。没有证据说明对方第一次来。',
      )
    }
  }
  return { source, stats, found }
}
