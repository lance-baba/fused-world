// A half-metre walking lattice around reserved foundations. Routes are
// smoothed along clear sightlines; camera position never enters the search.
export function routes(plots) {
  const width = 57,
    height = 65,
    count = width * height
  const id = (x, z) => Math.round(x / 50) + 17 + (Math.round(z / 50) + 32) * width
  const pt = (i) => [((i % width) - 17) * 50, (Math.floor(i / width) - 32) * 50]
  const obstacles = [
    ...plots.map(([x, z]) => [x, z, 1.64, 1.46]),
    [0, -2, 1.48, 1.42],
    [7, 2, 1.34, 1.16],
    [7, -2, 1.34, 1.16],
  ]
  const blocked = Uint8Array.from({ length: count }, (_, i) => {
    const [x, z] = pt(i)
    return +obstacles.some(
      ([a, b, w, h]) => Math.abs(x - 100 * a) < 100 * w && Math.abs(z - 100 * b) < 100 * h,
    )
  })
  const cache = new Map()
  function clear(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20)
    for (let j = 1; j < n; j++)
      if (blocked[id(a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n)]) return false
    return true
  }
  return function plan(a, b) {
    if (clear(a, b)) return []
    const s = id(...a),
      e = id(...b),
      key = [...a, ...b].join(',')
    if (cache.has(key)) return cache.get(key).slice()
    const from = new Int32Array(count).fill(-1),
      q = [s]
    from[s] = s
    for (let j = 0; j < q.length && from[e] === -1; j++) {
      const i = q[j]
      for (const v of [i + 1, i - 1, i + width, i - width]) {
        if (
          v < 0 ||
          v >= count ||
          Math.abs((i % width) - (v % width)) > 1 ||
          from[v] !== -1 ||
          (v !== e && blocked[v])
        )
          continue
        from[v] = i
        q.push(v)
      }
    }
    if (from[e] === -1) return []
    let at = a,
      route = [],
      steps = []
    for (let j = e; j !== s; j = from[j]) steps.push(pt(j))
    for (let i = steps.length - 1; i >= 0; i--) {
      if (i > 0 && clear(at, steps[i - 1])) continue
      if (i === 0) break
      at = steps[i]
      route.push(at)
    }
    cache.set(key, route)
    return route.slice()
  }
}
