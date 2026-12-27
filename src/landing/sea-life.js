import { TAU, Mesh, unit, mul, plus, cross, mix, clamp, dot } from '../view/mesh.js'
import { local } from './hero.js'
import { distance, tangent, add } from './surface.js'
import { beat, tile, deck, activePort } from './shoal.js'
import { at, dye, blossom, town, reefWalk, assembleTown, landingGate } from './sea-build.js'
const { sin, cos, PI, abs } = Math
const dark = 0x172039,
  sand = 0xffebb6,
  fire = 0xf58a38,
  gold = 0xffc046,
  azure = 0x38e9dc
function size(m, k) {
  const f = m.f
  m.f = (x, y, z) => f(k * x, k * y, k * z)
}
// A six-metre reef sail. The leading edge banks first. The tips, webs,
// trailing silk and twin tails follow with progressively longer lag.
export function ray(m, t, s, palette, detail) {
  const [a, b, c, l] = palette
  size(m, s)
  const r = detail ? 10 : 5,
    z = detail ? 6 : 3
  for (const hand of [-1, 1]) {
    const point = (j, i) => {
      const u = j / r,
        v = i / z
      const x = 0.14 + u * 3.6 - 0.64 * v * u * u
      const y = 1.04 * u ** 1.55 * sin(t - u * 2.3 - v * 1.2) + 0.21 * sin(v * PI) * (1 - u) - 0.07 * v
      return m.f(x * hand, y, -1.27 + 2 * u + v * (3.3 - 2.95 * u) + 0.13 * sin(u * PI * 4) * v)
    }
    for (let j = 0; j < r; j++)
      for (let i = 0; i < z; i++) {
        const color =
          i === 0 ? c : i === z - 1 ? l : (i + j) % 5 === 0 ? mix(azure, b, 0.48) : mix(a, b, j / r)
        m.quad(point(j, i), point(j + 1, i), point(j + 1, i + 1), point(j, i + 1), color, 16, m.up)
      }
    if (detail) {
      for (let j = 0; j < 9; j++) {
        const u = 0.23 + j * 0.066,
          v = 0.36 + 0.18 * sin(j * 0.69),
          g = u * r,
          w = z * v
        m.quad(
          point(g - 0.11, w),
          point(g, w - 0.218),
          point(g + 0.11, w),
          point(g, w + 0.19),
          sand,
          17,
          m.up,
        )
      }
      m.ball(hand * 0.49, 0.034, -1.02, 0.12, 0.105, 0.12, dark, 6, 16)
      m.ball(hand * 0.556, 0.083, -1.086, 0.056, 0.053, 0.055, l, 5, 17)
      m.rod([hand * 0.34, -0.07, -1.09], [hand * 0.8, 0.125, -1.91], 0.075, b, 6)
    }
    let last = [hand * 0.17, 0, 1]
    for (let j = 1; j <= (detail ? 10 : 5); j++) {
      const u = j / (detail ? 10 : 5),
        x = hand * (0.16 + 0.52 * u) + 0.29 * u * sin(t - 7 * u),
        p = [x, -0.66 * u + 0.35 * u * sin(t - 4 * u), 1 + 3.55 * u]
      m.rod(last, p, 0.057 - 0.035 * u, j % 3 ? b : c, 3)
      last = p
    }
    m.ball(...last, 0.05, 0.067, 0.16, l, 4, 17)
  }
  m.ball(0, -0.051, -0.07, 0.56, 0.31, 1.68, a, 9, 16)
  m.ball(0, -0.173, -0.43, 0.54, 0.22, 1.17, l, 8, 16)
  if (detail) {
    for (let j = 0; j < 6; j++)
      m.ball(0, 0.18 - 0.021 * abs(2 - j), -0.92 + 0.31 * j, 0.074, 0.084, 0.135, j % 2 ? gold : c, 5, 17)
  }
}
function hart(m, t, alert, young, pace) {
  const russet = young ? 0xc77244 : 0x884131,
    buff = 0xf2a651
  size(m, young ? 0.65 : 1)
  const y = 0.86 + 0.026 * sin(t * 2),
    h = (1.03 + 0.39 * sin(t * 0.47)) * (1 - alert) + 1.55 * alert,
    z = -0.61 - 0.12 * (1.5 - h)
  m.ball(0, y, 0.11, 0.24, 0.276, 0.68, russet, 8)
  m.ball(0, y - 0.093, 0.03, 0.204, 0.221, 0.53, sand, 6)
  m.rod([0, y, -0.22], [0, h, z], 0.151, russet, 7)
  m.ball(0, h, z, 0.186, 0.183, 0.25, buff, 7)
  m.ball(0, h - 0.055, z - 0.157, 0.145, 0.135, 0.174, sand)
  m.ball(0, h - 0.035, z - 0.312, 0.081, 0.064, 0.05, dark)
  for (const side of [-1, 1]) {
    m.ball(side * 0.14, h + 0.033, z - 0.139, 0.041, 0.049, 0.047, dark, 5)
    m.rod([side * 0.12, h + 0.07, z], [side * 0.303, h + 0.262, z + 0.036 * sin(t)], 0.068, russet, 5)
    if (!young) {
      m.rod([side * 0.1, h + 0.1, z], [side * 0.23, h + 0.43, z + 0.112], 0.032, gold, 5)
      m.rod([side * 0.2, h + 0.33, z + 0.06], [side * 0.35, h + 0.48, z - 0.02], 0.026, bronze, 4)
      m.ball(side * 0.235, h + 0.446, z + 0.111, 0.062, 0.079, 0.055, azure, 5, 17)
    }
    for (const k of [-1, 1]) {
      const f = side * k,
        x = 0.143 * side,
        d = k * 0.31,
        swing = sin(pace * 4.2) * f
      const knee = [x, 0.41 + 0.042 * swing, d + 0.075 * swing - k * 0.081],
        hoof = [x, 0.052 + 0.081 * Math.max(0, cos(pace * 4.2) * f), d + 0.188 * swing]
      m.rod([x, y, d], knee, 0.076, russet, 5)
      m.rod(knee, hoof, 0.042, 0x542c2b, 5)
      m.ball(...hoof, 0.055, 0.049, 0.091, dark, 4)
    }
    for (let j = 0; j < 4; j++) m.ball(0.185 * side, y + 0.14, 0.34 - 0.112 * j, 0.033, 0.039, 0.039, sand, 4)
  }
}
const bronze = 0xbf6b39
function kite(m, t, c) {
  for (const side of [-1, 1]) {
    const a = m.f(0, 0, -0.22),
      b = m.f(0, 0, 0.32),
      v = m.f(side * 0.41, 0.148 * sin(t), -0.13)
    m.tri(a, v, b, c, 0, m.up)
    m.tri(v, m.f(0.88 * side, 0.266 * sin(t - 0.9), 0.29), b, sand, 0, m.up)
  }
  m.ball(0, 0, -0.12, 0.088, 0.085, 0.28, c, 4)
  m.rod([0, 0, -0.32], [0, 0, -0.53], 0.03, gold, 3)
}
function pearlCrab(m, t, j) {
  const c = j % 2 ? 0xff5034 : 0xef9a2c
  m.ball(0, 0.24, 0, 0.34, 0.19, 0.34, c, 7, 16)
  for (const k of [-1, 1]) {
    m.ball(k * 0.14, 0.431, -0.18, 0.064, 0.08, 0.069, dark, 5)
    for (let a = 0; a < 3; a++) {
      const d = 0.16 * (a - 1),
        h = 0.18 + 0.046 * sin(t * 9 + a)
      m.rod([0.21 * k, 0.2, d], [k * 0.39, h, d], 0.038, c, 4)
      m.rod([k * 0.39, h, d], [k * 0.48, 0.015, d + 0.06 * sin(t * 9 + a)], 0.027, bronze, 4)
    }
    m.ball(k * 0.38, 0.3 + 0.107 * sin(t * 3 + k), -0.34, 0.142, 0.162, 0.113, c, 6)
  }
}
function villager(m, o, c, p, h, t) {
  const close = c.still && distance(c.n, p.n) * p.radius < 2.21

  const [a, b, l, d] = dye[o.id],
    i = c.i,
    s = c.still ? 0 : sin(c.step * 4),
    y = 0.93 + 0.042 * abs(s)
  local(m, c.n, c.f || o.f, h)
  size(m, [1.03, 0.89, 1.1, 0.8, 1][i])
  const jacket = [a, b, l, a, d][i],
    hair = [0xd9c2a3, 0x60392d, 0x372139, 0x482b37, 0x533437][i],
    skin = [0xba6a4b, 0xf2af7b, 0x985336, 0xe69d64, 0xd88a53][(i + o.id) % 5]
  for (const k of [-1, 1]) {
    const leg = k * 0.147,
      foot = [leg, 0.085 + 0.116 * Math.max(0, k * cos(c.step * 4)) * (c.still ? 0 : 1), 0.285 * s * k]
    const knee = [
      leg,
      0.477 - 0.079 * Math.max(0, k * cos(c.step * 4)) * (c.still ? 0 : 1),
      0.14 * s * k - 0.096,
    ]
    m.rod([leg, y, 0], knee, 0.109, dark, 6)
    m.rod(knee, foot, 0.079, a, 6)
    m.ball(foot[0], foot[1], foot[2] - 0.041, 0.109, 0.094, 0.186, 0x512839)
    const hand = [k * 0.301, y + 0.012, -0.21 * s * k - 0.098]
    if (close && k > 0) {
      hand[0] += 0.24 + 0.12 * sin(t * 6)
      hand[1] += 0.754
    }
    const elbow = [k * 0.369, y + 0.18 + (close && k > 0 ? 0.193 : 0), -0.115 * s * k]
    m.rod([k * 0.19, y + 0.484, 0], elbow, 0.123, jacket, 7)
    m.rod(elbow, hand, 0.084, i % 2 ? d : b, 6)
    m.ball(...hand, 0.081, 0.112, 0.084, skin)
  }
  m.cone(0, y - 0.25, 0, i % 2 ? 0.275 : 0.35, 0.52, jacket, 10, 0.214, 12)
  m.cone(0, y + 0.257, 0, 0.209, 0.24, jacket, 10, 0.28, 12)
  m.cone(0, y + 0.068, 0, 0.267, 0.092, bronze, 10, 0.247)
  m.cone(0, y + 0.41, 0, 0.328, 0.164, i % 2 ? a : l, 10, 0.129, 12)
  m.ball(0, y + 0.696, 0, 0.214, 0.244, 0.209, skin, 9)
  m.ball(0, y + 0.794, 0.056, 0.247, 0.222, 0.223, hair, 8)
  for (const k of [-1, 1]) {
    m.ball(k * 0.077, y + 0.698, -0.18, 0.031, 0.038, 0.023, dark, 5)
    m.ball(k * 0.185, y + 0.747, -0.043, 0.06, 0.132, 0.09, hair, 5)
    m.ball(k * 0.194, y + 0.585, -0.116, 0.035, 0.059, 0.04, gold, 5, 17)
  }
  m.ball(0, y + 0.653, -0.192, 0.036, 0.038, 0.038, skin)
  if (i % 2 === 0) {
    m.cone(0, y + 0.855, 0, 0.382, 0.068, bronze, 11, 0.331)
    m.cone(0, y + 0.92, 0, 0.264, 0.201, d, 11, 0.084)
    m.cone(0, y + 0.973, 0, 0.226, 0.072, b, 11, 0.159)
  } else {
    m.ball(0.178, y + 0.962, 0.099, 0.118, 0.156, 0.131, hair)
    m.rod([0.122, y + 0.91, 0], [0.38, y + 1.09, 0], 0.021, gold, 4)
  }
  m.cone(0, y + 0.696, 0.223, 0.001, 0.002, sand)
  if (i !== 3 && c.loaded) {
    m.cone(0, y + 0.061, 0.237, 0.183, 0.391, 0x995436, 8, 0.211)
    m.cone(0, y + 0.42, 0.237, 0.228, 0.07, gold, 8, 0.231)
  }
}
function shoreLife(m, p, o, t, level) {
  const h = deck(o, level),
    palette = dye[o.id]
  for (const c of o.folk) villager(m, o, c, p, h, t)
  for (const x of o.stops) {
    local(m, x.n, x.f || o.f, h)
    if (o.id === 1) {
      if (!x.i && !o.done) {
        local(m, x.n, x.f || o.f, h + 1.15 + 0.16 * sin(t * 2))
        ray(m, t * 3, 0.37, palette, true)
      } else if (x.i) {
        roundSign(m, o.done ? azure : gold)
        if (o.done && !o.shell) {
          local(m, x.n, o.f, h + 3)
          ray(m, t * 2, 0.54, palette, true)
        }
      }
    } else if (o.id === 2) {
      const lit = o.bits & (1 << x.i)
      m.cone(0, 0, 0, 0.95, 0.79, 0x83352a, 9, 0.6)
      m.cone(0, 0.78, 0, 0.75, 0.18, bronze, 9, 0.75)
      m.cone(0, 0.96, 0, 0.61, 0.07, lit ? fire : dark, 10, 0.62, lit ? 17 : 0)
      if (lit)
        for (let j = 0; j < 6; j++)
          m.cone(
            0.35 * sin(j),
            0.96,
            0.33 * cos(j),
            0.213,
            1 + 0.36 * sin(t * 5 + j),
            j % 2 ? gold : fire,
            6,
            0.01,
            17,
          )
    } else if (o.id === 3) {
      const lit = o.bits & (1 << x.i)
      blossom(m, 0, 0, 0, 1.15, 0x147c63, true)
      blossom(m, 0, 1, 0, lit ? 2 : 0.83, lit ? azure : 0xfe86bb)
      for (let j = 0; j < 11; j++)
        m.ball(sin(t + j), 1.61 + sin(3 * j + t), cos(t + j), 0.034, 0.04, 0.046, gold, 4, 17)
    } else {
      m.cone(0, 0, 0, 0.78, 1.32, palette[0], 10, 0.49)
      const lit = o.done || beat(p)
      m.ball(0, 1.91, 0, 0.641, 0.641, 0.641, lit ? gold : dark, 12, lit ? 17 : 16)
      for (let j = 0; j < 18; j++) {
        const a = (j * TAU) / 18 + t
        m.rod(
          [sin(a) * 0.863, 1.91 + 0.863 * cos(a), 0],
          [sin(a + 0.35) * 0.863, 1.91 + 0.863 * cos(a + 0.35), 0],
          0.054,
          bronze,
          5,
        )
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = t * 0.23 + i * 1.257,
      x = cos(a) * 6.24,
      z = sin(a) * 6.24
    local(m, tile(o, x, z), tangent(tile(o, x, z), o.n), h)
    if (o.id === 2 || o.id === 1) pearlCrab(m, t, i)
    else {
      local(m, tile(o, x, z), o.f, h + 1.48 + 0.71 * sin(t * 0.8 + i))
      m.ball(0, 0, 0, 0.31, 0.254, 0.31, i % 2 ? 0xf89bdd : azure, 8, 17)
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047,
          u = 0.188 * cos(a),
          v = 0.188 * sin(a)
        m.rod([u, -0.11, v], [u + 0.14 * sin(t * 3 + j), -0.65 - 0.18 * sin(t + j), v], 0.017, sand, 4, 17)
      }
    }
  }
}
function roundSign(m, color) {
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    m.rod(
      [1.82 * cos(a), 0.11, 1.82 * sin(a)],
      [1.82 * cos(a + 0.26), 0.11, 1.82 * sin(a + 0.26)],
      0.093,
      color,
      5,
      17,
    )
  }
}
// One static batch at a time per port and no extra dynamic buffer.
export function pelagic(dev, site) {
  const slots = [],
    loading = new Map()
  return (m, p, layers, cast) => {
    const s = p.night,
      sea = s?.sea
    if (!sea || s.launch?.result) return
    const t = p.tick / 60,
      level = s.tide?.level || 0
    const ride = sea.passage,
      home = sea.ports[0],
      dist = distance(home.n, p.n) * p.radius
    if (dist < 64) {
      if (!slots[0]) {
        dev.set('ribgate', landingGate(home, site))
        slots[0] = true
      }
      layers.push('ribgate')
      if (dist < 31) cast.push('ribgate')
      if (!ride) {
        const c = home.n
        local(m, c, home.f, site.sample(c).ground + 2.8 + 0.21 * sin(t * 1.81))
        ray(m, t * 1.76, 0.68, dye[0], dist < 19)
      }
      if (dist < 26) {
        for (let i = 0; i < 2; i++) {
          const { n, f, alert, pace } = sea.herd[i]
          local(m, n, f, site.sample(n).ground)
          hart(m, t * 3.3, alert, !!i, pace)
        }
      }
    }
    let nearest
    for (const o of sea.ports.slice(1)) {
      const d = distance(p.n, o.n) * p.radius
      if (d > 167) continue
      if (
        o.reef &&
        (sea.here === 1 ||
          (ride?.dest === 1 && d < 112) ||
          o.reef.some((v) => distance(v.n, p.n) * p.radius < 38))
      ) {
        if (!slots.reef) {
          dev.set('reefPath', reefWalk(o))
          slots.reef = true
        }
        layers.push('reefPath')
        if (!ride && sea.here === 1) {
          cast.push('reefPath')
          const h = deck(o, level),
            elapsed = (p.tick - o.lit) / 60
          const who = o.song ? (p.tick - o.song) / 60 : 0
          const cx = o.shell.x,
            cz = o.shell.z
          if (o.done) {
            // The calf waits for its rescuer. On a shell call it flies out
            // to meet the larger animal and mirrors its turns.
            let j = 0,
              best = Infinity
            for (const [i, v] of o.reef.entries()) {
              const d = distance(p.n, v.n)
              if (d < best) {
                best = d
                j = i
              }
            }
            const index = Math.min(o.reef.length - 1, j + 5, Math.max(0, elapsed * 4 - 8))
            const u = o.reef[Math.floor(index)],
              v = o.reef[Math.ceil(index)],
              q = index % 1
            const phase = 0.352 * who - 1.8
            const blend = Math.min(1, who / 4)
            const x = cx + 12 + 7 * sin(phase),
              z = cz + 5 + 7 * cos(phase)
            const n = tile(o, x, z)
            if (who > 0) {
              const up = 1 - Math.min(1, who / 4)
              local(
                m,
                n,
                tangent(n, tile(o, x + cos(phase), z - sin(phase))),
                h + 5.1 + 0.92 * sin(who) - 8 * up,
                0.19 * cos(phase),
              )
              ray(m, t * 1.25, 1.96, dye[1], true)
            }
            const origin = unit(
              plus(
                mul(o.stops[1].n, 1 - Math.min(1, elapsed / 2)),
                mul(plus(mul(u.n, 1 - q), mul(v.n, q)), Math.min(1, elapsed / 2)),
              ),
            )
            const baby = unit(plus(mul(origin, 1 - blend), mul(tile(o, x - 3.1, z - 0.82), blend)))
            local(m, baby, blend > 0.5 ? tangent(baby, n) : u.f, h + 2.51 + 0.44 * sin(t * 1.96) + blend)
            ray(m, t * 2.3, 0.59, dye[1], true)
          }
          for (let j = 0; j < 13; j++) {
            const at = (t * 0.86 + j * 0.61) % (2 * PI)
            const k = o.reef[Math.floor(((j + 0.5) * o.reef.length) / 13)]
            if (distance(k.n, p.n) * p.radius > 32) continue
            local(m, k.n, k.f, h)
            for (let i = 0; i < 7; i++) {
              m.ball(
                3.22 * sin(at + i * 2),
                1.78 + 1.48 * sin(3 * at + i),
                4.27 * cos(at + i),
                0.059,
                0.087,
                0.058,
                i % 3 ? gold : azure,
                4,
                17,
              )
            }
          }
        }
      }
      // Assemble one piece per frame on approach. Keep the four full
      // meshes and their distant silhouettes across return passages.
      const far = d > 50,
        id = (far ? 'atoll' : 'quay') + o.id
      const detail = 'quay' + o.id
      if (!slots[detail] && (!far || ride?.dest === o.id || d < 70)) {
        if (!loading.has(o.id)) loading.set(o.id, assembleTown(o, false))
        const it = loading.get(o.id)
        let next = it.next()
        while (!far && !next.done) next = it.next()
        if (next.done) {
          dev.set(detail, next.value)
          slots[detail] = true
          loading.delete(o.id)
        }
      }
      if (far && !slots[id]) {
        dev.set(id, town(o, true))
        slots[id] = true
      }
      layers.push(id)
      if (d < 37) cast.push(id)
      if (!nearest || nearest.d > d) nearest = { d, o }
    }
    if (ride) {
      const [n, f] = [p.n, plus(mul(p.f, cos(p.angle)), mul(cross(p.f, p.n), sin(p.angle)))]
      for (const w of ride.wisps) {
        const dt = (w.time * ride.total - ride.age) / 60
        if (dt > 3.3 || dt < -0.55 || distance(w.n, p.n) * p.radius > 73) continue
        const d = w.caught ? 1 - 2 * dt : 1
        local(m, w.n, tangent(w.n, ride.to), p.r + 1.13)
        for (let i = 0; i < 16; i++) {
          const u = t * 2.12 + i * 2.4,
            scale = 0.24 + 0.055 * i
          const x = d * scale * cos(u),
            y = d * scale * sin(u)
          m.ball(x, y, i * 0.274, 0.094, 0.113, 0.242, i % 3 ? gold : sand, 4, 17)
        }
        if (!w.passed) {
          m.ball(0, 0, 0, 0.39, 0.56, 0.39, gold, 8, 17)
          for (const side of [-1, 1]) m.rod([0, 0.15, 0], [side * 0.79, 1.21, 0.4], 0.103, sand, 5, 17)
        }
      }
      const q = ride.age / ride.total
      local(m, n, f, p.r - 0.247, Math.sin(q * TAU) * 0.079 - ride.bank * 0.225)
      ray(m, t * 2.23, 1.54, dye[ride.dest], true)
      for (let j = 0; j < 4; j++) {
        const k = j % 2 ? 1 : -1,
          v = 1 + j * 0.73,
          l = tile({ n, f, radius: p.radius }, k * (6 + 2 * j), 7 + j * 6 + sin(t * 0.65) * 3)
        local(m, l, tangent(l, f), p.r + sin(t + j) * v - 1.1 * j, 0.11 * sin(t + j))
        ray(m, t * 2 + j, 1 + 0.1 * j, dye[ride.dest], false)
      }
    }
    if (nearest && nearest.d < 48) {
      const { o, d } = nearest
      if (!ride && sea.here === o.id) {
        const people = new Mesh()
        shoreLife(people, p, o, t, level)
        dev.set('portLife', people)
        layers.push('portLife')
        cast.push('portLife')
      }
      for (let i = 0; i < 3; i++) {
        const a = t * 0.137 + i * 0.46,
          x = sin(a) * (20 + i * 3),
          z = cos(a) * (20 + i * 3)
        const n = tile(o, x, z)
        local(
          m,
          n,
          tangent(n, tile(o, x + cos(a), z - sin(a))),
          deck(o, level) + 7 + sin(t * 0.54 + i) * 2 + i * 2,
          0.2 * cos(t * 0.52),
        )
        ray(m, t * 1.72 + i, 1.12 + i * 0.33, dye[o.id], i === 0)
      }
    }
    if (ride || dist < 56 || nearest) {
      const h = ride ? p.r + 3 : site.radius + level + 8,
        o = ride ? { n: p.n, f: p.f, radius: p.radius } : nearest?.d < 57 ? nearest.o : home
      for (let i = 0; i < 7; i++) {
        const a = 0.27 * t + i * 0.22,
          x = sin(a) * (14 + i),
          z = cos(a) * (16 + i)
        const n = tile(o, x, z)
        local(m, n, tangent(n, tile(o, x + cos(a), z - sin(a))), h + sin(t * 0.91 + i) * 1.7 + i * 0.48)
        kite(m, t * 5 + i, i % 2 ? sand : 0xe18754)
      }
    }
  }
}
