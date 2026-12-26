import { grid, nearby, COUNT, hash, FLOOR, CEILING, landscape, shoreline } from './globe.js'
export const RATE = 10,
  DAY = 900
export const RULES = 'tide-1'
export const MODES = ['survival', 'sandbox']

// One 90-second laboratory cycle, sampled every simulated second. The slow
// component eventually overtops even the highest permitted summit.
export function seaAt(seed, tick) {
  const cycle = Math.floor(tick / DAY)
  const sec = Math.floor((tick % DAY) / RATE)
  const floor = (d) => Math.min(CEILING, d * 6 + Math.floor((d * d) / 4))
  const base = floor(cycle),
    next = floor(cycle + 1)
  const peak = Math.min(CEILING, base + 30 + cycle * 3 + (hash(seed, cycle, 211) % 10))
  if (sec <= 42) return base + Math.floor((Math.max(0, sec - 12) * (peak - base)) / 30)
  return next + Math.floor((Math.max(0, 72 - sec) * (peak - next)) / 30)
}
export function create(seed, mode) {
  if (!Number.isInteger(seed) || seed < 1 || seed > 0xffffffff || !MODES.includes(mode))
    throw Error('星球参数不符')
  const land = landscape(seed)
  const shore = shoreline(land.height, grid.links, land.ocean)
  const start = land.height.findIndex(
    (h, i) => h >= 6 && shore.spill[i] <= 16 && land.timber[i] && nearby(i).some((j) => shore.spill[j] <= 0),
  )
  if (start < 0) throw Error('未找到合适的初始海岸')
  return { seed, mode, ...land, ...shore, tick: 0, sea: 0, probe: start, wood: 0, marker: null, revision: 0 }
}

export const wet = (s, id) => s.spill[id] <= s.sea
export const dryCount = (s) => COUNT - s.submerged[s.sea - FLOOR]

// Never give the policy a state object, future water, terrain arrays, or a seed.
// Local ordinals, unlike global vertex IDs, do not reveal unexplored topology.
function site(s, id) {
  const flooded = wet(s, id)
  return {
    height: s.height[id],
    wet: flooded,
    timber: flooded ? 0 : s.timber[id],
    ore: flooded ? 0 : s.ore[id],
    marked: s.marker?.id === id,
  }
}
export function observe(s) {
  return {
    turn: s.tick,
    mode: s.mode,
    sea: s.sea,
    wood: s.wood,
    here: site(s, s.probe),
    adjacent: nearby(s.probe).map((i) => site(s, i)),
    gauge: s.marker ? { wet: wet(s, s.marker.id) } : null,
  }
}

function action(s, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('指令格式错误')
  const { type } = input
  const keys = Object.keys(input)
  const exact = (...names) =>
    keys.length === names.length + 1 && names.every((n) => keys.includes(n)) && keys.includes('type')
  if (
    type === 'hop' &&
    exact('edge') &&
    Number.isInteger(input.edge) &&
    input.edge >= 0 &&
    input.edge < nearby(s.probe).length
  )
    return { type, edge: input.edge }
  if (type === 'take' && exact() && !wet(s, s.probe) && s.timber[s.probe] > 0) return { type }
  if (type === 'mark' && exact() && !wet(s, s.probe) && s.wood > 0 && !s.marker) return { type }
  if (
    s.mode === 'sandbox' &&
    ['raise', 'lower'].includes(type) &&
    exact('id') &&
    Number.isInteger(input.id) &&
    input.id >= 0 &&
    input.id < COUNT &&
    input.id !== s.ocean
  )
    return { type, id: input.id }
  throw Error('当前模式、位置或材料不允许此操作')
}

// Brush footprint follows graph distance even across poles and face seams.
function brush(s, id, sign) {
  const edits = new Map([[id, 36]])
  for (const a of nearby(id)) edits.set(a, 24)
  for (const a of nearby(id)) for (const b of nearby(a)) if (!edits.has(b)) edits.set(b, 12)
  let changed = 0
  for (const [i, strength] of edits) {
    if (i === s.ocean) continue
    const h = Math.max(FLOOR, Math.min(CEILING, s.height[i] + strength * sign))
    if (h !== s.height[i]) {
      s.height[i] = h
      changed++
    }
  }
  if (!changed) throw Error('已达到地形极限')
  s.revision++
  Object.assign(s, shoreline(s.height, grid.links, s.ocean))
  return changed
}

export function advance(s, input = null) {
  const cmd = input === null ? null : action(s, input)
  const events = []
  const emit = (type, cell, detail = {}) => {
    const id = s.tick + '.' + events.length
    events.push({ id, tick: s.tick, type, cell, ...detail })
    return id
  }
  const crossings = () => {
    if (!s.marker) return
    const m = s.marker,
      now = wet(s, m.id)
    if (m.wet !== now) {
      m.wet = now
      emit(now ? 'covered' : 'exposed', m.id, { sea: s.sea, cause: m.origin })
    }
  }
  if (cmd) {
    const i = s.probe
    switch (cmd.type) {
      case 'hop':
        s.probe = nearby(s.probe)[cmd.edge]
        emit('hop', s.probe, { from: i })
        break
      case 'take':
        s.timber[i]--
        s.wood++
        emit('take', i, { wood: s.wood })
        break
      case 'mark':
        s.wood--
        s.marker = { id: i, wet: false, origin: emit('mark', i, { height: s.height[i] }) }
        break
      default: {
        const before = dryCount(s)
        const changed = brush(s, cmd.id, cmd.type === 'raise' ? 1 : -1)
        emit(cmd.type, cmd.id, { changed, dryDelta: dryCount(s) - before })
        crossings()
      }
    }
  }
  s.tick++
  if (s.tick % RATE === 0) {
    const next = seaAt(s.seed, s.tick)
    if (next !== s.sea) {
      const before = dryCount(s)
      s.sea = next
      emit('water', null, { sea: next, dryDelta: dryCount(s) - before })
      crossings()
    }
    if (s.tick % DAY === 0) emit('cycle', null, { day: 1 + s.tick / DAY })
  }
  return { cmd, events }
}
