import { Session } from '../src/core/session.js'
const r = new Session(42, 'river-1')
r.run(1750, [
  { tick: 15, type: 'build', plot: 0 },
  { tick: 460, type: 'reserve' },
  { tick: 1090, type: 'build', plot: 2 },
])
const shots = [
  [0, 0, 0.67, 0.62, 0.18, 0.6, 0, 1],
  [60, 0.58, 0.67, 0.62, 0.18, 0.6, 0, 1],
  [155, 0.72, 0.67, 0.62, 0.45, 0.75, -4, 6],
  [955, 0.74, 0.67, 0.62, 0.32, 0.61, -4, 6],
  [1110, 0.59, 0.67, 0.62, 0.2, 0.55, 4, 1],
  [1270, 0.71, 0.67, 0.62, -0.22, 0.72, 10, 5],
  [1750, 0.68, 0.67, 0.62, -0.46, 0.72, 10, 5],
]
console.log(JSON.stringify(r.export(shots)))
