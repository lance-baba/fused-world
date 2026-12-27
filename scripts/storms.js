import { approach, walk, use, wait, finish } from './first-basin.js'
import { Passage } from '../src/basin/trail.js'
import { ready } from '../src/basin/world.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
for (const policy of ['skip', 'once', 'two', 'three', 'missFirst', 'official']) {
  const b = approach(),
    g = b.g
  let cuts = 0,
    score = [],
    stock = []
  function pass() {
    walk(b, -10, 20)
    if (!g.cuts[0]) {
      use(b, 'cut')
      cuts++
    }
    walk(b, -10, 32)
    walk(b, 0, 34)
    if (!g.cuts[2] && policy !== 'two') {
      use(b, 'cut')
      cuts++
    }
    walk(b, 10, 32)
    walk(b, 10, 24)
    if (!g.cuts[1]) {
      use(b, 'cut')
      cuts++
    }
    walk(b, 10, 20)
    walk(b, -10, 20)
    walk(b, -10, 0)
  }
  if (policy === 'official') {
    const samp = JSON.parse(fs.readFileSync('examples/p5b/flight.json'))
    const restored = await Passage.restore(samp)
    assert.equal(restored.g.stars, 24)
    console.log('official', {
      ticks: samp.end,
      seconds: samp.end / 60,
      score: restored.g.stars,
      wood: restored.g.wood,
      stone: restored.g.stone,
      builds: Object.keys(restored.g.structures).length,
    })
    continue
  }
  for (let i = 0; i < 4; i++) {
    if (
      policy === 'once'
        ? i === 0
        : policy === 'two'
          ? !g.cuts[1] || !g.cuts[0]
          : policy === 'missFirst'
            ? i > 0 && g.cuts.includes(false)
            : policy === 'three' && g.cuts.includes(false)
    )
      pass()
    use(b, 'bell')
    score.push(finish(b))
    stock.push(g.stone)
    if (i < 3) use(b, 'bell')
  }
  if (ready(g)) {
    walk(b, -10, 32)
    walk(b, 0, 38)
    use(b, 'fly')
    b.drive({ yaw: Math.PI, pitch: 0.72, range: 12 })
    wait(b, 401)
  }
  assert.deepEqual(
    score,
    {
      skip: [2, 0, 0, 0],
      once: [6, 6, 0, 0],
      two: [6, 2, 1, 0],
      three: [6, 6, 1, 0],
      missFirst: [2, 6, 1, 0],
    }[policy],
  )
  assert(!ready(g))
  console.log(policy, {
    score,
    cuts,
    stars: g.stars,
    ready: ready(g),
    stone: stock,
    wood: g.wood,
    seconds: g.tick / 60,
  })
  if (['three', 'once', 'missFirst'].includes(policy)) {
    const data = b.export()
    const restored = await Passage.restore(data)
    assert.deepEqual(restored.g, b.g)
  }
}
