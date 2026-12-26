import { walker, step, HZ } from './walk.js'
import { clamp } from '../view/mesh.js'

const FORMAT = 'tiny.trail/1'
const limit = HZ * 3600
const quant = (v) => Math.round(v * 10000) / 10000
export const rest = () => ({ x: 0, z: 0, yaw: 0, pitch: 0.25, range: 4.65, run: false, jump: false })
function normal(input) {
  const { x, z, yaw, pitch, range, run, jump } = input
  if (![x, z, yaw, pitch, range].every(Number.isFinite)) throw Error('控制输入无效')
  return {
    x: quant(clamp(x, -1, 1)),
    z: quant(clamp(z, -1, 1)),
    yaw: quant(clamp(yaw, -6.2832, 6.2832)),
    pitch: quant(clamp(pitch, -0.18, 1.24)),
    range: quant(clamp(range, 2.4, 8)),
    run: !!run,
    jump: !!jump,
  }
}
const same = (a, b) => a && Object.keys(b).every((k) => a[k] === b[k])
export class Journey {
  constructor(site, map, seed) {
    this.site = site
    this.map = map
    this.seed = seed
    this.p = walker(site)
    this.track = []
    this.input = rest()
  }
  advance(raw) {
    if (this.p.tick >= limit) throw Error('请先导出这一小时的足迹')
    const input = normal(raw)
    if (!same(this.input, input)) this.track.push({ tick: this.p.tick, ...input })
    this.input = input
    step(this.p, this.site, this.map, input)
  }
  export() {
    return {
      format: FORMAT,
      version: 'shore-1',
      rate: HZ,
      seed: this.seed,
      end: this.p.tick,
      track: structuredClone(this.track),
      events: structuredClone(this.p.events),
    }
  }
  static read(data, site, map, seed) {
    if (
      data?.format !== FORMAT ||
      data.version !== 'shore-1' ||
      data.rate !== HZ ||
      data.seed !== seed ||
      !Number.isInteger(data.end) ||
      data.end < 0 ||
      data.end > limit ||
      !Array.isArray(data.track) ||
      data.track.length > data.end ||
      !Array.isArray(data.events)
    )
      throw Error('足迹版本、星球或时间不符')
    const copy = new Journey(site, map, seed)
    let i = 0
    while (copy.p.tick < data.end) {
      const cmd = data.track[i]
      copy.advance(cmd?.tick === copy.p.tick ? data.track[i++] : copy.input)
    }
    if (
      i !== data.track.length ||
      JSON.stringify(data.events) !== JSON.stringify(copy.p.events) ||
      JSON.stringify(data.track) !== JSON.stringify(copy.track)
    )
      throw Error('足迹与复算不符')
    return copy
  }
}
