// Ported from Windvale 1.0 (7748a17), windvale/traveller.js, makeTraveller.
// Keep the original garment patterns and facial curves in metres. No scene
// graph or second renderer. The two actors share the land pass and palette.
import { sculpt } from './portrait.js'
import { identity } from './identity.js'
import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Vector3 as V } from 'three/src/math/Vector3.js'
import { Euler } from 'three/src/math/Euler.js'
import { clamp, rgb, mix as blend, TAU } from '../view/mesh.js'
const { max, min, abs, cos, sin, exp, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const sstepGL = (a, b, x) => {
  const f = clamp((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}
const inkRGB = (c) => (typeof c === 'number' ? rgb(c).map((v) => v / 255) : c)
const tint = (c, k) => inkRGB(c).map((v) => v * k)
const gold = 0xffc355,
  ivory = 0xffefd2
function sphere(cols, rows) {
  const a = [],
    ix = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < cols; i++) {
      const h = (j / rows - 0.5) * PI,
        b = (i * TAU) / cols
      a.push(cos(h) * sin(b), sin(h), cos(h) * cos(b))
      if (j) {
        const v = j * cols + i,
          w = j * cols + ((i + 1) % cols)
        if (j > 1) ix.push(v - cols, w - cols, v)
        if (j < rows) ix.push(v, w - cols, w)
      }
    }
  const attr = { array: new Float32Array(a) }
  return { attributes: { position: attr, normal: attr }, index: { array: ix } }
}
const ball = sphere(9, 6),
  small = sphere(5, 4)
export function tailor(role = 0, world = identity()) {
  const joints = [],
    parts = [],
    indices = [],
    paint = []
  // Fractional cloth weights are only attached to upper sleeves/thighs.
  // The next joint always holds the corresponding elbow or knee.
  const pulls = new Map()
  let dyeKind = 3
  function joint(parent, x, y, z) {
    const node = {
      parent,
      position: new V(x, y, z),
      rotation: new Euler(),
      scale: new V(1, 1, 1),
      world: new Matrix4(),
      slot: joints.length + role * 28,
    }
    joints.push(node)
    return node
  }
  const rig = joint(null, 0, 0, 0)
  function form(node, color, x, y, z, w, h, d, tilt = 0, taper = 0) {
    const src = w + h + d < 0.24 ? small : ball,
      offset = paint.length / 4,
      dye = inkRGB(color)
    const p = src.attributes.position.array.slice(),
      n = src.attributes.normal.array.slice()
    const co = Math.cos(tilt),
      si = Math.sin(tilt)
    for (let i = 0; i < p.length; i += 3) {
      const r = 1 + taper * p[i + 1],
        a = p[i] * w * r,
        b = p[i + 1] * h,
        e = p[i + 2] * d * r
      p[i] = x + a
      p[i + 1] = y + b * co - e * si
      p[i + 2] = z + e * co + b * si
      const u = n[i] / w,
        v = n[i + 1] / h,
        l = n[i + 2] / d,
        len = Math.hypot(u, v, l)
      n[i] = u / len
      n[i + 1] = (v * co - l * si) / len
      n[i + 2] = (l * co + v * si) / len
      paint.push(...dye, dyeKind)
    }
    for (const k of src.index.array) indices.push(k + offset)
    parts.push({ node, p, n, offset: offset * 3 })
  }
  // Horizontal patterns in metres. Superellipse sections give the pack flat
  // panels, the sleeves a little ease and the boot a broad, level sole.
  function sew(node, color, x, z, sections, shape = 1, count = 10, gather = 0) {
    const dye = inkRGB(color),
      offset = paint.length / 4
    const p = [],
      n = [],
      power = (v) => Math.sign(v) * Math.pow(Math.abs(v), shape)
    for (let j = 0; j < sections.length; j++) {
      const [y, w, d, dz = 0, shade = 1] = sections[j]
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count,
          xx = power(Math.sin(a)),
          zz = power(Math.cos(a))
        const weight =
          gather && j && j < sections.length - 1
            ? clamp((w - 0.038) * 36) * (1 - sstepGL(-0.12, 0.015, y))
            : 0
        const pinch = weight * sin(2.45 * j + gather * 1.32 * xx + 0.87 * zz)
        const ridge = 0.0064 * pinch * (1 - 0.24 * cos(3 * a))
        p.push(x + (w + ridge) * xx, y + weight * 0.009 * xx * gather, z + dz + (d + ridge) * zz)
        const k = shade * (1 + 0.026 * cos(5 * a + j * 1.3) + 0.117 * pinch)
        paint.push(dye[0] * k, dye[1] * k, dye[2] * k, dyeKind)
        if (weight && j >= 2 && j < 6) pulls.set(offset + j * count + i, pinch)
        if (j) {
          const u = offset + j * count + i,
            v = offset + j * count + ((i + 1) % count)
          indices.push(u - count, v - count, u, v - count, v, u)
        }
      }
    }
    for (let j = 0; j < sections.length; j++)
      for (let i = 0; i < count; i++) {
        const a = (j * count + ((i + count - 1) % count)) * 3,
          b = (j * count + ((i + 1) % count)) * 3
        const l = (Math.max(0, j - 1) * count + i) * 3,
          h = (Math.min(sections.length - 1, j + 1) * count + i) * 3
        const dx = p[b] - p[a],
          dz = p[b + 2] - p[a + 2],
          dy = p[h + 1] - p[l + 1]
        const rise = p[b + 1] - p[a + 1]
        const nx = rise * (p[h + 2] - p[l + 2]) - dz * dy,
          ny = dz * (p[h] - p[l]) - dx * (p[h + 2] - p[l + 2]),
          nz = dx * dy - rise * (p[h] - p[l])
        const len = Math.hypot(nx, ny, nz) || 1
        n.push(nx / len, ny / len, nz / len)
      }
    parts.push({
      node,
      p: new Float32Array(p),
      n: new Float32Array(n),
      offset: offset * 3,
      cols: count,
      rows: sections.length - 1,
      closed: true,
    })
  }
  const rain = role && world.hat === 'peak'
  const skin = role ? world.skin : 0xeea579,
    hair = role ? world.hair : 0x422031,
    coat = role ? world.tunic : 0x203447,
    trim = role ? world.mantle : 0xe24621,
    denim = role ? 0x4d5344 : 0x334052,
    leather = role ? 0x623c33 : 0x60372d,
    sole = role ? 0x292522 : 0x181929
  const body = joint(rig, 0, 0, 0),
    head = joint(body, 0, 0.612, 0)
  // Hand-cut panels anchored to the joint. The cross section follows the
  // taper and the seam without introducing another mesh or material.
  function braid(node, col, path, depth = 0.54) {
    const start = paint.length / 4,
      p = [],
      n = [],
      dye = inkRGB(col),
      steps = 4
    for (let j = 0; j < path.length; j++) {
      const [x, y, z, w] = path[j],
        a = path[max(0, j - 1)],
        b = path[min(j + 1, path.length - 1)]
      const dir = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      const u = new V(dir.y, -dir.x, 0).normalize(),
        v = new V().crossVectors(dir, u)
      for (let i = 0; i < steps; i++) {
        const t = (TAU * i) / steps,
          c = cos(t),
          r = sin(t)
        const f = u
          .clone()
          .multiplyScalar(c)
          .addScaledVector(v, r * depth)
        const h = u
          .clone()
          .multiplyScalar(c * depth)
          .addScaledVector(v, r)
          .normalize()
        p.push(x + w * f.x, y + w * f.y, z + w * f.z)
        n.push(h.x, h.y, h.z)
        paint.push(...tint(dye, 0.89 + 0.17 * abs(c)), dyeKind)
        const k = start + j * steps + i,
          l = start + j * steps + ((i + 1) % steps)
        if (j) indices.push(k - steps, k, l, l, l - steps, k - steps)
      }
    }
    parts.push({ node, p, n, offset: 3 * start })
  }
  const canvas = 0xec842c,
    lining = 0x822d21,
    webbing = 0x402633,
    seam = 0x142134,
    alloy = 0x91867c,
    thread = 0xffcc77
  function panel(node, c, x, y, z, w, h, d, kind = 23) {
    const before = dyeKind
    dyeKind = kind
    sew(
      node,
      c,
      x,
      z,
      [
        [y - h, 0.001, 0.001],
        [y - h, w * 0.82, d * 0.78],
        [y - h * 0.71, w, d],
        [y + h * 0.71, w, d],
        [y + h, w * 0.82, d * 0.78],
        [y + h, 0.001, 0.001],
      ],
      0.47,
      8,
    )
    dyeKind = before
  }
  form(rig, denim, 0, -0.006, 0, 0.175, 0.11, 0.115)
  sew(
    body,
    coat,
    0,
    0,
    [
      [0.006, 0.156, 0.106, 0, 0.56],
      [0.021, 0.192, 0.132, 0, 0.7],
      [0.047, 0.195, 0.134],
      [0.059, 0.189, 0.131, 0, 0.8],
      [0.078, 0.2, 0.14],
      [0.124, 0.199, 0.13],
      [0.162, 0.187, 0.123, 0, 0.85],
      [0.205, 0.193, 0.128],
      [0.31, 0.203, 0.133, -0.004],
      [0.423, role ? 0.221 : 0.192, role ? 0.131 : 0.116, -0.005],
      [0.483, role ? 0.234 : 0.172, role ? 0.122 : 0.102],
      [0.523, role ? 0.216 : 0.134, 0.094, 0, 0.86],
      [0.56, role ? 0.122 : 0.089, 0.082, 0, 0.68],
      [0.564, 0.001, 0.001],
    ],
    0.83,
    16,
  )
  if (role) {
    sew(
      body,
      world.mantle,
      0,
      0,
      [
        [0.514, 0.138, 0.122],
        [0.554, 0.128, 0.113],
        [0.594, 0.106, 0.092],
        [0.598, 0.04, 0.06],
      ],
      0.92,
    )
    sew(body, trim, 0, -0.01, [
      [0.523, 0.095, 0.109],
      [0.54, 0.128, 0.112],
      [0.555, 0.125, 0.116, 0, 0.74],
      [0.572, 0.119, 0.112],
      [0.606, 0.093, 0.091, -0.005],
      [0.61, 0.053, 0.055],
    ])
  }
  dyeKind = 20
  sew(
    body,
    skin,
    0,
    0,
    [
      [0.53, 0.097, 0.081, 0.013, 0.71],
      [0.57, 0.068, 0.064, 0.007, 0.95],
      [0.612, 0.057, 0.06, 0, 0.86],
      [0.652, 0.059, 0.059, -0.008, 0.72],
      [0.68, 0.064, 0.065, -0.014, 0.62],
    ],
    1,
    14,
  )
  // Thin curved patches for the eyelids, inset irises and the bridge of
  // the nose. Shared vertices preserve the contour under a moving light.
  function patch(node, cols, rows, kind, at, invert = false) {
    const start = paint.length / 4,
      p = [],
      n = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, c, detail = 0] = at(i / cols, j / rows)
        p.push(x, y, z)
        paint.push(...inkRGB(c), kind === 22 ? 22.125 + (0.75 * i) / cols : kind + detail)
        const k = start + j * (cols + 1) + i
        if (i && j) indices.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
      }
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * (cols + 1) + i
        const delta = (a, b) => new V().fromArray(p, 3 * a).sub(new V().fromArray(p, 3 * b))
        const v = delta(i < cols ? k + 1 : k, i ? k - 1 : k)
          .cross(delta(j < rows ? k + cols + 1 : k, j ? k - cols - 1 : k))
          .normalize()
        n.push(v.x, v.y, v.z)
      }
    // A mirrored face patch still faces the camera (-Z in modelling space).
    if (
      invert ||
      kind === 22 ||
      ((kind === 20 || kind === 21) && cols < 30 && n[Math.floor(n.length / 6) * 3 + 2] > 0)
    )
      for (let i = 0; i < n.length; i++) n[i] = -n[i]
    parts.push({ node, p: new Float32Array(p), n: new Float32Array(n), offset: 3 * start, cols, rows })
  }
  const limbs = [],
    eyes = [],
    locks = [],
    pupils = [],
    brows = [],
    lips = []
  let fringe, tag, cargo, shelter, repair
  {
    dyeKind = 20
    const face = sculpt(patch, head, skin, role, rain)
    // The cheek tape and smoke smear are fitted to the curved cheek, not a billboard.
    if (!role) {
      patch(head, 12, 4, 20, (u, v) => {
        const x = 0.044 + 0.036 * u,
          y = 0.08 + 0.015 * u + 0.012 * (v - 0.5)
        return [x, y, face(x, y) - 0.002, u > 0.26 && u < 0.74 ? 0xe39a70 : 0xffce9e]
      })
      for (let j = 0; j < 3; j++)
        patch(head, 9, 1, 20, (u, v) => {
          const x = -(0.04 + 0.039 * u + 0.005 * j),
            y = 0.071 + 0.013 * u + 0.003 * v * sin(PI * u) - 0.005 * j
          return [x, y, face(x, y) - 0.0018, blend(0x714037, skin, abs(2 * u - 1))]
        })
    } else {
      for (const d of [-1, 1])
        patch(head, 6, 2, 20, (u, v) => {
          const x = d * (0.057 + 0.016 * u),
            y = 0.08 + 0.009 * (v - 0.5) * sin(PI * u)
          return [x, y, face(x, y) - 0.0016, rain ? 0x6de7cc : 0xffbb56]
        })
    }
    for (const side of [-1, 1]) {
      form(head, skin, side * 0.103, 0.094, -0.007, 0.018, 0.033, 0.019, -0.23)
      form(head, 0xc97056, side * 0.114, 0.095, -0.019, 0.006, 0.018, 0.009)
      const eye = joint(head, 0, 0.118, 0)
      const pupil = joint(eye, 0, 0, 0),
        brow = joint(head, side * 0.043, 0.146, 0)
      eyes.push(eye)
      pupils.push(pupil)
      brows.push(brow)
      // Almond opening, raised outer corner, two-tone lagoon iris.
      const lid = (u, t, lift, c) => {
        const x = 0.043 + (role ? 0.025 : 0.0255) * u,
          h = max(0.0001, 1 - u * u) ** 0.71
        const y = (rain ? 0.004 : 0.0015) * u + h * mix(-0.0108, role ? 0.0143 : 0.012, t)
        return [side * x, y, face(x, 0.118 + y) - 0.0029 - 0.0057 * h - lift, c]
      }
      patch(eye, 16, 3, 21, (u, t) =>
        lid(2 * u - 1, t, 0, t === 1 ? 0x996867 : t === 0 ? 0xe7b797 : 0xfff1dc),
      )
      // A fixed orbital fold with a second, travelling velvet edge.
      patch(head, 14, 2, 20, (u, t) => {
        const [x, y] = lid(2 * u - 1, 1, 0)
        const h = 0.118 + y + (0.004 + t * 0.0035) * sin(PI * u)
        return [x, h, face(x, h) - 0.0013, blend(skin, 0x632638, (t === 0.5 ? 0.58 : 0.17) * sin(PI * u))]
      })
      for (const [w, lo, hi, z, a, b] of [
        [0.49, 0.045, 0.991, 0.0013, 0x20343b, 0x251b2b],
        [0.422, 0.118, 0.955, 0.0021, role ? world.eye : 0x4ed9c9, role && !rain ? 0x602419 : 0x0d3551],
        [0.258, 0.318, 0.922, 0.0029, 0x14273a, 0x171427],
      ]) {
        patch(pupil, 12, 3, 21, (u, t) => {
          const q = 2 * u - 1,
            r = Math.sqrt(max(0.0001, 1 - q * q))
          return lid(
            q * w - 0.033,
            (lo + hi) * 0.5 + (t - 0.5) * (hi - lo) * r,
            z,
            blend(a, b, sstepGL(0.03, 0.86, t)),
          )
        })
      }
      patch(eye, 18, 1, 21, (u, t) => {
        const [x, y, z] = lid(2 * u - 1, 1, 0.0035)
        return [
          x + side * 0.005 * u ** 8,
          y + 0.005 * u ** 8 + (t - 0.3) * (0.0007 + 0.0033 * sin(PI * u)),
          z,
          0x301d28,
          0.5 + (t - 0.65) * (0.22 + 0.48 * sin(PI * u)),
        ]
      })
      // Warm lower lid, a fine lash at the corner and reflected skylight.
      patch(eye, 16, 1, 21, (u, t) => {
        const [x, y, z] = lid(2 * u - 1, 0, 0.0009)
        return [x, y - 0.00165 * t * sin(PI * u), z, blend(0xd17855, 0x9e4639, u)]
      })
      for (let k = 0; k < 4; k++) {
        const [x, y, z] = lid(0.97 - 0.12 * k, 1, 0.0039)
        braid(eye, 0x2e1c2a, [
          [x, y + 0.002, z, 0.0015],
          [x + side * 0.0028, y + 0.0048, z - 0.001, 0.0008],
          [x + side * 0.0047, y + 0.0061, z, 0.0001],
        ])
      }
      dyeKind = 21
      form(pupil, 0xfffce5, side * 0.041 - 0.004, 0.004, -0.126, 0.003, 0.0031, 0.0015)
      form(pupil, 0xa9ffec, side * 0.042 + 0.005, -0.0046, -0.125, 0.0016, 0.0016, 0.0008)
      patch(brow, 12, 1, 21, (u, t) => {
        const x = 0.019 + 0.055 * u,
          y =
            (role ? 0.144 : 0.14) +
            0.009 * sin(u * PI * 0.88) +
            0.002 * u +
            (t - 0.5) * (0.001 + (role ? 0.0058 : 0.0086) * sin(PI * u) ** 0.68)
        return [
          side * (x - 0.043),
          y - 0.146,
          face(x, y) - 0.0031,
          tint(hair, 0.91 + 0.48 * (1 - t) + 0.22 * u),
        ]
      })
      for (const [a, b, r] of [
        [0.042, 0.092, 0.0013],
        [0.055, 0.088, 0.0016],
        [0.064, 0.094, 0.0012],
        [0.032, 0.087, 0.0009],
      ])
        form(head, 0xb26049, side * a, b, face(a, b) - 0.001, r, r * 0.8, 0.0009)
    }
    // Each half pivots around the same lip centre. The silhouette changes
    // from a taut line to a half smile without separating the corners.
    for (const side of [-1, 1]) {
      const lip = joint(head, 0, 0.053, 0)
      lips.push(lip)
      patch(lip, 10, 4, 21, (u, v) => {
        const x = side * u * (role ? 0.029 : 0.031)
        const y =
          (role ? 0.0044 : 0.0021) * u * u -
          0.0026 * u * (1 - u) +
          (v - 0.5) * (0.0008 + 0.0104 * (1 - u * u))
        const c = [0xe88167, 0xc46250, 0x4e202e, 0x8d3534, 0xc86955][v * 4]
        return [x, y, face(x, 0.053 + y) - 0.0027 - 0.002 * sin(v * PI), blend(c, skin, abs(v - 0.5) * 0.61)]
      })
      patch(lip, 8, 1, 20, (u, v) => {
        const x = 0.015 * side * u,
          y = -0.004 - 0.003 * (1 - v) * (1 - u * u)
        return [x, y, face(x, 0.053 + y) - 0.0046, v ? 0xf9ba91 : blend(skin, 0xdd785d, 0.64)]
      })
    }
    dyeKind = 22
  }
  sew(
    head,
    hair,
    0,
    0.039,
    [
      [0.02, 0.02, 0.021, 0.046],
      [0.044, 0.073, 0.066, 0.022, 0.65],
      [0.079, 0.1, 0.093, 0.005],
      [0.169, 0.111, 0.103],
      [0.206, 0.116, 0.108, -0.007],
      [0.226, 0.089, 0.097, -0.005],
    ],
    0.89,
    16,
  )

  function lock(node, path, c, width) {
    patch(node, width < 0.01 ? 2 : 6, width < 0.01 ? 6 : 8, 22, (u, t) => {
      const s = 1 - t,
        q = 2 * u - 1
      const point = (i) =>
        s ** 3 * path[0][i] + 3 * t * s * s * path[1][i] + 3 * t * t * s * path[2][i] + t ** 3 * path[3][i]
      const dir = (i) =>
        s * s * (path[1][i] - path[0][i]) +
        2 * s * t * (path[2][i] - path[1][i]) +
        t * t * (path[3][i] - path[2][i])
      const w =
        width * (0.18 + 0.85 * sin(PI * (0.2 + t * 0.8))) * (1 - t ** 8) * (0.16 + 0.84 * sstepGL(0, 0.18, t))
      const d = Math.hypot(dir(0), dir(1)) || 1
      return [
        point(0) + (w * q * dir(1)) / d,
        point(1) - (w * q * dir(0)) / d,
        point(2) - w * (1 - q * q) * (0.55 + 0.11 * sin(7 * u + 2 * t)),
        tint(
          c,
          0.57 +
            0.34 * (1 - q * q) +
            0.24 * sin(PI * t) +
            0.12 * cos(12 * u + 1.2 * t) +
            0.19 * exp(-(((t - 0.49 + q * 0.06) / 0.094) ** 2)),
        ),
      ]
    })
  }
  const hem = role ? joint(rig, 0, 0, 0) : null
  // Both actors share the facial rig. Clothing and silhouette are local to their world.
  form(head, hair, 0, 0.188, 0.002, 0.122, 0.102, 0.123)
  if (role > 1) {
    // Short work jackets leave the knees free on the evacuation trail.
    const loom = role === 3
    dyeKind = 3
    sew(
      body,
      trim,
      0,
      0,
      [
        [0.117, 0.207, 0.151],
        [0.33, 0.212, 0.137],
        [0.477, 0.246, 0.134],
        [0.521, 0.211, 0.118],
        [0.564, 0.124, 0.089],
      ],
      0.89,
      12,
    )
    for (const side of [-1, 1]) {
      braid(body, world.apron, [
        [side * 0.153, 0.513, -0.101, 0.021],
        [side * 0.113, 0.405, -0.154, 0.024],
        [side * 0.089, 0.172, -0.16, 0.026],
      ])
      form(body, gold, side * 0.113, 0.404, -0.161, 0.017, 0.019, 0.012)
      braid(head, hair, [
        [side * 0.016, 0.232, -0.101, 0.025],
        [side * 0.086, 0.177, -0.091, 0.036],
        [side * 0.108, 0.09, -0.046, 0.013],
      ])
    }
    panel(body, world.apron, 0, 0.236, -0.155, 0.148, 0.127, 0.012, 3)
    panel(body, world.band, 0, 0.184, -0.173, 0.12, 0.049, 0.011, 3)
    if (loom) {
      // Silk turban with a pinned bun and loose side tassels.
      form(head, hair, 0, 0.212, 0.121, 0.089, 0.106, 0.087)
      sew(
        head,
        trim,
        0,
        0.005,
        [
          [0.136, 0.124, 0.136],
          [0.163, 0.148, 0.149],
          [0.242, 0.132, 0.146],
          [0.301, 0.073, 0.084],
          [0.315, 0.02, 0.031],
        ],
        1,
        12,
      )
      braid(head, gold, [
        [-0.114, 0.2, -0.091, 0.008],
        [-0.034, 0.169, -0.151, 0.009],
        [0.091, 0.218, -0.111, 0.011],
      ])
      for (const side of [-1, 1]) {
        const tassel = joint(head, side * 0.119, 0.147, 0.034)
        locks.push(tassel)
        form(tassel, world.band, 0, -0.053, 0, 0.022, 0.093, 0.018)
        form(tassel, gold, 0, -0.13, 0, 0.019, 0.021, 0.017)
      }
      form(head, world.band, -0.103, 0.185, -0.106, 0.04, 0.041, 0.029)
      form(head, gold, -0.103, 0.184, -0.135, 0.015, 0.015, 0.009)
    } else {
      // A carpenter's folded brim, ochre cover and close beard.
      sew(
        head,
        world.band,
        0,
        0,
        [
          [0.148, 0.136, 0.154],
          [0.21, 0.14, 0.146],
          [0.283, 0.112, 0.125],
          [0.298, 0.017, 0.022],
        ],
        0.81,
        12,
      )
      sew(
        head,
        leather,
        0,
        -0.038,
        [
          [0.149, 0.157, 0.184],
          [0.165, 0.158, 0.186],
          [0.18, 0.121, 0.131],
        ],
        1,
        12,
      )
      sew(
        head,
        hair,
        0,
        0,
        [
          [-0.018, 0.031, 0.027, -0.076],
          [0.004, 0.061, 0.057, -0.041],
          [0.038, 0.072, 0.073, -0.026],
          [0.055, 0.069, 0.073, -0.02],
        ],
        0.84,
        10,
      )
      for (const side of [-1, 1])
        braid(head, hair, [
          [0, 0.054, -0.111, 0.008],
          [side * 0.032, 0.047, -0.108, 0.011],
          [side * 0.052, 0.023, -0.091, 0.004],
        ])
    }
  } else if (role) {
    // Echo the plant local to this coast with a scalloped, embroidered yoke.
    const cape = (a, v, pad = 0) => {
      const flute = (rain ? 9 : 6) * a + 0.32 * sin(3 * a) + 0.4 * v
      const gather = 0.009 * cos(flute) + 0.004 * sin(14 * a - v * 3) + 0.006 * sin(v * 14 - 4 * abs(a))
      const y = 0.336 + 0.218 * v + 0.023 * (1 - v) * cos(flute) + 0.017 * sin(a * 2) * sin(PI * v)
      const edge = gather + pad + 0.009 * sin(PI * v) - 0.037 * v ** 5
      return [(0.265 + edge) * sin(a), y, -(0.189 + edge) * cos(a)]
    }
    patch(
      body,
      32,
      8,
      3,
      (u, v) => {
        const a = (u - 0.5) * 3.14
        const color = v === 0 ? gold : v === 0.125 ? world.band : trim
        return [...cape(a, v), tint(color, 0.86 + 0.16 * cos(6 * a + 0.42 * v) + 0.08 * sin(v * 13 - a * 4))]
      },
      true,
    )
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.322
      braid(body, ivory, [
        [...cape(a, 0.245, 0.004), 0.001],
        [...cape(a, 0.337, 0.006), 0.011],
        [...cape(a, 0.44, 0.004), 0.001],
      ])
    }
    sew(
      body,
      world.band,
      0,
      -0.005,
      [
        [0.565, 0.126, 0.118, 0, 0.78],
        [0.577, 0.123, 0.115],
        [0.581, 0.12, 0.112, 0, 0.84],
      ],
      0.94,
      16,
    )
    for (const d of [-1, 1]) {
      const edge = []
      for (let j = 0; j <= 14; j++) edge.push([...cape((d * j) / 10, 0.156, 0.006), 0.0024])
      braid(body, gold, edge)
    }
    // A low, tilted straw brim with concentric split-cane binding. The
    // ribbons, braids and hat are attached to the head, the skirt to the
    // pelvis so it does not swing through the legs when she bends forward.
    for (const d of [-1, 1]) {
      const plait = joint(head, 0.099 * d, 0.11, 0.035)
      locks.push(plait)
      const auburn = rain ? 0x4b4175 : 0x9c4630
      const glint = rain ? 0x716491 : 0xdf7739
      // Two cords cross in depth, each ending below a wrapped tie.
      for (const sign of [-1, 1]) {
        patch(plait, 6, 14, 22, (u, v) => {
          const theta = -TAU * u,
            twist = v * 12.4 + d * 0.39
          const r = 0.029 - 0.012 * v
          return [
            sign * 0.017 * cos(twist) - 0.009 * d * v + r * sin(theta),
            0.032 - 0.194 * v,
            0.05 * v + 0.018 * sign * sin(twist) + r * cos(theta),
            tint(sign > 0 ? auburn : hair, 0.78 + 0.27 * sin(PI * u) + 0.13 * cos(19 * v + 6 * u)),
          ]
        })
      }
      dyeKind = 3
      form(plait, trim, 0, -0.134, 0.05, 0.035, 0.017, 0.034)
      form(plait, world.band, 0, -0.142, 0.05, 0.032, 0.008, 0.032)
      form(head, gold, d * 0.112, 0.059, -0.029, 0.011, 0.026, 0.011)
      dyeKind = 22
      const long = rain ? 0.021 : d === 1 ? 0.013 : 0
      lock(
        head,
        [
          [-0.019, 0.209, -0.098],
          [0.046 * d, 0.208, -0.13],
          [0.113 * d, 0.154, -0.097],
          [0.082 * d, 0.099 - long, -0.087],
        ],
        auburn,
        0.034,
      )
      lock(
        head,
        [
          [0.048 * d, 0.21, -0.084],
          [0.121 * d, 0.169, -0.085],
          [0.089 * d, 0.125, -0.088],
          [0.119 * d, 0.081 - long, -0.049],
        ],
        hair,
        0.026,
      )
      lock(
        head,
        [
          [0.032 * d, 0.2, -0.112],
          [0.08 * d, 0.17, -0.126],
          [0.08 * d, 0.129, -0.101],
          [0.069 * d, 0.112 - long, -0.098],
        ],
        auburn,
        0.009,
      )
      lock(
        head,
        [
          [0.047 * d, 0.198, -0.131],
          [0.114 * d, 0.162, -0.101],
          [0.095 * d, 0.095, -0.087],
          [0.081 * d, 0.06 - long, -0.078],
        ],
        glint,
        0.003,
      )
      lock(
        head,
        [
          [0.11 * d, 0.174, -0.055],
          [0.143 * d, 0.12, -0.078],
          [0.118 * d, 0.074, -0.053],
          [0.13 * d, 0.043, -0.018],
        ],
        auburn,
        0.007,
      )
      lock(
        plait,
        [
          [0.009 * d, -0.135, 0.04],
          [0.004, -0.152, 0.03],
          [0.029 * d, -0.201, 0.05],
          [0.022 * d, -0.205, 0.07],
        ],
        auburn,
        0.017,
      )
    }
    dyeKind = 3
    patch(head, 36, 9, 3, (u, t) => {
      const a = TAU * u,
        r = 0.105 + (rain ? 0.143 : 0.171) * t
      const h =
        0.2 +
        (rain ? 0.084 * (1 - t) : 0) +
        0.033 * t * t * sin(a * 3 + 0.81) +
        0.039 * t * cos(a) -
        0.035 * t
      return [
        r * sin(a),
        h,
        -r * cos(a),
        t === 1
          ? 0x975330
          : t === 8 / 9
            ? 0xffe394
            : blend(world.reed, rain ? 0x6099b2 : 0xf8d787, 0.5 + 0.43 * cos(t * PI * 9)),
      ]
    })
    sew(
      head,
      world.reed,
      0,
      0,
      [
        [0.19, 0.172, 0.164],
        [0.224, 0.157, 0.157],
        [rain ? 0.332 : 0.297, rain ? 0.103 : 0.14, rain ? 0.11 : 0.146],
        [rain ? 0.403 : 0.32, rain ? 0.04 : 0.113, rain ? 0.042 : 0.113],
        [rain ? 0.448 : 0.329, 0.01, 0.01],
      ],
      1,
      22,
    )
    sew(
      head,
      trim,
      0,
      0,
      [
        [0.212, 0.169, 0.166],
        [0.239, 0.159, 0.158],
        [0.253, 0.155, 0.155],
      ],
      1,
      22,
    )
    sew(
      head,
      world.band,
      0,
      0,
      [
        [0.249, 0.157, 0.156],
        [0.259, 0.154, 0.153],
      ],
      1,
      22,
    )
    for (let j = 0; j < 7; j++) {
      const a = (j * TAU) / 7
      form(head, ivory, 0.142, 0.239 + 0.042 * sin(a), -0.076 + 0.043 * cos(a), 0.012, 0.022, 0.031, a)
    }
    form(head, gold, 0.156, 0.242, -0.079, 0.02, 0.025, 0.025)
    if (rain) {
      for (const d of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const x = d * (0.148 + 0.029 * i)
          const h = 0.119 - 0.021 * i
          braid(head, thread, [
            [x, 0.19, -0.096, 0.002],
            [x, h, -0.096, 0.002],
          ])
          form(head, world.band, x, h, -0.096, 0.012, 0.026, 0.013)
        }
      form(head, gold, 0, 0.438, 0, 0.021, 0.029, 0.021)
    }
    // Gathered hem, stripes and an indigo apron, with relief pleats.
    patch(
      hem,
      44,
      10,
      3,
      (u, t) => {
        const a = u * TAU,
          pleat = 0.012 * cos(a * 11 + 0.42 * sin(a * 4) + 0.46 * t) * (1 - t),
          r = 0.348 - 0.143 * t + pleat
        const shade = t === 0.1 ? 0xffde93 : t === 0.2 ? world.band : world.mantle
        return [
          sin(a) * r,
          -0.454 + 0.552 * t + 0.01 * cos(a * 11) * (1 - t),
          -cos(a) * (r * 0.82 + 0.01),
          tint(shade, 0.9 + pleat * 12),
        ]
      },
      true,
    )
    patch(
      hem,
      22,
      8,
      3,
      (u, t) => {
        const a = (u - 0.5) * 1.85,
          r = 0.375 - 0.144 * t + 0.008 * cos(11 * a + t) + 0.004 * sin(19 * t - 3 * a)
        const border = t === 0.125 || u === 0 || u === 1
        return [
          r * sin(a),
          -0.293 + 0.383 * t + 0.056 * a * a,
          -r * 0.855 * cos(a),
          border ? 0xffc270 : tint(world.apron, 0.91 + 0.103 * cos(a * 11 + t) + 0.053 * sin(19 * t - 3 * a)),
        ]
      },
      true,
    )
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.219,
        x = 0.338 * sin(a),
        z = -0.303 * cos(a)
      braid(hem, j % 2 ? trim : 0xc3552e, [
        [x, -0.219, z, 0.001],
        [x, -0.186, z + 0.008, 0.013],
        [x, -0.15, z + 0.015, 0.001],
      ])
    }
    sew(
      body,
      0x8e432b,
      0,
      0.231,
      [
        [0.009, 0.127, 0.099],
        [0.1, 0.163, 0.128],
        [0.32, 0.22, 0.174],
        [0.373, 0.232, 0.177],
      ],
      0.89,
      14,
    )
    for (let j = 0; j < 7; j++) {
      const h = 0.06 + j * 0.05,
        w = 0.123 + h * 0.31
      sew(
        body,
        j % 2 ? 0xc0753d : 0xd99c52,
        0,
        0.231,
        [
          [h, w, w * 0.79],
          [h + 0.017, w + 0.005, w * 0.79 + 0.005],
        ],
        0.88,
        14,
      )
    }
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        x = 0.158 * sin(a),
        z = 0.251 + 0.115 * cos(a),
        h = 0.482 + 0.074 * cos(j * 4)
      form(body, 0x458540, x, h - 0.08, z, 0.025, 0.118, 0.036, 0.19)
      const c = [0xeb6541, 0xffc536, ivory][j % 3]
      patch(body, 10, 2, 3, (u, t) => {
        const l = u * TAU,
          r = 0.013 + t * 0.051
        return [x + r * cos(l), h + 0.032 * t + 0.016 * cos(5 * l) * t, z + r * sin(l), t ? c : 0x9c3f13]
      })
    }
  } else {
    // Soft, scalloped locks. A fan of curved ribbons breaks up the centre
    // part, with a pale shock of hair swept past the left temple.
    const rust = 0x84362a,
      lit = 0xb9562b
    // Layered crown, nape and free tips follow the ellipsoid of the skull.
    // The root is buried. Vary both the part and the length around the ears.
    for (let j = -8; j <= 8; j++) {
      const a = j * 0.234,
        c = sin(j * 8.2),
        d = cos(j * 6.87)
      const tip = 0.049 + 0.05 * abs(sin(a)) ** 4 + 0.015 * c
      patch(head, 4, 6, 22, (u, v) => {
        const theta = 0.18 + v * (1.52 + 0.47 * d)
        const bulge = 0.028 * sin(u * PI) * sin(v * PI)
        const w = (0.122 + 0.007 * c) * sin(theta) + bulge - 0.022 * v ** 4
        const angle = a + 0.43 * (1 - v) ** 2 + 0.127 * sin(v * PI + d) + (u - 0.5) * 0.53 * (1 - v ** 4)
        return [
          w * sin(angle),
          0.14 + 0.171 * cos(theta) + (tip - 0.14 - 0.171 * cos(1.7 + 0.47 * d)) * v ** 3,
          0.025 + w * cos(angle) + 0.022 * v,
          tint(j % 3 ? 0x69242a : 0x933a27, 0.64 + 0.53 * sin(PI * u) * sin(PI * v)),
        ]
      })
    }
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.308,
        x = sin(a),
        z = cos(a)
      braid(
        head,
        i % 3 ? 0x61232b : 0x78302c,
        [
          [0.071 * x, 0.18, 0.093 * z, 0.028],
          [0.115 * x, 0.11, 0.135 * z + 0.012, 0.034],
          [0.113 * x, 0.053 + 0.046 * x * x, 0.123 * z + 0.01, 0.021],
          [0.119 * x - 0.008, 0.026 + 0.065 * x * x + 0.019 * cos(i * 5), 0.136 * z + 0.017, 0.0007],
        ],
        0.52,
      )
    }
    for (let i = -3; i <= 3; i++) {
      const d = i / 3
      lock(
        head,
        [
          [0.012, 0.244, -0.009],
          [0.032 + d * 0.066, 0.36 - 0.051 * abs(d), -0.014],
          [0.127 * d, 0.27, -0.097],
          [0.124 * d - 0.035, 0.18 - 0.025 * d, -0.084 + 0.03 * abs(d)],
        ],
        i % 2 ? rust : 0x6b2828,
        0.042,
      )
    }
    for (const d of [-1, 1]) {
      lock(
        head,
        [
          [d * 0.067, 0.245, -0.06],
          [d * 0.111, 0.25, -0.088],
          [d * 0.1, 0.132, -0.061],
          [d * 0.096, 0.078, -0.058],
        ],
        0x602336,
        0.029,
      )
      lock(
        head,
        [
          [0.026, 0.24, -0.078],
          [0.074 * d, 0.317, -0.079],
          [d * 0.151, 0.181, -0.074],
          [d * 0.148, 0.125, -0.023],
        ],
        rust,
        0.038,
      )
    }
    lock(
      head,
      [
        [0.02, 0.264, -0.056],
        [0.098, 0.303, -0.062],
        [0.083, 0.2, -0.132],
        [0.135, 0.156, -0.056],
      ],
      lit,
      0.036,
    )
    lock(
      head,
      [
        [0.018, 0.266, -0.067],
        [0.014, 0.2, -0.133],
        [0.092, 0.191, -0.124],
        [0.08, 0.121, -0.089],
      ],
      0x85392c,
      0.023,
    )
    lock(
      head,
      [
        [0.043, 0.266, -0.068],
        [-0.057, 0.302, -0.131],
        [-0.082, 0.177, -0.131],
        [-0.129, 0.174, -0.076],
      ],
      0xa04a30,
      0.043,
    )
    lock(
      head,
      [
        [0.036, 0.266, -0.082],
        [-0.053, 0.253, -0.16],
        [-0.046, 0.2, -0.143],
        [-0.094, 0.138, -0.084],
      ],
      0x71302c,
      0.037,
    )
    fringe = joint(head, 0, 0.234, -0.137)
    lock(
      fringe,
      [
        [0.021, 0.027, 0.013],
        [0.015, -0.042, -0.042],
        [-0.05, -0.009, -0.031],
        [-0.043, -0.102, -0.016],
      ],
      rust,
      0.02,
    )
    lock(
      fringe,
      [
        [0.032, 0.038, 0.031],
        [-0.033, 0.044, -0.051],
        [-0.093, -0.062, -0.026],
        [-0.109, -0.078, 0.058],
      ],
      0xf6ac51,
      0.008,
    )
    lock(
      head,
      [
        [0.034, 0.223, -0.057],
        [0.081, 0.289, -0.104],
        [0.041, 0.32, -0.015],
        [0.004, 0.341, 0.031],
      ],
      lit,
      0.016,
    )
    lock(
      head,
      [
        [-0.002, 0.223, -0.059],
        [-0.084, 0.33, -0.05],
        [-0.15, 0.24, -0.038],
        [-0.149, 0.21, 0.022],
      ],
      0x73302b,
      0.026,
    )
    for (let i = 0; i < 3; i++) {
      lock(
        head,
        [
          [0.042, 0.263, -0.092],
          [0.075, 0.237, -0.131 - i * 0.006],
          [0.085, 0.209 - i * 0.013, -0.143],
          [0.12, 0.147 + i * 0.008, -0.053],
        ],
        i ? 0x963923 : 0xffac4c,
        0.0045,
      )
      lock(
        head,
        [
          [-0.008, 0.244, -0.132],
          [-0.059, 0.24, -0.178 + i * 0.009],
          [-0.115, 0.222 - i * 0.01, -0.112],
          [-0.116, 0.142 - i * 0.009, -0.062],
        ],
        i ? 0x803024 : 0xbf5133,
        0.005,
      )
    }
    for (const d of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = (0.116 + i * 0.004) * d
        lock(
          head,
          [
            [0.051 * d, 0.26, -0.038 + i * 0.014],
            [0.129 * d, 0.247, -0.088 + i * 0.032],
            [x, 0.173, -0.08 + i * 0.032],
            [x - 0.009 * d, 0.086 + i * 0.011, -0.046 + i * 0.025],
          ],
          i % 2 ? 0x763028 : 0x8e3c29,
          0.019,
        )
      }
      lock(
        head,
        [
          [0.019, 0.259, -0.068],
          [0.125 * d, 0.312, -0.08],
          [0.163 * d, 0.203, -0.035],
          [0.152 * d, 0.172, -0.005],
        ],
        rust,
        0.006,
      )
      lock(
        head,
        [
          [0.043 * d, 0.252, -0.102],
          [0.105 * d, 0.251, -0.112],
          [0.097 * d, 0.117, -0.073],
          [0.106 * d, 0.091, -0.064],
        ],
        lit,
        0.003,
      )
    }
    // Loose strands share the fringe pivot. Different arcs keep the gold
    // streak from reading like a straight attached ribbon.
    lock(
      fringe,
      [
        [0.018, 0.026, 0.005],
        [-0.028, 0.041, -0.057],
        [-0.095, -0.049, -0.037],
        [-0.088, -0.102, 0.019],
      ],
      0xe28745,
      0.005,
    )
    lock(
      fringe,
      [
        [0.025, 0.033, 0.006],
        [0.002, -0.022, -0.064],
        [-0.069, -0.029, -0.041],
        [-0.054, -0.101, 0.006],
      ],
      0xb55227,
      0.004,
    )
    lock(
      fringe,
      [
        [0.033, 0.026, 0.006],
        [-0.004, 0.041, -0.039],
        [-0.097, -0.016, -0.04],
        [-0.128, -0.057, 0.074],
      ],
      0xffdf93,
      0.003,
    )
    lock(
      head,
      [
        [0.003, 0.267, -0.042],
        [0.012, 0.368, -0.028],
        [-0.09, 0.323, -0.004],
        [-0.096, 0.275, 0.045],
      ],
      0xa74626,
      0.006,
    )
    // Only the left ear receiver survived. The casing has split.
    dyeKind = 23
    form(head, webbing, -0.114, 0.092, 0.002, 0.019, 0.032, 0.03)
    form(head, alloy, -0.128, 0.097, 0.003, 0.009, 0.026, 0.027)
    form(head, canvas, -0.136, 0.091, 0.003, 0.005, 0.013, 0.016)
    braid(head, seam, [
      [-0.143, 0.108, -0.01, 0.002],
      [-0.144, 0.093, -0.001, 0.003],
      [-0.14, 0.085, 0.013, 0.001],
    ])
  }
  dyeKind = 3
  if (role) {
    dyeKind = 22
    // Sweep hair from the crown into the two ties, revealing the earrings.
    for (const d of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const y = 0.19 - j * 0.024
        braid(head, j % 2 ? hair : rain ? 0x3a3356 : 0x722c28, [
          [0, y, 0.1, 0.029],
          [0.056 * d, y - 0.021, 0.136 - j * 0.008, 0.031],
          [0.09 * d, y - 0.049, 0.097, 0.022],
          [0.1 * d, 0.082, 0.061, 0.011],
        ])
      }
    dyeKind = 3
  }
  if (role) for (const s of [-1, 1]) form(head, 0xffd360, s * 0.105, 0.079, 0.0, 0.012, 0.024, 0.015)
  if (role) {
    sew(
      body,
      0x163658,
      0,
      0,
      [
        [-0.116, 0.234, 0.156],
        [-0.087, 0.231, 0.153],
        [0.107, 0.18, 0.125],
      ],
      0.88,
      16,
    )
    sew(
      body,
      0xf5ad42,
      0,
      0,
      [
        [-0.113, 0.235, 0.157],
        [-0.09, 0.233, 0.156],
      ],
      0.88,
      16,
    )
    sew(
      body,
      leather,
      0,
      0,
      [
        [0.055, 0.206, 0.147],
        [0.128, 0.2, 0.14],
      ],
      0.84,
      16,
    )
    sew(
      body,
      0xffcb62,
      0,
      0,
      [
        [0.112, 0.205, 0.144],
        [0.128, 0.205, 0.146],
      ],
      0.84,
      16,
    )
    form(body, 0x964d2b, 0.18, 0.074, 0.104, 0.085, 0.104, 0.054)
    form(body, 0xffbf59, 0.18, 0.097, 0.151, 0.024, 0.029, 0.015)
    sew(
      body,
      trim,
      0,
      0,
      [
        [0.35, 0.212, 0.153],
        [0.431, 0.252, 0.166],
        [0.512, 0.264, 0.14],
        [0.575, 0.149, 0.131],
      ],
      0.86,
      16,
    )
    sew(
      body,
      0xffb24c,
      0,
      0,
      [
        [0.342, 0.213, 0.154],
        [0.363, 0.223, 0.158],
      ],
      0.86,
      16,
    )
    form(body, 0xfec359, 0, 0.437, -0.207, 0.051, 0.058, 0.014)
    form(body, trim, 0, 0.437, -0.222, 0.031, 0.037, 0.016)
  }
  const satchel = joint(body, 0, 0.155, 0.151)
  if (!role) {
    if(typeof CIVIL!=='undefined'&&CIVIL){
     // Articulated field rig on the upper spine. The suit still bears impact damage.
     form(body,0x10253a,0,.31,.212,.182,.236,.093)
     form(body,0xebe7cb,0,.35,.25,.155,.176,.072)
     form(body,0x15354a,0,.36,.31,.086,.095,.025)
     form(body,0x46f8f2,0,.36,.333,.052,.056,.012)
     for(const side of [-1,1]){
      form(body,0xe5e3ce,side*.165,.34,.23,.047,.204,.051)
      form(body,0xd5521a,side*.165,.26,.231,.052,.062,.055)
      form(body,0x132c39,side*.165,.535,.222,.043,.047,.044)
      form(body,0x48e4fb,side*.165,.46,.269,.022,.017,.011)
     }
    }
    // An open, scorched rescue jacket over a dark stretch-knit base.
    // The original pressure shell and paired cylinders were lost on impact.
    const shell = (side, u, v, pad = 0) => {
      const a = 0.045 + 0.34 * v ** 3 + (0.052 + 0.14 * v ** 3) * (side > 0 ? 1 : 0)
      const arc = a + (PI - a) * u
      const fold =
        0.003 * sin(9 * arc + v * 4) +
        0.004 * sin(6 * arc - 11 * v) +
        0.009 * cos(23 * v + 2.6 * sin(arc * 1.87) + side * 0.57) * (1 - sstepGL(0.27, 0.74, v)) +
        0.008 * sin(arc * 11 - 4 * v) * v * sin(arc)
      const w = 0.217 + 0.021 * sin(v * PI * 0.65) - 0.008 * sin(v * PI * 2) - 0.066 * v ** 7
      const h = 0.174 - 0.018 * sin(PI * v * 1.3) - 0.054 * v ** 6
      const torn = side > 0 ? 0.056 + 0.032 * cos(27 * u) + 0.02 * cos(57 * u) : 0.009 * cos(25 * u)
      const y = 0.114 + 0.423 * v + (1 - v) ** 5 * (torn + 0.016 * sin(arc * 4)) - 0.013 * sin(arc * 3) * v
      const x = side * (w + pad + fold) * sin(arc)
      const z = -(h + 0.019 * sin(PI * v) + pad + fold) * cos(arc)
      return [x, y, z]
    }
    for (const d of [-1, 1]) {
      patch(
        body,
        24,
        14,
        3,
        (u, v) => {
          const [x, y, z] = shell(d, u, v)
          const scorch =
            d > 0
              ? exp(-((v / 0.29) ** 2)) * (0.42 + 0.25 * sin(19 * u + 4 * v) + 0.21 * cos(33 * u))
              : 0.18 * (1 - v)
          const shade =
            0.9 +
            0.065 * sin(5 * v + u * 17) +
            0.054 * cos(17 * v - u * 14) +
            0.117 *
              cos(23 * v + 2.6 * sin((PI * u + 0.05) * 1.87) + d * 0.57) *
              (1 - sstepGL(0.25, 0.74, v)) -
            0.1 * exp(-(((v - 0.78 + u * 0.3) / 0.086) ** 2))
          const leatherEdge = v === 0 || v === 1
          return [x, y, z, tint(blend(leatherEdge ? lining : canvas, webbing, clamp(scorch)), shade)]
        },
        d > 0,
      )
      for (const u of [0, 0.26, 0.74]) {
        const path = []
        for (let j = 0; j <= 12; j++) path.push([...shell(d, u, j / 12, 0.002), u === 0 ? 0.009 : 0.003])
        braid(body, u === 0 ? lining : 0xb45127, path)
      }
      // Turned up collar with a darker lining, split at the throat.
      patch(
        body,
        14,
        5,
        3,
        (u, v) => {
          const a = 0.43 + u * (PI - 0.43) + 0.38 * v * (1 - u)
          const r = 0.145 + 0.027 * (1 - v) + 0.026 * v * v
          return [
            d * r * sin(a),
            0.478 + v * (0.093 + 0.07 * u) + 0.028 * cos(a * 2),
            -r * cos(a) - 0.008,
            v === 1 ? thread : v === 0 ? lining : blend(0xb23822, 0xfa6b20, u),
          ]
        },
        d > 0,
      )
      // Bias-cut lapel folds over a ripped zip.
      patch(
        body,
        6,
        8,
        3,
        (u, v) => {
          const w = sin(PI * v) ** 0.72
          return [
            d * (0.028 + 0.063 * v + 0.086 * u * w + 0.031 * u * v ** 3),
            0.316 + 0.241 * v - 0.01 * u * w,
            -0.208 + 0.065 * v ** 4 + 0.021 * u * w - 0.01 * sin(PI * u) * w - 0.008 * (1 - u) * w,
            u === 0 ? 0xffce6a : u === 1 ? lining : tint(0xe55921, 0.89 + 0.23 * sin(PI * u)),
          ]
        },
        d > 0,
      )
    }
    // Quilted yoke closes the shoulders between the collar and sleeves.
    for (const d of [-1, 1])
      patch(
        body,
        18,
        6,
        3,
        (u, v) => {
          const a = (u - 0.5) * PI,
            x = 0.074 + 0.132 * v,
            z = 0.133 * sin(a) * (1 - 0.29 * v ** 3),
            y = 0.472 + 0.094 * cos(a) - 0.027 * v * v
          return [x * d, y, z, tint(v === 1 ? lining : canvas, 0.93 + 0.07 * cos(9 * a + 3 * v))]
        },
        d < 0,
      )
    for (const d of [-1, 1]) {
      patch(
        body,
        8,
        6,
        3,
        (u, v) => {
          const a = 0.56 + u * 0.92
          return [
            d * (0.152 + 0.064 * u) * sin(a),
            0.418 + 0.14 * v - 0.031 * u,
            -(0.182 - 0.077 * v ** 3) * cos(a) - 0.014,
            tint(u === 0 ? lining : canvas, 0.78 + 0.17 * sin(PI * u) + 0.1 * cos(13 * v - 5 * u)),
          ]
        },
        d > 0,
      )
      for (let j = 0; j < 8; j++) {
        const v = j / 7,
          x = d * (0.028 + 0.064 * v)
        braid(body, j % 2 ? 0xd18b4d : thread, [
          [x, 0.318 + 0.222 * v, -0.218 + 0.042 * v ** 4, 0.002],
          [x + 0.009 * d, 0.319 + 0.222 * v, -0.212 + 0.042 * v ** 4, 0.0024],
        ])
      }
    }
    // Inner binding and two lines of topstitching.
    sew(
      body,
      0x1f3541,
      0,
      0,
      [
        [0.501, 0.092, 0.091],
        [0.555, 0.094, 0.086],
        [0.58, 0.084, 0.085],
        [0.581, 0.06, 0.058],
      ],
      1,
      16,
    )
    for (const y of [0.562, 0.573])
      sew(
        body,
        0x50717a,
        0,
        0,
        [
          [y, 0.094, 0.089],
          [y + 0.003, 0.092, 0.089],
        ],
        1,
        16,
      )
    for (const d of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const v = 0.05 + j * 0.049,
          a = shell(d, 0.19, v, 0.004),
          b = shell(d, 0.19, v + 0.028, 0.004)
        braid(body, thread, [
          [...a, 0.0017],
          [...b, 0.0017],
        ])
      }
      patch(body, 8, 3, 3, (u, v) => {
        const a = shell(d, 0.084 + 0.155 * u, 0.032 + 0.19 * v + 0.041 * u, 0.005)
        return [...a, v === 1 ? lining : 0xa74321]
      })
    }
    // A single strap crosses from the left shoulder to the salvager's hip.
    function sling(back) {
      const p = back ? 1 : -1
      patch(
        body,
        6,
        16,
        3,
        (u, v) => {
          const x = 0.18 - 0.345 * v + 0.049 * (u - 0.5)
          const z =
            p *
            (0.2 -
              0.066 * (2 * v - 1) ** 2 -
              0.036 * v ** 9 +
              0.016 * sin(PI * v * 3) +
              0.021 * sin(PI * v) -
              (back ? 0.022 * sin(PI * v) : 0))
          return [x, 0.079 + 0.464 * v + 0.016 * (u - 0.5), z, binding(u)]
        },
        !back,
      )
    }
    const binding = (u) => (u === 0 || u === 1 ? 0xad6841 : u === 1 / 6 ? 0xf3c978 : webbing)
    sling(false)
    sling(true)
    patch(
      body,
      6,
      8,
      3,
      (u, v) => {
        const arc = (v - 0.5) * PI
        return [
          -0.165 + 0.049 * (u - 0.5) - 0.006 * cos(arc),
          0.543 + 0.016 * (u - 0.5) + 0.038 * cos(arc),
          0.098 * sin(arc),
          binding(u),
        ]
      },
      true,
    )
    // Belt threads, a mission mark and the remains of the ripped pocket.
    patch(body, 24, 2, 3, (u, v) => {
      const a = u * 4.98 - 1.95,
        x = 0.078 + 0.043 * cos(a) * (1 - 0.23 * v),
        h = 0.377 + 0.054 * sin(a) * (1 - 0.23 * v)
      return [x, h, 0.188 - x * x * 1.13, v === 0 ? lining : thread]
    })
    braid(body, thread, [
      [0.016, 0.352, 0.191, 0.003],
      [0.075, 0.374, 0.184, 0.003],
      [0.148, 0.404, 0.163, 0.002],
    ])
    for (let i = 0; i < 3; i++)
      braid(body, webbing, [
        [0.121, 0.242 - 0.019 * i, 0.15, 0.002],
        [0.066, 0.22 - 0.02 * i, 0.184, 0.008],
        [0.027, 0.214 - 0.023 * i, 0.182, 0.001],
      ])
    for (const d of [-1, 1]) {
      const x = 0.137 * d
      braid(body, lining, [
        [x, 0.399, 0.13, 0.001],
        [x, 0.27, 0.126, 0.004],
        [x, 0.177, 0.13, 0.003],
      ])
    }

    sew(
      body,
      leather,
      0,
      0,
      [
        [0.033, 0.192, 0.142],
        [0.043, 0.212, 0.147],
        [0.102, 0.211, 0.149],
        [0.118, 0.202, 0.145],
      ],
      0.78,
      16,
    )
    panel(body, alloy, -0.033, 0.081, -0.151, 0.041, 0.024, 0.009)
    panel(body, seam, -0.033, 0.081, -0.16, 0.023, 0.013, 0.003)
    panel(body, leather, 0.151, 0.06, -0.091, 0.065, 0.062, 0.052, 3)
    panel(body, 0x9b5632, 0.151, 0.089, -0.108, 0.067, 0.039, 0.045, 3)
    form(body, gold, 0.15, 0.071, -0.155, 0.009, 0.01, 0.005)
    // Cracked dark glass in a notched brass bezel, with the rescue orbit motif.
    dyeKind = 23
    form(body, webbing, -0.035, 0.347, -0.207, 0.064, 0.061, 0.015)
    form(body, gold, -0.035, 0.347, -0.218, 0.056, 0.055, 0.009)
    form(body, 0x154454, -0.035, 0.347, -0.224, 0.044, 0.045, 0.009)
    patch(body, 20, 1, 23, (u, v) => [
      -0.035 + 0.03 * cos(TAU * u) * (1 - 0.22 * v),
      0.347 + 0.03 * sin(TAU * u) * (1 - 0.22 * v),
      -0.234,
      0x87c8bd,
    ])
    braid(body, ivory, [
      [-0.082, 0.331, -0.236, 0.002],
      [0.009, 0.365, -0.236, 0.003],
    ])
    braid(body, seam, [
      [-0.047, 0.393, -0.237, 0.003],
      [-0.024, 0.365, -0.237, 0.004],
      [-0.033, 0.353, -0.237, 0.003],
      [-0.008, 0.319, -0.237, 0.002],
    ])
    // A torn safety tab is deliberately long enough to read in a chase camera.
    tag = joint(body, -0.18, 0.139, 0.089)
    patch(tag, 6, 12, 3, (u, v) => {
      const y = -v * (0.35 + 0.044 * cos(11 * u) + 0.028 * u)
      return [
        -(u - 0.5) * 0.106 - 0.074 * v + 0.024 * sin(v * 6),
        y,
        0.076 * sin(v * 3) + 0.151 * v + 0.012 * sin(u * 7) + 0.039 * sin(6 * v) * v,
        v > 0.91 ? 0x611f26 : v > 0.62 && v < 0.75 ? ivory : u === 1 ? canvas : trim,
      ]
    })
    // Stitched salvage bag, suspended under the cross belt. Extras are
    // hidden by a zero-scale joint until their associated action commits.
    cargo = joint(satchel, 0, 0, 0)
    dyeKind = 3
    sew(
      cargo,
      0x245361,
      0,
      0.062,
      [
        [-0.03, 0.115, 0.05],
        [-0.01, 0.153, 0.074],
        [0.028, 0.159, 0.083],
        [0.173, 0.15, 0.09],
        [0.23, 0.134, 0.072],
        [0.25, 0.085, 0.044],
        [0.257, 0.003, 0.001],
      ],
      0.62,
      12,
    )
    panel(cargo, 0xbc8044, 0, 0.183, 0.123, 0.156, 0.062, 0.041, 3)
    for (const d of [-1, 1]) {
      panel(cargo, leather, d * 0.084, 0.118, 0.157, 0.017, 0.094, 0.009, 3)
      panel(cargo, gold, d * 0.084, 0.105, 0.17, 0.02, 0.016, 0.006)
      panel(cargo, webbing, d * 0.084, 0.106, 0.179, 0.012, 0.009, 0.002)
    }
    // The camp route ties a bright rolled bundle on top. Repairing the
    // capsule salvages a ribbed, reinforced lid with a different silhouette.
    shelter = joint(cargo, 0, 0.264, 0.093)
    repair = joint(cargo, 0, 0.268, 0.099)
    patch(shelter, 12, 8, 3, (u, v) => {
      const a = TAU * u,
        r = v === 0 || v === 1 ? 0.016 : 0.064 + 0.007 * sin(13 * v)
      return [(0.5 - v) * 0.39, r * sin(a), r * cos(a), v === 0.25 || v === 0.75 ? leather : 0x86b5a9]
    })
    panel(repair, 0xcfc9ae, 0, 0, 0, 0.161, 0.054, 0.073)
    for (const x of [-0.104, 0.104]) panel(repair, 0x9b3921, x, 0, 0, 0.024, 0.058, 0.079)
    panel(repair, seam, 0, 0, 0.074, 0.045, 0.033, 0.009)
    panel(repair, 0xe6a046, 0, 0, 0.085, 0.029, 0.014, 0.004)
    dyeKind = 3
  }
  for (const side of [-1, 1]) {
    const x = side * 0.106
    if (role) form(body, 0x254567, side * 0.137, 0.187, -0.104, 0.01, 0.068, 0.008, 0.14)
    const arm = joint(body, side * (role ? 0.21 : 0.193), 0.491, 0),
      elbow = joint(arm, 0, -0.301, 0)
    // Round both open ends at a hinge so deep bends never expose the lining.
    sew(
      arm,
      role ? coat : lining,
      0,
      0,
      [
        [-0.36, 0, 0],
        [-0.347, 0.043, 0.044],
        [-0.327, 0.056, 0.057],
        [-0.28, 0.067, 0.069],
        [-0.26, 0.065, 0.063, 0, 0.76],
        [-0.227, 0.072, 0.071],
        [-0.201, 0.066, 0.065, 0, 0.87],
        [-0.181, 0.073, 0.076],
        [-0.144, 0.073, 0.074],
        [-0.04, 0.084, 0.092],
        [0.024, 0.073, 0.08],
        [0.055, 0.045, 0.058],
        [0.062, 0.002, 0.003],
      ],
      1,
      10,
      side,
    )
    if (role) {
      const band = world.band
      for (const h of [-0.127, -0.094]) {
        sew(arm, band, 0, 0, [
          [h, 0.084, 0.093],
          [h + 0.015, 0.086, 0.093],
        ])
      }
      form(arm, trim, side * 0.064, -0.039, 0, 0.031, 0.062, 0.075)
      form(arm, gold, side * 0.09, -0.039, 0, 0.009, 0.037, 0.037)
      form(arm, 0xe85738, side * 0.097, -0.039, 0, 0.006, 0.023, 0.023)
    }
    const bareArm = !role && side === 1
    dyeKind = bareArm ? 20 : 3
    sew(elbow, bareArm ? skin : coat, 0, 0, [
      [-0.218, 0.05, 0.059],
      [-0.19, 0.056, 0.061],
      [-0.162, 0.054, 0.061, 0, 0.75],
      [-0.135, 0.061, 0.064],
      [-0.043, 0.066, 0.074],
      [0.008, 0.066, 0.068],
      [0.04, 0.047, 0.05],
      [0.057, 0, 0],
    ])
    sew(elbow, bareArm ? skin : role ? 0x843f23 : leather, 0, 0, [
      [-0.242, 0.048, 0.05],
      [-0.206, 0.054, 0.062],
      [-0.197, 0.058, 0.063],
    ])
    // A rounded palm, separate thumb and grouped curved fingertips.
    const glove = role || bareArm ? skin : leather
    dyeKind = glove === skin ? 20 : 3
    sew(
      elbow,
      glove,
      0,
      0,
      [
        [-0.324, 0.021, 0.034],
        [-0.296, 0.034, 0.049],
        [-0.264, 0.033, 0.046],
        [-0.234, 0.031, 0.037],
        [-0.22, 0.026, 0.033],
      ],
      0.86,
      8,
    )
    for (let k = 0; k < 4; k++) {
      const z = -0.032 + 0.021 * k
      form(
        elbow,
        glove,
        -0.009 * side,
        -0.325 + 0.006 * abs(k - 1),
        z,
        0.021,
        0.043 - 0.003 * abs(k - 1),
        0.014,
        -0.04,
      )
    }
    form(elbow, role || bareArm ? skin : leather, -side * 0.029, -0.276, -0.045, 0.018, 0.043, 0.017)
    dyeKind = 3
    const hip = joint(rig, x, -0.021, 0),
      knee = joint(hip, 0, -0.418, 0),
      foot = joint(knee, 0, -0.406, 0)
    sew(
      hip,
      denim,
      0,
      0,
      [
        [-0.495, 0, 0],
        [-0.483, 0.043, 0.045],
        [-0.46, 0.067, 0.069],
        [-0.408, 0.077, 0.081],
        [-0.36, 0.081, 0.088, 0, 0.81],
        [-0.327, 0.079, 0.086],
        [-0.289, 0.086, 0.09],
        [-0.259, 0.087, 0.095],
        [-0.21, 0.089, 0.095],
        [-0.087, 0.099, 0.115],
        [0.006, 0.095, 0.112],
        [0.047, 0.049, 0.065],
      ],
      0.88,
      10,
      side,
    )
    sew(
      knee,
      denim,
      0,
      0,
      [
        [-0.352, 0.059, 0.063],
        [-0.314, 0.073, 0.071],
        [-0.294, 0.062, 0.063, 0, 0.71],
        [-0.264, 0.071, 0.075],
        [-0.218, 0.07, 0.072],
        [-0.117, 0.08, 0.085, 0.005],
        [-0.04, 0.07, 0.074],
        [-0.019, 0.076, 0.082, 0, 0.86],
        [0.028, 0.074, 0.08],
        [0.06, 0.058, 0.066],
        [0.075, 0.037, 0.04],
        [0.079, 0, 0],
      ],
      0.9,
    )
    sew(knee, leather, 0, 0, [
      [-0.421, 0.069, 0.083],
      [-0.359, 0.063, 0.075],
      [-0.31, 0.068, 0.072],
      [-0.302, 0.063, 0.066, 0, 0.62],
    ])
    sew(
      foot,
      leather,
      0,
      -0.044,
      [
        [-0.065, 0.077, 0.139],
        [-0.044, 0.077, 0.141],
        [-0.005, 0.073, 0.133],
        [0.019, 0.069, 0.116, 0.009],
        [0.04, 0.064, 0.081, 0.039],
        [0.064, 0.055, 0.065, 0.046],
      ],
      0.74,
    )
    sew(
      foot,
      sole,
      0,
      -0.047,
      [
        [-0.094, 0.002, 0.003],
        [-0.091, 0.072, 0.139],
        [-0.082, 0.08, 0.147],
        [-0.057, 0.08, 0.147],
        [-0.052, 0.077, 0.144, 0, 1.5],
      ],
      0.68,
    )
    if (!role) {
      // The cup of the sleeve turns inside its reinforced elbow seam.
      sew(
        arm,
        bareArm ? lining : coat,
        0,
        0,
        [
          [-0.368, 0.001, 0.001],
          [-0.352, 0.048, 0.055],
          [-0.325, 0.066, 0.069],
          [-0.303, 0.07, 0.072],
          [-0.273, 0.071, 0.075],
        ],
        1,
        10,
      )
      // Rolled left sleeve and torn right sleeve expose a wrapped forearm.
      const bare = side > 0
      patch(arm, 18, 14, 3, (u, t) => {
        const v = bare
          ? t
          : [0, 0.055, 0.12, 0.18, 0.27, 0.36, 0.38, 0.46, 0.473, 0.56, 0.665, 0.76, 0.855, 0.947, 1][
              Math.round(t * 14)
            ]
        const a = u * TAU,
          pull = cos(17 * v + 1.67 * cos(a + side * 0.53)) * (1 - sstepGL(0.41, 0.96, v)),
          r =
            (0.097 + 0.007 * pull + 0.006 * cos(3 * a + v * 4) + 0.003 * sin(7 * a + v * 4)) *
            Math.sqrt(1 - v ** 7)
        const rip = bare ? 0.024 * sin(9 * a) + 0.013 * cos(5 * a) : 0.007 * sin(6 * a)
        const low = bare ? -0.148 : -0.255
        return [
          r * sin(a),
          low + (0.086 - low) * v + rip * (1 - v) ** 4,
          r * 1.04 * cos(a),
          tint(
            v === 0 ? webbing : v < 0.15 ? lining : !bare && v >= 0.38 && v <= 0.46 ? ivory : canvas,
            0.86 + 0.108 * sin(3 * a + 4 * v) + 0.073 * sin(7 * a - 9 * v) + 0.155 * pull,
          ),
        ]
      })
      if (!bare) {
        sew(arm, lining, 0, 0, [
          [-0.27, 0.074, 0.082],
          [-0.243, 0.095, 0.095],
          [-0.222, 0.094, 0.106],
          [-0.21, 0.089, 0.095],
        ])
        form(arm, 0x284352, -0.093, -0.052, 0, 0.022, 0.054, 0.05)
        form(arm, gold, -0.111, -0.056, 0, 0.007, 0.031, 0.034)
      } else {
        for (let j = 0; j < 3; j++) {
          const y = -0.055 - 0.019 * j
          braid(arm, webbing, [
            [0.01, y, -0.104, 0.001],
            [0.046, y - 0.021, -0.092, 0.007],
            [0.078, y - 0.03, -0.064, 0.001],
          ])
        }
      }
      if (bare) {
        dyeKind = 3
        for (let i = 0; i < 5; i++)
          patch(elbow, 12, 2, 3, (u, v) => {
            const r = 0.061 + 0.003 * v + 0.002 * sin(2 * i) + 0.004 * i
            return [
              r * sin(u * TAU),
              -0.224 + 0.036 * i + 0.048 * v + 0.014 * cos(u * TAU + i * 0.72),
              r * 1.08 * cos(u * TAU),
              v === 0 ? 0xbe8251 : i % 2 ? 0xe5c293 : 0xffda9f,
            ]
          })
      } else {
        sew(elbow, leather, 0, 0, [
          [-0.222, 0.058, 0.067],
          [-0.204, 0.067, 0.07],
          [-0.138, 0.064, 0.07],
        ])
        panel(elbow, alloy, -0.065, -0.17, 0, 0.011, 0.042, 0.039)
        panel(elbow, seam, -0.076, -0.17, 0, 0.006, 0.029, 0.026)
      }
      dyeKind = bare ? 20 : 3

      dyeKind = 3
      if (!bare) panel(hip, 0x4c5967, side * 0.079, -0.216, 0.013, 0.029, 0.079, 0.067, 3)
      sew(hip, webbing, 0, 0, [
        [-0.337, 0.083, 0.092],
        [-0.301, 0.086, 0.097],
      ])
      if (bare) {
        panel(knee, 0x442d2b, 0, -0.016, -0.06, 0.071, 0.069, 0.038, 3)
        panel(knee, 0x94614a, 0, -0.015, -0.077, 0.054, 0.055, 0.025, 3)
        for (let i = -2; i < 3; i++)
          braid(knee, thread, [
            [0.051, 0.018 * i, -0.099, 0.0016],
            [0.04, 0.018 * i + 0.005, -0.105, 0.002],
          ])
      } else {
        for (const y of [-0.015, 0.01])
          braid(knee, 0x1c222c, [
            [-0.064, y, -0.053, 0.001],
            [-0.023, y - 0.012, -0.087, 0.008],
            [0.053, y - 0.004, -0.072, 0.001],
          ])
      }
      sew(knee, leather, 0, 0, [
        [-0.319, 0.073, 0.079],
        [-0.279, 0.08, 0.083],
        [-0.247, 0.08, 0.086],
        [-0.231, 0.077, 0.081],
      ])
      sew(knee, 0xb37039, 0, 0, [
        [-0.266, 0.081, 0.089],
        [-0.25, 0.082, 0.09],
      ])
      for (const y of [-0.365, -0.337, -0.309])
        braid(knee, 0xdf9550, [
          [-0.044, y + 0.008, -0.058, 0.005],
          [0.007, y, -0.08, 0.006],
          [0.049, y - 0.006, -0.053, 0.004],
        ])
      panel(foot, 0x3b2730, 0, -0.03, -0.139, 0.073, 0.029, 0.05, 3)
      panel(foot, trim, 0, -0.006, 0.087, 0.026, 0.018, 0.004, 3)
    }
    hip.rotation.order = 'YXZ'
    limbs.push({ side, arm, elbow, hip, knee, foot })
  }

  // Size the jacket and all attached details together. Keep the skeleton
  // in metres so terrain contact and the palm targets stay unchanged.
  if (!role)
    for (const { node, p } of parts) {
      const sleeve = limbs.some((l) => node === l.arm || node === l.elbow)
      const boot = limbs.some((l) => node === l.hip || node === l.knee || node === l.foot)
      if (node !== body && !sleeve && !boot) continue
      for (let i = 0; i < p.length; i += 3) {
        const y = p[i + 1]
        p[i] *= sleeve ? 0.855 : boot ? 0.91 : 0.89 + 0.056 * sin(7 * y - 2)
        p[i + 2] *= sleeve ? 0.84 : boot ? 0.92 : 0.86
      }
    }
  if (joints.length > 28) throw Error('人物骨架超出预算')
  // The shadow silhouette omits face embellishments, seams and jewelry.
  const packed = new Float32Array((10 * paint.length) / 4)
  const silhouette = new Uint8Array(paint.length / 4)
  // The map covers 36 m. Preserve garment outlines but let the depth
  // pass span pairs of neighbouring samples on densely cut panels.
  const shadowGrid = []
  for (const { node, p, n, offset, cols, rows, closed } of parts) {
    // Keep broad panels in the depth pass. Small overlapping details,
    // topstitching and hidden inner layers have no separate silhouette.
    const material = paint[(offset / 3) * 4 + 3]
    const casts =
      (node !== body || role || p.length > 700) &&
      (material === 3 || material === 20 || (material === 22 && p.length >= 180) || node === repair) &&
      p.length >= 117 &&
      (cols || node === head || p.length > 200) &&
      (node !== head || p.length >= 180)
    const simplify = casts && cols >= 8 && rows >= 2 && cols % 2 === 0
    if (simplify) {
      const index = (i, j) => offset / 3 + j * (closed ? cols : cols + 1) + (closed ? i % cols : i)
      for (let j = 0; j < rows; j += 2)
        for (let i = 0; i < cols; i += 2) {
          const next = min(j + 2, rows)
          const a = index(i, j),
            b = index(i + 2, j),
            c = index(i + 2, next),
            d = index(i, next)
          if (closed) shadowGrid.push(a, b, d, b, c, d)
          else shadowGrid.push(a, d, c, a, c, b)
        }
    }
    for (let j = 0; j < p.length; j += 3) {
      const index = (offset + j) / 3,
        i = index * 4,
        k = paint[i + 3],
        o = index * 10
      packed[o] = p[j]
      packed[o + 1] = p[j + 1]
      packed[o + 2] = p[j + 2]
      packed[o + 3] = n[j]
      packed[o + 4] = n[j + 1]
      packed[o + 5] = n[j + 2]
      packed[o + 6] = paint[i]
      packed[o + 7] = paint[i + 1]
      packed[o + 8] = paint[i + 2]
      packed[o + 9] =
        32 + 8 * node.slot + (k === 3 ? (pulls.has(index) ? 0.5 + 0.46 * pulls.get(index) : 0) : k - 19)
      silhouette[index] = Number(casts && !simplify)
    }
  }
  // Compact each pass once. WebGPU writes are 4-byte aligned, but
  // the padding is never a drawable index. Keep the flat geometry
  // accessor for offline mesh inspection and non-indexed consumers.
  const batch = (list) => {
    const lookup = new Uint16Array(packed.length / 10)
    const count = list.length
    const index = new Uint16Array(count + (count & 1))
    let size = 0
    for (let i = 0; i < count; i++) {
      const k = list[i]
      if (!lookup[k]) {
        if (++size > 65535) throw Error('人物顶点超出索引范围')
        lookup[k] = size
      }
      index[i] = lookup[k] - 1
    }
    const vertices = new Float32Array(size * 10)
    for (let k = 0; k < lookup.length; k++)
      if (lookup[k]) for (let j = 0; j < 10; j++) vertices[(lookup[k] - 1) * 10 + j] = packed[k * 10 + j]
    return indexedBatch(vertices, index, count)
  }
  const visible = []
  const samePoint = (i, j) =>
    packed[i] === packed[j] && packed[i + 1] === packed[j + 1] && packed[i + 2] === packed[j + 2]
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (!samePoint(a * 10, b * 10) && !samePoint(a * 10, c * 10) && !samePoint(b * 10, c * 10))
      visible.push(a, b, c)
  }
  const mesh = batch(visible),
    shade = batch(visible.filter((i) => silhouette[i]).concat(shadowGrid))
  return {
    mesh,
    shade,
    joints,
    rig,
    body,
    head,
    eyes,
    pupils,
    brows,
    lips,
    limbs,
    locks,
    satchel,
    hem,
    fringe,
    tag,
    cargo,
    shelter,
    repair,
  }
}

function indexedBatch(vertices, index, count) {
  let expanded
  return {
    vertices,
    index,
    count,
    get v() {
      if (!expanded) {
        expanded = new Float32Array(count * 10)
        for (let i = 0; i < count; i++)
          for (let j = 0; j < 10; j++) expanded[i * 10 + j] = vertices[index[i] * 10 + j]
      }
      return expanded
    },
  }
}

// Both outfits share a colour batch and one silhouette batch. Retain
// indexed geometry and do not include WebGPU's alignment padding as faces.
export function pairBatch(left, right) {
  const vertices = new Float32Array(left.vertices.length + right.vertices.length)
  vertices.set(left.vertices)
  vertices.set(right.vertices, left.vertices.length)
  const count = left.count + right.count
  const index = new Uint16Array(count + (count % 2))
  index.set(left.index.subarray(0, left.count))
  for (let j = 0; j < right.count; j++) index[left.count + j] = right.index[j] + left.vertices.length / 10
  return indexedBatch(vertices, index, count)
}
