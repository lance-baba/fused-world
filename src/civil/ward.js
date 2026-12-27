// One command core is available for the whole valley. Only actively
// committing it changes the economics of a P6.8 save.
import { towns, land } from './land.js'

const { abs, hypot, max, min, floor } = Math
export const wards = [
  { name: '浮仓', job: '升起浮仓', effect: '每 3 秒护住 1 粮，最多 16 粮', tint: 0xe79439 },
  { name: '索运', job: '接通索运', effect: '运石提速 50%，矿道淹没也能供料', tint: 0x37c2c5 },
  { name: '风电', job: '展开风轮', effect: '持续供电 +1.25，雨天不停机', tint: 0x8ebff8 },
].map((w, i) => ({ ...w, x: towns[i].x - 10, z: towns[i].z + 9.55 }))
export const townView = (g) =>
  g.drone && g.d.range <= 190 ? towns.findIndex((t) => hypot(t.x - g.d.x, t.z - g.d.z) < 42) : -1
export function station(g) {
  if (g.drone) return townView(g)
  if (!g.p.grounded || g.p.swim) return -1
  return wards.findIndex((t) => hypot(t.x - g.p.x, t.z - g.p.z) <= 12.5)
}
export function connect(g, i) {
  if (!Number.isInteger(i) || !wards[i] || station(g) !== i) return '请靠近街心的协作台，或用无人机俯瞰城镇'
  if (g.relay) return '本汛核心已交给' + towns[g.relay.town].title
  g.relay = { town: i, start: g.tick, output: 0 }
  return ''
}
export const online = (g, i) => g.relay?.town === i && g.tick - g.relay.start >= 100
const dockHeight = land(wards[0].x, wards[0].z)
export function flotation(g) {
  if (g.relay?.town !== 0) return 0
  const r = min(1, (g.tick - g.relay.start) / 100)
  return max(0, g.level - dockHeight - 0.85) * r * r * (3 - 2 * r)
}
export const raised = (g) =>
  online(g, 0) ? min(g.stores, 16, floor((g.tick - g.relay.start - 100) / 60)) : 0
export function status(g) {
  const i = g.relay.town
  if (!online(g, i)) return '启动中 · ' + Math.ceil((100 - g.tick + g.relay.start) / 20) + ' 秒'
  return i === 0
    ? '浮仓已收 ' + raised(g) + ' 粮'
    : i === 1
      ? g.relay.output
        ? '索运已送 ' + g.relay.output + ' 石'
        : '索运就绪 · 运石提速 50%'
      : '风轮供电 +1.25'
}
export function contribution(report) {
  if (report.partner === 0) return report.saved ? '浮仓挽回 ' + report.saved + ' 粮' : '浮仓待命 · 粮食无险'
  if (report.partner === 1) return '索运送达 ' + report.output + ' 石'
  if (report.partner === 2) return '风轮发电 ' + report.output
  return ''
}
// The upper landing and seaward walkways are built from these same
// rectangles. y is the tread surface, above the interpolated terrain.
export const walks = []
function walk(i, x, z, w, d, y, material = 'stone') {
  walks.push({ i, x: x + towns[i].x, z: z + towns[i].z, w, d, y, material })
}
const sea = towns[1]
export const jettyY = 8.13
walk(1, 16, -61.88, 76, 4.04, jettyY, 'wood')
walk(1, 8, -52.6, 4, 14.6, jettyY, 'wood')
// The tide slopes through the empty parcel between the loft and warehouses.
for (let j = 0; j < 14; j++) walk(1, 8, -44.97 + j * 0.66, 4, 0.66, jettyY + 0.069 * (j + 1), 'wood')
// Low crescent steps at the west market and a terraced overlook in the pass.
for (const i of [0, 2]) {
  const t = towns[i]
  const high = land(t.x + 4, t.z + 23) + (i ? 2.3 : 1.24)
  walk(i, 0, 23, 12, 9, high)
  // Start from the low edge of the cross-slope. The first treads
  // merge into the hillside on the high side of the stairs.
  const y = land(t.x - 3.5, t.z + 11)
  const n = Math.ceil((high - y) / 0.21) - 1,
    depth = 7.5 / n
  for (let j = 0; j < n; j++) {
    const z = 11 + (j + 0.5) * depth
    walk(i, 0, z, 7, depth, y + ((high - y) * (j + 1)) / (n + 1))
  }
}
export function streetFloor(x, z, y) {
  if (
    (abs(x - sea.x - 16) < 39 && abs(z - sea.z + 50) < 15) ||
    (abs(x - towns[0].x) <= 6.1 && abs(z - towns[0].z - 19) < 9) ||
    (abs(x - towns[2].x) <= 6.1 && abs(z - towns[2].z - 19) < 9)
  ) {
    for (const t of walks)
      if (abs(x - t.x) <= t.w * 0.5 + 0.0001 && abs(z - t.z) <= t.d * 0.5 + 0.0001) y = max(y, t.y)
  }
  return y
}
// Pillars, trees, benches and solid equipment have real footprints. Keep
// the inner ring free for both foot traffic and the follow camera.
export function fixture(x, z) {
  for (let i = 0; i < 3; i++) {
    const u = x - towns[i].x,
      v = z - towns[i].z
    if (abs(u) > 55 || abs(v) > 46) continue
    for (const [a, b, r] of gardens[i]) if ((u - a) ** 2 + (v - b) ** 2 < (r * 0.83) ** 2) return true
    if (abs(abs(u) - 27) < 0.46 && (abs(v + 8.4) < 0.46 || abs(v - 9.1) < 0.46)) return true
    if (!i) {
      if ((abs(u + 41.77) < 1.76 && abs(v - 8.31) < 0.98) || (abs(u + 36.09) < 1.75 && abs(v + 7.17) < 0.98))
        return true
      if (abs(abs(v - 0.5) - 7.34) < 0.49 && (abs(u + 39) < 0.5 || abs(abs(u + 39) - 5.73) < 0.5)) return true
    }
    if (i === 0 ? max(abs(u), abs(v)) < 3.69 : u * u + v * v < 19.8) return true
    if (hypot(u + 10, v - 9.55) < 2.21) return true
    if (abs(v - 6) < 0.46 && abs(u - lampOffset(Math.round(u / 11))) < 0.46 && abs(u) < 44.5 && abs(u) > 2)
      return true
    if (hypot(abs(u) - 22, v + 6) < 1.52 || hypot(abs(u) - 44, v + 6) < 1.52) return true
    if (abs(abs(u) - 33) < 1.79 && abs(v + 4) < 0.92) return true
    if (i !== 1 && abs(v - 23.4) < 2.01 && abs(u) < (i === 0 ? 2.3 : 1.89)) return true
  }
  return false
}

export const gardens = [
  [
    [-51, -9, 2, 8],
    [-36, 10, 1.75, 6],
    [-25, 13, 1.55, 0],
    [-15, -9, 1.43, 6.1],
    [-7, 18, 1.48, 9],
    [7, 27, 2.35, 11],
    [-18, 32, 2.9, 12],
    [32, 9, 1.4, 11],
    [44, -32, 3, 8],
    [4, -24, 1.94, 7],
    [-34, -31, 2.53, 13],
    [-15, -34, 1.9, 10],
    [21, -32, 1.52, 7],
  ],
  [
    [-52, -9, 2, 9],
    [-40, -16, 2.6, 7],
    [-26, -10, 1.9, 0],
    [-17, -19, 2.8, 10],
    [7, 13, 1.61, 6],
    [-9, 19, 2.2, 9.4],
    [23, 22, 2.3, 13],
    [43, 10, 1.5, 10],
    [-34, 42, 2.3, 9],
    [-24, 23, 1.5, 8],
  ],
  [
    [-16, 10, 1.43, 9],
    [-36, 10.5, 1.36, 6.5],
    [-24, -11, 1.5, 10],
    [-48, -29, 1.44, 9],
    [-8, 21, 2, 10],
    [7, 25, 2.3, 15],
    [31, 11, 1.6, 10],
    [49, -15, 2.7, 9],
    [-34, 18, 2.1, 12],
    [8, -25, 2.3, 14],
    [9, -30, 2.26, 9],
    [37, -38, 1.75, 10],
  ],
]
export const lampOffset = (j) => (j === -1 ? -14.6 : j * 11)
