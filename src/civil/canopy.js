// Local tree geometry. Far silhouettes live with terrain. A single nearby
// batch follows the eye, with the same roots and palette as the far pass.
import { ledges } from './surfaces.js'
import { at, R } from './land.js'
import { Mesh, rng, mix, sin, cos, TAU } from '../view/mesh.js'
const { abs, hypot, floor, max } = Math

// Leaves carry branch UV, an exposure estimate and a wind weight.
// All branch cards grow outward from a fork, including below the crown.
function spray(m, root, a, span, rise, width, roll, c, fir, tone, variant) {
  const [x, y, z] = root
  const dx = cos(a),
    dz = sin(a)
  const point = (side, f) => {
    const w = width * side
    return at(
      x + dx * f * span - w * dz * cos(roll),
      y + rise * f + w * sin(roll),
      z + dz * f * span + w * dx * cos(roll),
    )
  }
  const put = (s, f) =>
    m.v.push(
      ...point(s - 0.5, f),
      (variant + s * 0.98 + 0.01) * 0.5,
      ((fir ? 1 : 0) + f * 0.98 + 0.01) * 0.5,
      tone,
      (c >> 16) / 255,
      ((c >> 8) & 255) / 255,
      (c & 255) / 255,
      20 + f * 0.86,
    )
  put(0, 0)
  put(1, 0)
  put(1, 1)
  put(0, 0)
  put(1, 1)
  put(0, 1)
}
export function branchTree({ x, y, z, h, c, fir, street }) {
  const m = new Mesh(),
    r = rng((x * 71937 + z * 817151) | 0)
  const p = street ? 8 : 5,
    scale = h * (street ? 0.028 : fir ? 0.016 : 0.022)
  const lean = r() * TAU,
    bend = h * (0.024 + 0.052 * r())
  const spine = (t) => [x + cos(lean) * bend * (sin(t * 4.1) * 0.57 + t), y + t * h, z + sin(lean) * bend * t]
  let last
  const wood = mix(0x4d3026, 0x847056, r())
  for (const t of [-0.12, 0.024, 0.16, 0.36, 0.59, fir ? 0.94 : 0.78]) {
    const [u, v, w] = spine(t)
    const layer = []
    for (let j = 0; j < p; j++) {
      const a = lean + (TAU * j) / p
      const rad = scale * (1 - t) * (t < 0.03 ? (j % 2 ? 1.35 : 1.92) : 0.98) * (0.91 + 0.23 * r())
      layer.push(at(u + cos(a) * rad, v, w + sin(a) * rad))
    }
    if (last)
      for (let j = 0; j < p; j++) {
        const k = (j + 1) % p
        m.quad(last[j], layer[j], layer[k], last[k], wood, 7, [last[j][0] - u, 0, last[j][2] + w])
      }
    last = layer
  }
  // Taper a branch into a fork using a triangular section.
  function limb(a, b, girth) {
    const arm = Math.atan2(b[2] - a[2], b[0] - a[0])
    const ring = (q, t, j) => {
      const u = (j * TAU) / 3,
        l = t * cos(u)
      return at(q[0] - sin(arm) * l, q[1] + sin(u) * t, q[2] + cos(arm) * l)
    }
    for (let i = 0; i < 3; i++)
      m.quad(
        ring(a, girth, i),
        ring(b, girth * 0.24, i),
        ring(b, girth * 0.24, i + 1),
        ring(a, girth, i + 1),
        wood,
        7,
      )
  }
  const n = fir ? 20 : street ? 11 : 9
  for (let j = 0; j < n; j++) {
    const t = j / n
    const a = j * 2.4 + lean + r() * 0.57
    const base = spine(fir ? 0.22 + t * 0.66 : 0.27 + t * 0.4)
    const len = h * (fir ? 0.286 * (1 - t * 0.86) : 0.42 * (1 - t * t * 0.57)) * (0.8 + r() * 0.39)
    const yRise = h * (fir ? 0.03 - 0.08 * r() : 0.155 + 0.132 * r())
    const fork = [base[0] + len * 0.47 * cos(a), base[1] + yRise * 0.8, base[2] + len * 0.47 * sin(a)]
    const tone = 0.21 + 0.56 * t + 0.29 * cos(a + 0.4)
    const ochre = c >> 16 > 125
    const pigment = mix(c, ochre ? 0x861d0b : 0x253e24, r() * 0.55)
    const tint = mix(c, ochre ? 0xe7a134 : 0xc2b442, r() * 0.45)
    if (!fir || j < 7) limb(base, fork, scale * (0.53 - t * 0.29))
    if (fir) {
      spray(m, base, a, len, yRise, len * 1.26, (r() - 0.5) * 0.9, pigment, true, tone, j % 2)
      spray(
        m,
        base,
        a + 0.26,
        len * 0.89,
        yRise + 0.066 * h,
        len * 0.94,
        1.11,
        pigment,
        true,
        tone + 0.1,
        1 - (j % 2),
      )
    } else {
      for (let k = 0; k < 3; k++) {
        const dir = a + (k - 1) * 0.94 + r() * 0.39
        const d = h * (0.14 + r() * 0.13)
        const lift = h * (0.022 + 0.193 * r())
        const mid = [fork[0] + d * cos(dir) * 0.54, fork[1] + lift * 0.52, fork[2] + d * sin(dir) * 0.54]
        if (street || k === 1) limb(fork, mid, scale * 0.195)
        spray(m, fork, dir, d, lift, d * 1.32, (k - 1) * 0.89 + 0.49 * r(), pigment, false, tone, j % 2)
        spray(
          m,
          mid,
          dir + 0.61,
          d * 0.83,
          lift * 0.31 - 0.033 * h,
          d * 1.27,
          1.28 - r() * 0.82,
          tint,
          false,
          tone - 0.04,
          k % 2,
        )
        if (street && k === 1)
          spray(m, fork, dir - 0.27, d * 0.89, lift * 1.19, d * 1.14, -1.07, pigment, false, tone + 0.08, 1)
      }
    }
  }
  if (fir) spray(m, spine(0.81), lean, 0.05 * h, h * 0.21, 0.19 * h, 1.16, c, true, 1, 0)
  return new Float32Array(m.v)
}

// Spatial bins are filled only once per sector. Retain a bounded cache of
// branch meshes for neighbouring roots when crossing a cell boundary.
export function understory(dev) {
  const bins = new Map(),
    staged = new Set(),
    cache = new Map()
  const key = (i, j) => i * 1024 + j
  function attach(m, id) {
    if (staged.has(id)) return
    staged.add(id)
    m.root = (tree) => {
      const k = key(floor(tree.x / 32), floor(tree.z / 32))
      if (!bins.has(k)) bins.set(k, [])
      bins.get(k).push(tree)
    }
  }
  const packed = new Float32Array(30 * 5600)
  let clearing
  let previous,
    previousY,
    end = 0,
    extent = 0
  function draw(eye, drone, u, list, cast) {
    u[1856] = 0
    if (drone) return
    const x = Math.round(eye[0] / 6) * 6,
      z = Math.round(-eye[2] / 6) * 6
    const y = Math.round((eye[1] - R) / 6) * 6
    const cell = key(x / 6, z / 6)
    if (cell !== previous || previousY !== y) {
      previousY = y
      previous = cell
      const roots = []
      for (let i = floor((x - 48) / 32); i <= floor((x + 48) / 32); i++)
        for (let j = floor((z - 48) / 32); j <= floor((z + 48) / 32); j++)
          for (const tree of bins.get(key(i, j)) || []) {
            // Distance to a padded crown, allowing for half a cell diagonal.
            const above = max(0, abs(y - tree.y - tree.h * 0.5) - tree.h * 0.66)
            const near = hypot(tree.x - x, tree.z - z, above) - tree.h * 0.65 - 5.2
            if (near < 26 && !clearing?.(tree.x, tree.z)) roots.push({ tree, near })
          }
      roots.sort((a, b) => a.near - b.near)
      extent = 26
      end = 0
      for (const { tree, near } of roots) {
        let mesh = cache.get(tree)
        if (!mesh) {
          mesh = branchTree(
            clearing?.pigment ? { ...tree, c: clearing.pigment(tree.x, tree.z, tree.c, tree.fir) } : tree,
          )
          if (cache.size >= 64) cache.delete(cache.keys().next().value)
        } else cache.delete(tree)
        cache.set(tree, mesh)
        if (end + mesh.length > packed.length) {
          extent = max(0, near)
          break
        }
        packed.set(mesh, end)
        end += mesh.length
      }
      if (end) dev.set('branches', { v: packed.subarray(0, end) })
    }
    if (end && extent > 0) {
      u[1856] = extent
      list.push('branches')
      cast.push('branches')
    }
  }
  return {
    ...ledges(),
    attach,
    draw,
    solid(x, y, z, ox, oz) {
      for (let a = floor((x - 2) / 32); a <= floor((x + 2) / 32); a++)
        for (let b = floor((z - 2) / 32); b <= floor((z + 2) / 32); b++) {
          const roots = bins.get(key(a, b))
          if (!roots) continue
          for (const tree of roots) {
            const radius = 0.27 + tree.h * (tree.street ? 0.028 : tree.fir ? 0.016 : 0.022)
            if (
              (x - tree.x) ** 2 + (z - tree.z) ** 2 < radius * radius &&
              // A descent into a crown must not trap the pilot inside the root.
              (ox == null ||
                (x - tree.x) ** 2 + (z - tree.z) ** 2 <= (ox - tree.x) ** 2 + (oz - tree.z) ** 2) &&
              y < tree.y + tree.h * 0.72 &&
              !clearing?.(tree.x, tree.z)
            )
              return true
          }
        }
      return false
    },
    clear(fn) {
      clearing = fn
      cache.clear()
      previous = undefined
    },
  }
}
