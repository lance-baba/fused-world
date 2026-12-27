// Static architecture shares a packed mesh. Wind blades, induction rings,
// survey beacons and moving trams share the valley's existing live pass.
import { factory, factoryHeight, machinery } from './landmark.js'
import { isWork, isShop } from './industry.js'
import { passers } from './crowd.js'
import { local, slate, iron, ivory, brass } from './carpentry.js'
import { R, land } from './land.js'
import {
  planets,
  stars,
  rim,
  laneWidth,
  linkEnds,
  neighbour,
  platform,
  rangeOf,
  distance,
  phase,
  atBlock,
} from './frontier.js'
const { sin, cos, PI, min, max, hypot, floor } = Math
const light = 0x6cf4ee,
  sun = 0xffce77,
  red = 0xff6333,
  glass = 0x154665,
  steel = 0x526877,
  pearl = 0xe9e2c7
const torus = (m, r, y, w, color, segments, start = 0, span = 2 * PI, k = 0) => {
  const point = (i) => [r * cos(start + (i * span) / segments), y + r * sin(start + (i * span) / segments), 0]
  for (let i = 0; i < segments; i++) m.rod(point(i), point(i + 1), w, color, 5, k)
}
export const topOf = (c, n) =>
  ({
    hub: n.kind === 'hub' ? 30 + phase(c) * 7 : 0,
    home: 9 + floor(n.people / 4) * 5,
    lab: 21,
    garden: c.skills.includes('high') ? 15 : 10,
    wind: 29,
    sun: 9,
    mill: 16,
    levee: 10,
    arch: 39,
  })[n.kind] ?? factoryHeight(c, n.kind)
export const yawOf = (n) =>
  n.kind === 'arch' ? 0.31 : n.kind === 'sun' ? -0.21 : n.kind === 'wind' ? 0.52 : (((n.q - n.r) % 3) * PI) / 3
function viaduct(m, c, n, detail) {
  if (n.parent < 0) return
  const [a, b] = linkEnds(c, n)
  local(m, 0, 0, 0)
  const angle = Math.atan2(b[2] - a[2], b[0] - a[0])
  const p = (v, side, dy) => [
    a[0] + (b[0] - a[0]) * v + sin(angle) * side,
    a[1] + (b[1] - a[1]) * v + dy,
    a[2] + (b[2] - a[2]) * v - cos(angle) * side,
  ]
  const wide = c.skills.includes('line')
  const w = laneWidth(c)
  const point = (v, s) => m.f(...p(v, w * s, 0))
  m.quad(point(0, -1), point(0, 1), point(1, 1), point(1, -1), steel, 26, [0, 1, 0])
  m.rod(p(0, 0, -0.9), p(1, 0, -0.9), 0.88, slate, 5)
  for (const s of [-1, 1]) {
    const led = (v) => p(v, s * w, 0.14)
    m.rod(led(0), led(1), 0.16, n.linked ? light : red, 3, 17)
    if (detail) m.rod(p(0, s * w, 0.92), p(1, s * w, 0.92), 0.066, pearl, 3)
  }
  if (detail && wide)
    for (const t of [0.25, 0.5, 0.75]) {
      const [x, h, z] = p(t, 0, -0.7)
      const y = land(x, z)
      if (h > y + 0.5) m.rod([x, y - 2, z], [x, h, z], 1.08, steel, 5)
    }
}
export function skyline(m, g, detail = true, shadow = false, nodes = g.city.nodes) {
  const c = g.city,
    planet = planets[c.planet]
  for (const n of nodes) {
    const { x, z, kind } = n,
      y = platform(c, n),
      h = topOf(c, n)
    const angle = yawOf(n)
    const trim = planet.motif,
      on = n.on,
      glow = on ? light : red
    const origin = () => local(m, x, y, z, angle)
    if (!shadow) viaduct(m, c, n, detail)
    origin()
    const feet = min(-2, land(x, z) - y - 6)
    m.cone(0, feet, 0, 10.9, -feet, slate, 6, 11.7, 26)
    const cap = (height, r, color, sides = 6) => {
      const edge = m.ring(0, height, 0, r, r, sides)
      for (let i = 1; i < sides - 1; i++) m.tri(edge[0], edge[i], edge[i + 1], color, 26, [0, 1, 0])
    }
    if (shadow) {
      if (kind === 'wind') m.cone(0, 0, 0, 2, h, ivory, 5, 0.7)
      else m.cone(0, 0, 0, 7.8, h, trim, 6, kind === 'hub' ? 2 : 6)
      continue
    }
    m.cone(0, -1.1, 0, 11.8, 1.26, pearl, 6, 12)
    cap(0.16, 12, pearl)
    if (n.raised) m.cone(0, -5, 0, 11.68, 1.2, brass, 6, 11.95)
    if (detail) {
      cap(0.35, 9.45, steel)
      m.cone(0, -0.62, 0, 11.99, 0.24, glow, 6, 12, 17)
      m.cone(0, 0.16, 0, 9.8, 0.19, steel, 6, 9.45)
      for (let j = 0; j < 3; j++) {
        const a = (2 * PI * j) / 3
        m.rect(11.37 * cos(a), 0.44, 11.37 * sin(a), 0.54, 0.56, 0.54, trim, 26)
        m.rect(11.37 * cos(a), 0.85, 11.37 * sin(a), 0.54, 0.28, 0.54, on ? sun : red, 17)
      }
    }
    if (kind === 'home') {
      // A staggered pair of garden terraces. A new storey is occupied every four arrivals.
      const twin = n.people >= 4
      for (const s of twin ? [-1, 1] : [0]) {
        const high = s > 0 ? h * 0.68 : h
        const levels = s > 0 ? max(2, floor(high / 5)) : 2 + floor(n.people / 4)
        const dx = s * 3.98,
          w = twin ? 6.7 : 10.4,
          v = s * 1.4
        m.rect(dx, high / 2, v, w, high, 8.2, on ? glass : slate, on && !detail ? 26.5 : 26)
        m.rect(dx, high + 0.6, v, w + 1.2, 1.2, 9.4, trim, 26)
        m.rect(dx, high + 1.3, v, w - 0.92, 0.49, 6.5, planet.bloom)
        if (detail) {
          m.rect(dx - 1, high + 2, v + 1, 2.5, 1.5, 3, ivory)
          for (let i = 0; i < levels; i++) {
            const u = (high * i) / levels
            m.rect(dx, u + 0.61, v, w + 1.14, 1.22, 9.3, i % 3 ? ivory : trim, 26)
            const tx = dx + (i % 2 ? -1 : 1) * w * 0.2
            m.rect(tx, u + 1.81, v - 4.16, w * 0.42, 0.74, 0.22, on ? sun : iron, on ? 17 : 0)
            if (i % 2 === 0) m.rect(tx, u + 1.39, v - 4.62, w * 0.52, 0.4, 1.08, planet.bloom)
          }
          for (const edge of [-1, 1])
            m.rect(dx + edge * (w * 0.5 - 0.34), high * 0.5, v, 0.79, high, 8.66, pearl)
        }
      }
    } else if (kind === 'hub') {
      m.cone(0, 0.32, 0, 8, 6, trim, 8, 6.2, 26)
      m.cone(0, 5, 0, 5.8, h - 9, glass, 8, 3.8, 26)
      m.cone(0, h - 5, 0, 6, 3, pearl, 8, 5.2)
      m.cone(0, h - 2, 0, 5.23, 2.3, trim, 8, 2.4)
      cap(h + 0.3, 2.4, trim, 8)
      // Heat vanes on the copper coast. Frost stations have a double sensor halo.
      if (c.planet === 1)
        for (let j = 0; j < 3; j++) {
          local(m, x, y, z, angle + (j * 2 * PI) / 3)
          m.rod([0, h - 6, 5], [0, h + 6, 8], 0.91, trim, 5)
          m.rod([0, h + 6, 8], [0, h + 8, 8.45], 0.48, sun, 4, 17)
        }
      origin()
      if (c.planet === 2) {
        torus(m, 7, h + 5, 0.64, ivory, 16)
        torus(m, 5, h + 5, 0.29, light, 12, 0, 2 * PI, 17)
      }
      m.cone(0, h, 0, 0.68, 6, brass, 5, 0.13)
      m.ball(0, h + 6, 0, 0.67, 0.93, 0.67, sun, 4, 17)
      if (detail)
        for (let j = 0; j < 6; j++) {
          local(m, x, y, z, angle + (j * PI) / 3)
          m.rod([0, 1, 9], [0, h - 3, 4.42], j % 2 ? 0.72 : 1.22, ivory, 5)
          m.rod([0, 5, 9.48], [0, h - 4, 5.4], 0.18, glow, 3, 17)
        }
      origin()
      for (let j = 0; j <= phase(c); j++) {
        const v = 6 + j * 7.1
        m.cone(0, v, 0, 8.6, 1.25, brass, 10, 7.6)
        m.cone(0, v + 1.25, 0, 7.6, 0.53, glow, 10, 7.6, 17)
      }
    } else if (kind === 'garden') {
      for (const base of c.skills.includes('high') ? [0, 5.6] : [0]) {
        m.cone(0, base, 0, 9.3, 1.4, trim, 10, 9.8)
        m.cone(0, base + 1.4, 0, 9.15, 3.5, 0x3d9384, 10, 8.25, 26)
        if (detail)
          for (let j = 0; j < 2; j++)
            m.cone(0, base + 1.74 + j * 1.55, 0, 9.2 - j * 0.43, 0.58, planet.bloom, 10, 9.2 - j * 0.43)
      }
      const b = h - 5
      m.cone(0, b - 0.32, 0, 8.57, 4.8, 0x7ed5cc, 10, 2, 26)
      m.cone(0, h - 0.52, 0, 2.2, 0.69, brass, 8, 1.66)
      cap(h + 0.17, 1.66, brass, 8)
      if (detail)
        for (let i = 0; i < 10; i++) {
          local(m, x, y, z, (i * PI) / 5)
          m.rod([0, 0.18, 9.54], [0, b, 8.53], 0.25, ivory, 4)
          m.rod([0, b, 8.53], [0, h, 1.6], 0.16, ivory, 4)
        }
    } else if (kind === 'sun') {
      for (let j = -1; j <= 1; j++) {
        const pos = (s, v, k = 0) => m.f(s, 4.3 + v * 0.39 + j * 1.66 + k, v + j * 5.64)
        m.rect(0, 2.05 + j * 0.84, j * 5.64, 2, 4.5 + j * 1.68, 1.4, ivory)
        const width = j ? 6.22 : 8.8
        m.quad(pos(-width, -2.5), pos(width, -2.5), pos(width, 2.5), pos(-width, 2.5), 0x255990, 26)
        if (detail) {
          for (let i = 0; i <= 6; i++) {
            const xx = width * (i / 3 - 1)
            m.rod(
              [xx, 3.32 + j * 1.66, j * 5.64 - 2.5],
              [xx, 5.275 + j * 1.66, j * 5.64 + 2.5],
              0.076,
              ivory,
              3,
            )
          }
          for (let i = -1; i <= 1; i++)
            m.rect(
              0,
              4.3 + j * 1.66 + i * 0.98,
              j * 5.64 + i * 2.5,
              2 * width,
              0.15,
              0.18,
              i ? brass : light,
              17,
            )
        }
      }
    } else if (kind === 'wind') {
      m.cone(0, 0, 0, 6, 4, trim, 7, 4.4)
      cap(4, 4.4, trim, 7)
      m.cone(0, 4, 0, 2.7, h - 4, ivory, 7, 0.84)
      m.cone(0, 22, 0, 1.35, 1.8, brass, 7, 1.25)
      m.rect(0, h, 0, 2.7, 2.4, 5.2, trim)
    } else if (kind === 'mill') {
      m.rect(0, 3.5, 0, 14, 7, 10, iron, 26)
      m.rect(0, 7, 0, 15, 0.87, 11, brass)
      for (const j of [-1, 1]) {
        const h = j < 0 ? 17 : 12
        m.cone(4 * j, 0, 2, 3.4, h, steel, 7, 1.8)
        m.cone(4 * j, h - 1.2, 2, 2.2, 1.3, brass, 7, 2.32)
        m.cone(4 * j, h, 2, 1.91, 0.18, on ? sun : iron, 7, 1.91, 17)
        if (detail)
          for (const k of [0.58, 0.72, 0.86])
            m.cone(4 * j, h * k, 2, 3.5 - 1.65 * k, 0.55, ivory, 7, 3.42 - 1.65 * k)
      }
      if (detail)
        for (let i = -2; i <= 2; i++) m.rect(i * 2.5, 4, -5.2, 1.43, 2.82, 0.45, on ? 0xff8d35 : iron, 17)
    } else if (kind === 'lab') {
      m.cone(0, 0.21, 0, 9, 6, pearl, 8, 7.1)
      m.cone(0, 4.01, 0, 8.21, 1.32, glass, 8, 7.96)
      m.cone(0, 6.1, 0, 6.8, 5.6, trim, 8, 4.8, 26)
      m.ball(0, 11, 0, 5.2, 4.9, 5.2, glass, 7)
      torus(m, 8.4, 13, 0.61, ivory, detail ? 16 : 9)
      if (detail) torus(m, 7.8, 13, 0.26, glow, 16, 0, PI * 2, 17)
    } else if (kind === 'levee') {
      const tall = c.skills.includes('lift')
      m.cone(0, 0, 0, 10.6, 4, trim, 6, 9.35)
      cap(4, 9.35, trim)
      for (let j = 0; j < 3; j++) {
        local(m, x, y, z, (PI * 2 * j) / 3)
        m.rect(0, 5, 5.85, 3.6, tall ? 19 : 12, 3.5, ivory, 26)
        m.rect(0, tall ? 14 : 11, 5.85, 4, 0.83, 4, glow, 17)
      }
    } else if (isShop(kind) || isWork(kind)) {
      factory(m, c, n, h, detail, y, angle, trim, glow, cap)
    } else if (kind === 'arch') {
      torus(m, 17, 21, 2.18, ivory, detail ? 32 : 16)
      torus(m, 14.5, 21, 0.79, c.opened ? light : brass, detail ? 30 : 16, 0, 2 * PI, c.opened ? 17 : 0)
      for (const s of [-1, 1]) {
        m.rod([5 * s, -1, 0], [15 * s, 22, 0], 2.43, trim, 6)
        m.rod([4 * s, 0, 6], [14 * s, 17, 0], 1.13, brass, 6)
      }
    }
  }
}
function frame(m, x, y, z, r, hue, weight = 0.22) {
  local(m, x, y, z)
  const pt = (i) => [sin((PI * i) / 3) * r, 0, cos((PI * i) / 3) * r]
  for (let i = 0; i < 6; i++) m.rod(pt(i), pt(i + 1), weight, hue, 3, 17)
}
export function animateCity(m, g, v, t, eye, visible) {
  const c = g.city
  const busy = v.draft,
    selected = busy?.plot
  const people = []
  let trams = 0,
    signals = 0,
    wheels = 0,
    plumes = 0
  const see = (n, h = 50) => visible([n.x - 18, R + n.y - 8, -n.z - 18, n.x + 18, R + n.y + h, -n.z + 18])
  for (const n of c.nodes) {
    if (!see(n, 139)) continue
    const { x, z, kind } = n,
      y = platform(c, n),
      h = topOf(c, n),
      yaw = yawOf(n)
    const dist = hypot(x - eye[0], z + eye[2], R + y - eye[1])
    const near = dist < (c.nodes.length > 24 ? 198 : 336)
    if (!near && kind !== 'wind' && kind !== 'arch' && !isWork(kind)) continue
    local(m, x, y, z, yaw)
    if (kind === 'wind') {
      const speed = n.on ? t * 1.51 : 0
      if (c.nodes.length > 24 && (dist > 165 || wheels++ > 9)) {
        for (let j = 0; j < 3; j++) {
          const a = speed + (2 * PI * j) / 3 + n.r
          m.tri(
            m.f(-cos(a) * 0.68, h + sin(a) * 0.68, -2.76),
            m.f(cos(a) * 0.68, h - sin(a) * 0.68, -2.76),
            m.f(sin(a) * 11, h + cos(a) * 11, -2.76),
            ivory,
            0,
            [0, 1, 1],
          )
        }
        continue
      }
      for (let i = 0; i < 3; i++) {
        const a = speed + (2 * PI * i) / 3 + n.r
        m.rod([0, h, -2.66], [sin(a) * 10, h + cos(a) * 10, -2.7], 0.55, ivory, 4)
        m.rod([sin(a) * 10, h + cos(a) * 10, -2.7], [sin(a) * 11, h + cos(a) * 11, -2.7], 0.52, brass, 4)
      }
      m.ball(0, h, -2.86, 1.3, 1.3, 1.36, brass, 5)
    }
    if ((isShop(kind) || isWork(kind)) && (dist < 145 || isWork(kind))) machinery(m, n, c.industry, h, t)
    if (n.on && kind === 'lab' && dist < 150) {
      m.ball(6 * cos(t * 0.67), 13 + 6 * sin(t * 0.67), 0, 0.84, 0.84, 0.84, sun, 4, 17)
    }
    if (n.on && (kind === 'mill' || kind === 'smelt') && near && plumes++ < 4)
      for (let j = 0; j < 4; j++) {
        const k = (t * 0.46 + j * 0.25) % 1
        m.ball(-4 + k * k * 4, 17 + k * 10, 2, 1.5 - k, 2 - k, 1.5 - k, 0xc9c7b6, 4)
      }
    if (kind === 'arch') {
      for (let i = 0; i < 16; i++) {
        const a = (PI * i) / 8 + (c.opened ? t * 0.51 : 0)
        m.ball(
          cos(a) * 15.7,
          21 + sin(a) * 15.7,
          -1.86,
          0.84,
          0.84,
          0.84,
          i * 7.5 < c.progress ? light : iron,
          3,
          17,
        )
      }
      if (c.opened) {
        for (let i = 0; i < stars(c); i++) {
          const u = (2 * PI * i) / 3 + t * 0.7
          m.ball(17 * cos(u), 21 + 17 * sin(u), -1.25, 1.25, 1.25, 1.25, sun, 4, 17)
        }
        torus(m, 12, 21, 0.42, light, 20, t, 4.32, 17)
        torus(m, 10.6, 21, 0.39, sun, 18, -t, 3.5, 17)
        const u = ((g.tick - c.opened) % 300) / 300
        local(m, x, y, z, yaw)
        m.cone(0, 13 + u * u * 78, 0, 2, 8, ivory, 6, 0.54)
        m.cone(0, 7 + u * u * 78, 0, 0.07, 6, light, 6, 1.87, 17)
      }
    }
    if (!near) continue
    if (n.parent >= 0 && n.on && trams++ < 22) {
      const [a, b] = linkEnds(c, n),
        v = (t * 0.21 + n.q * 0.38 + 12) % 1
      const p = a.map((x, i) => x + (b[i] - x) * v)
      local(m, p[0], p[1] + 3.85, p[2], Math.atan2(b[0] - a[0], b[2] - a[2]))
      const train = c.skills.includes('line')
      m.rect(
        0,
        0,
        0,
        train ? 1.8 : 0.73,
        train ? 1.5 : 0.54,
        train ? 4 : 1.56,
        train ? ivory : light,
        train ? 26 : 17,
      )
      if (train) m.rect(0, 0.29, 0, 1.92, 0.44, 4.2, sun, 17)
      // Reachable skywalks only. The same uniforms and gait as on the ferry quay.
      if (people.length < 3 && n.people && hypot(x - eye[0], z + eye[2]) < 80 && Math.abs(a[1] - b[1]) < 12) {
        const length = distance(n, c.nodes[n.parent]) - 2 * rim
        const u = ((t * 1.26) / length + n.r + 8) % 2
        const v = u > 1 ? 2 - u : u
        const bearing = Math.atan2(b[0] - a[0], b[2] - a[2])
        const active = 1 - Math.abs(Math.cos(PI * v)) ** 12
        const y = a[1] + (b[1] - a[1]) * v
        if (y > g.level)
          people.push({
            x: a[0] + (b[0] - a[0]) * v + cos(bearing) * 0.81,
            y,
            z: a[2] + (b[2] - a[2]) * v - sin(bearing) * 0.81,
            i: c.planet - 1,
            angle: bearing + (u > 1 ? PI : 0),
            pace: active,
            travel: t * 1.26,
            coat: planets[c.planet].motif,
            visor: light,
          })
      }
    }
    const build = (g.tick - n.born) / 60
    if (build < 1 && build >= 0) frame(m, x, y + build * h, z, 10.1, light, 0.29)
    if ((n.wetNow || !n.on) && signals++ < 20)
      frame(m, x, max(y + 1.64, g.level + 0.7), z, 11.84, n.wetNow ? red : sun, 0.36)
    if (kind === 'levee' && (g.level > 5 || c.shield) && signals++ < 20)
      frame(m, x, max(g.level + 1, y + 1), z, 13 + ((t * 7) % 13), light, 0.21)
  }
  if (people.length) passers(m, g, { people, rigs: [] }, () => true)
  if (!busy || !g.drone) return
  if (busy.service) {
    const tint = busy.service.type === 'dyke' ? 0x5bf6fb : sun
    for (const n of busy.service.targets) {
      const y = platform(c, n) + topOf(c, n) + 1.6
      frame(m, n.x, platform(c, n) + 0.6, n.z, 12, tint, 0.49)
      local(m, n.x, y, n.z, t)
      m.cone(0, 0, 0, 0.24, 3, tint, 4, 1.88, 17)
      m.cone(0, 3, 0, 1.88, 3, tint, 4, 0.1, 17)
    }
  }
  for (const p of busy.options) {
    if (!see(p) || p === selected) continue
    if (busy.sites && distance(p, selected) < 49) continue
    const y = max(g.level, p.y) + 0.58
    const special =
      (busy.kind === 'mill' && p.ore) ||
      (busy.kind === 'garden' && p.shore) ||
      (busy.kind === 'wind' && p.y > 11)
    frame(m, p.x, y, p.z, 11.75, special ? sun : 0x68c5cd, special ? 0.33 : 0.14)
    if (special) {
      local(m, p.x, y, p.z, t)
      m.cone(0, 2, 0, 0.09, 1.96, sun, 4, 1.25, 17)
      m.cone(0, 3.96, 0, 1.25, 1.96, sun, 4, 0, 17)
    }
  }
  if (!selected) return
  const { x, z } = selected,
    base = max(g.level, selected.y)
  const hue = busy.invalid ? red : sun
  frame(m, x, base + 1.1, z, 12.3, hue, 0.43)
  if (!busy.kind) return
  if (busy.sites) {
    if (!busy.invalid)
      skyline(
        m,
        {
          city: {
            ...c,
            nodes: busy.sites.map((n) => ({ ...n, on: true, people: 0, parent: -1, enabled: true })),
          },
        },
        true,
      )
    for (const a of busy.sites) frame(m, a.x, Math.max(g.level, a.y) + 0.6, a.z, 12, hue, 0.3)
    return
  }
  const n = { ...selected, kind: busy.kind, on: true, people: 0, parent: -1, enabled: true }
  const y = platform(c, n)
  if (!atBlock(c, n) && !busy.invalid) {
    skyline(m, { city: { ...c, nodes: [n] } }, true)
    const closest = c.nodes
      .filter((p) => distance(n, p) <= rangeOf(c))
      .sort((a, b) => distance(a, n) - distance(b, n))[0]
    local(m, 0, 0, 0)
    if (closest) m.rod([x, y + 1, z], [closest.x, platform(c, closest) + 1, closest.z], 0.51, light, 4, 17)
    if (n.kind === 'levee')
      for (const b of c.nodes) if (neighbour(b, n)) frame(m, b.x, max(g.level, b.y) + 1, b.z, 12, light, 0.4)
  }
}
