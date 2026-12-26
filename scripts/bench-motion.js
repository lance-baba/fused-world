// Measure the palm in each performer's own root frame. Run the same
// script in the two worktrees. This uses no private saves or free camera.
import { Vector3 } from 'three/src/math/Vector3.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { trip, wait, approach, complete, use } from './first-night.js'
import { ensemble } from '../src/landing/hero.js'
import { tailor } from '../src/landing/traveller.js'
import { TOUCHDOWN } from '../src/landing/flight.js'
const roles = [tailor(), tailor(1)]
const samples = [
  ['jump', 502],
  ['walk', 502],
  ['craft', 14],
  ['preserve', 40],
  ['preserve', 62],
]
for (const [action, tick] of samples) {
  const g = trip()
  if (action === 'craft') {
    approach(g, 'pod')
    use(g)
    approach(g, 'pod')
  }
  if (action === 'preserve') {
    complete(g, 'camp')
    approach(g, 'visitor')
  }
  if (action === 'craft' || action === 'preserve') {
    wait(g, 1, { use: true })
    if (g.p.night.work?.type !== action) throw Error('unexpected control target')
    wait(g, tick - 1)
  } else wait(g, tick)
  const draw = ensemble({ set() {} }, g.site)
  const u = new Float32Array(960)
  const matrix = (j) => new Matrix4().fromArray(u, 64 + 16 * j.slot)
  const palms = () => {
    draw(g.p, TOUCHDOWN + g.p.tick / 60, u, [], [], false)
    return roles
      .slice(0, g.p.night.visitor ? 2 : 1)
      .flatMap((a) =>
        a.limbs.map((l) =>
          new Vector3(0, -0.295, 0).applyMatrix4(matrix(l.elbow)).applyMatrix4(matrix(a.rig).invert()),
        ),
      )
  }
  let last = palms()
  const series = []
  for (let i = 0; i < 20; i++) {
    wait(g, 1, action === 'jump' ? { jump: i === 0 } : { z: 1 })
    const now = palms()
    const distances = now.map((p, j) => p.distanceTo(last[j]))
    series.push(Math.round(1000 * (action === 'jump' ? distances[0] : Math.max(...distances))))
    last = now
  }
  console.log(action, tick, 'first mm', series[0], 'max mm', Math.max(...series))
}
