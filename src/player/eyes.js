// Trusted adapter. Only "seen" crosses the message port. Map indices, the
// picking table and the original event log stay on this side of the boundary.
import { plots, names, risk, wet, woods, raining, river, place } from '../core/basin.js'
import { offer, markerPoint, visibleHouses } from '../client/controls.js'
import { pos } from '../view/planet.js'
import { surface } from '../view/mesh.js'
import { lens } from '../view/lens.js'

const bulletins = ['built', 'order', 'flood', 'rain', 'clear']
const shirts = ['朱红', '青绿', '明黄', '米白', '深蓝', '紫']
export function screenReader(width, height) {
  const locations = new Map()
  // Coarse projected silhouettes. Map pins are intentionally on top of scenery.
  function faces(state, eye, project) {
    const covers = []
    function cover(x, z, r, h) {
      const p = project(pos(x, z, h / 2)),
        end = project(pos(x, z, h)),
        edge = project(pos(x + r, z, h / 2))
      covers.push({
        p,
        rx: Math.hypot(edge.x - p.x, edge.y - p.y) * 1.2,
        ry: Math.abs(end.y - p.y) + Math.abs(edge.x - p.x) * 0.8,
        depth: Math.hypot(...pos(x, z, h / 2).map((n, i) => n - eye[i])),
      })
    }
    cover(0, -2, 1.65, 3.1)
    for (const z of [-2, 2]) cover(7, z, 1.35, 1.8)
    for (const id of state.homes) cover(...plots[id], 1.65, 3.1)
    for (const j of state.jobs) cover(...plots[j.id], 1.6, 2.4)
    woods.forEach(([x, z], i) => {
      if (state.trees[i] <= state.tick) cover(x, z, 0.98, 3.8)
    })
    const list = []
    state.people.forEach((p, id) => {
      const x = p.x / 100,
        z = p.z / 100,
        point = pos(x, z, 0.81),
        q = project(point)
      if (!q.shown || q.y < 110 || q.y > height - 107 || q.x < 14 || q.x > width - 14) return
      const depth = Math.hypot(...point.map((n, i) => n - eye[i]))
      const pixels = Math.abs(project(pos(x, z, 1.2)).y - project(pos(x, z, 0)).y)
      if (
        pixels < 5 ||
        covers.some((o) => o.depth < depth && Math.abs(q.x - o.p.x) < o.rx && Math.abs(q.y - o.p.y) < o.ry)
      )
        return
      list.push({
        id,
        q,
        depth,
        coat: shirts[id % 6],
        load: p.load ? (p.kind === '提水' ? '水桶' : '木头') : '',
      })
    })
    const front = []
    for (const face of list.sort((a, b) => a.depth - b.depth)) {
      if (!front.some((f) => Math.hypot(f.q.x - face.q.x, f.q.y - face.q.y) < 12)) front.push(face)
    }
    return front
  }
  return function observe(state, c, ui, events, turn) {
    const { project, eye } = lens(c, width, height)
    const screen = ui.screen
    const seen = {
      turn,
      screen,
      tools: ['wait', 'back'],
      targets: [],
      news: events.filter((e) => bulletins.includes(e.type)).map((e) => ({ type: e.type, text: e.text })),
    }
    const picks = new Map()
    if (screen === 'orbit') {
      seen.tools = ['wait', 'spin', 'land']
      return { seen, picks }
    }
    const job = state.jobs[0]
    seen.hud = {
      wood: state.wood.length,
      water: state.water,
    }
    if (job) seen.hud.work = [job.delivered, job.logs.length]
    else seen.hud.settled = state.homes.filter((id) => !wet(state) || !risk(id)).length
    seen.rain = raining(state) && c.zoom > 0.46
    // All targets use screen fractions, never world coordinates.
    function add(kind, id, p, props = {}) {
      if (!p?.shown) return
      const ref = kind === 'lot' ? locations.get(id) : kind + seen.targets.length
      seen.targets.push({
        ref,
        kind,
        x: Math.round((1000 * p.x) / width),
        y: Math.round((1000 * p.y) / height),
        ...props,
      })
      picks.set(ref, { kind, id })
    }
    if (screen === 'plots') {
      seen.tools.push('pan')
      const water = []
      for (let z = -16; z <= 16; z++) {
        const p = project(surface(river(z), z, 0.1))
        if (p.shown && p.y > 104 && p.y < height - 97) water.push(p)
      }
      const pins = []
      plots.forEach(([x, z], id) => {
        if (state.homes.includes(id)) return
        const p = markerPoint(project, x, z, 0.73, height)
        if (
          !p ||
          p.x < 18 ||
          p.x > width - 18 ||
          (ui.selected >= 0 &&
            (height <= 525 && width > 660
              ? p.x > width - 363 && p.y > height - 205
              : Math.abs(p.x - width / 2) < 180 && p.y > height - 225))
        )
          return
        pins.push({ id, p })
      })
      for (const { id, p } of pins.sort((a, b) => a.p.x - b.p.x)) {
        if (!locations.has(id)) locations.set(id, 'pin' + locations.size)
        const byWater = water.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.min(width, height) * 0.226)
        add('lot', id, p, { byWater })
      }
      if (pins.length) seen.tools.push('try')
      if (ui.selected >= 0) {
        const card = offer(state, ui.selected)
        const { name, wood, water, warning, msg, moved } = card
        seen.card = { ref: locations.get(ui.selected), name, wood, water, warning, msg, moved: !msg && moved }
        if (!card.msg) {
          seen.tools.push('confirm')
          if (card.canMove && !card.moved) seen.tools.push('move')
        }
      }
    } else if (screen === 'follow') {
      const id = ui.follow,
        p = state.people[id],
        home = state.homes[Math.floor(id / 3)]
      seen.resident = {
        name: names[id],
        activity: p.kind || '醒来',
        shelter: home === undefined ? '暂住营地' : wet(state) && risk(home) ? '暂时避水' : place(home),
      }
    } else {
      seen.tools = ['wait', 'pan', 'turn']
      if (!job && (state.homes.length < 8 || state.homes.some(risk))) seen.tools.push('browse')
      if (job) {
        const p = markerPoint(project, ...plots[job.id], 3.55, height)
        if (p) {
          add('site', job.id, p)
          seen.tools.push('site')
        }
      }
      if (c.zoom > 0.49) {
        const people = faces(state, eye, project)
        for (const house of visibleHouses(project, state, width, height)) {
          if (!people.some((f) => Math.hypot(house.q.x - f.q.x, house.q.y - f.q.y) < 18))
            add('home', house.id, house.q, { wet: house.wet })
        }
        if (seen.targets.some((t) => t.kind === 'home')) seen.tools.push('inspect')
        for (const f of people) add('person', f.id, f.q, { coat: f.coat, load: f.load })
        if (seen.targets.some((t) => t.kind === 'person')) seen.tools.push('follow')
      }
      if (ui.inside) seen.tools.push('out')
    }
    return { seen, picks }
  }
}
