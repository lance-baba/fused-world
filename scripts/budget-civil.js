import { candidates, network, charter, maxBlocks } from '../src/civil/frontier.js'
import { flight, pad } from '../src/civil/voyage.js'
import { padAim, pursuit } from '../src/civil/ark.js'
import { passage } from '../src/civil/cutter.js'
import { renderer } from '../src/civil/render.js'
import { create, plan, command, tick, check } from '../src/civil/sim.js'
import { plot } from '../src/civil/district.js'
import { towns, buildings, sites, start, wreck, quarry, trips, edge } from '../src/civil/land.js'
import { floor } from '../src/civil/pilot.js'
import assert from 'node:assert/strict'
const counts = {},
  resident = {},
  times = []
let bytes = 0
function submitted(k) {
  if (typeof k === 'string') {
    assert.ok(counts[k], k)
    return counts[k]
  }
  assert.ok(k.count > 0 && k.first >= 0 && (k.first + k.count) / 3 <= counts[k.key])
  return k.count / 3
}
const draw = renderer({
  set(k, m) {
    const a = m.vertices ?? m.v
    if (!counts[k]) assert.ok(a.every(Number.isFinite), k)
    if (m.index && !counts[k]) {
      assert.ok(m.count <= m.index.length && m.count % 3 === 0 && m.index.byteLength % 4 === 0, k)
      assert.ok(
        m.index.every((i) => i < a.length / 10),
        k,
      )
    }
    if (m.spans) for (const [start, end] of m.spans) assert.ok(end > start && start >= 0 && end <= a.length)
    bytes += a.length * 4 + (m.index?.byteLength ?? 0)
    resident[k] = a.length * 4 + (m.index?.byteLength ?? 0)
    counts[k] = (m.count ?? a.length / 10) / 3
  },
  drop(k) {
    delete resident[k]
  },
  draw(u, l, s) {
    assert.ok(u.every(Number.isFinite))
    return { calls: l.length + s.length, triangles: [...l, ...s].reduce((sum, k) => sum + submitted(k), 0) }
  },
})
const g = create()
command(g, 'fly')
command(g, 'scan')
command(g, 'mine', 0)
const overflow = Boolean(process.env.OVERTOP)
command(g, 'build', overflow ? plan('dam', sites[1], 0) : plan('dam', sites[0]))
for (let i = 0; i < 4230; i++) {
  if (i === 2760 && overflow) {
    command(g, 'gate')
    command(g, 'gate')
  }
  if (i === 1900) command(g, 'build', plan('cut', sites[2]))
  tick(g, null)
}
if (overflow) assert.ok(g.spill > 0 && g.flow === g.spill)
if (process.env.FULL) {
  for (let z = -215; z <= 170; z += 28)
    for (let x = -330; x <= 225; x += 28) {
      const j = plan('farm', { x, z })
      if (!check(g, j)) g.works.push({ ...j, done: j.cost })
    }
  assert.equal(g.works.length, 24)
}
if (process.env.CITY) {
  const level = g.level
  g.level = 0
  g.charge = 120
  g.city = charter(Number(process.env.CITY) - 1)
  g.city.skills = ['line', 'high', 'lift', 'surge']
  for (let i = 0; i < +(process.env.BLOCKS || maxBlocks); i++) {
    const kind =
      ['hub', 'home', 'garden', 'wind', 'mill', 'lab', 'sun', 'levee', 'home', 'arch'][i] ||
      (i === 26
        ? 'orbital'
        : ['home', 'home', 'wind', 'garden', 'sun', 'smelt', 'logic', 'depot', 'pantry', 'mill'][i % 10])
    const p = candidates(g, kind)[0]
    g.stock = 220
    assert.ok(p, kind)
    assert.ok(!command(g, 'city', { op: 'build', kind, q: p.q, r: p.r }))
    if (kind === 'home') g.city.nodes.at(-1).people = 24
  }
  if (g.city.industry.plan) g.city.industry.tier = 3
  assert.equal(g.city.nodes.length, +(process.env.BLOCKS || maxBlocks))
  g.level = level
  g.city.opened = g.tick - 100
  network(g)
}
// Replay different crowd phases against the same fully built skyline.
if (process.env.RELAY) {
  g.tick = Number(process.env.RELAY)
  g.clock = g.tick / 20
}
if (process.env.VOYAGE) {
  g.voyage = { ...flight(), hull: true, engine: Number(process.env.VOYAGE), fuel: 60 }
}
let peak = 0,
  triangles = 0,
  calls = 0,
  outer = 0,
  tiles = 0,
  view
// Include both ends and the middle of each street. At close range the
// ground camera can see more facade trim than the usual hub waypoint.
const streets = towns.flatMap(({ x, z }) =>
  [-60, -44, -32, -16, 0, 16, 32, 44, 60].flatMap((d) =>
    d
      ? [
          { x: x + d, z },
          { x, z: z + d },
        ]
      : [{ x, z }],
  ),
)
// One position per frontage, including the waterside loading decks.
// Count the whole view from each spot, not only the targeted building.
const fronts = process.env.FRONTS && buildings.map((b) => ({ x: b.x, z: b.z + plot(b).face * (b.d + 4.45) }))
for (const drone of [false, true]) {
  g.drone = drone
  const p = drone ? g.d : g.p
  // Sample funded streets at different moments without hiding any existing
  // stress cases. Include the landing, the steps and the end of the quay.
  const stations =
    process.env.RELAY &&
    towns.flatMap((t, i) => [
      ...[
        [-17.6, 1.55],
        [-11, 5.7],
        [-14, 12.6],
        [-7, 13],
        [-21, 0],
        [2, 10],
        [1, 19],
        [30, 1],
        [46, 1],
        [60, 0],
        ...(i === 1
          ? [
              [8, -51],
              [8, -61],
              [22, -61],
              [-19, -61],
            ]
          : []),
      ].map(([u, v]) => ({ x: t.x + u, z: t.z + v, town: i })),
    ])
  const watch = process.env.OVERVIEW
    ? [g.city.nodes[0], g.city.nodes.at(-1), { x: 0, z: -400 }, { x: 77, z: -188 }].flatMap((p) =>
        [292, 435, 660, 900, 1150].map((range) => ({ ...p, range })),
      )
    : process.env.DISTRICTS
      ? g.city.nodes
          .filter((n, i) => i % +(process.env.STRIDE || 1) === 0)
          .map((n) => ({ x: n.x, z: n.z - 9.8, range: 132 }))
      : process.env.PAD
        ? [
            { ...pad, range: 81 },
            { ...pad, x: pad.x - 12, range: 44 },
            { x: pad.x + 22, z: pad.z + 6, range: 120 },
            ...[1, 27, 39, 64, 82, 110, 130, 168, 218, 240].map((lift) => ({ ...pad, range: 81, lift })),
          ]
        : process.env.PATROL && [
            { ...passage(g), range: 24 },
            { x: 33, z: 24, range: 343 },
            { x: 106, z: -50, range: 124 },
            { x: 0, z: g.wall.z + 3, range: 131 },
            { x: -136, z: 52, range: 224 },
            { x: -154, z: 61, range: 72 },
          ]
  for (const { x, z, town, range, lift } of watch ||
    stations ||
    fronts ||
    (process.env.STREETS
      ? streets
      : [
          start,
          ...towns,
          wreck,
          ...sites,
          ...quarry,
          ...(process.env.CORE_ONLY
            ? []
            : [
                ...trips,
                { x: edge, z: edge },
                { x: -edge, z: -edge },
                { x: edge, z: -edge },
                { x: -edge, z: edge },
              ]),
        ])) {
    if (lift && !drone) continue
    if (process.env.PAD) Object.assign(g.voyage, { lift: lift || 0, end: lift ? 'launch' : '' })
    if (watch && drone)
      Object.assign(p, { range, pitch: process.env.OVERVIEW ? 1.05 : range < 30 ? 0.28 : 0.43 })
    if (stations) g.relay = { town, start: 0, output: 0 }
    Object.assign(p, { x, z, y: floor(g, x, z) })
    for (let i = 0; i < 8; i++)
      for (const [w, h] of [
        [393, 852],
        [852, 393],
      ]) {
        p.yaw = (i * Math.PI) / 4
        const then = performance.now()
        const scene = lift ? pursuit(g, i % 2) : g
        const a = draw(scene, w, h, { key: g.key, fixedAim: padAim(scene) })
        times.push(performance.now() - then)
        if (process.env.CITY && !drone && x === 161 && z === -51 && i === 6 && w === 852)
          console.log('quay', a.triangles)
        peak = Math.max(
          peak,
          Object.values(resident).reduce((s, v) => s + v, 0),
        )
        if (a.triangles > triangles) {
          triangles = a.triangles
          view = [x, z, i, w, drone]
        }
        calls = Math.max(calls, a.calls)
        tiles = Math.max(tiles, a.tiles)
        outer = Math.max(outer, a.outer)
      }
  }
}
times.sort((a, b) => a - b)
console.log({
  frames: times.length,
  triangles,
  calls,
  view,
  tiles,
  outer,
  peakMiB: peak / 1048576,
  p95: times[Math.floor(0.95 * times.length)],
})
if (process.env.VERBOSE) console.log(counts)
assert.ok(outer <= 4 && tiles <= 16 && triangles <= 190000 && calls <= 46 && peak < 48 * 1048576)
