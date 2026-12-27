// Three linked reaches at 10 Hz. Levels relative to normal river stage.
// Bank cells exchange water on the terrain grid in world.js. The northern
// pond fills, then spills back. Side bypasses empty BEHIND the opposite levee.
const { min, max, sin, PI } = Math
export const storms = [
  ['春融', '上游融雪分两波到，红旗下有低口。'],
  ['东雨', '东坡先来急雨，留意织坊后街。'],
  ['回澜', '南桥先涨，退潮前还有一次回水。'],
]
export const gates = ['西渠 → 东街', '东渠 → 西街', '北池 · 暂蓄']
export const returns = [
  { x: 10, z: 16 },
  { x: -10, z: 16 },
]
export const resetRiver = () => ({ levels: [0, 0, 0], pond: 0, flow: [0, 0, 0], side: [0, 0], crest: 0 })
export function logEvent(g, type, id = '', detail = '') {
  if (!g.river || g.preview) return
  g.events.push({
    tick: g.tick,
    day: g.day,
    type,
    id,
    detail,
    at: [Math.round(g.p.x) || 0, Math.round(g.p.z) || 0],
  })
}
export function driveRiver(g, peak, seconds, bed) {
  const a = g.river,
    t = g.clock / seconds,
    [u, m, d] = a.levels
  const pulse = (at, r) => (Math.abs(t - at) < r ? 0.5 + 0.5 * Math.cos((PI * (t - at)) / r) : 0)
  const wave = max(0.83 * pulse(0.28, 0.23), pulse(0.64, 0.32))
  // Fixed cross-sections at approach, bridge and outlet, weighted by
  // submerged sill clearance. Substantial obstructions back up the river.
  const clearance = (z1, z2, h) => {
    let width = 5
    for (let z = z1; z <= z2; z += 2) {
      let q = 0
      for (let x = -4; x <= 4; x += 2)
        q += min(1, max(0, (h + 0.34 - bed[x / 2 + 24 + (z / 2 + 24) * 49]) / max(0.1, h + 1.62)))
      width = min(width, q)
    }
    return 0.16 + (0.84 * width) / 5
  }
  const q1 = u * clearance(8, 28, u),
    q2 = m * clearance(-6, 6, m),
    q3 = d * clearance(-44, -8, d)
  const inlet = (peak - 0.34) * wave * (g.weather === 1 ? 0.82 : 1)
  const left = g.cuts[0] ? min(0.64, u * 0.32) : 0,
    right = g.cuts[1] ? min(0.64, u * 0.32) : 0
  const pool = g.cuts[2] ? min(0.55, u * 0.32, (17 - a.pond) * 10) : 0
  const release = t > 0.76 ? a.pond * 0.21 : 0
  a.pond += 0.1 * (pool - release)
  a.flow = [left, right, pool]
  a.levels = [
    u + 0.046 * (inlet - q1 - left - right - pool),
    m + 0.052 * (q1 - q2),
    d + 0.055 * (q2 - q3 + release * 0.4 + (g.weather === 2 ? 3.17 * pulse(0.36, 0.25) : 0)),
  ]
  // Side channels have a safe discharge capacity. Excess runs into the road.
  a.side = [left, right].map(
    (f, i) => 0.34 + max(0, f - 0.21) * 6.5 + (g.weather === 1 && !i ? 3.48 * pulse(0.27, 0.28) : 0),
  )
  if (g.weather === 2) a.side[1] += 2.96 * pulse(0.56, 0.28)
  a.crest = max(a.crest, ...a.levels)
}
export function stageAt(a, z) {
  const i = z >= 0 ? 0 : 1,
    p = min(1, max(0, (i === 0 ? 12 - z : -z) / 12))
  return 0.34 + a.levels[i] * (1 - p) + a.levels[i + 1] * p
}
export function warning(g) {
  if (!g.live || !g.river) return ''
  const t = g.clock / (80 + min(4, g.round) * 10)
  if (t < 0.09) return '看水尺 · 白线以上会漫过低口'
  if (t < 0.43) return g.weather === 1 ? '东坡来水 · 先看织坊' : '第一波 · 留心两岸回流'
  if (t < 0.52) return '水正在退？上游还有一波'
  if (t < 0.78) return '主峰 · 红旗旁看水流方向'
  return '退水 · 沿路看看谁还没回来'
}
