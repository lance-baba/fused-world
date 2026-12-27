import { valley, step, action } from './world.js'
import * as classic from './classic.js'
const q = (v) => Math.round(v * 1000) / 1000
export class Passage {
  constructor(seed = 42, creative = false, legacy = false) {
    this.g = (legacy ? classic.valley : valley)(seed, creative)
    this.seed = seed
    this.track = []
    this.prior = ''
    this.before = null
  }
  drive(input = {}) {
    const g = this.g,
      p = g.p
    const v = [
      q(input.x || 0),
      q(input.z || 0),
      q(input.yaw ?? p.yaw),
      q(input.pitch ?? p.pitch),
      q(input.range ?? p.range),
      +!!input.run,
      +!!input.jump,
      input.weather && g.river ? 2 : +!!input.use,
      ...(input.place || []),
    ]
    const key = v.join()
    if (key !== this.prior) {
      this.track.push([g.tick, ...v])
      this.prior = key
    }
    if (input.use && !g.job && !g.result && action(g)?.type === 'bell') this.before = g.tick
    ;(g.river ? step : classic.step)(g, {
      x: v[0],
      z: v[1],
      yaw: v[2],
      pitch: v[3],
      range: v[4],
      run: v[5],
      jump: v[6],
      use: v[7] === 1,
      weather: v[7] === 2,
      place: v.length > 8 ? v.slice(8) : null,
    })
  }
  export() {
    return {
      version: this.g.river ? 'valley-2' : 'valley-1',
      seed: this.seed,
      creative: this.g.creative,
      end: this.g.tick,
      track: this.track.slice(),
      score: this.g.stars,
      events: this.g.events?.slice(),
    }
  }
  // Local checkpoints are never accepted as imported action logs.
  checkpoint() {
    const g = structuredClone(this.g)
    for (const k of ['depth', 'head', 'change', 'elevation']) if (g[k]) g[k] = Array.from(g[k])
    return { g, before: this.before, n: this.track.length, prior: this.prior }
  }
  static resume(record) {
    const { base, data } = record
    const it = this.read(data, data.end, base)
    let a = it.next()
    while (!a.done) a = it.next()
    return a.value
  }
  static *read(data, end = data?.end, base = null) {
    if (
      !['valley-1', 'valley-2'].includes(data?.version) ||
      !Number.isSafeInteger(data.seed) ||
      !Number.isInteger(end) ||
      end < 0 ||
      end > data.end ||
      !Number.isSafeInteger(data.end) ||
      !Array.isArray(data.track)
    )
      throw Error('请输入山谷足迹')
    if (typeof data.creative !== 'boolean') throw Error('请选择有效模式')
    const b = new Passage(data.seed, data.creative, data.version === 'valley-1')
    let n = 0,
      cmd = {}
    let start = 0
    function decode(v) {
      return {
        x: v[1],
        z: v[2],
        yaw: v[3],
        pitch: v[4],
        range: v[5],
        run: v[6],
        jump: v[7],
        use: v[8] === 1,
        weather: v[8] === 2,
        place: v.length === 12 ? v.slice(9) : null,
      }
    }
    if (base) {
      const g = structuredClone(base.g)
      if (
        g.seed !== data.seed ||
        g.creative !== data.creative ||
        g.tick > end ||
        end - g.tick > 1200 ||
        !!g.river !== (data.version === 'valley-2') ||
        g.depth?.length !== 2401
      )
        throw Error('快照不符')
      for (const k of ['depth', 'head', 'change', 'elevation']) if (g[k]) g[k] = Float32Array.from(g[k])
      b.g = g
      start = g.tick
      b.track = data.track.slice(0, base.n)
      n = base.n
      b.before = base.before
      b.prior = base.prior
      if (n) cmd = decode(data.track[n - 1])
    }
    if (end && !data.track.length) throw Error('缺少操作记录')
    for (let i = start; i < end; i++) {
      const v = data.track[n]
      if (v?.[0] === i) {
        if (
          ![9, 12].includes(v.length) ||
          v.some((a) => !Number.isFinite(a)) ||
          v.slice(1, 3).some((a) => Math.abs(a) > 1) ||
          Math.abs(v[3]) > 1e6 ||
          (v.length === 12 && !v.slice(9).every(Number.isInteger))
        )
          throw Error('足迹中的操作无效')
        cmd = decode(v)
        n++
      }
      b.drive(cmd)
      // A settled, motionless town has no simulated jobs. Skip long idle
      // stretches without losing a tick of a flood or an evacuation.
      const g = b.g,
        p = g.p
      if (
        i - (data.track[n - 1]?.[0] ?? i) > 240 &&
        !g.live &&
        !g.job &&
        !g.flying &&
        !g.aloft &&
        p.grounded &&
        !p.vx &&
        !p.vz &&
        !p.vy &&
        !p.impact &&
        !cmd.x &&
        !cmd.z &&
        !cmd.jump &&
        !cmd.use &&
        !cmd.place &&
        !cmd.weather &&
        !g.people.some((a) => a.called && !a.save)
      ) {
        const until = Math.min(end, data.track[n]?.[0] ?? end)
        if (Number.isSafeInteger(until) && until > i + 1) {
          i = until - 1
          g.tick = until
        }
      }
      if (i % 540 === 539) yield i / end
    }
    if (
      end === data.end &&
      (n !== data.track.length ||
        b.g.stars !== data.score ||
        (data.events && JSON.stringify(data.events) !== JSON.stringify(b.g.events)) ||
        JSON.stringify(b.track) !== JSON.stringify(data.track))
    )
      throw Error('足迹与行程不符')
    return b
  }
  static async restore(data, end) {
    const it = Passage.read(data, end)
    for (;;) {
      const res = it.next()
      if (res.done) return res.value
      await new Promise((ok) => setTimeout(ok, 0))
    }
  }
}
