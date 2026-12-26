import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs'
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
