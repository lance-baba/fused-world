import { create, advance, VERSION, RATE } from './basin.js'
export const FORMAT = 'tiny.take/1'
export class Session {
  constructor(seed) {
    this.state = create(seed)
    this.snapshots = [structuredClone(this.state)]
    this.actions = []
    this.events = []
  }
  step(action) {
    const tick = this.state.tick
    const events = advance(this.state, action)
    if (action)
      this.actions.push({
        tick,
        type: action.type,
        ...(action.type === 'build' ? { plot: action.plot, move: action.move === true } : {}),
      })
    this.events.push(...events)
    if (this.state.tick % 600 === 0) this.snapshots.push(structuredClone(this.state))
    return events
  }
  run(end, inputs = []) {
    let i = 0
    while (this.state.tick < end) {
      this.step(inputs[i]?.tick === this.state.tick ? inputs[i++] : null)
    }
    if (i !== inputs.length) throw Error('指令时间不匹配')
  }
  at(t) {
    if (!Number.isInteger(t) || t < 0 || t > this.state.tick) throw Error('回放时间超界')
    const s = structuredClone(this.snapshots[Math.floor(t / 600)])
    let i = this.actions.findIndex((a) => a.tick >= s.tick)
    while (s.tick < t) advance(s, this.actions[i]?.tick === s.tick ? this.actions[i++] : null)
    return s
  }
  export(camera = []) {
    return {
      format: FORMAT,
      version: VERSION,
      rate: RATE,
      seed: this.state.seed,
      end: this.state.tick,
      actions: structuredClone(this.actions),
      events: structuredClone(this.events),
      camera,
    }
  }
  static read(data) {
    if (data.format !== FORMAT || data.version !== VERSION || data.rate !== RATE)
      throw Error('录制包版本不兼容')
    if (
      !Number.isInteger(data.end) ||
      data.end < 0 ||
      data.end > 2000000 ||
      !Array.isArray(data.actions) ||
      data.actions.length > data.end ||
      !Array.isArray(data.camera) ||
      data.camera.some(
        (f, i) =>
          !Array.isArray(f) ||
          f.length !== 8 ||
          !f.every((n) => Number.isFinite(n) && Math.abs(n) <= 2000000) ||
          !Number.isInteger(f[0]) ||
          f[0] < 0 ||
          f[0] > data.end ||
          f[1] < 0 ||
          f[1] > 1 ||
          Math.abs(f[6]) > 24 ||
          Math.abs(f[7]) > 24 ||
          (i && f[0] <= data.camera[i - 1][0]),
      )
    )
      throw Error('录制包格式错误')
    const run = new Session(data.seed)
    run.run(data.end, data.actions)
    if (JSON.stringify(run.events) !== JSON.stringify(data.events)) throw Error('事件与模拟结果不一致')
    return run
  }
}
