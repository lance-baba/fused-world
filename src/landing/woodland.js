// Windvale 1.0, 7748a17, woodland.js. Convert its colour/flex vertices
// directly to a patch tangent frame. Flex rides in the material fraction.
import { Mesh, mix as blend, rng, TAU, clamp, rgb } from '../view/mesh.js'
import { hash } from '../land/globe.js'
import { above } from '../land/art.js'
const { cos, sin, min, abs, PI } = Math
const tint = (c, k) => (typeof c === 'number' ? rgb(c) : c).map((v) => Math.min(255, v * k))
function foliage(m) {
  const list = []
  function tri(a, b, c) {
    for (const i of [a, b, c]) {
      const [p, col, flex] = list[i]
      m.v.push(...p, ...m.up, col[0] / 255, col[1] / 255, col[2] / 255, 5.001 + clamp(flex) * 0.96)
    }
  }
  return {
    point(x, y, z, c, f = 0) {
      return list.push([m.f(x, y, z), typeof c === 'number' ? rgb(c) : c, f]) - 1
    },
    tri,
    quad(a, b, c, d) {
      tri(a, b, c)
      tri(a, c, d)
    },
  }
}
function fern(g, r, x, y, z, h, c) {
  const turn = r() * TAU
  for (let i = 0; i < 4; i++) {
    const a = turn + i * 2.4,
      u = cos(a),
      v = sin(a),
      s = h * (0.64 + 0.44 * r())
    const point = (t, w) => [
      x + s * (t * u - w * v),
      y + s * (t * (2.26 - 1.65 * t) - 0.14 * abs(w)) - 0.024,
      z + s * (t * v + w * u),
    ]
    const shade = tint(c, 0.71 + 0.42 * r())
    let last = g.point(x, y - 0.043, z, tint(c, 0.38))
    g.point(x + 0.012 * u, y - 0.043, z + 0.012 * v, tint(c, 0.38))
    for (let j = 0; j <= 5; j++) {
      const t = 0.164 + j * 0.14,
        w = 0.174 * sin(PI * (t + 0.04))
      const k = g.point(...point(t, -0.019), tint(shade, 0.59 + t * 0.54), t)
      g.point(...point(t, 0.019), shade, t)
      g.quad(last, last + 1, k + 1, k)
      if (j)
        for (const sign of [-1, 1]) {
          const b = g.point(...point(t + 0.057, w * sign), tint(shade, 1.29 + 0.17 * sign), t + 0.057)
          const side = sign < 0 ? 0 : 1
          g.tri(last + side, k + side, b)
        }
      last = k
    }
    const end = g.point(...point(1, 0), tint(shade, 1.25), 1)
    g.tri(last, last + 1, end)
  }
}
function rosette(g, r, x, y, z, h, c) {
  const offset = r() * TAU
  for (let i = 0; i < 8; i++) {
    const a = offset + 2.4 * i,
      u = cos(a),
      v = sin(a),
      d = h * (0.53 + 0.54 * r()),
      b = h * (0.43 + 0.67 * r())
    const k = g.point(x, y - 0.053, z, tint(c, 0.46))
    g.point(x + u * d * 0.56, y + b * 0.83, z + v * d * 0.56, c, 0.5)
    g.point(x + u * d, y + b * 0.71, z + v * d, tint(c, 1.2), 1)
    for (const sign of [-1, 1]) {
      const l = g.point(
        x + u * d * 0.49 - sign * v * d * 0.134,
        y + b * 0.69,
        z + v * d * 0.49 + sign * u * d * 0.134,
        tint(c, 0.92 + sign * 0.189),
        0.44,
      )
      g.tri(k, k + 1, l)
      g.tri(k + 1, k + 2, l)
    }
  }
}
function spire(g, r, x, y, z, h, c, grain) {
  const a = r() * TAU,
    dx = cos(a) * h * 0.19,
    dz = sin(a) * h * 0.19
  const w = grain ? 0.009 : 0.014
  const k = g.point(x - w, y - 0.045, z, 0x426333)
  g.point(x + w, y - 0.045, z, 0x426333)
  g.point(x + dx + w * 0.45, y + h, z + dz, c, 1)
  g.point(x + dx - w * 0.45, y + h, z + dz, c, 1)
  g.quad(k, k + 1, k + 2, k + 3)
  // Alternating sides of the stalk catch different amounts of light.
  for (let j = 0; j < (grain ? 5 : 10); j++) {
    const t = grain ? 0.79 + j * 0.041 : 0.554 + j * 0.044
    const angle = a + j * 2.4,
      len = h * (grain ? 0.038 : 0.103) * (1.48 - t)
    const u = len * cos(angle),
      v = len * sin(angle),
      px = x + t * dx,
      pz = z + t * dz,
      py = y + h * t
    const b = g.point(px, py, pz, tint(c, 0.75), t)
    g.point(px + u + 0.6 * v, py + h * 0.042, pz + v - 0.6 * u, c, t + 0.04)
    g.point(px + u - 0.6 * v, py + h * 0.042, pz + v + 0.6 * u, tint(c, 1.18), t + 0.04)
    g.point(
      px + 1.12 * u,
      py + h * 0.092,
      pz + 1.12 * v,
      blend(c, 0xffefc3, grain ? 0.46 : 0.37),
      min(1, t + 0.092),
    )
    g.quad(b, b + 1, b + 3, b + 2)
  }
}
export function understory(m, r, size, i) {
  const g = foliage(m)
  if (i === 0) fern(g, r, 0, 0, 0, size * 1.74, blend(0x368262, 0x8cbc42, r()))
  else if (i === 1) rosette(g, r, 0, 0, 0, size, blend(0x286952, 0x7fa737, r()))
  else {
    const c = [0xd89a36, 0xb088eb, 0xffb25e, 0xfff1bc, 0xf4805a][i % 5]
    for (let j = 0; j < 3; j++)
      spire(g, r, 0.129 * cos(j * 2.4), 0, 0.102 * sin(j * 2.4), size * (1.03 + 0.81 * r()), c, i % 5 === 0)
  }
}
export function blades(m, r, h, c) {
  const rgb0 = rgb(c)
  function blade(x, y, z, f, shade) {
    const p = m.f(x, y, z)
    m.v.push(
      ...p,
      ...m.up,
      (rgb0[0] * shade) / 255,
      (rgb0[1] * shade) / 255,
      (rgb0[2] * shade) / 255,
      5.002 + f,
    )
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      w = 0.012 + r() * 0.012,
      d = r() * 0.124,
      s = h * (0.5 + r() * 0.62),
      x = d * cos(a),
      z = d * sin(a)
    blade(x - w, -0.042, z - 0.008, 0, 0.44)
    blade(x + w, -0.042, z + 0.008, 0, 0.62)
    blade(x * 1.91 + s * 0.176, s, z * 1.78, (0.55 * s) / 0.38, 1.16 + 0.24 * r())
  }
}
// Paired folded leaf planes around a growing shoot. A clump's underside
// stays dark even on a slope lit from below.
export function spray(m, r, x, y, z, radius, color, count, down = 0) {
  for (let j = 0; j < count; j++) {
    const a = j * 2.4,
      u = cos(a),
      v = sin(a)
    const d = radius * (0.56 + r() * 0.51),
      w = d * (0.16 + r() * 0.24)
    const h = radius * (r() * 0.8 - 0.26 - down)
    const c = blend(color, 0xf0d554, clamp(0.13 + (h / radius) * 0.18 + r() * 0.15))
    const p = m.f(x, y, z),
      end = m.f(x + u * d, y + h, z + v * d)
    const edge = (s) =>
      m.f(x + u * d * 0.58 + s * w * v, y + h * 0.48 + 0.086 * d, z + v * d * 0.58 - s * w * u)
    m.tri(p, edge(1), end, c, 10.55, m.up)
    m.tri(p, end, edge(-1), blend(c, 0x193e39, 0.26), 10.55, m.up)
  }
}
function crown(m, r, x, y, z, w, h, shade, lod, pine) {
  if (lod) {
    // Fans point out of the canopy. Interleaved forks stand upright and
    // sideways so the tree keeps its silhouette from below or overhead.
    const arms = lod === 2 ? 9 : 6
    for (let i = 0; i < arms; i++) {
      const angle = (i * TAU) / arms + y,
        u = cos(angle),
        v = sin(angle)
      const length = w * (1.12 + r() * 0.49),
        width = length * (pine ? 0.39 : 0.59)
      const c = rgb(blend(shade, 0xd4cf55, r() * (pine ? 0.18 : 0.31)))
      const lean = pine ? -0.24 - 0.23 * r() : 0.36 + r() * 0.61
      const t = i % 2 ? 1 : 0.43
      function vertex(side, q) {
        const a = q * length,
          b = side * width
        const p = m.f(x + a * u - b * v * t, y + a * lean + b * (1 - t) + 0.17 * h, z + a * v + b * u * t)
        m.v.push(
          ...p,
          (pine ? 0 : 0.5) + 0.25 + 0.246 * side,
          0.003 + 0.491 * q,
          1,
          ...c.map((v) => (v * (0.68 + q * 0.57)) / 255),
          19 + 0.02 + q * 0.8,
        )
      }
      vertex(-1, 0)
      vertex(1, 0)
      vertex(1, 1)
      vertex(1, 1)
      vertex(-1, 1)
      vertex(-1, 0)
    }
    w *= pine ? 0.44 : 0.665
    h *= pine ? 0.42 : 0.68
  }
  // Folded peripheral sprays hide the hard central core.
  if (lod === 2) {
    const bud = rng((y * 1e5) | 0)
    spray(m, bud, x, y + 0.31 * h, z, w * 1.65, shade, 6, pine ? 0.33 : -0.14)
  }
  const count = [5, 6, 7][lod]
  const peak = m.f(x + 0.09 * w, y + h, z),
    low = m.f(x, y - h * 0.47, z)
  const ring = []
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count,
      s = w * (0.71 + r() * 0.41)
    ring.push(m.f(x + cos(a) * s, y + h * (r() * 0.41 - 0.27), z + sin(a) * s))
  }
  for (let i = 0; i < count; i++) {
    const c = blend(shade, 0xc1ce49, (pine ? 0.063 : 0.17) * r())
    const a = ring[i],
      b = ring[(i + 1) % count]
    m.tri(a, b, peak, c, 10.33, m.up)
    m.tri(b, a, low, blend(shade, 0x0b332b, 0.39), 10.33, m.up)
  }
}
export function woodland(map, i, lod, world, anchor) {
  const wood = anchor?.wood ?? map.timber[i]
  const r = rng(hash(i, 112)),
    m = new Mesh().local(anchor?.point ?? above(i, map.height[i]), r() * TAU)
  if (!wood) {
    crag(m, r, 0, 0, 1.08, 1.37, 0.99, anchor?.seam)
    if (lod) {
      crag(m, r, 0.7, 0.25, 0.57, 0.86, 0.79)
      crag(m, r, -0.62, 0.34, 0.69, 0.55, 0.81)
      if (lod === 2 && !anchor?.seam) spray(m, r, -0.36, 1.13, 0.08, 0.51, 0x607f3d, 11, 0.1)
    }
    return new Float32Array(m.v)
  }
  const rain = world?.petal === 'pendant'
  const pine = (anchor?.height ?? map.height[i]) > 30 || r() > 0.57
  const amber = !pine && r() < 0.16
  const c = rain
    ? pine
      ? blend(0x163d51, 0x4f9377, r())
      : amber
        ? blend(0x843868, 0xc96185, r())
        : blend(0x1d7467, 0x88cba4, r())
    : pine
      ? blend(0x124639, 0x427953, r())
      : amber
        ? blend(0xbb4912, 0xe9a42e, r())
        : blend(0x236337, 0x88ab37, r())
  const h = (pine ? 5.74 : 4.18) * (0.6 + 0.1 * wood + 0.55 * r())
  m.cone(0, -0.58, 0, 0.218, h * 0.91, 0x624331, 4 + lod * 2, 0.071, 9)
  if (lod) {
    const bark = rng(hash(i, 792))
    for (let j = 0; j < 4 + lod; j++) {
      const a = j * 2.398,
        u = cos(a),
        v = sin(a),
        top = 0.48 + bark() * 0.66
      const c = blend(0x412d25, 0x956440, bark())
      m.tri(
        m.f(0.225 * u - 0.076 * v, -0.125, 0.225 * v + 0.076 * u),
        m.f(0.182 * u, top, 0.182 * v),
        m.f(0.31 * u, -0.12, 0.31 * v),
        c,
        9,
      )
      if (pine) {
        m.rod(
          [0.04 * u, h * (0.314 + j * 0.067), 0.04 * v],
          [h * 0.205 * u, h * (0.335 + j * 0.067), h * 0.205 * v],
          0.039,
          c,
          3,
          9,
        )
      }
    }
  }
  if (lod === 2) {
    for (let j = 0; j < 5; j++) {
      const a = j * 1.257 + r() * 0.27,
        b = cos(a),
        d = sin(a)
      const top = m.f(0.13 * b, 0.61, 0.13 * d),
        end = m.f(0.71 * b, -0.13, 0.71 * d)
      for (const sign of [-1, 1])
        m.tri(
          top,
          m.f(0.21 * b - 0.102 * d * sign, -0.17, 0.21 * d + 0.102 * b * sign),
          end,
          0x523e2e,
          9,
          m.up,
        )
    }
    if (pine) understory(m, r, 0.44, 0)
  }
  if (pine) {
    const tiers = [2, 4, 6][lod]
    for (let j = 0; j < tiers; j++) {
      const t = j / tiers
      crown(
        m,
        r,
        (rain ? 0.13 : 0.041) * j,
        h * (0.326 + 0.59 * t),
        0.036,
        h * (rain ? 0.177 - 0.123 * t : 0.231 - 0.145 * t),
        h * (0.428 - 0.232 * t),
        blend(c, rain ? 0x76dcce : 0x86ad50, 0.33 * t),
        lod,
        true,
      )
    }
  } else {
    const count = [2, 5, 7][lod]
    for (let j = 0; j < count; j++) {
      const a = 2.4 * j,
        d = j ? h * (0.218 + r() * 0.077) : 0
      const x = d * cos(a),
        z = d * sin(a),
        y = h * (j ? 0.57 + r() * 0.22 : 0.84)
      if (lod && j) m.rod([0, y * 0.58, 0], [x, y, z], 0.072, 0x604434, 4, 9)
      crown(
        m,
        r,
        x,
        y,
        z,
        h * (lod ? 0.217 : 0.34),
        h * (rain ? 0.128 : 0.202),
        blend(c, rain ? 0xa7dbff : 0xead44e, r() * 0.25),
        lod,
        false,
      )
    }
  }
  return new Float32Array(m.v)
}

// Near the trail, sea poppies and blue flax grow in little colonies. The
// vertex flex of the corolla matches its stem, even on the edge of a gust.
export function blooms(m, r, h, c, petal) {
  const bell = petal === 'pendant'
  const g = foliage(m)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.399 + r() * 0.5,
      x = 0.18 * cos(a),
      z = 0.18 * sin(a)
    const top = h * (0.65 + 0.45 * r()) * (bell ? 1.54 : 1),
      dx = x * 1.38,
      dz = z * 1.38
    const k = g.point(x - 0.009, -0.061, z, 0x2d6240)
    g.point(x + 0.009, -0.061, z, 0x386940)
    g.point(dx + 0.006, top, dz, 0x9ab232, 0.8)
    g.point(dx - 0.006, top, dz, 0x82b239, 0.8)
    g.quad(k, k + 1, k + 2, k + 3)
    const heart = g.point(dx, top + 0.017, dz, 0xffae2d, 0.8)
    for (let j = 0; j < 5; j++) {
      const v = a + (j * TAU) / 5,
        s = 0.064 + 0.025 * r()
      const u = cos(v) * s,
        w = sin(v) * s
      const tip = g.point(dx + u, top + (bell ? -0.102 : 0.041), dz + w, tint(c, 1.14), 0.8)
      const l = g.point(
        dx + u * 0.67 - w * 0.42,
        top + (bell ? -0.049 : 0.022),
        dz + w * 0.67 + u * 0.42,
        c,
        0.8,
      )
      const b = g.point(
        dx + u * 0.67 + w * 0.42,
        top + (bell ? -0.04 : 0.029),
        dz + w * 0.67 - u * 0.42,
        tint(c, 0.87),
        0.8,
      )
      g.tri(heart, l, tip)
      g.tri(heart, tip, b)
    }
  }
}

// Fractures run across several slabs. A displaced rim and a moss lip break
// the silhouette without changing the underlying resource or its collider.
function crag(m, r, x, z, w, h, d, seam = 0) {
  if (seam === 4) h *= 0.55
  if (seam === 3) h *= 0.86
  const top = m.f(x + 0.08 * w, h, z - 0.07 * d),
    edge = [],
    base = [],
    ledge = []
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7,
      f = 0.84 + 0.24 * r(),
      u = w * cos(a) * f,
      v = d * sin(a) * f
    const y = h * (0.78 + 0.19 * r() - 0.14 * cos(a))
    edge.push(m.f(x + 0.08 * w + u * 0.77, y, z + v * 0.76))
    base.push(m.f(x + u, -0.26, z + v))
    ledge.push(m.f(x + 0.04 * w + u * 0.94, y * 0.69, z + v * 0.97))
  }
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7
    const c = blend(0x475162, 0x888885, r())
    m.quad(base[i], ledge[i], ledge[j], base[j], blend(c, 0x272e39, 0.26), 18)
    if (seam) {
      // Remesh the broken band itself. The rusty edges and tiny metallic
      // facets meet exactly, even when this face is seen almost edge-on.
      const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t)
      const rusty = seam === 1,
        spent = seam === 4
      const count = spent ? 1 : 4
      const ore = rusty ? 0xac4c24 : 0x3d3842
      const host = blend(c, ore, spent ? 0.32 : 0.47)
      let lo, hi, strand, jag, lip
      for (let q = 0; q <= count; q++) {
        const k = (i * count + q) % (7 * count)
        const vein = 0.42 + 0.28 * cos((k * TAU * 2) / (7 * count)) + 0.11 * sin(k * 3.49)
        const a = lerp(ledge[i], ledge[j], q / count),
          b = lerp(edge[i], edge[j], q / count)
        const l = lerp(a, b, vein),
          u = lerp(a, b, vein + 0.027 + 0.17 * sin(2.83 * k) ** 2)
        const v = lerp(b, top, 0.09 + 0.4 * sin(k * 3.81) ** 2)
        if (q) {
          const exposed = spent ? 0x352f36 : rusty ? 0xda742e : k % 3 ? 0xffb958 : 0xde7f34
          m.quad(lo, strand, l, a, k % 4 ? host : blend(host, 0x433e4c, 0.55), 18)
          m.quad(strand, jag, u, l, k % 5 ? exposed : host, 18)
          m.tri(jag, hi, b, k % 4 || spent ? host : 0x893e23, 18)
          m.tri(jag, b, u, k % 6 === 2 ? exposed : blend(host, 0x292837, 0.42), 18)
          m.tri(hi, lip, v, k % 4 === 1 ? exposed : blend(host, 0x48332c, 0.42), 18, m.up)
          m.tri(hi, v, b, k % 4 === 2 && !spent ? 0xb6572c : c, 18, m.up)
          m.tri(lip, top, v, blend(host, spent ? 0x17202f : 0x343947, 0.31 + 0.21 * cos(k)), 18, m.up)
        }
        lo = a
        hi = b
        strand = l
        jag = u
        lip = v
      }
      continue
    }
    m.quad(ledge[i], edge[i], edge[j], ledge[j], c, 18)
    m.tri(edge[i], top, edge[j], blend(c, 0x70964c, r() * 0.87), 18, m.up)
  }
}
