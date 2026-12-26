import { writeFileSync, mkdirSync } from 'node:fs'
import { Session } from '../src/core/session.js'
const path = 'examples/p3'
mkdirSync(path, { recursive: true })
for (const branch of ['move', 'return']) {
  const timeline = new Session(42, 'river-2')
  const actions = [15, 260, 500, 1190]
    .slice(0, branch === 'move' ? 4 : 3)
    .map((tick, i) => ({ tick, type: 'build', plot: [0, 1, 4, 2][i] }))
  timeline.run(2100, actions)
  // Only control the camera. Follow actual gatherings in each independent simulation.
  const camera = [
    [0, 0, 0.67, 0.62, 0.18, 0.61, 0, 1],
    [65, 0.59, 0.67, 0.62, 0.18, 0.61, 0, 1],
    [135, 0.73, 0.67, 0.62, 0.24, 0.64, -4, 6],
  ]
  for (const e of timeline.events.filter((e) => e.family === 0 && e.spot)) {
    const [x, z] = e.spot.map((n) => n / 100)
    const gift = e.type === 'gift',
      start = e.tick - 65
    if (start <= camera.at(-1)[0]) continue
    camera.push(
      [start, gift ? 0.912 : 0.76, 0.67, 0.62, -0.31, 0.79, x, z],
      [e.tick + 69, gift ? 0.988 : 0.836, 0.67, 0.62, 0.18, 0.95, x, z],
    )
    if (e.type === 'gift' && e.tick < 800)
      camera.push([760, 0.62, 0.67, 0.62, 0.21, 0.56, 0, 2], [944, 0.75, 0.67, 0.62, 0.23, 0.64, -4, 6])
  }
  camera.push([2100, 0.59, 0.67, 0.62, 0.18, 0.58, 1, 1])
  const take = timeline.export(camera)
  Session.read(take)
  writeFileSync(path + '/' + branch + '.json', JSON.stringify(take) + '\n')
  console.log(
    branch,
    take.events.filter((e) => e.family === 0 || e.host === 0).map((e) => [e.tick, e.text]),
  )
}
