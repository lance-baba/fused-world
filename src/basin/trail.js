import { valley, step, action } from './world.js'
const q = (v) => Math.round(v * 1000) / 1000
export class Passage {
  constructor(seed = 42, creative = false) {
    this.g = valley(seed, creative)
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
      +!!input.use,
      ...(input.place || []),
    ]
    const key = v.join()
    if (key !== this.prior) {
      this.track.push([g.tick, ...v])
      this.prior = key
    }
    if (input.use && !g.job && !g.result && action(g)?.type === 'bell') this.before = g.tick
    step(g, {
      x: v[0],
      z: v[1],
      yaw: v[2],
      pitch: v[3],
      range: v[4],
      run: v[5],
      jump: v[6],
      use: v[7],
      place: v.length > 8 ? v.slice(8) : null,
    })
  }
  export() {
    return {
      version: 'valley-1',
      seed: this.seed,
      creative: this.g.creative,
      end: this.g.tick,
      track: this.track.slice(),
      score: this.g.stars,
    }
  }
  static *read(data, end = data?.end) {
    if (
      data?.version !== 'valley-1' ||
      !Number.isSafeInteger(data.seed) ||
      !Number.isInteger(end) ||
      end < 0 ||
      end > data.end ||
      end > 60 * 60 * 60 * 24 ||
      !Array.isArray(data.track)
    )
      throw Error('请输入山谷足迹')
    if (typeof data.creative !== 'boolean') throw Error('请选择有效模式')
    const b = new Passage(data.seed, data.creative)
    let n = 0,
      cmd = {}
    for (let i = 0; i < end; i++) {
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
        cmd = {
          x: v[1],
          z: v[2],
          yaw: v[3],
          pitch: v[4],
          range: v[5],
          run: v[6],
          jump: v[7],
          use: v[8],
          place: v.length === 12 ? v.slice(9) : null,
        }
        n++
      }
      b.drive(cmd)
      if (i % 540 === 539) yield i / end
    }
    if (
      end === data.end &&
      (n !== data.track.length ||
        b.g.stars !== data.score ||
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
