// Ported from Windvale 1.0 (7748a17), windvale/traveller.js, makeTraveller.
// Keep the original garment patterns and facial curves in metres. No scene
// graph or second renderer. The two actors share the land pass and palette.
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
  jade = 0x49c8bc,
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
export function tailor(role = 0) {
  const joints = [],
    parts = [],
    indices = [],
    paint = []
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
  function sew(node, color, x, z, sections, shape = 1, count = 10) {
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
        p.push(x + w * xx, y, z + dz + d * zz)
        const k = shade * (1 + 0.026 * Math.cos(5 * a + j * 1.3))
        paint.push(dye[0] * k, dye[1] * k, dye[2] * k, dyeKind)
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
        const nx = -dz * dy,
          ny = dz * (p[h] - p[l]) - dx * (p[h + 2] - p[l + 2]),
          nz = dx * dy
        const len = Math.hypot(nx, ny, nz) || 1
        n.push(nx / len, ny / len, nz / len)
      }
    parts.push({ node, p: new Float32Array(p), n: new Float32Array(n), offset: offset * 3 })
  }
  const skin = role ? 0xeeb484 : 0xf3b489,
    hair = role ? 0x762f24 : 0x27283e,
    coat = role ? 0xe8aa51 : 0x22516b,
    trim = role ? 0x2a6e61 : 0xd34826,
    denim = role ? 0x4d5344 : 0x26374b,
    leather = 0x623c33,
    sole = 0x292522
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
  const plume = joint(head, 0.072, 0.236, 0.061)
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
      [0.423, 0.221, 0.131, -0.005],
      [0.483, 0.234, 0.122],
      [0.523, 0.216, 0.103, 0, 0.86],
      [0.56, 0.122, 0.091, 0, 0.68],
      [0.564, 0.001, 0.001],
    ],
    0.83,
    16,
  )
  // Stand collar, folded scarf, neck and jaw.
  sew(
    body,
    0x76371f,
    0,
    0,
    [
      [0.514, 0.115, 0.112],
      [0.554, 0.128, 0.113],
      [0.594, 0.118, 0.106],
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
  dyeKind = role ? 3 : 20
  form(body, skin, 0, 0.608, 0, 0.065, 0.09, 0.068)
  // Thin curved patches for the eyelids, inset irises and the bridge of
  // the nose. Shared vertices preserve the contour under a moving light.
  function patch(node, cols, rows, kind, at) {
    const start = paint.length / 4,
      p = [],
      n = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, c] = at(i / cols, j / rows)
        p.push(x, y, z)
        paint.push(...inkRGB(c), kind)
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
    parts.push({ node, p: new Float32Array(p), n: new Float32Array(n), offset: 3 * start })
  }
  const limbs = [],
    eyes = [],
    locks = []
  if (!role) {
    // Width, depth and centre are sampled again by every facial detail.
    const rings = [
      [0.003, 0.012, 0.013, -0.073, 0.69],
      [0.011, 0.036, 0.039, -0.061, 0.86],
      [0.026, 0.055, 0.057, -0.048],
      [0.045, 0.071, 0.072, -0.039],
      [0.064, 0.083, 0.083, -0.032],
      [0.082, 0.094, 0.098, -0.019],
      [0.096, 0.099, 0.105, -0.013],
      [0.118, 0.102, 0.106, -0.011],
      [0.143, 0.105, 0.109, -0.01, 0.98],
      [0.171, 0.108, 0.112, -0.008, 0.88],
      [0.214, 0.098, 0.097, -0.003, 0.78],
      [0.25, 0.043, 0.053],
    ]
    const face = (x, y) => {
      let i = 1
      while (i < rings.length - 1 && rings[i][0] < y) i++
      const a = rings[i - 1],
        b = rings[i],
        f = clamp((y - a[0]) / (b[0] - a[0]), 0, 1)
      const w = mix(a[1], b[1], f),
        d = mix(a[2], b[2], f)
      return mix(a[3], b[3] || 0, f) - d * Math.pow(max(0, 1 - Math.pow(abs(x) / w, 2.44)), 1 / 2.44)
    }
    dyeKind = 20
    const first = paint.length / 4
    sew(head, skin, 0, 0, rings, 2 / 2.44, 36)
    const jaw = parts.at(-1).p
    for (let i = 0; i < jaw.length; i += 3) {
      const cheek = exp(-(((abs(jaw[i]) - 0.059) / 0.033) ** 2 + ((jaw[i + 1] - 0.089) / 0.019) ** 2))
      paint[4 * (first + i / 3) + 1] *= 1 - 0.225 * cheek
      paint[4 * (first + i / 3) + 2] *= 1 - 0.115 * cheek
    }
    patch(head, 10, 9, 20, (u, t) => {
      const x = (u - 0.5) * (0.045 - 0.024 * t),
        y = 0.075 + 0.065 * t + 0.007 * (2 * u - 1) ** 2
      const h =
        (1 - (2 * u - 1) ** 2) ** 2 *
        (0.019 * exp(-(((t - 0.187) / 0.141) ** 2)) * sstepGL(0, 0.103, t) + 0.006 * sin(PI * t))
      return [
        x,
        y,
        face(x, y) - h - 0.00045,
        blend(skin, 0xd57955, (1 - (2 * u - 1) ** 2) ** 2 * sin(PI * min(1, t * 3.1)) * 0.79),
      ]
    })
    for (const side of [-1, 1]) {
      form(head, skin, side * 0.103, 0.094, -0.007, 0.018, 0.033, 0.019, -0.23)
      form(head, 0xc97056, side * 0.114, 0.095, -0.019, 0.006, 0.018, 0.009)
      const eye = joint(head, 0, 0.118, 0)
      eyes.push(eye)
      // Almond opening, raised outer corner, two-tone lagoon iris.
      const lid = (u, t, lift, c) => {
        const x = 0.043 + 0.026 * u,
          h = max(0.0001, 1 - u * u) ** 0.71
        const y = 0.002 * u + h * mix(-0.0117, 0.015, t)
        return [side * x, y, face(x, 0.118 + y) - 0.0026 - 0.003 * h - lift, c]
      }
      patch(eye, 18, 2, 21, (u, t) => lid(2 * u - 1, t, 0, t === 1 ? 0xcaa79c : 0xfff1d8))
      for (const [w, lo, hi, z, a, b] of [
        [0.57, 0.045, 0.991, 0.0013, 0x20343b, 0x251b2b],
        [0.48, 0.118, 0.955, 0.0021, 0x48c5a6, 0x143849],
        [0.273, 0.318, 0.922, 0.0029, 0x14273a, 0x171427],
      ]) {
        patch(eye, 12, 3, 21, (u, t) => {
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
          y + 0.005 * u ** 8 + (t - 0.3) * (0.001 + 0.004 * sin(PI * u)),
          z,
          0x301d28,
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
      form(eye, 0xfffce5, side * 0.037, 0.006, -0.125, 0.0038, 0.0039, 0.0014)
      form(eye, 0xa9ffec, side * 0.047, -0.005, -0.123, 0.0016, 0.0016, 0.0008)
      patch(head, 12, 1, 21, (u, t) => {
        const x = 0.019 + 0.055 * u,
          y =
            0.142 + 0.009 * sin(u * PI * 0.88) + 0.002 * u + (t - 0.5) * (0.002 + 0.006 * sin(PI * u) ** 0.58)
        return [side * x, y, face(x, y) - 0.0024, 0x38202a]
      })
      for (const [a, b, r] of [
        [0.042, 0.092, 0.0013],
        [0.055, 0.088, 0.0016],
        [0.064, 0.094, 0.0012],
        [0.032, 0.087, 0.0009],
      ])
        form(head, 0xb26049, side * a, b, face(a, b) - 0.001, r, r * 0.8, 0.0009)
    }
    patch(head, 16, 2, 21, (u, t) => {
      const x = (u - 0.5) * 0.057,
        y = 0.053 + 0.005 * (2 * u - 1) ** 2 + (t - 0.6) * (0.001 + 0.003 * sin(PI * u))
      return [x, y, face(x, y) - 0.0019, [0xb75245, 0x783738, 0x983f39][2 * t]]
    })
    patch(head, 10, 1, 20, (u, t) => {
      const x = 0.035 * (u - 0.5),
        y = 0.049 - (1 - t) * 0.004 * sin(u * PI)
      return [x, y, face(x, y) - 0.0016, t ? 0xdf8164 : 0xffb392]
    })
    dyeKind = 22
  } else {
    sew(
      head,
      skin,
      0,
      -0.015,
      [
        [0.006, 0.018, 0.027, -0.052, 0.64],
        [0.018, 0.049, 0.066, -0.035, 0.83],
        [0.049, 0.077, 0.084, -0.018],
        [0.088, 0.094, 0.104, -0.005],
        [0.114, 0.098, 0.106],
        [0.13, 0.1, 0.101, 0, 0.76],
        [0.156, 0.102, 0.107, 0, 0.88],
        [0.202, 0.101, 0.102, 0, 0.79],
        [0.249, 0.059, 0.064],
      ],
      0.86,
      16,
    )

    form(head, skin, 0, 0.098, -0.12, 0.014, 0.032, 0.014, -0.23)
    form(head, 0xcd8765, 0, 0.084, -0.129, 0.016, 0.012, 0.013)
    form(head, 0x7b4236, 0, 0.056, -0.119, 0.028, 0.0038, 0.004)
    form(head, 0xc47b61, 0, 0.051, -0.119, 0.018, 0.0048, 0.003)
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

  // The courier carries a sun-coloured sash, a coral scarf and a high knot.
  form(head, hair, 0, 0.188, 0.002, 0.123, 0.102, 0.132)
  if (role) {
    for (const d of [-1, 1]) {
      form(head, hair, d * 0.119, 0.168, 0.055, 0.066, 0.091, 0.074)
      form(head, hair, d * 0.125, 0.255, 0.104, 0.071, 0.073, 0.072)
    }
    sew(head, 0x3a9775, 0, 0, [
      [0.168, 0.148, 0.154],
      [0.2, 0.156, 0.155],
      [0.251, 0.124, 0.134],
    ])
    for (let j = 0; j < 5; j++)
      form(
        head,
        ivory,
        0.135,
        0.205 + 0.037 * sin(j * 1.257),
        -0.072 + 0.037 * cos(j * 1.257),
        0.023,
        0.025,
        0.021,
      )
    form(head, gold, 0.15, 0.205, -0.072, 0.019, 0.022, 0.022)
    sew(
      body,
      0x486c51,
      0,
      0,
      [
        [-0.4, 0.31, 0.257],
        [-0.38, 0.32, 0.26],
        [-0.19, 0.266, 0.22],
        [0.11, 0.221, 0.172],
      ],
      0.85,
    )
    sew(
      body,
      0xffdd94,
      0,
      0,
      [
        [-0.37, 0.32, 0.26],
        [-0.345, 0.319, 0.257],
      ],
      0.85,
    )
    sew(
      body,
      0x995634,
      0,
      0.23,
      [
        [0.026, 0.131, 0.103],
        [0.33, 0.228, 0.177],
        [0.37, 0.229, 0.17],
      ],
      0.86,
    )
    for (let j = 0; j < 9; j++) {
      const x = 0.155 * sin(j * 2.4),
        z = 0.26 + 0.104 * cos(j * 2.4)
      form(body, 0x6ba043, x, 0.426, z, 0.027, 0.13, 0.035)
      form(body, j % 2 ? 0xffb432 : ivory, x, 0.518 + 0.063 * cos(j * 4), z, 0.051, 0.056, 0.052)
    }
  } else {
    // A loose knot with two kingfisher plumes, framing the cheekbones.
    form(head, hair, 0, 0.273, 0.082, 0.075, 0.076, 0.086, 0.32, 0.13)
    dyeKind = 3
    sew(
      head,
      0xc43a24,
      0,
      0.072,
      [
        [0.212, 0.084, 0.099],
        [0.232, 0.089, 0.105],
        [0.25, 0.082, 0.096],
      ],
      0.93,
    )
    for (const h of [0.22, 0.246])
      sew(head, gold, 0, 0.072, [
        [h, 0.089, 0.106],
        [h + 0.008, 0.089, 0.106],
      ])
    dyeKind = 22
    // Curves across the crown flow towards the fastening. The two free
    // side locks rotate from the temples, independent of the feather pin.
    function lock(node, c, knots) {
      const path = [],
        count = (knots.length - 1) * 2
      for (let j = 0; j <= count; j++) {
        const k = Math.floor(j / 2)
        // Catmull-Rom midpoint, with repeated end knots.
        path.push(
          j % 2
            ? knots[k].map(
                (v, i) =>
                  (9 * (v + knots[k + 1][i]) -
                    knots[max(0, k - 1)][i] -
                    knots[min(k + 2, knots.length - 1)][i]) /
                  16,
              )
            : knots[k],
        )
      }
      braid(node, c, path, 0.49)
    }
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.023,
        z = 0.154 - j * j * 0.0023
      lock(head, j % 2 ? 0x32364f : 0x25273f, [
        [x * 0.55, 0.247, 0.101, 0.014],
        [x + 0.017, 0.182, z - 0.006, 0.035],
        [x, 0.116, z, 0.026],
        [x - 0.016, 0.062, z - 0.009, 0.022],
        [x - 0.031, 0.016 + 0.021 * cos(j * 4), z - 0.037, 0.0003],
      ])
    }
    for (const side of [-1, 1]) {
      const tuft = joint(head, side * 0.089, 0.184, -0.06)
      locks.push(tuft)
      lock(tuft, 0x2a283f, [
        [-side * 0.02, 0.045, 0.026, 0.043],
        [0, 0.002, -0.01, 0.033],
        [side * 0.006, -0.056, -0.019, 0.023],
        [side * 0.01, -0.103, -0.012, 0.015],
        [side * 0.003, -0.147, -0.027, 0.001],
      ])
      lock(tuft, 0x353651, [
        [side * 0.012, 0.024, 0.011, 0.025],
        [side * 0.018, -0.056, 0.005, 0.017],
        [side * 0.028, -0.091, 0.012, 0.009],
        [side * 0.028, -0.119, 0.027, 0.0001],
      ])
      lock(head, 0x35374f, [
        [side * 0.024, 0.267, 0.086, 0.027],
        [side * 0.084, 0.232, 0.076, 0.042],
        [side * 0.112, 0.152, 0.045, 0.03],
        [side * 0.113, 0.081, 0.03, 0.016],
        [side * 0.139, 0.056, 0.029, 0.001],
      ])
      for (let j = 0; j < 3; j++) {
        const x = side * (0.016 + j * 0.024)
        lock(head, j === 1 ? 0x353650 : 0x292d48, [
          [x * 0.56, 0.31, 0.146, 0.018],
          [x, 0.324 - j * 0.008, 0.095, 0.018],
          [x, 0.312 - j * 0.007, 0.041, 0.015],
          [x * 0.74, 0.28, 0.01, 0.001],
        ])
      }
    }
    // The fringe has an asymmetric part above the right brow.
    for (const [x, z, end, y, w] of [
      [-0.07, -0.073, -0.095, 0.139, 0.025],
      [-0.056, -0.113, -0.076, 0.161, 0.032],
      [-0.028, -0.129, -0.053, 0.151, 0.032],
      [0.008, -0.14, -0.026, 0.135, 0.033],
      [0.037, -0.128, 0.018, 0.163, 0.027],
      [0.059, -0.11, 0.078, 0.16, 0.034],
      [0.076, -0.091, 0.097, 0.13, 0.023],
    ]) {
      const d = x > 0.05 ? -1 : 1
      lock(head, x < 0 ? 0x30334d : 0x282a44, [
        [0.021 + x * 0.49, 0.268, -0.043, 0.012],
        [x + d * 0.015, 0.243, z * 0.79, w],
        [x, 0.207, z, w * 0.88],
        [end + d * 0.019, y + 0.021, z * 1.03, 0.016],
        [end, y, z * 0.98, 0.0002],
      ])
    }

    dyeKind = 3
    for (const s of [-1, 1]) {
      form(head, gold, s * 0.113, 0.066, -0.01, 0.008, 0.008, 0.009)
      braid(head, jade, [
        [s * 0.113, 0.064, -0.01, 0.001],
        [s * 0.115, 0.046, -0.009, 0.009],
        [s * 0.114, 0.032, -0.011, 0.001],
      ])
    }
    for (let j = -1; j <= 1; j++) {
      const u = 0.035 * j
      braid(head, j ? gold : 0x52d9bd, [
        [u, 0.247, 0.182, 0.001],
        [u, 0.232, 0.183, 0.011],
        [u, 0.216, 0.182, 0.001],
      ])
    }
    for (let j = 0; j < 2; j++) {
      const w = j ? 0.155 : 0.096,
        h = j ? 0.08 : 0.144
      braid(
        plume,
        j ? 0xed672c : 0x24aca6,
        [
          [0, 0, 0, 0.009],
          [w * 0.45, h * 0.48, 0.012, 0.032],
          [w * 0.82, h * 0.77, 0.02, 0.022],
          [w, h, 0.028, 0.001],
        ],
        0.32,
      )
      braid(plume, 0xffdd77, [
        [0, 0, 0.008, 0.005],
        [w * 0.59, h * 0.59, 0.028, 0.004],
        [w, h, 0.031, 0.001],
      ])
    }
    for (const [w, h] of [
      [0.096, 0.144],
      [0.155, 0.08],
    ]) {
      for (let j = 2; j <= 8; j++) {
        const k = j / 10,
          x = k * w,
          y = k * h,
          z = 0.012 + k * 0.019
        braid(plume, 0xffda83, [
          [x, y, z, 0.0023],
          [x - 0.011, y + 0.018, z - 0.002, 0.0003],
        ])
      }
    }
    form(plume, gold, 0, 0, 0.017, 0.023, 0.023, 0.018)
  }
  dyeKind = 3
  if (role) {
    for (let i = -3; i <= 3; i++)
      form(head, hair, i * 0.023, 0.131, 0.097, 0.036, 0.108, 0.054, -0.22 + i * 0.09)
    form(head, hair, -0.089, 0.145, -0.077, 0.045, 0.104, 0.043, 0.22)
    form(head, hair, 0.089, 0.154, -0.073, 0.032, 0.079, 0.052, 0.21)
  }
  if (role) for (const s of [-1, 1]) form(head, 0xffd360, s * 0.105, 0.079, 0.0, 0.012, 0.024, 0.015)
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
      [0.431, role ? 0.252 : 0.219, 0.166],
      [0.512, role ? 0.264 : 0.231, 0.14],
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
  form(body, 0xfec359, 0, 0.437, 0.166, 0.051, 0.058, 0.014)
  form(body, 0x1d6767, 0, 0.437, 0.173, 0.031, 0.037, 0.016)
  if (!role) {
    // Pleats radiate out from the clasp. The gold border and kite motif
    // share the curved cut of the fabric instead of a flat decal.
    const wrap = (side, u, t, k = 0) => {
      const angle = u * 1.29,
        r = 0.003 * sin(PI * t) + 0.004 * cos(18 * u) * sin(PI * t)
      return [
        side * (0.239 + 0.006 * t + r) * sin(angle),
        0.312 + 0.093 * u * u + (0.192 - 0.091 * u * u) * t - 0.018 * sin(PI * u),
        -(0.171 + 0.01 * sin(PI * t) + r) * cos(angle) - 0.003 - k,
      ]
    }
    for (const side of [-1, 1]) {
      patch(body, 24, 10, 23, (u, t) => [
        ...wrap(side, u, t),
        blend(0xad2822, 0xee4a27, 0.3 + 0.58 * t + 0.119 * cos(u * 20 + t * 4)),
      ])
      for (const [h, w] of [
        [0.014, 0.059],
        [0.099, 0.016],
      ])
        patch(body, 24, 1, 23, (u, t) => [...wrap(side, u, h + w * t, 0.0018), gold])
      for (let j = 0; j < 4; j++) {
        const a = 0.027 + j * 0.216
        patch(body, 6, 1, 23, (u, t) => [
          ...wrap(side, a + 0.187 * u, 0.17 + 0.133 * abs(2 * u - 1) + t * 0.027, 0.0023),
          ivory,
        ])
        patch(body, 4, 1, 23, (u, t) => [
          ...wrap(side, a + 0.074 + 0.04 * u, 0.298 + 0.055 * (2 * t - 1) * (1 - abs(2 * u - 1)), 0.0024),
          gold,
        ])
      }
      braid(body, 0xba3428, [
        [side * 0.183, 0.538, -0.09, 0.023],
        [side * 0.125, 0.538, -0.142, 0.039],
        [side * 0.063, 0.482, -0.181, 0.033],
        [0, 0.466, -0.179, 0.012],
      ])
      braid(body, 0xf86833, [
        [side * 0.16, 0.542, -0.098, 0.003],
        [side * 0.118, 0.554, -0.153, 0.011],
        [side * 0.061, 0.499, -0.192, 0.009],
        [0, 0.479, -0.194, 0.001],
      ])
      braid(body, leather, [
        [side * 0.171, 0.391, -0.116, 0.019],
        [side * 0.138, 0.256, -0.116, 0.023],
        [side * 0.069, 0.121, -0.142, 0.017],
      ])
    }
    sew(
      body,
      0xd84025,
      0,
      -0.006,
      [
        [0.513, 0.144, 0.128],
        [0.537, 0.161, 0.142],
        [0.557, 0.148, 0.133, 0, 0.76],
        [0.576, 0.151, 0.131],
        [0.593, 0.135, 0.117],
        [0.61, 0.103, 0.104, 0, 0.73],
        [0.594, 0.056, 0.07],
      ],
      0.9,
      20,
    )
    form(body, gold, 0, 0.469, -0.203, 0.046, 0.048, 0.012)
    form(body, 0x167878, 0, 0.469, -0.213, 0.032, 0.034, 0.012)
    form(body, 0xb6ffdc, 0.008, 0.48, -0.225, 0.009, 0.012, 0.003)
    for (const side of [-1, 1]) {
      // Arched filigree around the scarf brooch and a twin stitch seam.
      braid(body, 0xffd376, [
        [0, 0.51, -0.216, 0.004],
        [0.036 * side, 0.469, -0.22, 0.003],
        [0, 0.427, -0.216, 0.004],
      ])
      braid(body, ivory, [
        [0, 0.49, -0.225, 0.003],
        [0.016 * side, 0.47, -0.226, 0.002],
        [0, 0.448, -0.224, 0.003],
      ])
      for (let j = 0; j < 17; j++) {
        const u = 0.03 + j * 0.053
        braid(body, 0xffb657, [
          [...wrap(side, u, 0.379, 0.003), 0.0017],
          [...wrap(side, u + 0.03, 0.379, 0.003), 0.0017],
        ])
      }
    }
    form(body, gold, 0, 0.086, -0.148, 0.046, 0.041, 0.012)
    form(body, 0x683427, 0, 0.086, -0.158, 0.028, 0.026, 0.009)
    for (let j = -1; j <= 1; j++)
      for (const side of [-1, 1]) {
        const x = j * 0.073,
          z = side * (0.16 - 0.006 * j * j)
        braid(body, 0x65b5aa, [
          [x - 0.031, -0.024, z - 0.004 * x * side, 0.003],
          [x, -0.068, z, 0.009],
          [x + 0.031, -0.024, z - 0.004 * x * side, 0.003],
        ])
      }
  }
  const satchel = joint(body, 0.026, 0.155, 0.156),
    needle = joint(satchel, 0, 0.142, 0.141)
  const charm = joint(satchel, 0.125, 0.125, 0.12)
  if (!role) {
    const jointAt = joint(body, -0.127, 0.553, 0.143)
    form(jointAt, 0xba3423, 0, 0, 0, 0.061, 0.048, 0.051)
    // Two curved silk panels. Per-vertex flutter is resolved in the same
    // frame as skinning, including in the shadow pass.
    for (let j = 0; j < 2; j++) {
      patch(jointAt, 8, 12, 24, (u, t) => {
        const v = [-1, -0.88, -0.787, -0.39, 0, 0.39, 0.787, 0.88, 1][u * 8]
        const c = abs(v) === 0.88 || t === 10 / 12 ? 0xffcf65 : j ? 0xbc3122 : 0xfa4826
        return [
          v * 0.052 - t * (j ? 0.17 : 0.23) - 0.03 * sin(t * PI),
          -t * (j ? 0.45 : 0.57) + v * 0.007,
          t * (j ? 0.27 : 0.4) + 0.043 * sin(t * 4) + 0.015 * v * v,
          tint(c, 1 - 0.15 * abs(v)),
        ]
      })
    }
    // Survey beacon mounted above the map case.
    braid(satchel, 0x243445, [
      [0.125, 0.224, 0.05, 0.009],
      [0.133, 0.501, 0.058, 0.006],
    ])
    form(satchel, 0x71f7f9, 0.133, 0.503, 0.058, 0.014, 0.021, 0.014)
    // Stitch a roll-top satchel, a folded chart and a brass compass to the spine.
    sew(
      satchel,
      0x492e25,
      0,
      0,
      [
        [-0.046, 0.081, 0.034],
        [0, 0.139, 0.074],
        [0.21, 0.144, 0.071],
        [0.251, 0.11, 0.035],
      ],
      0.54,
    )
    sew(
      satchel,
      0xa1502c,
      0,
      0.014,
      [
        [-0.028, 0.126, 0.071],
        [0.034, 0.144, 0.074],
        [0.167, 0.139, 0.068],
        [0.19, 0.124, 0.06],
        [0.205, 0.102, 0.04],
      ],
      0.55,
    )
    sew(
      satchel,
      0x367670,
      0,
      0.03,
      [
        [0.103, 0.128, 0.062],
        [0.131, 0.143, 0.075],
        [0.221, 0.138, 0.07],
        [0.234, 0.08, 0.042],
      ],
      0.55,
    )
    sew(
      satchel,
      0xf3b34c,
      0,
      0.03,
      [
        [0.111, 0.134, 0.068],
        [0.12, 0.144, 0.072],
      ],
      0.56,
    )
    for (const side of [-1, 1]) {
      const u = 0.091 * side
      sew(
        satchel,
        0x6e3b22,
        u,
        0.103,
        [
          [-0.012, 0.011, 0.006],
          [0.112, 0.014, 0.008],
          [0.227, 0.012, 0.007],
        ],
        0.47,
      )
      form(satchel, 0xffbc50, u, 0.081, 0.115, 0.015, 0.023, 0.007)
      sew(
        body,
        0x713323,
        0.159 * side,
        0.017,
        [
          [0.141, 0.014, 0.12],
          [0.415, 0.015, 0.129],
          [0.529, 0.016, 0.105],
        ],
        0.54,
      )
      for (const h of [0.484, 0.513])
        sew(
          body,
          gold,
          0.163 * side,
          0.022,
          [
            [h, 0.016, 0.101],
            [h + 0.009, 0.017, 0.103],
          ],
          0.53,
        )
    }
    form(satchel, gold, 0, 0.142, 0.119, 0.049, 0.049, 0.013)
    form(satchel, 0x194045, 0, 0.142, 0.131, 0.037, 0.037, 0.007)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      braid(satchel, ivory, [
        [0.025 * sin(a), 0.142 + 0.025 * cos(a), 0.139, 0.002],
        [0.034 * sin(a), 0.142 + 0.034 * cos(a), 0.139, 0.004],
      ])
    }
    for (const d of [-1, 1])
      braid(needle, d === 1 ? 0xff6740 : ivory, [
        [0, 0, 0, 0.011],
        [0, d * 0.032, 0, 0.0001],
      ])
    // Folded document wallet, piping, stitched cross-belts and a bell.
    sew(
      satchel,
      0x633024,
      -0.026,
      0.104,
      [
        [-0.026, 0.08, 0.017],
        [0.058, 0.082, 0.019],
        [0.076, 0.058, 0.017],
      ],
      0.45,
      10,
    )
    for (const k of [-1, 1]) {
      braid(satchel, 0xec9a43, [
        [-0.026 + k * 0.083, 0.06, 0.121, 0.005],
        [-0.026, 0.02, 0.13, 0.007],
      ])
      for (let j = 0; j < 5; j++) {
        const y = 0.131 + j * 0.015
        braid(satchel, ivory, [
          [k * 0.091, y, 0.115, 0.0019],
          [k * 0.091, y + 0.008, 0.115, 0.0018],
        ])
      }
      for (let j = 0; j < 3; j++) {
        const y = 0.009 + j * 0.023
        braid(satchel, gold, [
          [k * 0.063, y, 0.114, 0.004],
          [k * 0.103, y, 0.114, 0.004],
        ])
      }
    }
    form(satchel, 0xc93624, -0.026, 0.013, 0.131, 0.016, 0.016, 0.006)
    braid(charm, 0xc3381b, [
      [0, 0, 0, 0.004],
      [0.027, -0.092, 0.013, 0.004],
    ])
    sew(
      charm,
      gold,
      0.027,
      0.013,
      [
        [-0.165, 0.039, 0.039],
        [-0.155, 0.036, 0.036],
        [-0.147, 0.03, 0.03],
        [-0.101, 0.025, 0.025],
        [-0.089, 0.003, 0.003],
      ],
      1,
      10,
    )
    form(charm, jade, 0.027, -0.169, 0.013, 0.014, 0.02, 0.014)
    // Blanket bound above the map case with two leather loops.
    const roll = joint(satchel, -0.022, 0.268, 0.04)
    roll.rotation.z = PI / 2
    sew(
      roll,
      0x5b9784,
      0,
      0,
      [
        [-0.178, 0.008, 0.008],
        [-0.176, 0.052, 0.054],
        [-0.151, 0.055, 0.058],
        [0, 0.048, 0.05],
        [0.15, 0.056, 0.058],
        [0.176, 0.05, 0.05],
        [0.178, 0.001, 0.001],
      ],
      1,
      10,
    )
    for (const side of [-1, 1]) {
      const u = 0.096 * side
      sew(
        roll,
        0x693520,
        0,
        0,
        [
          [u - 0.014, 0.055, 0.058],
          [u + 0.014, 0.055, 0.058],
        ],
        1,
        10,
      )
      form(roll, 0xffbf68, 0, u, 0.055, 0.009, 0.012, 0.005)
      sew(
        roll,
        0xeac47d,
        0,
        0,
        [
          [side * 0.151, 0.057, 0.059],
          [side * 0.161, 0.056, 0.058],
        ],
        1,
        10,
      )
    }
    sew(satchel, 0xffd788, 0.15, 0.024, [
      [0.019, 0.027, 0.027],
      [0.298, 0.031, 0.031],
      [0.301, 0.006, 0.006],
    ])
    for (const h of [0.092, 0.164, 0.231])
      sew(satchel, leather, 0.15, 0.024, [
        [h, 0.037, 0.037],
        [h + 0.015, 0.037, 0.037],
      ])
  }
  sew(
    body,
    0xd69e61,
    0,
    0,
    [
      [0.026, 0.005, 0.004, -0.133],
      [0.074, 0.005, 0.004, -0.14],
      [0.16, 0.005, 0.004, -0.125],
      [0.296, 0.005, 0.004, -0.138],
      [0.42, 0.005, 0.004, -0.137],
      [0.53, 0.005, 0.005, -0.105],
    ],
    0.7,
    6,
  )

  for (const side of [-1, 1]) {
    const x = side * 0.106
    if (role) {
      const eye = joint(head, 0, 0.123, 0)
      eyes.push(eye)
      form(eye, 0xffebcb, side * 0.042, 0, -0.113, 0.019, 0.011, 0.005)
      form(eye, 0x633628, side * 0.041, 0, -0.116, 0.011, 0.011, 0.004)
      form(eye, 0x251a17, side * 0.041, 0, -0.119, 0.007, 0.008, 0.003)
      form(eye, 0xffe9be, side * 0.038, 0.004, -0.122, 0.003, 0.003, 0.001)
      form(head, hair, side * 0.042, 0.142, -0.111, 0.022, 0.0047, 0.005)
      form(head, skin, side * 0.101, 0.099, 0.002, 0.017, 0.031, 0.019)

      form(head, hair, side * 0.092, 0.17, -0.034, 0.021, 0.054, 0.051)
      form(head, hair, side * 0.064, 0.17, -0.086, 0.031, 0.042, 0.02)
    }
    form(body, 0x254567, side * 0.137, 0.187, -0.104, 0.01, 0.068, 0.008, 0.14)
    const arm = joint(body, side * 0.21, 0.491, 0),
      elbow = joint(arm, 0, -0.301, 0)
    // Round both open ends at a hinge so deep bends never expose the lining.
    sew(arm, coat, 0, 0, [
      [-0.36, 0, 0],
      [-0.347, 0.043, 0.044],
      [-0.327, 0.056, 0.057],
      [-0.28, 0.067, 0.069],
      [-0.26, 0.065, 0.063, 0, 0.76],
      [-0.225, 0.07, 0.071],
      [-0.144, 0.073, 0.074],
      [-0.04, 0.084, 0.092],
      [0.024, 0.073, 0.08],
      [0.055, 0.045, 0.058],
      [0.062, 0.002, 0.003],
    ])
    sew(elbow, coat, 0, 0, [
      [-0.218, 0.05, 0.059],
      [-0.19, 0.056, 0.061],
      [-0.162, 0.054, 0.061, 0, 0.75],
      [-0.135, 0.061, 0.064],
      [-0.043, 0.066, 0.074],
      [0.008, 0.066, 0.068],
      [0.04, 0.047, 0.05],
      [0.057, 0, 0],
    ])
    sew(elbow, 0x843f23, 0, 0, [
      [-0.242, 0.048, 0.05],
      [-0.206, 0.054, 0.062],
      [-0.197, 0.058, 0.063],
    ])
    if (role) form(elbow, skin, 0, -0.285, 0, 0.036, 0.084, 0.048)
    form(elbow, skin, -side * 0.027, -0.28, -0.04, 0.016, 0.036, 0.018)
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
        [-0.21, 0.089, 0.095],
        [-0.087, 0.099, 0.115],
        [0.006, 0.095, 0.112],
        [0.047, 0.049, 0.065],
      ],
      0.88,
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
    for (let i = 0; i < 3; i++)
      form(foot, 0x926639, 0, 0.021 + i * 0.009, -0.113 + i * 0.017, 0.049, 0.005, 0.006)
    if (!role) {
      for (let j = 0; j < 3; j++) {
        const y = -0.342 + j * 0.031
        for (const k of [-1, 1])
          braid(knee, 0xf1bb70, [
            [k * 0.041, y, 0.065, 0.005],
            [-k * 0.039, y + 0.029, 0.071, 0.004],
          ])
      }
      // Split gloves, brass cuff clasps and layered gaiters.
      sew(
        arm,
        0x164261,
        0,
        0,
        [
          [-0.195, 0.079, 0.082],
          [-0.13, 0.082, 0.087],
          [-0.091, 0.087, 0.094],
        ],
        1,
        10,
      )
      for (const h of [-0.192, -0.165])
        sew(
          arm,
          gold,
          0,
          0,
          [
            [h, 0.084, 0.089],
            [h + 0.009, 0.084, 0.089],
          ],
          1,
          10,
        )
      sew(
        elbow,
        leather,
        0,
        0,
        [
          [-0.235, 0.053, 0.056],
          [-0.174, 0.061, 0.066],
          [-0.094, 0.067, 0.075],
        ],
        1,
        10,
      )
      for (const h of [-0.198, -0.132])
        sew(
          elbow,
          0xd8893f,
          0,
          0,
          [
            [h, 0.067, 0.074],
            [h + 0.013, 0.067, 0.074],
          ],
          1,
          10,
        )
      form(elbow, 0x492c29, 0, -0.274, 0, 0.042, 0.061, 0.053)
      dyeKind = 20
      for (let f = 0; f < 4; f++) {
        const z = -0.033 + 0.022 * f,
          h = -0.324 + 0.003 * f
        braid(
          elbow,
          skin,
          [
            [0.022 * side, h + 0.014, z, 0.012],
            [0.013 * side, h - 0.012, z, 0.013],
            [-0.008 * side, h - 0.018, z, 0.012],
            [-0.027 * side, h + 0.003, z, 0.009],
          ],
          0.93,
        )
      }
      dyeKind = 3
      // A stitched edge and a brass button close the leather bracer.
      for (const d of [-1, 1]) {
        braid(elbow, 0xeeae58, [
          [side * 0.063, -0.136, d * 0.027, 0.004],
          [side * 0.059, -0.168, -d * 0.028, 0.004],
        ])
      }
      form(elbow, gold, side * 0.056, -0.212, 0, 0.009, 0.011, 0.011)
      sew(
        knee,
        0x703d29,
        0,
        0,
        [
          [-0.359, 0.071, 0.081],
          [-0.292, 0.073, 0.079],
          [-0.146, 0.086, 0.092],
          [-0.104, 0.084, 0.089],
        ],
        0.92,
        10,
      )
      sew(
        knee,
        0x98562d,
        0,
        0,
        [
          [-0.139, 0.092, 0.098],
          [-0.088, 0.087, 0.096],
        ],
        1,
        10,
      )
      for (const h of [-0.139, -0.31])
        sew(
          knee,
          0xe59d4e,
          0,
          0,
          [
            [h, 0.089, 0.096],
            [h + 0.014, 0.089, 0.096],
          ],
          1,
          10,
        )
      for (const d of [-1, 1])
        braid(knee, 0xbe7546, [
          [d * 0.041, -0.144, 0.084, 0.01],
          [0, -0.205, 0.09, 0.012],
          [-d * 0.044, -0.274, 0.073, 0.01],
        ])
    }
    hip.rotation.order = 'YXZ'
    limbs.push({ side, arm, elbow, hip, knee, foot })
  }

  if (joints.length > 28) throw Error('人物骨架超出预算')
  // The shadow silhouette omits face embellishments, seams and jewelry.
  const packed = new Float32Array((10 * paint.length) / 4)
  const silhouette = new Uint8Array(paint.length / 4)
  for (const { node, p, n, offset } of parts) {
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
      packed[o + 9] = 32 + 8 * node.slot + (k === 3 ? 0 : k - 19)
      silhouette[index] = Number((k === 3 || k === 24 || k === 20) && p.length >= 80)
    }
  }
  const batch = (list) => {
    const v = new Float32Array(list.length * 10)
    for (let i = 0; i < list.length; i++) {
      const a = list[i] * 10
      for (let j = 0; j < 10; j++) v[10 * i + j] = packed[a + j]
    }
    return { v }
  }
  const mesh = batch(indices),
    shade = batch(indices.filter((i) => silhouette[i]))
  return { mesh, shade, joints, rig, body, head, eyes, limbs, locks, plume, satchel, needle, charm }
}
