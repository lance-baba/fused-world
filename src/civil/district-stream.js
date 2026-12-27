// A stadium-sized view and a walk between apartment blocks need very
// different geometry. Keep the detail levels local to a district.
// A promotion, blackout or reconnected line invalidates only that district.
import { Mesh } from '../view/mesh.js'
import { local, slate, ivory, brass } from './carpentry.js'
import { planets, platform, phase, linkEnds } from './frontier.js'
import { isWork } from './industry.js'
import { R, land } from './land.js'
import { skyline, topOf, yawOf } from './skyline.js'
const { min, max, floor, hypot } = Math
const heights = { home: 8, garden: 9, wind: 4, smelt: 6, lab: 7, depot: 6, sun: 8 }
// At the far end of the valley the entire roof is only a few pixels.
// Keep a separate foundation and tower outline even under pressure.
function horizon(m, c, n) {
  const t = platform(c, n),
    h = topOf(c, n),
    k = n.kind
  local(m, n.x, t, n.z, yawOf(n))
  const bottom = min(-2, land(n.x, n.z) - t - 3)
  const r = k === 'wind' ? 1.8 : heights[k] || 7
  const tint =
    k === 'wind' ? ivory : k === 'garden' ? 0x90ad54 : k === 'sun' ? 0x294771 : k === 'home' ? 0x8fb1ba : slate
  m.cone(0, bottom, 0, 11, -bottom + 0.3, slate, 5)
  m.cone(0, 0, 0, r, h, tint, 4, r * 0.8)
  m.cone(0, h, 0, r, 0.65, n.on ? planets[c.planet].motif : slate, 4)
}
function distant(m, c, n, shade) {
  const k = n.kind,
    t = platform(c, n),
    h = topOf(c, n),
    r = heights[k] || 7
  local(m, n.x, t, n.z, yawOf(n))
  const base = min(-1, land(n.x, n.z) - t - 3)
  const colour = n.on ? planets[c.planet].motif : slate
  if (shade) {
    m.rect(0, (h + base) * 0.5, 0, r * 1.8, h - base, r * 1.8, slate)
    return
  }
  m.cone(0, base, 0, 11, -base + 0.2, slate, 6, 11.91)
  m.cone(0, 0.2, 0, 11.91, 0.3, 0xcac2ab, 6)
  if (k === 'wind') {
    m.cone(0, 0.1, 0, 3, h, ivory, 4, 0.89)
  } else if (k === 'home') {
    // Keep the offset terraces and rooftop garden legible at city scale.
    for (const sign of n.people >= 4 ? [-1, 1] : [0]) {
      const tall = sign > 0 ? h * 0.68 : h,
        x = sign * 3.98,
        z = sign * 1.4
      m.rect(x, tall / 2, z, 6.74, tall, 8.2, n.on ? 0x264963 : slate, n.on ? 26.5 : 26)
      m.rect(x, tall + 0.54, z, 7.9, 1.18, 9.5, n.on ? planets[c.planet].bloom : colour, 26)
      if (tall > 16) {
        m.rect(x, tall * 0.52, z, 7.85, 1.58, 9.42, ivory, 26)
        m.rect(x + 2.95, tall * 0.5, z, 1.02, tall, 8.66, ivory)
      }
    }
  } else if (k === 'garden' || k === 'pantry') {
    m.cone(0, 0.1, 0, r, h * 0.47, k === 'garden' ? 0x497957 : ivory, 8, r + 0.38)
    m.cone(
      0,
      h * 0.47,
      0,
      r + 1,
      h * 0.58,
      k === 'garden' ? 0x52958c : 0xd58549,
      8,
      0,
      k === 'garden' ? 26.625 : 26,
    )
    m.cone(0, h * 0.48, 0, r + 1, 1, ivory, 8, r + 0.54)
  } else if (k === 'depot' || k === 'sun' || k === 'logic') {
    m.rect(0, h * 0.34, 0, r * 1.9, h * 0.68, r * 1.63, k === 'sun' ? 0x284566 : 0xbcc9b1, 26)
    if (k === 'sun') for (const i of [-1, 1]) m.rect(i * 4, h * 0.74, 0, 7.1, 1.46, 15, 0x234581, 26)
    else if (k === 'depot') {
      for (const s of [-1, 1]) m.rect(s * 6, 10, 0, 2.4, 18, 2.6, colour, 26)
      m.rect(0, h, 0, 18.7, 1.88, 3, n.utility === 'dyke' ? 0x68c5cd : brass)
    } else m.rect(0, h * 0.81, 0, 8, h * 0.42, 8, colour, 26)
  } else if (k === 'smelt' || k === 'mill') {
    m.rect(0, 3.5, 0, 15, 7, 11, slate, 26)
    for (const i of [-1, 1]) {
      m.cone(4 * i, 7, 0, 3.8, h - 7, 0x914634, 5, 2.28, 26.75)
      m.cone(4 * i, h, 0, 2.7, 0.7, n.on ? brass : slate, 5, 0, 17)
    }
  } else {
    m.cone(0, 0.1, 0, r, h - 1, colour, 5, 4.65)
    m.cone(0, h - 1, 0, 6, 1.45, ivory, 5)
  }
  if (n.parent >= 0) {
    const [a, b] = linkEnds(c, n)
    local(m, 0, 0, 0)
    m.rod(a, b, 1.14, n.linked ? 0x84a29d : slate, 3)
  }
}
// Both APIs consume a fixed-capacity vertex buffer. Each span is a pair
// of float offsets. A stationary camera never resends unchanged data.
function packet(dev, key, limit) {
  let data,
    previous = [],
    lastSize = 0
  return (items, list) => {
    if (!items.length) return
    data ??= new Float32Array(limit * 30)
    let used = 0
    const spans = []
    for (let i = 0; i < items.length; i++) {
      const mesh = items[i],
        end = used + mesh.length
      if (mesh !== previous[i] || mesh.offset !== used) {
        data.set(mesh, used)
        mesh.offset = used
        const tail = spans.at(-1)
        if (tail && (used - tail[1] < 800 || spans.length >= 12)) tail[1] = end
        else spans.push([used, end])
      }
      used = end
    }
    if (used !== lastSize || spans.length) dev.set(key, { v: data, count: used / 10, spans })
    lastSize = used
    previous = items
    list.push(key)
  }
}
export function cityStream(dev) {
  const maximum = 32000,
    shadowMax = 3600
  const main = packet(dev, 'skyline', maximum),
    cast = packet(dev, 'cityShade', shadowMax)
  const cache = []
  let previous = null,
    lastTick = -1,
    lastOrder = -1
  return (g, eye, inFrame, inLight, list, shadows, room) => {
    const c = g.city
    if (!c?.nodes.length) return
    // Ordinary flight frames only change visibility. All simulation-driven
    // changes enter via an order or the city's one-second settlement.
    const refresh =
      c !== previous || c.last !== lastTick || g.key !== lastOrder || cache.length !== c.nodes.length
    previous = c
    lastTick = c.last
    lastOrder = g.key
    const visible = [],
      casters = [],
      style = refresh ? c.planet + '/' + c.skills.join(',') : '',
      stage = refresh ? phase(c) : 0
    const mesh = (o, level) => {
      if (o.levels[level]) return o.levels[level]
      const m = new Mesh()
      if (level === 4) horizon(m, c, o.n)
      else if (level === 0 && c.nodes.length <= 140) skyline(m, g, false, true, [o.n])
      else if (level < 2) distant(m, c, o.n, !level)
      else skyline(m, g, level === 3, false, [o.n])
      return (o.levels[level] = new Float32Array(m.v))
    }
    cache.length = c.nodes.length
    for (let i = 0; i < c.nodes.length; i++) {
      const n = c.nodes[i],
        p = c.nodes[n.parent],
        y = platform(c, n)
      const tall = isWork(n.kind),
        special = tall || n.kind === 'arch' || n.kind === 'hub'
      let item = cache[i]
      if (refresh) {
        const key = [
          style,
          c.nodes.length <= 140,
          n.kind,
          n.q,
          n.r,
          n.on,
          n.linked,
          n.raised,
          n.utility,
          floor(n.people / 4),
          p?.q,
          p?.r,
          p?.raised,
          n.kind === 'hub' ? stage : 0,
          n.kind === 'arch' && !!c.opened,
          tall ? c.industry.tier : 0,
          tall && !!c.industry.building,
        ].join('|')
        if (!item || item.key !== key) {
          const w = special ? 20 : 13,
            H = topOf(c, n)
          const bottom = R + min(y - 5, land(n.x, n.z) - 4)
          const box = [n.x - w, bottom, -n.z - w, n.x + w, R + y + H + 12, -n.z + w]
          const span = p
            ? [
                min(box[0], p.x - 2),
                min(box[1], R + platform(c, p) - 6),
                min(box[2], -p.z - 2),
                max(box[3], p.x + 2),
                max(box[4], R + platform(c, p) + 3),
                max(box[5], -p.z + 2),
              ]
            : box
          item = cache[i] = { i, key, levels: [], box, span }
        }
        item.n = n
      }
      const dist = hypot(eye[0] - n.x, eye[1] - R - y, eye[2] + n.z)
      item.priority = special ? dist * 0.18 : dist
      if (inLight(item.box)) casters.push(item)
      if (inFrame(item.span)) visible.push(item)
    }
    // Reserve a silhouette for every visible site before spending remaining
    // triangles on glazing and railings. Fixed index order keeps sparse
    // buffer patches local even while the pilot turns around.
    const shade = casters.map((item) => mesh(item, 0))
    cast(shade, shadows)
    const limit = min(maximum, max(0, room - shade.reduce((sum, a) => sum + a.length / 30, 0)))
    let remaining = limit
    for (const item of visible) {
      item.draw = mesh(item, 1)
      remaining -= item.draw.length / 30
    }
    const ordered = visible.slice().sort((a, b) => a.priority - b.priority)
    for (let i = ordered.length - 1; i >= 0 && remaining < 0; i--) {
      const o = ordered[i],
        low = mesh(o, 4)
      remaining += (o.draw.length - low.length) / 30
      o.draw = low
    }
    for (const o of ordered) {
      if (remaining < 16) break
      const level = o.priority < (g.drone ? 300 : 115) ? 3 : o.priority < (g.drone ? 540 : 262) ? 2 : 1
      for (let j = level; j > 1; j--) {
        const better = mesh(o, j)
        const cost = (better.length - o.draw.length) / 30
        if (cost <= remaining) {
          remaining -= cost
          o.draw = better
          break
        }
      }
    }
    main(
      visible.map((item) => item.draw),
      list,
    )
  }
}
