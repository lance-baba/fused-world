// Reuse identical GPU vertices. The order of triangle corners stays
// unchanged, so building ranges still address the same index intervals.
// Compare all ten 32-bit words, including split normals, UVs and material.
export function indexedScenery(m) {
  const count = m.v.length / 10
  if (count < 96 || count > 65535) return m
  const vertices = new Float32Array(m.v)
  const bits = new Uint32Array(vertices.buffer)
  const index = new Uint16Array(count + (count & 1))
  const table = new Uint16Array(1 << Math.ceil(Math.log2(count * 2)))
  let size = 0
  outer: for (let j = 0; j < count; j++) {
    const start = j * 10
    let h = bits[start]
    for (let k = 1; k < 10; k++) h = Math.imul(h ^ bits[start + k], 16777619)
    let slot = (h ^ (h >>> 16)) & (table.length - 1)
    match: while (table[slot]) {
      const candidate = table[slot] - 1
      for (let k = 0; k < 10; k++)
        if (bits[candidate * 10 + k] !== bits[start + k]) {
          slot = (slot + 1) & (table.length - 1)
          continue match
        }
      index[j] = candidate
      continue outer
    }
    for (let k = 0; k < 10; k++) bits[size * 10 + k] = bits[start + k]
    index[j] = size++
    table[slot] = size
  }
  return { v: vertices.subarray(0, size * 10), index, count }
}
