// Local trips in metres. Pairs share a wardrobe slot but have separate
// routes. The pilot gets the fully rigged resident at conversational range.
import { at, towns } from './land.js'
import { floor } from './pilot.js'
import { clamp, unit, sin, cos, PI } from '../view/mesh.js'
import { local, ivory, brass, teal } from './carpentry.js'
const { min, max, hypot, atan2 } = Math
const routes = [
  [
    [
      [-10, 6.57],
      [-8.2, 6.42],
      [-5.56, 5.65],
      [0, 5.41],
      [6.7, 5.72],
      [13, 4.02],
      [23, 3.61],
      [32, 3.44],
      [42, 4.1],
      [54, 3.31],
      [65, 1.2],
    ],
    [
      [-17.22, -9.19],
      [-16.56, -5.7],
      [-12, -3],
      [-6.81, -5.9],
      [-1, -7.17],
      [6, -6.42],
      [14, -2.76],
      [24, -1.55],
      [38, -1.96],
    ],
    [
      [-41, 5.17],
      [-38, 2.3],
      [-21, 0.16],
      [-8, 1.78],
      [-6, 4.67],
      [0, 7.54],
      [6, 6.83],
      [16, 2],
      [34, 1.7],
      [43, 0.68],
    ],
    [
      [-47, -2.9],
      [-39, -2.2],
      [-21, -2.02],
      [-8, -4.34],
      [-4.6, -6.32],
      [0, -8.76],
      [7, -7.93],
      [16, -5.97],
      [25, -2.59],
      [36, -2.39],
      [49, -3],
      [57, -2],
    ],
    [
      [-3.56, 23],
      [-2.1, 18.1],
      [-2.23, 11],
      [2.5, 8.6],
      [10.26, 8.55],
      [22.9, 7.95],
      [32, 6.92],
      [39, 7.6],
      [49, 7.59],
    ],
    [
      [-32, 8.68],
      [-30, 3.77],
      [-11, 1],
      [-6.3, -1],
      [-4, -4.9],
      [4, -5.1],
      [9, -3.66],
      [19, -2.8],
      [31, -0.1],
      [36, 0.01],
    ],
  ],
  [
    [
      [-9.44, 6.7],
      [-6.8, 4],
      [-8, -1],
      [-17, -4],
      [-22, -2.1],
      [-35, 0.72],
      [-24, 2],
      [-10, 2.87],
      [-4, 5.27],
      [1, 6.9],
      [12, 8.2],
      [23, 6.85],
      [35, 4.5],
    ],
    [
      [44, -61.92],
      [27, -61.85],
      [8.1, -61.71],
      [8.1, -36],
      [8.1, -30.19],
      [8.2, -23],
      [8.3, -11.9],
      [10.23, -4],
      [17, 0],
    ],
    [
      [-47, 5.2],
      [-32, 3.61],
      [-20, 2.92],
      [-13, 1.39],
      [-8, -0.51],
      [-6, -6.63],
      [1.1, -8.56],
      [14, -9.65],
      [24, -10],
    ],
    [
      [11, 7.69],
      [5.5, 5.19],
      [0.48, 5.29],
      [-6, 7.4],
      [-5.8, 14.3],
      [-6.32, 20.4],
      [-3.98, 25.61],
      [9.9, 26.3],
    ],
    [
      [-19, -61.6],
      [-3, -61.52],
      [7.4, -61.47],
      [7.4, -37],
      [7.5, -26.1],
      [20, -26.13],
      [30, -26.6],
      [40, -25],
      [40, -11],
    ],
    [
      [2.09, -22],
      [7, -11],
      [8, -3.82],
      [16, -0.4],
      [42, 1.65],
    ],
  ],
  [
    [
      [-9.41, 6.7],
      [-6.18, 5.94],
      [-1.8, 8.71],
      [-2.14, 13],
      [-2.15, 18.8],
      [-3.52, 23.3],
    ],
    [
      [-31, 7.37],
      [-22, 3],
      [-11, 2],
      [-6, -1],
      [-6.9, -7.36],
      [-3, -14.56],
    ],
    [
      [-40, -7.81],
      [-36, -2],
      [-24, -1.23],
      [-16, -2.26],
      [-12, -6.5],
      [-2, -7.81],
      [12, -7.19],
      [17, -8],
    ],
    [
      [40, 3.13],
      [27, 1.82],
      [11.15, 2.3],
      [6.59, 5.27],
      [0.4, 5.61],
      [-7, 3.3],
    ],
    [
      [3.28, 24],
      [2.73, 18],
      [1.96, 10.9],
      [6.41, 6.72],
      [16, 3.18],
      [25, 4.2],
    ],
    [
      [38, -7],
      [34, -1.2],
      [14, -1.66],
      [7.21, -0.86],
      [6, -6.9],
      [0.581, -14.13],
      [-2, -25.1],
    ],
  ],
]
function build(points) {
  let length = 0
  const legs = points.slice(1).map(([x, z], j) => {
    const [a, b] = points[j],
      dx = x - a,
      dz = z - b
    const len = hypot(dx, dz),
      start = length
    length += len
    return { a, b, dx, dz, len, start }
  })
  const at = (d) => {
    const t = legs.find((o) => o.start + o.len > d) || legs.at(-1)
    const k = clamp((d - t.start) / t.len)
    return [t.a + t.dx * k, t.b + t.dz * k]
  }
  return { length, at }
}
const tracks = routes.map((t) => t.map(build))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
// The lower street has a double crest. Dispatch the watch up the east
// stair before the first crest, keep it there through both, then return.
// A moving lower bound avoids jumps when the player reloads or fast-forwards.
export function resident(g, i, j) {
  const { x, z } = towns[i],
    track = tracks[i][j],
    L = track.length
  const rate = 1.225 + (j % 3) * 0.155,
    period = L / rate + 6.25
  const phaseAt = (dt) => (g.tick / 20 + dt + period * (2.06 + j * 0.319 + i * 0.28)) % (period * 2)
  const step = (dt) => {
    const phase = phaseAt(dt)
    const outward = phase < period,
      k = outward ? phase : phase - period
    const d = clamp((k * rate) / L) * L
    let travel = outward ? d : L - d
    if (g.mine && i !== 2) {
      const warning = max(68, 150 - (g.wave - 1) * 8)
      const left = warning - g.clock - dt
      const departure = clamp(1 - ((left - 1 - j * 0.205) * 2.77) / L)
      const release = clamp(1 - ((g.clock + dt - warning - 84) * 1.88) / L)
      const back = g.wave > 1 ? clamp(1 - ((g.clock + dt + 19) * 1.88) / L) : 0
      travel = max(travel, L * max(back, min(departure, release)))
    }
    return travel
  }
  const travel = step(0),
    prev = step(-0.132),
    next = step(0.132)
  const pace = clamp(Math.abs(next - prev) / 0.31),
    walk = pace > 0.01
  const [u, v] = track.at(travel),
    [a, b] = track.at(travel - 0.74),
    [c, d] = track.at(travel + 0.74)
  const loc = { x: x + u, z: z + v },
    y = floor(g, loc.x, loc.z)
  const dir = atan2(c - a, d - b)
  const dist = hypot(g.p.x - loc.x, g.p.z - loc.z)
  const interest = !g.drone && !walk ? smooth((4.78 - dist) / 2.63) : 0
  // Turn on the spot in the last second of a stop. Blend reversals
  // on a rising street, where the evacuation path overtakes a walker.
  const phase = phaseAt(0)
  const returning =
    phase < period ? smooth((phase - period + 1.12) / 0.94) : 1 - smooth((phase - 2 * period + 1.12) / 0.94)
  const turn = travel >= L - 0.0001 && g.mine && i !== 2 ? 0 : returning
  const motion = clamp((step(0.4) - step(-0.4)) / 0.76, -1, 1)
  const facing = dir + PI * (motion > 0 ? turn * (1 - motion) : turn - (1 - turn) * motion)
  const to = atan2(g.p.x - loc.x, g.p.z - loc.z)
  const angle = facing + atan2(sin(to - facing), cos(to - facing)) * interest
  const greet = interest * (0.54 + 0.46 * sin(g.tick * 0.071 + j))
  const mode = walk ? 'moving' : greet > 0.32 ? 'watch' : j % 3 === 2 ? 'settled' : 'packing'
  return {
    ...loc,
    y,
    dist,
    angle,
    walk,
    pace,
    greet,
    travel,
    key: 'local' + j,
    phase: mode,
    i: (j % 3) - 1,
    f: [sin(angle), 0, -cos(angle)],
    n: unit(at(loc.x, y, loc.z)),
  }
}
export function residents(g, town) {
  const people = [],
    rigs = []
  if (town >= 0) {
    for (let j = 0; j < tracks[town].length; j++) {
      const a = resident(g, town, j)
      people.push(a)
      const slot = j % 3
      if (!g.drone && a.dist < 11.6 && (!rigs[slot] || rigs[slot].dist > a.dist)) rigs[slot] = a
    }
    // Keep the closest two full facial rigs and fill the street with
    // articulated garments, rather than dropping additional walkers.
    if (rigs[0] && rigs[1] && rigs[2]) {
      const far = rigs.reduce((a, b) => (a.dist > b.dist ? a : b))
      rigs[far.i + 1] = null
    }
  }
  return { people, rigs }
}
const cloth = [teal, 0x2e4366, 0x88303b],
  hair = 0x402131,
  leather = 0x55372b,
  skin = 0xc28758
// Far figures retain their stride, colour and silhouette in survey view.
// They share the existing moving geometry submission.
export function passers(m, g, group, visible) {
  for (const a of group.people) {
    if (group.rigs.includes(a) || !visible(a)) continue
    const k = a.i + 1,
      c = a.coat ?? cloth[k],
      s = sin(a.travel * 5.44) * a.pace
    local(m, a.x, a.y, a.z, a.angle)
    const y = 0.87 + 0.032 * Math.abs(s)
    m.cone(0, y - 0.17, 0, 0.305, 0.48, c, 6, 0.192, 4)
    m.cone(0, y + 0.31, 0, 0.194, 0.269, c, 6, 0.26, 4)
    m.cone(0, y + 0.261, 0, 0.217, 0.082, k === 2 ? teal : brass, 6, 0.209)
    m.cone(0, y - 0.163, 0, 0.308, 0.056, k === 0 ? brass : ivory, 6, 0.297)
    m.cone(0, y + 0.552, 0, 0.245, 0.106, ivory, 6, 0.107, 4)
    m.ball(0, y + 0.79, 0.03, 0.165, 0.189, 0.157, skin, 5)
    m.ball(0, y + 0.864, -0.021, 0.186, 0.174, 0.17, hair, 6)
    if (a.visor) {
      m.rect(0, y + 0.798, 0.148, 0.34, 0.128, 0.085, a.visor, 17)
      m.rect(0, y + 0.34, -0.247, 0.38, 0.53, 0.19, brass)
    }
    if (k !== 1) {
      m.cone(0, y + 0.92, 0, 0.304, 0.084, brass, 7, 0.151)
      m.cone(0, y + 0.98, 0, 0.164, 0.085, 0xe2b96c, 7, 0.017)
    }
    for (const f of [-1, 1]) {
      const swing = f * s
      const knee = [0.123 * f, 0.423 + max(0, swing) * 0.116, 0.09 + swing * 0.125]
      const ankle = [0.119 * f, 0.094 + max(0, swing) * 0.124, swing * 0.29]
      m.rod([0.112 * f, y - 0.073, 0], knee, 0.105, c, 4)
      m.rod(knee, ankle, 0.086, leather, 4)
      m.rect(ankle[0], ankle[1], ankle[2] + 0.049, 0.16, 0.15, 0.266, leather)
      m.rod([0.193 * f, y + 0.47, 0], [0.327 * f, y + 0.012, -swing * 0.219], 0.098, c, 5)
      m.ball(0.328 * f, y, -swing * 0.219, 0.074, 0.101, 0.093, skin, 4)
    }
  }
}
