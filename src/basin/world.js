import * as classic from './classic.js'
import { gates, logEvent, resetRiver, stageAt, driveRiver, storms } from './river.js'
// The physical coordinates of the canyon are in metres. North is +z.
// Water, ghost placement, navigation, the map and feet share this lattice.
import { clamp, rng } from '../view/mesh.js'
export const HZ = 60,
  W = 49,
  N = W * W,
  cell = (x, z) => Math.round(x / 2) + 24 + (Math.round(z / 2) + 24) * W,
  X = (i) => ((i % W) - 24) * 2,
  Z = (i) => (((i / W) | 0) - 24) * 2
const { min, max, abs, hypot, sin, cos, round } = Math
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const dirs = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
]
export const designs = [
  ['叠石堤', 0, 1, '封住一格水口，高出地面 3 米'],
  ['升降闸', 1, 1, '靠近可开闸或合闸'],
  ['栈桥', 1, 0, '跨河通行，桥下过水'],
  ['高脚台', 2, 0, '抬高落脚点，可存放货箱'],
  ['斜梯', 1, 0, '沿标记方向上高台'],
  ['木屋', 3, 1, '架空的安置屋，可接纳一户'],
  ['望灯', 1, 0, '夜间发光，可作路标'],
  ['疏水沟', 0, 0, '挖低地面，掘石。填回消耗一石'],
  ['拆除', 0, 0, '完整回收材料'],
  ['竹圃', 1, 0, '汛后未被淹可采两份木材'],
  ['廊亭', 2, 1, '可拼接的高台与瓦顶，桥下过水'],
  ['木栅', 1, 0, '挡住 1.4 米浅水，洪峰可能越顶'],
]
export const districts = ['西岸粮市', '东岸织坊', '北街药铺']
export const contracts = [
  ['初汛', 2.86, 0, '北面的两个低口会进水'],
  ['回水', 3.2, 1, '南口也会决堤，留意下游'],
  ['山崩', 3.56, 2, '西北崖涌出山洪，渠口落石，守住西后街'],
  ['百年潮', 3.96, 3, '西北和东南崖同时来水，提前把货移上高台'],
]
export const spill = [
  { x: -10, z: 22 },
  { x: 10, z: 22 },
  { x: 0, z: 36 },
]
export const springs = [
  { x: -30, z: 12 },
  { x: 30, z: -10 },
]
export const landing = { x: 0, z: 38 }
export const ready = (g) => g.records.length >= 4 && g.stars >= 18
export const bell = { x: -10, z: 0 }
export const refuge = { x: -12, z: 34 }
export const houses = [
  // x,z, entrance facing (0:north), colour family, name
  [-18, 10, 2, 0, '谷仓'],
  [18, 10, 2, 1, '织坊'],
  [-14, 18, 2, 2, '药铺'],
  [-26, 0, 1, 1, '风炉'],
  [26, -2, 3, 0, '铜匠铺'],
  [-18, -14, 0, 2, '面包房'],
  [16, -14, 0, 0, '染坊'],
  [14, 18, 2, 1, '观水馆'],
  [-24, 18, 2, 2, '船工家'],
  [24, -14, 0, 1, '花匠家'],
  [-20, 32, 1, 0, '山驿'],
  [18, 32, 3, 2, '藏书楼'],
  [0, 44, 2, 1, '钟楼'],
].map(([x, z, r, c, name], i) => ({ x, z, r, c, name, i }))
export const supplies = [
  '谷仓木材',
  '织坊木材',
  '药铺石料',
  '风炉石料',
  '铜匠石料',
  '面包房木材',
  '染坊木材',
  '观水馆石料',
  '船家木材',
  '花匠木材',
  '山驿石料',
  '藏书楼木材',
  '钟楼石料',
]
export const orchard = [
  [-17, -41, 1, 7.7],
  [-21, -36, 2, 7],
  [18, -30, 2, 9],
  [-23, -22, 1, 8],
  [-28, 7, 0, 10],
  [25, 23, 1, 8],
  [-25, 27, 2, 8],
  [15, 36, 1, 11],
  [-5, 36, 0, 7],
  [10, 14, 2, 6],
  [-27, -9, 1, 7],
  [9, -16, 0, 7],
  [26, 6, 2, 8],
  [-20, 23, 0, 7],
]
export const stall = (x, z) => abs(z - (x > 0 ? -7 : -4)) < 0.92 && abs(x) > 14.1 && abs(x) < 25.9
export const prop = (x, z) => stall(x, z) || orchard.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.29)
export const sealed = (g, i) => g.round === 0 && abs(X(i)) === 6 && abs(Z(i) + 10) <= 2
export const goods = [
  { x: -18, z: 6 },
  { x: 18, z: 6 },
  { x: -14, z: 14 },
]
export const interior = (x, z) => houses.find((a) => abs(a.x - x) < 3.3 && abs(a.z - z) < 3.1)
export function wall(x, z) {
  for (const a of houses) {
    if (abs(x - a.x) > 3.42 || abs(z - a.z) > 3.42) continue
    const [dx, dz] = dirs[a.r],
      u = (x - a.x) * dz - (z - a.z) * dx,
      v = (x - a.x) * dx + (z - a.z) * dz
    if (abs(u) > 2.65 || v < -2.62 || (v > 2.62 && abs(u) > 0.98) || (v < -1.59 && abs(u) < 1.76)) return a
  }
}
export function terrain(x, z) {
  const a = abs(x),
    b = abs(z)
  if (a <= 4 && z < 30) return -1.28
  if (a === 6 && z < 26) return abs(b - 10) <= 2 ? 1.18 : 4.32
  if (z >= 30 && z <= 48 && a < 27) return 8
  if (z >= 22 && z < 30 && a < 28) return 1.18 + (z - 22) * 0.853
  if (a <= 4 && z >= 26 && z < 30) return -1.28
  if (z <= -22 && a > 6 && a < 30) return 1.18 + min(8, (-22 - z) * 0.49)
  if (a <= 30 && z < 24) return 1.18
  const outer = max(0, a - 30)
  return (
    1.18 +
    min(13, outer * 0.52) +
    min(8, max(0, b - 22) * 0.44) +
    0.58 * sin(x * 0.31 + z * 0.19) * min(outer * 0.17, 1)
  )
}
const xs = Int8Array.from({ length: N }, (_, i) => X(i)),
  zs = Int8Array.from({ length: N }, (_, i) => Z(i))
const bed = Float32Array.from({ length: N }, (_, i) => terrain(X(i), Z(i)))
export function ground(x, z) {
  const a = Math.floor(x / 2) * 2,
    b = Math.floor(z / 2) * 2,
    u = (x - a) / 2,
    v = (z - b) / 2
  const y = terrain(a, b),
    p = terrain(a + 2, b),
    q = terrain(a, b + 2),
    r = terrain(a + 2, b + 2)
  return u + v <= 1 ? y + (p - y) * u + (q - y) * v : r + (q - r) * (1 - u) + (p - r) * (1 - v)
}
export const bridge = (x, z) => abs(x) <= 10 && (abs(z) < 1.91 || abs(z - 20) < 1.58 || abs(z + 20) < 1.6)
export const bridgeY = (x) => 4.55 - max(0, abs(x) - 6) * 0.84
export const item = (g, i) => g.structures[i]
export const closed = (b) => b && (b.k === 0 || b.k === 11 || (b.k === 1 && !b.open))
export const top = (b, i) =>
  closed(b)
    ? bed[i] + (b.k === 11 ? 1.4 : 3)
    : b?.k === 2
      ? max(1.25, bed[i] + 0.09)
      : b?.k === 3 || b?.k === 5 || b?.k === 10
        ? max(4, bed[i] + 2.82)
        : null
export function floor(g, x, z) {
  const i = cell(x, z),
    b = item(g, i)
  let y = sealed(g, i) ? 4.3 : ground(x, z)
  if (bridge(x, z)) y = max(y, bridgeY(x))
  else if (g.river && abs(abs(x) - 6) < 0.45) {
    // Smooth the short 23 cm lip where the stone crest meets each timber deck.
    const gap = min(abs(z) - 1.91, abs(z - 20) - 1.58, abs(z + 20) - 1.6)
    if (gap < 0.6) y += 0.23 * clamp(1 - gap / 0.6) * clamp(1 - abs(abs(x) - 6) / 0.45)
  }
  if (b?.k === 4) {
    const [u, v] = dirs[b.r]
    return max(y, bed[i] + 1.41 * (1 + u * (x - X(i)) + v * (z - Z(i))))
  }
  if (g.carved) {
    const u = Math.floor(x / 2) * 2,
      v = Math.floor(z / 2) * 2,
      s = (x - u) * 0.5,
      t = (z - v) * 0.5
    const d = (x, z) => (item(g, cell(x, z))?.k === 7 ? 0.76 : 0)
    y -=
      s + t <= 1
        ? d(u, v) * (1 - s - t) + s * d(u + 2, v) + t * d(u, v + 2)
        : d(u + 2, v + 2) * (s + t - 1) + (1 - s) * d(u, v + 2) + (1 - t) * d(u + 2, v)
  }
  return max(y, top(b, i) ?? -10)
}
export const wet = (g, x, z) => (g.depth[cell(x, z)] > 0.035 ? g.head[cell(x, z)] : -9)
export const safe = (g, x, z) => wet(g, x, z) < floor(g, x, z) + 0.39
const neighbours = [1, -1, W, -W]
function base(g, i) {
  const b = item(g, i),
    x = X(i),
    z = Z(i)
  if (closed(b)) return top(b, i)
  if (sealed(g, i)) return 4.3
  if (b?.k === 7) return bed[i] - 0.76
  return bed[i]
}
export function tide(g) {
  if (!g.river) return classic.tide(g)
  const n = g.round,
    t = g.clock,
    duration = 80 + min(n, 4) * 10
  if (!g.live) return { h: 0.34, stage: g.result ? '退潮' : '备汛', left: 0 }
  const h = contracts[min(n, 3)][1] + (n > 3 ? 0.14 * sin(n) : 0)
  const t0 = t / duration
  return {
    h: stageAt(g.river, 0),
    peak: h,
    stage: t0 < 0.3 ? '初涨' : t0 < 0.46 ? '暂退' : t0 < 0.74 ? '再涨' : '回落',
    left: Math.ceil(duration - t),
    duration,
  }
}
// 10 Hz conservative pair exchange. Only reservoirs and the outflow
// boundary inject/remove water. Never let four neighbours drain a cell twice.
export function flood(g) {
  const { depth, head, change } = g
  if (g.bedKey !== g.revision || g.bedRound !== g.round) {
    g.elevation = Float32Array.from(bed, (_, i) => base(g, i))
    g.bedKey = g.revision
    g.bedRound = g.round
  }
  if (g.live) driveRiver(g, tide(g).peak, tide(g).duration, g.elevation)
  for (let sub = 0; sub < 5; sub++) {
    for (let i = 0; i < N; i++) {
      const x = xs[i],
        z = zs[i],
        y = g.elevation[i]
      if (abs(x) <= 4 && z <= 28) depth[i] = max(0, stageAt(g.river, z) - y)
      else if (abs(x) === 10 && z === 16 && g.river.side[x > 0 ? 0 : 1] > 0.36)
        depth[i] = max(0, g.river.side[x > 0 ? 0 : 1] - y)
      else if (g.live && ((g.round >= 2 && x === -30 && z === 12) || (g.round >= 3 && x === 30 && z === -10)))
        depth[i] = max(
          0,
          0.34 +
            (g.round === 2 ? 2.54 : 2.95) *
              Math.max(0, 1 - Math.abs(g.clock / tide(g).duration - (x < 0 ? 0.45 : 0.61)) / 0.32) -
            y,
        )
      else if (z <= -46 || abs(x) >= 46) depth[i] = 0
      head[i] = depth[i] + y
      change[i] = 0
    }
    for (let i = 1; i < N - W; i++) {
      if ((i + 1) % W === 0) continue
      for (let j = i + 1; j <= i + W; j += W - 1) {
        const a = head[i] > head[j] ? i : j,
          b = a === i ? j : i
        if (depth[a] <= 0) continue
        const f = min(depth[a] * 0.23, (head[a] - head[b]) * 0.219)
        change[a] -= f
        change[b] += f
      }
    }
    for (let i = 0; i < N; i++) {
      depth[i] += change[i]
      head[i] += change[i]
    }
  }
  g.waterRev++
}
// Read-only forecast. Same scheduler and threshold as a stationary player.
// Yield slices so a finger can cancel the map even on a low-power phone.
export function* forecast(g) {
  if (!g.river) return yield* classic.forecast(g)
  const w = {
    ...g,
    depth: g.depth.slice(),
    river: resetRiver(),
    preview: true,
    head: g.head.slice(),
    change: new Float32Array(N),
    live: true,
    clock: 0,
  }
  const first = new Float32Array(N),
    maxDepth = new Float32Array(N),
    atRisk = new Set(),
    total = tide(w).duration
  for (let step = 1; step <= total * 10; step++) {
    w.clock = step * 0.1
    flood(w)
    for (let i = 0; i < N; i++)
      if (w.depth[i] > maxDepth[i]) {
        maxDepth[i] = w.depth[i]
        if (!first[i] && w.depth[i] > 0.39) first[i] = w.clock
      }
    for (const [j, a] of g.cargo.entries())
      if (g.pack !== j && wet(w, a.x, a.z) > floor(w, a.x, a.z) + 0.67) atRisk.add(j)
    if (step % 10 === 0) yield step / (total * 10)
  }
  return { first, maxDepth, atRisk: [...atRisk].sort() }
}
export function valley(seed = 42, creative = false) {
  const rand = rng(seed + 875)
  const g = {
    seed,
    river: resetRiver(),
    weather: 0,
    events: [],
    delivered: false,
    harvest: 'cart',
    creative,
    aloft: 0,
    flying: false,
    tick: 0,
    round: 0,
    clock: 0,
    live: false,
    day: 1,
    wood: 9,
    stone: 7,
    stars: 0,
    structures: {},
    cuts: [false, false, false],
    depth: new Float32Array(N),
    head: new Float32Array(N),
    change: new Float32Array(N),
    waterRev: 0,
    revision: 0,
    carved: 0,
    resources: [],
    rescued: [],
    records: [],
    pack: -1,
    p: {
      x: -10,
      z: -38,
      y: 0,
      yaw: 0,
      pitch: 0.158,
      range: 6.3,
      vx: 0,
      vz: 0,
      vy: 0,
      angle: 0,
      swim: false,
      step: 0,
      impact: 0,
      grounded: true,
    },
    job: null,
    notice: '桥西最后一车谷种 · 下坡去粮市',
    noticeEnd: 370,
  }
  g.p.y = floor(g, g.p.x, g.p.z)
  g.cargo = goods.map((a) => ({ ...a, lost: false }))
  g.people = valleyPeople()
  g.found = []
  g.rebuilt = [0, 0, 0]
  for (let i = 0; i < 105; i++) {
    const x = (rand() > 0.5 ? 1 : -1) * (31 + rand() * 12),
      z = -36 + rand() * 75
    if (g.resources.some((b) => dist({ x, z }, b) < 2.4)) continue
    g.resources.push({ x, z, kind: i % 3 ? 'tree' : 'rock' })
  }
  for (const [x, z] of [
    [-15, -32],
    [-14, -27],
    [-13, -18],
    [-20, -6],
    [-24, 8],
    [12, 6],
    [12, -8],
    [24, 14],
    [-8, 16],
    [8, -14],
    [-22, 26],
    [22, 26],
  ]) {
    g.resources.push({ x, z, kind: x % 3 ? 'tree' : 'rock' })
  }
  flood(g)
  return g
}
export function tell(g, msg) {
  g.notice = msg
  g.noticeEnd = g.tick + 186
}
export function target(g, range = 3) {
  const p = g.p
  return cell(p.x + sin(p.yaw) * range, p.z + cos(p.yaw) * range)
}
export function check(g, i, k, r = 0) {
  const x = X(i),
    z = Z(i),
    b = item(g, i)
  if (!Number.isInteger(i) || i < 0 || i >= N || !designs[k] || !dirs[r]) return '选址无效'
  if (hypot(g.p.x - x, g.p.z - z) > 6.15) return '靠近一些'
  if (k === 8) {
    if (!b) return '对准要拆的构件'
    if (b.k === 7 && !g.stone && !g.creative) return '填沟需要一石'
    if (
      cell(g.p.x, g.p.z) === i ||
      g.people.some((a) => cell(a.x, a.z) === i) ||
      g.rescued.includes(i) ||
      g.cargo.some((a, j) => j !== g.pack && cell(a.x, a.z) === i)
    )
      return '这里还有人或货物'
    return ''
  }
  if (b) return '这里已经建造过'
  if (
    (abs(x) === 10 && z === 16) ||
    springs.some((a) => dist(a, { x, z }) < 1.44) ||
    dist(landing, { x, z }) < 2.76 ||
    (abs(x + 12) <= 2 && z === 32) ||
    sealed(g, i) ||
    prop(x, z) ||
    orchard.some(([a, b]) => hypot(x - a, z - b) < 1.48) ||
    houses.some((a) => a.x + 4 * dirs[a.r][0] === x && a.z + 4 * dirs[a.r][1] === z) ||
    abs(x) > 42 ||
    abs(z) > 42 ||
    interior(x, z) ||
    bridge(x, z) ||
    [bell, refuge, ...spill, ...goods, ...g.people, ...g.cargo, ...g.resources.filter((a) => !a.used)].some(
      (a) => dist({ x, z }, a) < 1.44,
    )
  )
    return '留出通道'
  if (Object.keys(g.structures).length >= 120) return '本谷最多 120 件'
  if (hypot(g.p.x - x, g.p.z - z) < 1.28) return '退后一步'
  if (k === 7 && bed[i] < 0) return '已是河床'
  if ((k === 4 || k === 5 || k === 9 || k === 11) && bed[i] < 1) return '在岸上建造'
  if (!g.creative && (g.wood < designs[k][1] || g.stone < designs[k][2])) return '取木或采石补给'
  return ''
}
export function build(g, i, k, r = 0) {
  const error = check(g, i, k, r)
  if (error) {
    tell(g, error)
    return false
  }
  const take = k === 8,
    b = take ? item(g, i) : { k, r },
    sign = take ? -1 : 1
  if (!g.creative) {
    g.wood -= sign * designs[b.k][1]
    g.stone -= sign * (b.k === 7 ? -1 : designs[b.k][2])
  }
  if (b.k === 7) g.carved++
  if (take) delete g.structures[i]
  else g.structures[i] = b
  g.depth[i] = min(g.depth[i], max(0, g.head[i] - base(g, i)))
  g.revision++
  g.head[i] = base(g, i) + g.depth[i]
  if (g.depth[i] > 0.001 || g.live || b.k === 7) g.waterRev++
  logEvent(g, take ? 'remove' : 'build', i, b.k)
  tell(g, (take ? '收回 · ' : '落成 · ') + designs[b.k][0])
  return true
}
export function begin(g) {
  if (g.live || g.pack >= 0) return false
  g.floodTicks = 0
  g.roads = {}
  g.alerted = false
  g.river = resetRiver()
  logEvent(g, 'bell', g.weather)
  g.live = true
  g.result = null
  g.clock = 0
  for (const a of Object.values(g.structures)) if (a.k === 9) a.wet = false
  tell(g, '钟声越过峡谷。留心两岸水口！')
  return true
}
export function next(g) {
  if (!g.result || g.live) return
  g.clock = 0
  g.round++
  g.river = resetRiver()
  g.delivered = false
  g.day++
  g.result = null
  g.pack = -1
  g.stone += 3 + g.rebuilt[2]
  g.wood += 3 + g.rebuilt[0]
  if (g.round >= 2) g.cuts[(g.round - 2) % 3] = false
  for (const a of g.resources) if (!item(g, cell(a.x, a.z))) a.used = false
  g.cargo = goods.map((a) => ({ ...a, lost: false }))
  g.rescued = []
  g.people = valleyPeople()
  g.revision++
  g.depth.fill(0)
  flood(g)
  tell(g, '新汛期 · ' + contracts[min(g.round, 3)][3])
}
function valleyPeople() {
  return goods.map((a, i) => ({
    ...a,
    x: a.x + (i === 2 ? 2 : Math.sign(a.x) * 2),
    home: i,
    walk: false,
    travel: 0,
    facing: 2,
    save: false,
  }))
}
// A path crosses continuous doorways, resources and stair treads.
// Direction of travel must match a stair axis. Never waive a high step.
export function walkEdge(g, x, z, u, v) {
  const start = cell(x, z),
    end = cell(u, v)
  for (const i of [start, end]) {
    const b = item(g, i)
    if (b?.k === 4) {
      const [sx, sz] = dirs[b.r]
      if (Math.abs((u - x) * sz - (v - z) * sx) > 0.12) return false
    }
    if (b?.k === 5 && i === end) {
      const [sx, sz] = dirs[b.r]
      if (sx * (x - u) + sz * (z - v) < 0.1) return false
    }
  }
  let y = floor(g, x, z)
  const n = Math.max(1, Math.ceil(hypot(u - x, v - z) / 0.15))
  for (let j = 1; j <= n; j++) {
    const a = x + ((u - x) * j) / n,
      b = z + ((v - z) * j) / n,
      h = floor(g, a, b)
    if (wall(a, b) || prop(a, b) || Math.abs(h - y) > 0.32 || !safe(g, a, b)) return false
    y = h
  }
  for (const r of g.resources) {
    if (r.used || abs(r.x - u) > 4 || abs(r.z - v) > 4) continue
    const t = clamp(((r.x - x) * (u - x) + (r.z - z) * (v - z)) / max(0.001, (u - x) ** 2 + (v - z) ** 2))
    if (hypot(x + (u - x) * t - r.x, z + (v - z) * t - r.z) < (r.kind === 'tree' ? 0.51 : 0.88)) return false
  }
  return true
}
export function routes(g, a) {
  // Walkable cells only. Goal may be a player shelter with free space.
  const haven = cell(refuge.x + (a.home - 1) * 2, refuge.z - 2),
    start = cell(a.x, a.z),
    from = new Int32Array(N).fill(-1),
    q = [start]
  from[start] = start
  for (let j = 0; j < q.length; j++) {
    const i = q[j],
      x = X(i),
      z = Z(i)
    if ((item(g, i)?.k === 5 && !g.rescued.includes(i)) || i === haven) {
      const path = []
      for (let k = i; k !== start; k = from[k]) path.unshift(k)
      if (dist(a, { x: X(start), z: Z(start) }) > 0.06) {
        if (!walkEdge(g, a.x, a.z, X(start), Z(start))) return
        path.unshift(start)
      }
      return { path, goal: i }
    }
    for (const b of neighbours) {
      const k = i + b,
        u = X(k),
        v = Z(k)
      if (
        g.rescued.includes(k) ||
        abs(u) > 42 ||
        abs(v) > 42 ||
        from[k] !== -1 ||
        wall(u, v) ||
        prop(u, v) ||
        !safe(g, u, v)
      )
        continue
      if (!walkEdge(g, x, z, u, v)) continue
      from[k] = i
      q.push(k)
    }
  }
}
function movePeople(g) {
  for (const a of g.people) {
    a.walk = false
    if (!a.called || a.save) {
      if (g.live && !a.save && dist(g.p, a) > 3.1) {
        const dir = Math.atan2(-a.x, 10 - a.z) - a.facing
        a.facing += Math.atan2(sin(dir), cos(dir)) * 0.07
      } else if (dist(g.p, a) < 3.1) a.facing = Math.atan2(g.p.x - a.x, g.p.z - a.z)
      continue
    }
    if (
      !a.path ||
      g.rescued.includes(a.goal) ||
      a.rev !== g.revision ||
      (a.path.length && !safe(g, X(a.path[0]), Z(a.path[0])))
    ) {
      if (g.tick % 30 !== 0 && a.rev === g.revision) continue
      const route = routes(g, a)
      a.rev = g.revision
      if (!route) {
        a.path = null
        continue
      }
      a.path = route.path
      a.goal = route.goal
    }
    if (!a.path.length) {
      if (item(g, a.goal)?.k === 5) {
        if (g.rescued.includes(a.goal)) {
          a.path = null
          continue
        }
        g.rescued.push(a.goal)
        g.revision++
      }
      a.save = true
      logEvent(g, 'rescue', a.home, a.goal)
      tell(g, districts[a.home] + ' · 已安置')
      continue
    }
    const x = X(a.path[0]) - a.x,
      z = Z(a.path[0]) - a.z,
      d = hypot(x, z)
    if (d < 0.06) {
      a.x += x
      a.z += z
      a.path.shift()
      continue
    }
    if (
      wall(a.x + (x / d) * 0.052, a.z + (z / d) * 0.052) ||
      !safe(g, a.x + (x / d) * 0.052, a.z + (z / d) * 0.052)
    ) {
      a.path = null
      continue
    }
    a.x += (x / d) * 0.052
    a.z += (z / d) * 0.052
    a.facing = Math.atan2(x, z)
    a.travel += 0.052
    a.walk = true
  }
}
export function action(g) {
  if (!g.river) return classic.action(g)
  const p = g.p,
    i = cell(p.x, p.z),
    near = []
  const ask = (a, label, type, id = 0, reach = 2.55) => {
    const d = dist(p, a)
    if (d < reach) near.push({ type, id, label, d })
  }
  if (g.flying) return { type: 'down', label: '返回地面' }
  if (g.aloft > 0) return
  if (!g.live && (g.creative || ready(g)) && g.pack < 0) ask(landing, '登上云舟', 'fly', 0, 1.76)
  if (g.result && !g.round && g.harvest === 'wet' && dist(p, goods[0]) < 2.5)
    return { type: 'dry', label: '摊开湿谷', id: 0 }
  if (g.pack >= 0)
    return {
      type: 'drop',
      id: g.pack,
      label: !safe(g, p.x, p.z)
        ? '水太深'
        : g.pack === 0
          ? !g.round && dist(p, { x: -12, z: -30 }) < 4
            ? '卸下播种'
            : '停放谷车'
          : '放下货箱',
    }
  for (const i of [cell(p.x, p.z), ...neighbours.map((n) => cell(p.x, p.z) + n)]) {
    if (item(g, i)?.k === 9 && item(g, i).ripe) ask({ x: X(i), z: Z(i) }, '收竹 +2', 'bamboo', i, 2.2)
  }
  if (!g.live && !g.result && !g.creative)
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        ask(
          { x: s * (16 + j * 4), z: s < 0 ? -4 : -7 },
          s < 0 ? '换石 · 木3 换石2' : '换木 · 石2 换木2',
          'trade',
          s,
          2.65,
        )
      }
  const h = interior(p.x, p.z)
  if (h && !g.found.includes(h.i)) ask(h, '领取' + supplies[h.i], 'supply', h.i, 2.32)
  for (const [j, a] of g.cargo.entries())
    if (!a.lost && !(j === 0 && !g.round && g.result))
      ask(a, j === 0 ? '推谷车' : '背起' + ['谷种', '织机', '药匣'][j], 'carry', j, 1.87)
  for (const a of g.people)
    if (!a.save && !a.called) ask(a, '带路 · ' + ['禾音', '阿织', '岚婆'][a.home], 'guide', a.home)
  for (const [j, a] of spill.entries())
    ask(
      a,
      g.cuts[j] ? '封回 · ' + gates[j] : '凿通 · ' + gates[j] + ' −2石',
      g.cuts[j] ? 'plug' : 'cut',
      j,
      3.1,
    )
  for (const [j, a] of g.resources.entries())
    if (!a.used) ask(a, a.kind === 'tree' ? '伐木 +3' : '采石 +3', 'gather', j)
  for (const b of [i, ...neighbours.map((v) => v + i)])
    if (item(g, b)?.k === 1) ask({ x: X(b), z: Z(b) }, item(g, b).open ? '落闸' : '开闸', 'valve', b, 2.86)
  if (!g.live) ask(bell, g.result ? '下一汛期' : '敲钟迎洪', 'bell', 0, 3.16)
  return near.sort((a, b) => a.d - b.d)[0]
}
export function interact(g, job) {
  const { type, id } = job
  logEvent(g, 'action', type, id)
  if (type === 'dry') {
    g.harvest = 'dried'
    g.wood += 1
    g.revision++
    tell(g, '禾音搭好了晾架 · 抢回半袋种子 +1 木')
  }
  if (type === 'plug') {
    g.cuts[id] = false
    g.revision++
    tell(g, '已封回 · 上游将蓄水')
  }
  if (type === 'fly') {
    g.flying = true
    g.p.vx = g.p.vz = g.p.vy = 0
    tell(g, '拖动环顾，俯瞰亲手守住的城。')
  }
  if (type === 'down') g.flying = false
  if (type === 'bell') {
    if (g.result) next(g)
    else begin(g)
  }
  if (type === 'valve') {
    const b = item(g, id)
    b.open = !b.open
    logEvent(g, 'gate', id, [!b.open, b.open, X(id) < 0 ? 'west' : 'east', g.river.levels.slice()])
    g.revision++
    g.depth[id] = min(g.depth[id], max(0, g.head[id] - base(g, id)))
    g.head[id] = base(g, id) + g.depth[id]
    g.waterRev++
    tell(g, b.open ? '闸门已升起' : '闸门已落下')
  }
  if (type === 'carry' && !g.cargo[id].lost) {
    g.pack = id
    if (id === 0) g.delivered = false
    tell(g, id === 0 ? '沿西岸推到南坡麦场，或送上高台' : '背到山坡或高脚台再放下')
  }
  if (type === 'drop' && safe(g, g.p.x, g.p.z)) {
    if (id === 0) {
      g.delivered = !g.round && dist(g.p, { x: -12, z: -30 }) < 4
      logEvent(g, 'grain', g.delivered ? 'mill' : 'park')
    }
    const { x, z, angle } = g.p
    let spot = { x, z }
    if (!id) {
      const u = x + sin(angle) * 1.12,
        v = z + cos(angle) * 1.12
      if (
        abs(u) < 44 &&
        abs(v) < 46 &&
        safe(g, u, v) &&
        !wall(u, v) &&
        !prop(u, v) &&
        abs(floor(g, u, v) - floor(g, x, z)) < 0.62 &&
        (!g.delivered || dist({ x: u, z: v }, { x: -12, z: -30 }) < 4)
      )
        spot = { x: u, z: v }
      spot.angle = angle
    }
    Object.assign(g.cargo[id], spot)
    g.pack = -1
    g.revision++
    tell(g, id === 0 && g.delivered ? '谷种送达 · 退潮后去麦场看新苗' : '已放下')
  }
  if (type === 'bamboo') {
    const a = item(g, id)
    if (a?.ripe) {
      a.ripe = false
      g.wood += 2
      g.revision++
      tell(g, '竹木 +2')
    }
  }
  if (type === 'trade') {
    if (id < 0 && g.wood >= 3) {
      g.wood -= 3
      g.stone += 2
      tell(g, '换得两石')
    } else if (id > 0 && g.stone >= 2) {
      g.stone -= 2
      g.wood += 2
      tell(g, '换得两木')
    } else tell(g, '材料不够，屋内工作台旁可以补给')
  }
  if (type === 'supply' && !g.found.includes(id)) {
    const n = supplies[id].endsWith('木材') ? 'wood' : 'stone'
    g[n] += 4
    g.found.push(id)
    g.revision++
    tell(g, supplies[id] + ' +4 · 已访 ' + g.found.length + '/13')
  }
  if (type === 'gather') {
    const a = g.resources[id]
    a.used = true
    g[a.kind === 'tree' ? 'wood' : 'stone'] += 3
    g.revision++
  }
  if (type === 'cut') {
    if (!g.creative && g.stone < 2) {
      tell(g, '支撑渠壁需要两石')
      return
    }
    if (!g.creative) g.stone -= 2
    g.cuts[id] = true
    g.revision++
    tell(g, gates[id] + ' · 高水时注意回流')
  }
  if (type === 'guide') {
    g.people[id].called = true
    tell(g, '正向高处撤离。若路被淹，搭桥或在附近建木屋。')
  }
}
function result(g) {
  g.live = false
  const people = g.people.map((a) => a.save || !a.stranded)
  const stock = g.cargo.map((a) => !a.lost)
  const score = people.filter(Boolean).length + stock.filter(Boolean).length
  for (let i = 0; i < 3; i++) if (people[i] && stock[i]) g.rebuilt[i] = min(3, g.rebuilt[i] + 1)
  g.revision++
  g.stars += score
  g.result = { score, people, stock, round: g.round }
  if (!g.round) {
    g.harvest = !stock[0]
      ? 'wet'
      : g.delivered
        ? 'sown'
        : people[0] && dist(g.cargo[0], goods[0]) < 2
          ? 'market'
          : 'safe'
    if (g.harvest === 'market') g.stone += 2
    if (g.delivered && stock[0]) g.wood += 3
  }
  Object.assign(g.result, { weather: g.weather, harvest: g.harvest, crest: g.river.crest })
  g.records.push(g.result)
  logEvent(g, 'ebb', score, g.harvest)
  for (const a of Object.values(g.structures)) if (a.k === 9 && !a.wet) a.ripe = true
  tell(
    g,
    ready(g)
      ? '云舟就绪 · 到北坡钟楼前升空'
      : !g.round
        ? {
            market: '粮市连人带车守住了 · 商队送来两石',
            safe: '谷种已经脱险 · 看看邻居们怎样了',
            sown: '南坡长出了新苗 · 禾音送来三木',
            wet: '谷种湿透了 · 回西粮市摊晒补救',
          }[g.harvest]
        : '退潮 · 留住 ' + people.filter(Boolean).length + ' 户和 ' + stock.filter(Boolean).length + ' 箱',
  )
}
function move(g, cmd) {
  const p = g.p,
    d = 1 / HZ,
    x = cmd.x || 0,
    z = cmd.z || 0
  const h = hypot(x, z),
    v = (p.swim ? 2.6 : g.pack >= 0 ? 4.2 : cmd.run ? 7 + 0.44 * g.rebuilt[1] : 3.96) / max(1, h)
  const ux = (x * cos(p.yaw) + z * sin(p.yaw)) * v,
    uz = (z * cos(p.yaw) - x * sin(p.yaw)) * v
  const acc = p.swim ? 7 : h ? 13 : 19
  p.vx += (ux - p.vx) * d * acc
  p.vz += (uz - p.vz) * d * acc
  if (!h && abs(p.vx) + abs(p.vz) < 1e-9) p.vx = p.vz = 0
  if (h > 0.08) {
    const angle = Math.atan2(ux, uz) - p.angle
    p.angle += Math.atan2(sin(angle), cos(angle)) * 0.27
  }
  const foot = (x, z) =>
    bridge(x, z) && p.y < bridgeY(x) - 1.68 && abs(x) < 5 ? ground(x, z) : floor(g, x, z)
  const can = (x, z) => {
    if (abs(x) > 44 || abs(z) > 46 || wall(x, z) || prop(x, z)) return false
    if (
      g.resources.some(
        (a) =>
          !a.used &&
          abs(a.x - x) < 1 &&
          abs(a.z - z) < 1 &&
          (a.x - x) ** 2 + (a.z - z) ** 2 < (a.kind === 'tree' ? 0.24 : 0.7) &&
          p.y < ground(a.x, a.z) + 1,
      )
    )
      return false
    const y = foot(x, z)
    if (y > p.y + 0.47 && y > wet(g, x, z) + 0.52) return false
    return true
  }
  const oldX = p.x,
    oldZ = p.z
  if (p.vx && can(p.x + d * p.vx, p.z)) p.x += d * p.vx
  if (p.vz && can(p.x, p.z + d * p.vz)) p.z += d * p.vz
  p.step += hypot(p.x - oldX, p.z - oldZ) * (cmd.run ? 3.58 : 4.68)
  if (cmd.jump && g.pack !== 0 && (p.grounded || p.swim)) p.vy = p.swim ? 5.8 : 6.58
  const y = foot(p.x, p.z),
    w = wet(g, p.x, p.z)
  p.vy -= 16 * d
  p.y += d * p.vy
  p.swim = w > y + 1.16 && p.y <= w - 0.87
  p.grounded = p.y <= y
  if (p.grounded || p.swim) {
    p.impact = p.vy < -3 ? 1 : max(0, p.impact - 0.09)
    p.y = max(y, w - 0.87)
    p.vy = 0
    p.grounded = !p.swim
  }
}
export function step(g, cmd = {}) {
  const p = g.p
  g.tick++
  if (cmd.yaw != null) p.yaw = cmd.yaw
  if (cmd.pitch != null) p.pitch = clamp(cmd.pitch, -0.12, 1.13)
  if (cmd.range != null) p.range = clamp(cmd.range, 2.65, 13)
  if (!g.round && !g.live && !g.result && dist(p, bell) < 3.16 && !g.met) {
    g.met = true
    tell(g, '禾音的车在西边粮仓。先去看看，备好再敲钟。')
    logEvent(g, 'foundBell')
  }
  if (!g.job) {
    if (cmd.weather && !g.live && !g.result && !g.round) {
      g.weather = (g.weather + 1) % 3
      logEvent(g, 'weather', g.weather)
      tell(g, storms[g.weather].join(' · '))
    }
    if (cmd.use) {
      const a = action(g)
      if (a) g.job = { ...a, total: a.type === 'gather' || a.type === 'cut' ? 54 : 26, age: 0 }
    } else if (cmd.place && !g.flying && !g.aloft) {
      const [i, k, r] = cmd.place
      const reason = check(g, i, k, r)
      if (reason) tell(g, reason)
      else g.job = { type: 'build', i, k, r, total: 28, age: 0 }
    }
  }
  if (g.job) {
    const j = g.job,
      a =
        j.type === 'build'
          ? { x: X(j.i), z: Z(j.i) }
          : j.type === 'gather'
            ? g.resources[j.id]
            : j.type === 'cut'
              ? spill[j.id]
              : j.type === 'guide'
                ? g.people[j.id]
                : j.type === 'carry'
                  ? g.cargo[j.id]
                  : j.type === 'bell'
                    ? bell
                    : null
    if (a) {
      const d = Math.atan2(a.x - p.x, a.z - p.z) - p.angle
      p.angle += Math.atan2(sin(d), cos(d)) * 0.26
    }
    p.vx = p.vz = 0
    if ((cmd.jump || (g.job.age > 1 && hypot(cmd.x || 0, cmd.z || 0) > 0.2)) && !g.aloft) {
      g.job = null
      tell(g, '已放下工具')
    } else if (++g.job.age >= g.job.total) {
      const j = g.job
      g.job = null
      if (j.type === 'build') build(g, j.i, j.k, j.r)
      else interact(g, j)
    }
  } else if (!g.flying && !g.aloft) move(g, cmd)
  if (g.flying || g.aloft) {
    g.aloft = clamp(g.aloft + (g.flying ? 1 : -1) / 396)
    p.x = landing.x
    p.z = landing.z
    p.y = 8 + g.aloft * g.aloft * (3 - 2 * g.aloft) * 38
  }
  if (g.live) {
    if (!g.floodTicks) logEvent(g, 'warning', g.weather)
    g.floodTicks = (g.floodTicks ?? round(g.clock * HZ)) + 1
    g.clock = g.floodTicks / HZ
    if (g.floodTicks % 6 === 0) {
      flood(g)
      for (const [x, z] of [
        [-10, 16],
        [10, 16],
        [-8, 10],
        [8, 10],
        [-10, 6],
        [10, 6],
      ]) {
        const i = cell(x, z),
          blocked = g.depth[i] > 0.39
        const roads = (g.roads ??= {})
        if (!!roads[i] !== blocked) {
          logEvent(g, 'road', i, [!!roads[i], blocked, x, z, g.depth[i], g.cuts.slice()])
          roads[i] = blocked
        }
      }
      if (!g.alerted && g.clock >= tide(g).duration * 0.413) {
        g.alerted = true
        logEvent(g, 'second', g.weather)
        tell(g, '禾音：看上游的白沫！大水还在后面。')
      }
      for (const i in g.structures)
        if (g.structures[i].k === 9 && g.depth[i] > 0.39) g.structures[i].wet = true
      for (const [j, a] of g.cargo.entries())
        if (!a.lost && (j === g.pack ? g.p.swim : wet(g, a.x, a.z) > floor(g, a.x, a.z) + 0.67)) {
          if (j === g.pack) {
            g.pack = -1
            g.job = null
            Object.assign(a, { x: p.x, z: p.z })
          }
          a.lost = true
          logEvent(g, 'soaked', j, [a.x, a.z])
          tell(g, districts[j] + ' · 货物进水')
        }
      for (const a of g.people) if (!a.save && wet(g, a.x, a.z) > floor(g, a.x, a.z) + 0.89) a.stranded = true
      if (g.clock >= tide(g).duration) result(g)
    }
  }
  movePeople(g)
}
