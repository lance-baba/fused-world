// Frozen before generation. Keep these runs out of the tuning set.
// P1 has a fixed landscape, so these worlds vary in water levels only.
import { writeFileSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { simulate } from '../studio/simulate.js'
import { Session } from '../src/core/session.js'
import { risk } from '../src/core/basin.js'
import assert from 'node:assert/strict'

const pairs = [2, 6, 11, 12, 19],
  windows = [8, 24, 66, 86, 97]
const evidence = { version: 'P2-A', pairs, windows, runs: [] },
  clips = []
for (let i = 0; i < 20; i++) {
  const seed = 139571 + 3137 * i,
    variation = 80492 + 3659 * i
  const slot = pairs.indexOf(i)
  for (const profile of ['scout', 'keeper']) {
    const raw = await simulate({ seed, profile, variation, version: 'river-1' })
    const run = Session.read(raw)
    const d = raw.pilot.decisions
    const e = raw.events
    const flood = e.filter((x) => x.type === 'flood')
    const stalled = d.some(
      (row, j) =>
        j >= 7 &&
        ['wait', 'menu'].some((type) =>
          d
            .slice(j - 7, j + 1)
            .every((y) =>
              type === 'wait' ? y.reply.op === 'wait' : ['browse', 'back'].includes(y.reply.op),
            ),
        ),
    )
    evidence.runs.push({
      seed,
      variation,
      profile,
      actions: raw.actions.length,
      first: raw.actions[0]?.tick,
      bank: risk(raw.actions[0].plot),
      follow: d.filter((x) => x.reply.op === 'follow').length,
      tries: d.filter((x) => x.reply.op === 'try').length,
      floods: flood.length,
      moves: e.filter((x) => x.type === 'built' && x.from >= 0).length,
      stalled,
    })
    if (slot < 0) continue
    const start = windows[slot] * 10,
      stop = start + 320
    const idx = 2 * slot + Number((profile === 'scout') === [false, true, true, false, true][slot])
    const segment = new Session(seed, 'river-1')
    segment.run(
      stop,
      raw.actions.filter((a) => a.tick < stop),
    )
    assert.deepEqual(segment.state, run.at(stop))
    // Remove names, prompt text, player settings and decisions. Preserve
    // only the markers that were visible in the silent recording.
    clips[idx] = {
      start,
      take: { seed, end: stop, actions: segment.actions, camera: raw.camera.filter((c) => c[0] <= stop) },
      marks: d.filter((x) => x.tick < stop).map((x) => [x.tick, x.selected]),
    }
  }
}
const src = (p) => readFileSync(p, 'utf8')
const js = (
  await build({
    entryPoints: ['scripts/blind-viewer.js'],
    write: false,
    format: 'iife',
    minify: true,
    bundle: true,
    platform: 'browser',
    target: 'es2021',
  })
).outputFiles[0].text
const base = src('src/client/index.html')
  .split('<main')[0]
  .replace('/*css*/', () => src('src/client/style.css'))
  .replace('第一片河湾', '匿名试玩')
const html =
  base +
  src('scripts/blind.html') +
  '<script>const CLIPS=' +
  JSON.stringify(clips) +
  ';' +
  js +
  '</script></html>\n<!-- Three.js math library\n' +
  src('node_modules/three/LICENSE') +
  '-->\n'
writeFileSync('Blind.html', html)
writeFileSync('docs/holdout.json', JSON.stringify(evidence, null, 2) + '\n')
for (const name of ['scout', 'keeper']) {
  const list = evidence.runs.filter((r) => r.profile === name)
  const sums = {}
  for (const k of ['actions', 'bank', 'follow', 'tries', 'floods', 'moves', 'stalled'])
    sums[k] = list.reduce((a, r) => a + Number(r[k]), 0)
  console.log(name, sums, 'flooded worlds', list.filter((r) => r.floods).length)
}
console.log('clips', clips.length, 'bytes', Buffer.byteLength(html))
