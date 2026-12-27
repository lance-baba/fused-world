// Reproduce the three P6.9 decisions. Only the camera, commands and their
// timing are inputs. No resource, weather or construction state is injected.
import assert from 'node:assert/strict'
import { towns, sites } from '../src/civil/land.js'
import { create, command, tick, plan } from '../src/civil/sim.js'

function run(town, mine, size, start) {
  const g = create()
  const act = (id, arg) => assert.equal(command(g, id, arg), '')
  act('fly')
  if (town >= 0) {
    const { x, z } = towns[town]
    Object.assign(g.d, { x, z, range: 114 })
    act('relay', town)
  }
  act('scan')
  act('mine', mine)
  let finish
  while (g.wave === 1 && g.tick < 5100) {
    if (size !== null && g.tick === start * 20) act('build', plan('dam', sites[0], size))
    tick(g, null)
    if (g.works.length && finish == null) finish = g.tick / 20
  }
  const { peak, evac, loss } = g.report[0]
  return { town: towns[town]?.title ?? '未协作', finish, peak, evac, loss }
}

const compare = (...options) => {
  const rows = [-1, 0, 1, 2].map((t) => run(t, ...options))
  console.table(rows)
  return rows
}
console.log('西矿 · 不施工')
const dry = compare(0, null, 0)
assert.equal(dry[0].evac, dry[1].evac)
assert.equal(dry[0].loss - dry[1].loss, 16)

console.log('西矿 · 立即开工 · 中型下坝')
const early = compare(0, 1, 0)
assert.ok(early[3].finish < early[2].finish && early[2].finish < early[0].finish)

console.log('东矿 · 第 163 秒开工 · 大型下坝')
const late = compare(1, 2, 163)
assert.ok(late[2].finish < late[3].finish)
assert.ok(late[0].evac > 0 && late[2].evac === 0)
