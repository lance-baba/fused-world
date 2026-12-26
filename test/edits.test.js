import assert from 'node:assert/strict'
import test from 'node:test'
import { variants, edit, frames, fps, seconds } from '../studio/edits/plan.js'
import { pickups } from '../studio/director/pickups.js'
import { films, duration, shot } from '../studio/director/cuts.js'
import { summarize } from '../studio/edits/report.js'
import { readFileSync } from 'node:fs'
import { titles } from '../studio/director/titles.js'
test('四版来自同一条相遇，镜头有源帧，字幕与录音均不越界', () => {
  const pick = JSON.parse(readFileSync('examples/p36/selection.json')).selected.find(
    (c) => c.genre === 'memory',
  )
  assert.equal(pickups.source, films.rain.source)
  assert.equal(pickups.event, pick.event)
  for (const key of Object.keys(variants)) {
    const p = edit(key)
    assert.equal(p.end, seconds)
    assert.equal(frames(key).length, seconds * fps)
    let last = 0
    for (const [a, b, line] of p.cues) {
      assert.ok(a >= last && b - a >= 1 && b <= seconds)
      assert.ok(line.split('\\N').every((l) => l.length <= 15))
      last = b
    }
    last = 0
    for (const [start, end, t] of p.voice) {
      assert.ok(t >= last - 1e-8 && end > start && end <= 34.6)
      last = t + end - start
    }
    assert.ok(last <= seconds)
    for (const f of frames(key)) {
      const [clip, file] = f.split('/')
      const t = parseInt(file) / fps,
        plate = clip === 'rain' ? films.rain : pickups
      assert.ok(t < duration(plate))
      const c = shot(plate, t)
      if (c.split || c.solo) assert.ok(c.tick >= pick.compare.omit.tick)
    }
    assert.equal(titles(key, p).srt, readFileSync('examples/p37/' + key + '.srt', 'utf8'))
  }
})
test('开场对只改前 3.5 秒，中段对只改 12.5 到 23.5 秒，独坐与相伴同机位', () => {
  for (const [a, b] of ['ab', 'cd']) {
    assert.deepEqual(frames(a).slice(84), frames(b).slice(84))
    assert.deepEqual(edit(a).voice.slice(1), edit(b).voice.slice(1))
    assert.deepEqual(edit(a).cues.slice(1), edit(b).cues.slice(1))
    assert.notDeepEqual(frames(a).slice(0, 84), frames(b).slice(0, 84))
  }
  for (const [a, b] of ['ac', 'bd']) {
    assert.equal(edit(a).split - edit(b).split, 4)
    assert.deepEqual(frames(a).slice(0, 300), frames(b).slice(0, 300))
    assert.deepEqual(frames(a).slice(564), frames(b).slice(564))
    assert.deepEqual(
      edit(a)
        .voice.map((v) => v[0])
        .sort(),
      edit(b)
        .voice.map((v) => v[0])
        .sort(),
    )
  }
  for (let i = 0; i < 72; i++) {
    const left = shot(pickups, 3 + i / 24),
      right = shot(pickups, 6 + i / 24)
    assert.ok(left.solo && !right.solo)
    for (const k of Object.keys(left.camera)) assert.ok(Math.abs(left.camera[k] - right.camera[k]) < 1e-8)
    assert.ok(Math.abs(left.tick - right.tick) < 1e-8)
  }
})
test('只对相同条件做差，无反馈、未到中段、跳播和错误记录均有区别', () => {
  const row = (key, stoppedAt, interrupted = false) => ({
    format: 'tiny.cuts/1',
    key,
    stoppedAt,
    interrupted,
    ended: stoppedAt === 30,
    follow: false,
    share: false,
    recall: '',
  })
  assert.equal(summarize([]).pairs.ab, null)
  const r = summarize([row('a', 30), row('a', 2), row('b', 4), row('c', 15), row('b', 30, true)])
  assert.equal(r.excluded, 1)
  assert.deepEqual(r.pairs, { ab: -50, cd: null, ac: 100, bd: null })
  assert.throws(() => summarize([row('a', 31)]))
  assert.throws(() => summarize([row('x', 3)]))
})
