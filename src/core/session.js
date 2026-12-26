import { create, advance, VERSION, FAMILY, LEGACY, RATE } from './basin.js'
export const FORMAT = 'tiny.take/1'
export class Session {
  constructor(seed, version = VERSION, since = 0, aware = since) {
    this.state = create(seed, version, since, aware)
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
      version: this.state.version,
      ...(this.state.since ? { since: this.state.since } : {}),
      ...(this.state.aware ? { aware: this.state.aware } : {}),
      rate: RATE,
      seed: this.state.seed,
      end: this.state.tick,
      actions: structuredClone(this.actions),
      events: structuredClone(this.events),
      camera,
      ...(this.pilot ? { pilot: this.pilot } : {}),
    }
  }
  static resume(data) {
    if (data.pilot) throw Error('智能试玩只能回放')
    if (![LEGACY, FAMILY].includes(data.version)) return Session.read(data)
    if (data.aware !== undefined || (data.version === LEGACY && data.since !== undefined))
      throw Error('旧记录接续时间无效')
    // Replay the original rules to the exact handoff tick, with the same
    // evidence. Do not rewrite any decisions made before that point.
    return Session.read({
      ...data,
      version: VERSION,
      since: data.version === LEGACY ? data.end : (data.since ?? 0),
      aware: data.end,
    })
  }
  static read(data) {
    if (data.format !== FORMAT || ![VERSION, FAMILY, LEGACY].includes(data.version) || data.rate !== RATE)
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
    const since = data.since ?? 0
    if (!Number.isInteger(since) || since < 0 || since > data.end || (since && data.version === LEGACY))
      throw Error('存档接续时间无效')
    const aware = data.aware ?? 0
    if (
      !Number.isInteger(aware) ||
      aware < 0 ||
      aware > data.end ||
      (data.version === VERSION ? aware < since : aware !== 0)
    )
      throw Error('性情接续时间无效')
    const run = new Session(data.seed, data.version, since, aware)
    run.run(data.end, data.actions)
    if (JSON.stringify(run.events) !== JSON.stringify(data.events)) throw Error('事件与模拟结果不一致')
    // Optional attention track. It can describe a recording, never alter world facts.
    if (data.pilot !== undefined) {
      const { version, profile, width, height, variation, decisions } = data.pilot || {}
      function invalid() {
        throw Error('试玩轨迹与录制包不符')
      }
      if (
        version !== 'rookie-1' ||
        !['scout', 'keeper'].includes(profile) ||
        ![width, height].every((n) => Number.isInteger(n) && n >= 320 && n <= 3840) ||
        !Number.isInteger(variation) ||
        variation < 1 ||
        variation > 4294967295 ||
        !Array.isArray(decisions) ||
        !decisions.length ||
        decisions.length > 340 ||
        data.end > 4200
      )
        invalid()
      let tick = 0,
        action = 0
      for (const [i, d] of decisions.entries()) {
        const { seen, reply: r, selected, follow } = d
        if (
          d.tick !== tick ||
          tick >= data.end ||
          seen?.turn !== i ||
          r?.turn !== i ||
          typeof r.note !== 'string' ||
          r.note.length > 100 ||
          !Array.isArray(seen.targets) ||
          seen.targets.length > 50 ||
          seen.targets.some(
            (t) =>
              typeof t?.ref !== 'string' ||
              ![t.x, t.y].every((v) => Number.isInteger(v) && v >= 0 && v <= 1000),
          ) ||
          !Array.isArray(seen.tools) ||
          typeof r.op !== 'string' ||
          !seen.tools.includes(r.op) ||
          !Array.isArray(r.from) ||
          !r.from.includes(i) ||
          (r.ref !== undefined && !seen.targets.some((t) => t.ref === r.ref)) ||
          (selected >= 0 && r.op !== 'try' && decisions[i - 1]?.selected !== selected) ||
          (follow >= 0 && r.op !== 'follow' && decisions[i - 1]?.follow !== follow) ||
          r.from.some((n) => !Number.isInteger(n) || n < 0 || n > i) ||
          !Number.isInteger(r.hold) ||
          r.hold < 9 ||
          r.hold > 60 ||
          !Number.isInteger(selected) ||
          selected < -1 ||
          selected >= 11 ||
          !Number.isInteger(follow) ||
          follow < -1 ||
          follow >= 24
        )
          invalid()
        if (['confirm', 'move'].includes(r.op)) {
          const order = run.actions[action++]
          if (
            order?.tick !== tick ||
            order.type !== 'build' ||
            order.plot !== decisions[i - 1]?.selected ||
            order.move !== (r.op === 'move')
          )
            invalid()
        }
        tick += r.hold
      }
      if (tick < data.end || action !== run.actions.length) invalid()
      run.pilot = data.pilot
    }
    return run
  }
}
