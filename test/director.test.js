import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { Session } from '../src/core/session.js'
import { inspect } from '../studio/director/find.js'
import { shortlist } from '../studio/director/select.js'
import { replay } from '../studio/director/replay.js'
import { duration, films, shot } from '../studio/director/cuts.js'
import { titles } from '../studio/director/titles.js'
import { words } from '../studio/director/words.js'

const read = (key) => JSON.parse(readFileSync('examples/' + key + '.json'))
const cases = ['p35/encounter', 'p35/quiet', 'p3/move', 'p3/return', 'p2/scout', 'p2/keeper', 'river']
const reports = cases.map((k) => inspect(read(k), basename(k) + '.json'))
const allow = ['memory', 'comedy', 'gift']
test('七份原片可重做同一张单，混排能看见原定栏目之外的候选', () => {
  const list = shortlist(reports, { allow })
  assert.deepEqual(list, read('p36/selection'))
  assert.deepEqual(
    list.selected.map((s) => s.genre),
    ['comedy', 'memory', 'gift'],
  )
  assert.equal(shortlist(reports).selected.at(-1).genre, 'discovery')
  assert.deepEqual(shortlist([...reports].reverse(), { allow }).selected, list.selected)
  assert.equal(new Set(list.selected.map((s) => s.genre)).size, 3)
  assert.ok(list.skipped.some((s) => s.key === 'gift/2-8' && s.reason.includes('已有同类故事')))
  assert.equal(shortlist(reports, { history: list.history, allow: ['gift', 'memory'] }).selected.length, 0)
  assert.throws(() => shortlist(reports, { allow: ['invented'] }))
  assert.throws(() => shortlist(reports, { limit: 0 }))
})
test('只在记忆分叉后改变决定，确实有同地独坐的画面', () => {
  const take = read('p35/encounter'),
    copy = structuredClone(take)
  const item = inspect(take, 'x').found.find((e) => e.genre === 'memory')
  const { omit, hold, soloTick } = item.compare
  assert.deepEqual(omit, { tick: 805, who: 0, cause: '297.0' })
  assert.equal(soloTick, 854)
  assert.ok(hold >= 2)
  const control = replay(take),
    fork = replay(take, omit)
  assert.deepEqual(control.seek(805), fork.seek(805))
  for (let t = 868; t <= 888; t++) {
    const a = control.seek(t),
      b = fork.seek(t)
    assert.equal(a.people[0].pose, 'listen')
    assert.equal(a.people[3].pose, 'listen')
    assert.equal(b.people[0].pose, 'rest')
    assert.equal(a.level, b.level)
    assert.ok(Math.abs(a.people[0].x - b.people[0].x) < 100)
    assert.equal(a.people[0].z, b.people[0].z)
  }
  assert.deepEqual(take, copy)
  assert.throws(() => replay(take, { ...omit, cause: 'other' }).seek(806), /记忆/)
  assert.throws(() => control.seek(0))
  assert.throws(() => fork.seek(take.end + 1))
})
test('不把隔壁落成、偶遇或另一户人家的礼物串入故事', () => {
  const h = reports[4].found[0]
  assert.deepEqual(h.wood, [3, 6])
  assert.deepEqual(
    h.beats.map((e) => e.tick),
    [573, 948, 1190],
  )
  assert.deepEqual(
    reports[2].found.find((x) => x.genre === 'gift').beats.map((e) => e.tick),
    [86, 509, 948, 1155],
  )
  assert.ok(!reports[1].found.some((e) => e.genre === 'memory'))
  assert.equal(reports[5].found.length, 0)
  assert.equal(shortlist([reports[5]]).selected.length, 0)
})
test('没有后续或没有足够长的观察窗口，允许交白卷。篡改证据则拒收', () => {
  for (const [source, end] of [
    ['p35/encounter', 887],
    ['p2/scout', 960],
    ['p3/move', 1100],
  ]) {
    const x = read(source),
      run = new Session(x.seed, x.version)
    run.run(
      end,
      x.actions.filter((a) => a.tick < end),
    )
    assert.equal(inspect(run.export(), 'cut').found.length, 0)
  }
  const x = read('p3/move')
  x.events.find((e) => e.type === 'haven').cast[3] = 1
  assert.throws(() => inspect(x, 'bogus'), /不一致/)
})
test('换成未指定的世界仍能找到同一类转折，后续另一个世界按人去重', () => {
  const reports = [46, 30, 43].map((seed) => {
    const r = new Session(seed)
    r.run(1800)
    return inspect(r.export(), String(seed))
  })
  const picks = reports.map((r) => shortlist([r], { allow: ['memory'] }))
  assert.equal(picks[0].selected[0].key, 'memory/13-14')
  assert.ok(picks[1].selected.length)
  assert.equal(shortlist([reports[2]], { allow: ['memory'], history: picks[1].history }).selected.length, 0)
})
test('剪辑覆盖每帧，字幕有阅读时间，分屏只用经过核实的分叉', () => {
  for (const [key, film] of Object.entries(films)) {
    const raw = read(film.source)
    const c = read('p36/selection').selected.find((e) => e.genre === film.genre)
    assert.equal(c.event, film.event)
    assert.equal(c.source, basename(film.source) + '.json')
    let last = 0
    for (const [a, b, start, end] of film.cuts) {
      assert.ok(a === last && b > a && start >= 0 && end <= raw.end && end > start)
      last = b
    }
    for (let i = 0; i < duration(film) * 24; i++) {
      const frame = shot(film, i / 24)
      assert.ok(Object.values(frame.camera).every(Number.isFinite))
      if (frame.split) assert.ok(c.compare && frame.tick >= c.compare.omit.tick)
    }
    last = 0
    for (const [a, b, text] of words[key].cues) {
      assert.ok(a >= last && b - a >= 1 && b <= duration(film))
      assert.ok(text.split('\\N').every((line) => line.length <= 15))
      last = b
    }
    assert.match(titles(key).srt, /00:00:00,000 --> /)
  }
})
