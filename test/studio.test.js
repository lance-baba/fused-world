import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'

const example = resolve('examples/river.json'),
  cli = resolve('studio/make.js')
const invoke = (...args) => {
  const result = spawnSync(process.execPath, args, { encoding: 'utf8' })
  if (result.error) throw result.error
  return result
}
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), '星球 试拍-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
test('the tracked example is reproducible and its cut uses clip-relative time', (t) => {
  const notes = join(temp(t), '手记')
  assert.equal(invoke('scripts/example.js').stdout.trim(), readFileSync(example, 'utf8').trim())
  const draft = invoke(cli, 'draft', example, notes, '--start', '93', '--end', '97')
  assert.equal(draft.status, 0, draft.stderr)
  const { facts } = JSON.parse(readFileSync(join(notes, 'timeline.json')))
  assert.ok(facts.every((f) => f.tick >= 930 && f.tick < 970))
  assert.ok(facts.some((f) => f.type === 'flood'))
  assert.match(readFileSync(join(notes, 'guide.srt'), 'utf8'), /00:00:01,800 --> 00:00:04,000/)
  assert.match(readFileSync(join(notes, 'events.csv'), 'utf8'), /1\.80,948,948\.1,flood/)
  assert.notEqual(invoke(cli, 'draft', example, notes).status, 0)
})
test('archived rules run independently and refuse incompatible time ranges', (t) => {
  const dir = temp(t),
    pack = join(dir, '归档')
  const result = invoke(cli, 'archive', example, pack)
  assert.equal(result.status, 0, result.stderr)
  const tool = join(pack, 'studio/make.js'),
    take = join(pack, 'world.take.json')
  assert.deepEqual(readFileSync(join(pack, 'TinyPlanet.html')), readFileSync('TinyPlanet.html'))
  const check = invoke(tool, 'verify', take)
  assert.equal(check.status, 0, check.stderr)
  assert.match(check.stdout, /175 秒 57 个事件/)
  const target = join(dir, '超出时间')
  assert.notEqual(invoke(tool, 'draft', take, target, '--end', '176').status, 0)
  assert.equal(existsSync(target), false)
  assert.notEqual(invoke(cli, 'archive', example, pack).status, 0)
})

test('AI notes and factual cues stay separate after a cut and a portable archive', (t) => {
  const dir = temp(t),
    pack = join(dir, '包'),
    notes = join(dir, '字幕')
  const take = resolve('examples/p2/scout.json')
  assert.equal(invoke(cli, 'archive', take, pack).status, 0)
  const archiveTake = join(pack, 'world.take.json')
  assert.deepEqual(JSON.parse(readFileSync(take)), JSON.parse(readFileSync(archiveTake)))
  const draft = invoke(
    join(pack, 'studio/make.js'),
    'draft',
    archiveTake,
    notes,
    '--start',
    '94',
    '--end',
    '110',
    '--view',
    'player',
  )
  assert.equal(draft.status, 0, draft.stderr)
  const reactions = readFileSync(join(notes, 'reactions.srt'), 'utf8')
  assert.match(reactions, /00:00:02,800/)
  assert.match(reactions, /进水了？/)
  assert.doesNotMatch(readFileSync(join(notes, 'guide.srt'), 'utf8'), /进水了？/)
  const report = JSON.parse(readFileSync(join(notes, 'player.json'), 'utf8'))
  assert.ok(report.record.every((d) => d.second >= 0 && d.second < 16))
})
test('anonymous score reader calculates medians and rejects other questionnaires', (t) => {
  const dir = temp(t),
    tool = resolve('studio/ratings.js')
  const sample = join(dir, 'example.rating.json')
  const scores = [1, 2, 3, 4, 5, 5, 4, 3, 2, 1]
  writeFileSync(sample, JSON.stringify({ version: 'P2-A', ratings: scores, comment: 'fixture' }))
  assert.match(invoke(tool, dir).stdout, /中位数 3/)
  writeFileSync(sample, JSON.stringify({ version: 'P2-X', ratings: scores, comment: 'fixture' }))
  assert.notEqual(invoke(tool, dir).status, 0)
})

test('P3 archive exports a cast and context, without revealing a later flood', (t) => {
  const dir = temp(t),
    pack = join(dir, '归档'),
    notes = join(dir, '回忆')
  const take = resolve('examples/p3/move.json')
  assert.equal(invoke(cli, 'archive', take, pack).status, 0)
  const child = invoke(
    join(pack, 'studio/make.js'),
    'draft',
    join(pack, 'world.take.json'),
    notes,
    '--start',
    '43',
    '--end',
    '58',
    '--story',
    '2',
  )
  assert.equal(child.status, 0, child.stderr)
  const cast = JSON.parse(readFileSync(join(notes, 'people.json')))
  const cues = readFileSync(join(notes, 'guide.srt'), 'utf8')
  assert.match(cues, /00:00:07,900.*\n岚生.*叶秋/)
  assert.doesNotMatch(cues, /白梨|糯米/)
  assert.equal(cast.tick, 579)
  assert.equal(cast.relationships.length, 24)
  assert.equal(cast.relationships[2].neighbour, '叶秋')
  assert.ok(cast.earlier.some((e) => e.type === 'deliver' && e.person === 8))
  assert.ok(cast.earlier.every((e) => e.tick < 430))
  assert.doesNotMatch(JSON.stringify(cast), /进水|避雨|高坡/)
  assert.match(readFileSync(join(notes, 'events.csv'), 'utf8'), /gift,2\|8/)
})

test('P3.5 a late cut keeps the first meeting and the state at the cut', (t) => {
  const dir = temp(t),
    pack = join(dir, '两次相遇'),
    notes = join(dir, '第二幕')
  const take = resolve('examples/p35/encounter.json')
  assert.equal(invoke(cli, 'archive', take, pack).status, 0)
  const child = invoke(
    join(pack, 'studio/make.js'),
    'draft',
    join(pack, 'world.take.json'),
    notes,
    '--start',
    '82.5',
    '--end',
    '92.5',
    '--story',
    '0',
  )
  assert.equal(child.status, 0, child.stderr)
  const cast = JSON.parse(readFileSync(join(notes, 'people.json')))
  assert.equal(cast.tick, 924)
  assert.equal(cast.relationships[0].name, '阿禾')
  assert.equal(cast.relationships[0].feeling.memory.tick, 868)
  assert.equal(cast.relationships[0].feeling.memory.peer, 3)
  assert.deepEqual(
    cast.earlier.map((e) => [e.id, e.cast]),
    [['297.0', [3, 0]]],
  )
  const cues = readFileSync(join(notes, 'guide.srt'), 'utf8')
  assert.match(cues, /00:00:04,300.*\n上次是小榆陪着阿禾，这回换阿禾陪小榆/)
  assert.doesNotMatch(cues, /在麦田旁/)
})
