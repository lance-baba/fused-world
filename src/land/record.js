import { advance, create, observe, RULES, RATE } from './world.js'
export const FORMAT = 'tiny.land/1'
export const LIMIT = 216000
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const valid = (n, max) => Number.isInteger(n) && n >= 0 && n <= max

// Bounded, sparse journals. Terrain, deposits and all derived shoreline
// tables are regenerated, never deserialized from an untrusted recording.
export class Expedition {
  constructor(seed, mode) {
    this.state = create(seed, mode)
    this.actions = []
    this.events = []
    this.edits = 0
  }
  observe() {
    return observe(this.state)
  }
  step(input = null, source = 'human') {
    const tick = this.state.tick
    if (tick >= LIMIT) throw Error('已到本轮录制上限')
    if (!['human', 'pilot'].includes(source)) throw Error('输入来源无效')
    const edit = input?.type === 'raise' || input?.type === 'lower'
    if (edit && this.edits >= 1024) throw Error('地形试验已满')
    if (input !== null && this.actions.length >= 16384) throw Error('操作记录已满')
    const { cmd, events } = advance(this.state, input)
    if (cmd) {
      if (edit) this.edits++
      this.actions.push({ tick, source, cmd })
    }
    this.events.push(...events)
    return events
  }
  run(end) {
    if (!valid(end, LIMIT) || end < this.state.tick) throw Error('时间超界')
    while (this.state.tick < end) this.step()
    return this
  }
  export() {
    const { seed, mode, tick } = this.state
    return {
      format: FORMAT,
      version: RULES,
      rate: RATE,
      seed,
      mode,
      end: tick,
      actions: structuredClone(this.actions),
      events: structuredClone(this.events),
    }
  }
  fork(tick) {
    if (!valid(tick, this.state.tick)) throw Error('分支时间超界')
    return replay(this.state, tick, this.actions)
  }
  static read(data) {
    if (
      !data ||
      data.format !== FORMAT ||
      data.version !== RULES ||
      data.rate !== RATE ||
      !valid(data.end, LIMIT) ||
      !Array.isArray(data.actions) ||
      data.actions.length > Math.min(data.end, 16384) ||
      !Array.isArray(data.events) ||
      data.events.length > 100000
    )
      throw Error('录制格式或版本不兼容')
    if (
      data.actions.some(
        (a, i) =>
          !a ||
          !valid(a.tick, data.end - 1) ||
          !a.cmd ||
          !['human', 'pilot'].includes(a.source) ||
          (i && data.actions[i - 1].tick >= a.tick),
      )
    )
      throw Error('输入轨迹无效')
    const copy = replay(data, data.end, data.actions)
    if (!equal(copy.events, data.events) || !equal(copy.actions, data.actions)) throw Error('录制与复算不符')
    return copy
  }
}
function replay({ seed, mode }, end, actions) {
  const copy = new Expedition(seed, mode)
  for (const a of actions) {
    if (a.tick >= end) break
    copy.run(a.tick).step(a.cmd, a.source)
  }
  return copy.run(end)
}
