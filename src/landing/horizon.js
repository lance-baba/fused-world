// The map is fixed during a walk. Retain the complete globe for the descent.
// On foot, an inscribed sphere (87 m) occludes even the tallest peak
// (118 m) beyond acos(87 / eyeRadius) + acos(87 / 118). Include the
// drift of the cached centre and all three vertices at the rim.
import { dot, unit } from '../view/mesh.js'
import { waterBuilder } from '../land/art.js'
export function cap(source, n, limit = -20) {
  const out = new Float32Array(source.length)
  let write = 0,
    start = 0
  for (let i = 0; i < source.length; i += 30) {
    let visible = false
    for (let j = i; j < i + 30; j += 10) {
      if (source[j] * n[0] + source[j + 1] * n[1] + source[j + 2] * n[2] > limit) {
        visible = true
        break
      }
    }
    if (!visible) {
      if (start < i) {
        out.set(source.subarray(start, i), write)
        write += i - start
      }
      start = i + 30
    }
  }
  out.set(source.subarray(start), write)
  return { v: out.subarray(0, write + source.length - start) }
}
export function horizon(dev, map, land, radius = 100) {
  // At R=316.2 the minimum terrain radius is 304.2. The largest
  // horizon angles for eye +30, summit +18, pole drift and cell margin
  // add up to under 1.09 radians. Even at the summit, 45/118 is wider.
  const limit = radius > 100 ? 45 : -20
  let pole,
    water,
    crest,
    previous,
    ceiling = 0
  return (eye, tide) => {
    const n = unit(eye)
    if (tide?.global && ceiling < tide.global) {
      ceiling = tide.global
      crest = waterBuilder(true)(map, ceiling)
      dev.set('worldSea', crest)
      previous = undefined
    }
    if (Math.hypot(...eye) > radius + 30) return ['terrain', tide?.global ? 'worldSea' : 'sea']
    if (!pole || dot(pole, n) < 0.993) {
      pole = n
      water ??= waterBuilder()(map, 0)
      dev.set('headland', cap(land.ground.v, n, limit))
      dev.set('tide', cap(water.v, n, limit))
      previous = undefined
    }
    if (!tide?.level) return ['headland', 'tide']
    const peak = Math.round((tide.secondPeak || tide.peak) * 10)
    if (peak > ceiling) {
      ceiling = peak
      crest = waterBuilder(true)(map, peak)
      previous = undefined
    }
    if (previous !== pole) {
      dev.set('surge', cap(crest.v, n, limit))
      previous = pole
    }
    return ['headland', 'surge']
  }
}
// Bound real vertices, including the animated tips of blades. The support
// point furthest inside each clip plane must be outside to drop a patch.
export function bounds(v) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < v.length; i += 10)
    for (let j = 0; j < 3; j++) {
      box[j] = Math.min(box[j], v[i + j] - 0.32)
      box[j + 3] = Math.max(box[j + 3], v[i + j] + 0.32)
    }
  return box
}
export function inView(m, box) {
  for (let i = 0; i < 2; i++)
    for (let sign = -1; sign <= 1; sign += 2) {
      let d = m[15] + sign * m[12 + i]
      for (let j = 0; j < 3; j++) {
        const a = m[j * 4 + 3] + sign * m[j * 4 + i]
        d += a * box[a > 0 ? j + 3 : j]
      }
      if (d < 0) return false
    }
  return true
}
