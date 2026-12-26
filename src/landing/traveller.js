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
  const skin = role ? 0xe19c70 : 0xf3b489,
    hair = role ? 0x58262c : 0x212839,
    coat = role ? 0xffde9b : 0x273848,
    trim = role ? 0x1c685d : 0xe85724,
    denim = role ? 0x4d5344 : 0x293443,
    leather = role ? 0x623c33 : 0x22303a,
    sole = role ? 0x292522 : 0x101b29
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
  const ceramic = 0xe9eeee,
    seam = 0x111e2d,
    alloy = 0x7a98ac,
    signal = 0x63f5ff
  // Bevelled, sealed inserts on the suit. Lighting distinguishes moulded
  // composite, dark undersuit and powered indicators within a single batch.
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
      [0.423, 0.221, 0.131, -0.005],
      [0.483, 0.234, 0.122],
      [0.523, 0.216, 0.103, 0, 0.86],
      [0.56, 0.122, 0.091, 0, 0.68],
      [0.564, 0.001, 0.001],
    ],
    0.83,
    16,
  )
  if (role) {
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
  }
  dyeKind = 20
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
  {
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
        [0.48, 0.118, 0.955, 0.0021, role ? 0xf6ad43 : 0x48c5a6, role ? 0x602419 : 0x143849],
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
        y = 0.053 + (role ? 0.009 : 0.005) * (2 * u - 1) ** 2 + (t - 0.6) * (0.001 + 0.003 * sin(PI * u))
      return [x, y, face(x, y) - 0.0019, [0xb75245, 0x783738, 0x983f39][2 * t]]
    })
    patch(head, 10, 1, 20, (u, t) => {
      const x = 0.035 * (u - 0.5),
        y = 0.049 - (1 - t) * 0.004 * sin(u * PI)
      return [x, y, face(x, y) - 0.0016, t ? 0xdf8164 : 0xffb392]
    })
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

  const hem = role ? joint(rig, 0, 0, 0) : null
  // Both actors share the facial rig. Clothing and silhouette are local to their world.
  form(head, hair, 0, 0.188, 0.002, 0.123, 0.102, 0.132)
  if (role) {
    // A low, tilted straw brim with concentric split-cane binding. The
    // ribbons, braids and hat are attached to the head, the skirt to the
    // pelvis so it does not swing through the legs when she bends forward.
    for (const d of [-1, 1]) {
      const plait = joint(head, 0.099 * d, 0.11, 0.035)
      locks.push(plait)
      for (let j = 0; j < 5; j++)
        form(
          plait,
          j % 2 ? hair : 0x76302a,
          d * 0.013 * cos(j * PI),
          -0.032 * j,
          0.012 * j,
          0.038 - 0.003 * j,
          0.042,
          0.038,
          0.12,
        )
      dyeKind = 3
      form(plait, trim, 0, -0.135, 0.05, 0.031, 0.017, 0.03)
      form(head, gold, d * 0.112, 0.059, -0.029, 0.011, 0.026, 0.011)
      dyeKind = 22
      braid(head, 0x8c4332, [
        [0.02 * d, 0.23, -0.105, 0.048],
        [0.069 * d, 0.174, -0.115, 0.036],
        [0.093 * d, 0.11, -0.083, 0.014],
        [0.09 * d, 0.07, -0.091, 0.001],
      ])
    }
    dyeKind = 3
    patch(head, 36, 9, 3, (u, t) => {
      const a = TAU * u,
        r = 0.105 + 0.171 * t
      const h = 0.2 + 0.033 * t * t * sin(a * 3 + 0.81) + 0.039 * t * cos(a) - 0.035 * t
      return [
        r * sin(a),
        h,
        -r * cos(a),
        t === 1 ? 0x975330 : t === 8 / 9 ? 0xffe394 : blend(0xd99a4e, 0xf8d787, 0.5 + 0.43 * cos(t * PI * 9)),
      ]
    })
    sew(
      head,
      0xe9b85f,
      0,
      0,
      [
        [0.19, 0.172, 0.164],
        [0.224, 0.157, 0.157],
        [0.297, 0.14, 0.146],
        [0.32, 0.113, 0.113],
        [0.329, 0.01, 0.01],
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
      0xe86838,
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
    // Gathered hem, stripes and an indigo apron, with relief pleats.
    patch(hem, 44, 10, 3, (u, t) => {
      const a = u * TAU,
        pleat = 0.013 * cos(a * 11) * (1 - t),
        r = 0.348 - 0.143 * t + pleat
      const shade = t === 0.1 ? 0xffde93 : t === 0.2 ? 0xd96738 : 0x23766a
      return [
        sin(a) * r,
        -0.454 + 0.552 * t + 0.01 * cos(a * 11) * (1 - t),
        -cos(a) * (r * 0.82 + 0.01),
        tint(shade, 0.9 + pleat * 12),
      ]
    })
    patch(hem, 22, 8, 3, (u, t) => {
      const a = (u - 0.5) * 1.85,
        r = 0.375 - 0.144 * t + 0.005 * cos(9 * a)
      const border = t === 0.125 || u === 0 || u === 1
      return [
        r * sin(a),
        -0.293 + 0.383 * t + 0.056 * a * a,
        -r * 0.855 * cos(a),
        border ? 0xffc270 : tint(0xffedc5, 0.92 + 0.08 * cos(a * 9)),
      ]
    })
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
    // Close-cut nape, swept locks and a silver streak above the brow.
    // Each lock tapers from the crown and catches light along its part.
    for (let j = -6; j <= 6; j++) {
      const s = j / 6,
        a = abs(s)
      braid(
        head,
        j === -2 ? 0x79939c : j % 3 === 0 ? 0x354151 : hair,
        [
          [0.037 * s + 0.04, 0.25, -0.002, 0.029],
          [0.077 * s + 0.018, 0.291 - 0.055 * a, -0.053, 0.042],
          [0.108 * s - 0.022, 0.254 - 0.051 * a, -0.107 + 0.058 * a * a, 0.032],
          [0.097 * s - 0.04, 0.209 - 0.047 * a, -0.137 + 0.078 * a * a, 0.024],
          [0.092 * s - 0.048, 0.168 - 0.046 * a + 0.022 * sin(j * 2.1), -0.14 + 0.095 * a * a, 0.001],
        ],
        0.89,
      )
    }
    for (let j = -6; j <= 6; j++) {
      const a = (j * PI) / 10
      braid(
        head,
        j % 3 ? hair : 0x354053,
        [
          [0.073 * sin(a), 0.238, 0.039 * cos(a), 0.043],
          [0.111 * sin(a), 0.215, 0.131 * cos(a) + 0.009, 0.032],
          [0.109 * sin(a), 0.153, 0.134 * cos(a) + 0.014, 0.026],
          [0.082 * sin(a), 0.054 + 0.055 * abs(sin(a)) + 0.013 * sin(j * 3.4), 0.113 * cos(a) + 0.019, 0.001],
        ],
        0.93,
      )
    }
    dyeKind = 23
    for (const d of [-1, 1]) {
      form(head, seam, d * 0.111, 0.106, -0.012, 0.028, 0.057, 0.045)
      form(head, ceramic, d * 0.125, 0.111, -0.012, 0.02, 0.051, 0.044)
      form(head, trim, d * 0.14, 0.11, -0.012, 0.011, 0.034, 0.03)
      panel(head, signal, d * 0.151, 0.111, -0.017, 0.003, 0.016, 0.005, 24)
    }
    braid(head, alloy, [
      [0.133, 0.089, -0.041, 0.005],
      [0.121, 0.063, -0.078, 0.005],
      [0.059, 0.057, -0.123, 0.005],
    ])
    form(head, seam, 0.058, 0.057, -0.124, 0.015, 0.009, 0.009)
  }
  dyeKind = 3
  if (role) {
    for (let i = -3; i <= 3; i++)
      form(head, hair, i * 0.023, 0.131, 0.097, 0.036, 0.108, 0.054, -0.22 + i * 0.09)
    form(head, hair, -0.089, 0.145, -0.077, 0.045, 0.104, 0.043, 0.22)
    form(head, hair, 0.089, 0.154, -0.073, 0.032, 0.079, 0.052, 0.21)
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
    form(body, 0xfec359, 0, 0.437, 0.166, 0.051, 0.058, 0.014)
    form(body, 0x1d6767, 0, 0.437, 0.173, 0.031, 0.037, 0.016)
  }
  const satchel = joint(body, 0, 0.155, 0.151)
  if (!role) {
    // The curved chest plate and hatch seal repeat the capsule's warm
    // rescue livery. Use dark articulation gaps at the shoulder and ribs.
    dyeKind = 23
    sew(
      body,
      ceramic,
      0,
      0,
      [
        [0.274, 0.193, 0.134],
        [0.318, 0.211, 0.144],
        [0.424, 0.235, 0.158],
        [0.502, 0.237, 0.141],
        [0.546, 0.201, 0.124],
        [0.568, 0.142, 0.097],
      ],
      0.81,
      18,
    )
    for (const [y, w, c, h] of [
      [0.536, 0.158, seam, 0.052],
      [0.569, 0.154, ceramic, 0.029],
      [0.587, 0.147, trim, 0.018],
      [0.601, 0.142, alloy, 0.012],
    ]) {
      sew(
        body,
        c,
        0,
        0,
        [
          [y, w, 0.13],
          [y + h * 0.7, w + 0.003, 0.133],
          [y + h, w * 0.91, 0.114],
          [y + h, 0.068, 0.073],
        ],
        1,
        20,
      )
    }
    sew(
      body,
      seam,
      0,
      0,
      [
        [0.05, 0.201, 0.142],
        [0.069, 0.211, 0.15],
        [0.128, 0.202, 0.149],
        [0.145, 0.19, 0.132],
      ],
      0.76,
      16,
    )
    panel(body, alloy, 0, 0.097, -0.155, 0.057, 0.034, 0.009)
    panel(body, seam, 0, 0.097, -0.167, 0.035, 0.024, 0.006)
    panel(body, trim, 0, 0.097, -0.174, 0.021, 0.009, 0.003)
    for (let i = 0; i < 3; i++)
      sew(
        body,
        0x394d5b,
        0,
        0,
        [
          [0.157 + i * 0.036, 0.192, 0.131],
          [0.181 + i * 0.036, 0.2, 0.14],
        ],
        0.81,
        14,
      )
    for (const d of [-1, 1]) {
      patch(body, 9, 6, 23, (u, t) => {
        const a = 0.16 + 1.34 * u
        return [d * 0.256 * sin(a), 0.352 + 0.079 * u + 0.073 * t, -0.174 * cos(a), t === 1 ? seam : trim]
      })
      panel(body, seam, 0.199 * d, 0.102, 0.017, 0.039, 0.066, 0.096)
      panel(body, alloy, 0.212 * d, 0.107, 0.01, 0.033, 0.049, 0.076)
      braid(
        body,
        alloy,
        [
          [d * 0.156, 0.129, 0.108, 0.018],
          [d * 0.203, 0.241, 0.059, 0.018],
          [d * 0.172, 0.41, 0.072, 0.017],
          [d * 0.118, 0.475, 0.14, 0.019],
        ],
        1,
      )
      panel(body, 0x526173, 0.104 * d, 0.279, -0.128, 0.042, 0.011, 0.007)
    }
    // Chest telemetry and the icon of a tiny planet crossing its orbit.
    panel(body, seam, 0, 0.395, -0.159, 0.066, 0.082, 0.015)
    form(body, 0x3c616b, 0, 0.411, -0.18, 0.043, 0.044, 0.008)
    dyeKind = 24
    patch(body, 28, 1, 24, (u, t) => [
      0.033 * cos(TAU * u) * (1 - 0.19 * t),
      0.411 + 0.033 * sin(TAU * u) * (1 - 0.19 * t),
      -0.19,
      signal,
    ])
    braid(body, ivory, [
      [-0.044, 0.394, -0.193, 0.002],
      [0.043, 0.43, -0.193, 0.003],
    ])
    panel(body, signal, 0, 0.341, -0.179, 0.031, 0.005, 0.003, 24)
    dyeKind = 23
    // A rigid life-support frame with pressure reservoirs, intake vents,
    // fabric release tabs and a vertical charge gauge between the tanks.
    panel(satchel, seam, 0, 0.16, 0.014, 0.184, 0.226, 0.058)
    panel(satchel, ceramic, 0, 0.178, 0.056, 0.143, 0.205, 0.082)
    panel(satchel, alloy, 0, 0.174, 0.118, 0.114, 0.178, 0.034)
    panel(satchel, seam, 0, 0.191, 0.142, 0.086, 0.152, 0.02)
    for (const d of [-1, 1]) {
      const x = d * 0.144
      for (const [y, h, w, c] of [
        [-0.017, 0.33, 0.045, seam],
        [0.056, 0.208, 0.05, ceramic],
        [0.22, 0.068, 0.052, trim],
        [0.034, 0.038, 0.053, alloy],
        [0.315, 0.039, 0.039, alloy],
      ]) {
        sew(satchel, c, x, 0.084, [
          [y, 0.013, 0.013],
          [y + 0.006, w, w],
          [y + h - 0.006, w, w],
          [y + h, w * 0.73, w * 0.73],
          [y + h, 0.01, 0.01],
        ])
      }
      panel(satchel, ceramic, 0.081 * d, 0.228, 0.151, 0.027, 0.116, 0.02)
      panel(satchel, trim, 0.084 * d, 0.139, 0.171, 0.024, 0.038, 0.004)
      for (let i = 0; i < 4; i++) panel(satchel, seam, 0.08 * d, 0.23 + i * 0.022, 0.172, 0.017, 0.005, 0.003)
    }
    panel(satchel, trim, 0, 0.013, 0.152, 0.089, 0.029, 0.011)
    for (let i = 0; i < 7; i++)
      panel(satchel, i === 6 ? 0x357381 : signal, 0, 0.141 + i * 0.024, 0.166, 0.016, 0.008, 0.003, 24)
    panel(satchel, signal, 0, 0.317, 0.168, 0.034, 0.011, 0.006, 24)
    braid(
      satchel,
      seam,
      [
        [0.136, 0.34, 0.08, 0.007],
        [0.136, 0.499, 0.08, 0.004],
      ],
      1,
    )
    panel(satchel, trim, 0.136, 0.489, 0.08, 0.007, 0.024, 0.008)
    panel(satchel, signal, 0.136, 0.516, 0.08, 0.006, 0.005, 0.006, 24)
    dyeKind = 3
  }
  for (const side of [-1, 1]) {
    const x = side * 0.106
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
    if (role) {
      const band = 0xb95029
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
    sew(elbow, role ? 0x843f23 : seam, 0, 0, [
      [-0.242, 0.048, 0.05],
      [-0.206, 0.054, 0.062],
      [-0.197, 0.058, 0.063],
    ])
    if (role) form(elbow, skin, 0, -0.285, 0, 0.036, 0.084, 0.048)
    form(elbow, role ? skin : seam, -side * 0.027, -0.28, -0.04, 0.016, 0.036, 0.018)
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
    if (!role) {
      dyeKind = 23
      sew(
        arm,
        ceramic,
        0,
        0,
        [
          [-0.154, 0.077, 0.082],
          [-0.128, 0.087, 0.091],
          [-0.037, 0.097, 0.105],
          [0.032, 0.086, 0.088],
          [0.067, 0.058, 0.065],
          [0.075, 0.002, 0.003],
        ],
        0.87,
        12,
      )
      sew(arm, trim, 0, 0, [
        [-0.16, 0.088, 0.097],
        [-0.117, 0.097, 0.107],
      ])
      panel(arm, seam, side * 0.093, -0.049, 0, 0.009, 0.032, 0.042)
      panel(arm, signal, side * 0.104, -0.049, 0, 0.003, 0.006, 0.028, 24)
      sew(
        elbow,
        ceramic,
        0,
        0,
        [
          [-0.193, 0.056, 0.066],
          [-0.148, 0.068, 0.073],
          [-0.082, 0.071, 0.079],
          [-0.054, 0.066, 0.071],
        ],
        0.83,
      )
      sew(elbow, trim, 0, 0, [
        [-0.209, 0.059, 0.061],
        [-0.175, 0.062, 0.068],
      ])
      if (side < 0) {
        panel(elbow, seam, -0.056, -0.121, 0, 0.018, 0.052, 0.044)
        panel(elbow, signal, -0.075, -0.122, 0, 0.002, 0.03, 0.025, 24)
      }
      form(elbow, seam, 0, -0.288, 0, 0.043, 0.084, 0.054)
      panel(elbow, alloy, 0.034 * side, -0.279, 0, 0.008, 0.036, 0.038)
      panel(hip, alloy, side * 0.079, -0.202, 0.008, 0.036, 0.093, 0.067)
      panel(hip, ceramic, side * 0.103, -0.201, 0.008, 0.019, 0.076, 0.063)
      panel(hip, trim, side * 0.122, -0.203, 0.008, 0.004, 0.055, 0.012)
      sew(hip, seam, 0, 0, [
        [-0.335, 0.083, 0.094],
        [-0.292, 0.089, 0.096],
      ])
      panel(knee, seam, 0, -0.017, -0.054, 0.077, 0.086, 0.047)
      panel(knee, ceramic, 0, -0.02, -0.085, 0.066, 0.063, 0.027)
      sew(
        knee,
        ceramic,
        0,
        0,
        [
          [-0.341, 0.072, 0.081],
          [-0.267, 0.076, 0.086],
          [-0.148, 0.084, 0.088],
          [-0.116, 0.08, 0.087],
        ],
        0.84,
      )
      sew(knee, trim, 0, 0, [
        [-0.32, 0.087, 0.096],
        [-0.286, 0.091, 0.101],
      ])
      panel(knee, alloy, 0, -0.217, 0.082, 0.031, 0.079, 0.01)
      panel(foot, ceramic, 0, -0.024, -0.126, 0.074, 0.032, 0.062)
      panel(foot, alloy, 0, -0.02, 0.052, 0.076, 0.043, 0.037)
      panel(foot, trim, 0, -0.017, 0.09, 0.044, 0.011, 0.003)
      dyeKind = 3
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
      silhouette[index] = Number((k === 3 || k === 20 || (k === 23 && p.length >= 108)) && p.length >= 80)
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
  return { mesh, shade, joints, rig, body, head, eyes, limbs, locks, satchel, hem }
}
