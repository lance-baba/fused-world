// Indices are derivable. Restores, hydrology forks and forecasts keep only
// authoritative nodes, never object references into a different simulation.
const adjacent = [],
  remote = []
for (let q = -3; q <= 3; q++)
  for (let r = -3; r <= 3; r++) {
    const d = q * q + r * r + q * r
    if (d === 1) adjacent.push([q, r])
    if (d > 0 && d <= 9) remote.push([q, r])
  }
const code = (q, r) => q * 256 + r
const cache = new WeakMap()
export function layout(c) {
  const nodes = c.nodes,
    last = nodes.at(-1),
    prev = cache.get(c)
  if (prev && prev.last === last && prev.count === nodes.length && prev.nodes === nodes) return prev
  const map = new Map(nodes.map((n, i) => [code(n.q, n.r), i]))
  const find = (p) => {
    if (!Number.isInteger(p.q) || !Number.isInteger(p.r)) return
    const i = map.get(code(p.q, p.r)),
      n = nodes[i]
    return n && p.q === n.q && p.r === n.r ? i : undefined
  }
  function ring(p, wide = false) {
    const ids = []
    for (const [q, r] of wide ? remote : adjacent) {
      const i = map.get(code(p.q + q, p.r + r))
      if (i !== undefined) ids.push(i)
    }
    return ids
  }
  const short = nodes.map((n) => ring(n).sort((a, b) => a - b))
  let long
  const view = {
    nodes,
    count: nodes.length,
    last,
    short,
    at: (p) => nodes[find(p)],
    ring,
    local: (p) => short[find(p)] ?? ring(p),
    edges: (far) => (far ? (long ??= nodes.map((n) => ring(n, true).sort((a, b) => a - b))) : short),
  }
  cache.set(c, view)
  return view
}
// Index the endpoints and ramps in 32-metre cells. A walking camera can
// call floor() over twenty times per frame. Most cells are empty.
const bucket = (x, z) => Math.floor(x / 32) * 512 + Math.floor(z / 32)
const empty = []
export function crossings(c, x, z) {
  const index = layout(c)
  if (!index.cells) {
    const cells = new Map()
    for (const n of c.nodes) {
      const a = c.nodes[n.parent] || n
      for (
        let i = Math.floor((Math.min(a.x, n.x) - 13) / 32);
        i <= Math.floor((Math.max(a.x, n.x) + 13) / 32);
        i++
      )
        for (
          let j = Math.floor((Math.min(a.z, n.z) - 13) / 32);
          j <= Math.floor((Math.max(a.z, n.z) + 13) / 32);
          j++
        ) {
          const k = i * 512 + j
          if (!cells.has(k)) cells.set(k, [])
          cells.get(k).push(n)
        }
    }
    index.cells = cells
  }
  return index.cells.get(bucket(x, z)) || empty
}
