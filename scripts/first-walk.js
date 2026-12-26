import { writeFileSync } from 'node:fs'
import { create } from '../src/land/world.js'
import { landfall } from '../src/landing/surface.js'
import { Journey, rest } from '../src/landing/journey.js'
const map = create(42, 'survival')
const session = new Journey(landfall(map), map, 42, null)
for (let t = 0; t < 396; t++) {
  const a = Math.min(1, Math.max(0, (t - 118) / 82))
  const b = Math.min(1, Math.max(0, (t - 261) / 115))
  session.advance({
    ...rest(),
    z: t >= 55 && t < 237 ? 1 : 0,
    run: t >= 117 && t < 180,
    jump: t === 121,
    yaw: a * 0.27 - b * 1.15,
    pitch: 0.25 + a * 0.094 - b * 0.206,
  })
}
console.log(session.p.events)
writeFileSync('examples/p41/walk.json', JSON.stringify(session.export()) + '\n')
