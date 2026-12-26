import { settle } from './vale.js'
import { LARGE, landfall } from './surface.js'
import { firstTide } from './tide.js'
import { follow } from './movement.js'
import { walker, step, HZ } from './walk.js'
import { firstNight, survive, dawnVisitor } from './night.js'
import { clamp } from '../view/mesh.js'

const FORMAT = 'tiny.trail/1'
const limit = HZ * 3600
const quant = (v) => Math.round(v * 10000) / 10000
export const closest = 0.74
export const rest = () => ({ x: 0, z: 0, yaw: 0, pitch: 0.25, range: 4.65, run: false, jump: false })
function normal(input) {
  const { x, z, yaw, pitch, range, run, jump } = input
  if (![x, z, yaw, pitch, range].every(Number.isFinite)) throw Error('控制输入无效')
  return {
    x: quant(clamp(x, -1, 1)),
    z: quant(clamp(z, -1, 1)),
    yaw: quant(clamp(yaw, -6.2832, 6.2832)),
    pitch: quant(clamp(pitch, -0.18, 1.24)),
    range: quant(clamp(range, closest, 8)),
    run: !!run,
    jump: !!jump,
    ...(input.build ? { build: true } : {}),
    ...(input.use ? { use: true } : {}),
  }
}
const same = (a, b) =>
  a && !!a.build === !!b.build && !!a.use === !!b.use && Object.keys(b).every((k) => a[k] === b[k])
export class Journey {
  constructor(
    site,
    map,
    seed,
    nightAt = 0,
    meetingAt = nightAt,
    tideAt = meetingAt,
    surgeAt = null,
    districtAt = null,
    windAt = null,
    ironAt = null,
    gridAt = null,
    arkAt = null,
  ) {
    this.arkAt = arkAt
    this.gridAt = gridAt
    this.ironAt = ironAt
    this.windAt = windAt
    this.districtAt = districtAt
    this.surgeAt = surgeAt
    this.site = site
    this.map = map
    this.seed = seed
    this.p = walker(site)
    this.track = []
    this.input = rest()
    this.nightAt = nightAt
    this.meetingAt = meetingAt
    this.tideAt = tideAt
    if (nightAt === 0) this.p.night = firstNight(site, map)
    if (tideAt === 0) firstTide(this.p, site, map, seed)
    if (tideAt === 0) settle(site, map, this.p.night)
  }
  upgrade(households = false, wind = false, iron = false, grid = false, ark = false) {
    if (ark && this.site.radius === LARGE) {
      this.arkAt ??= this.p.tick
      grid = true
    }
    if (grid && this.site.radius === LARGE) {
      if (this.gridAt === null) this.gridAt = this.p.tick
      iron = true
    }
    if (iron && this.site.radius === LARGE) {
      if (this.ironAt === null) this.ironAt = this.p.tick
      wind = true
    }
    if (wind && this.site.radius === LARGE && this.windAt === null) this.windAt = this.p.tick
    if (wind) households = true
    if (households && this.site.radius === LARGE && this.districtAt === null) this.districtAt = this.p.tick
    if (this.site.radius === LARGE && this.surgeAt === null) this.surgeAt = this.p.tick
    if (!this.p.night) {
      this.nightAt = this.p.tick
      this.p.night = firstNight(this.site, this.map)
      this.p.zone = -1
    }
    if (this.meetingAt === null) this.meetingAt = this.p.tick
    if (this.tideAt === null) this.tideAt = this.p.tick
    this.welcome()
  }
  welcome() {
    if (this.meetingAt !== null && this.p.tick >= this.meetingAt) dawnVisitor(this.p, this.site, this.map)
    if (this.tideAt !== null && this.p.tick >= this.tideAt) firstTide(this.p, this.site, this.map, this.seed)
  }
  advance(raw) {
    if (this.p.tick >= limit) throw Error('请先导出这一小时的足迹')
    const input = normal(raw)
    if (input.build && !this.p.night?.vale) throw Error('这份足迹不支持建村')
    if (!this.p.night && input.use) throw Error('旧足迹不含求生操作')
    if (!same(this.input, input)) this.track.push({ tick: this.p.tick, ...input })
    this.input = input
    const job = this.p.night?.work,
      angle = this.p.angle,
      origin = this.p.n
    if (this.p.night)
      survive(
        this.p,
        this.site,
        this.map,
        input,
        this.surgeAt !== null && this.p.tick >= this.surgeAt,
        this.districtAt !== null && this.p.tick >= this.districtAt,
        this.windAt !== null && this.p.tick >= this.windAt,
        this.ironAt !== null && this.p.tick >= this.ironAt,
        this.gridAt !== null && this.p.tick >= this.gridAt,
        this.arkAt !== null && this.p.tick >= this.arkAt,
      )
    else {
      step(this.p, this.site, this.map, input)
      if (this.p.tick === this.nightAt) {
        this.p.night = firstNight(this.site, this.map)
        this.p.zone = -1
      }
    }
    this.welcome()
    follow(this.p, job, angle, origin)
  }
  export() {
    return {
      format: FORMAT,
      version:
        this.nightAt === null
          ? 'shore-1'
          : this.meetingAt === null
            ? 'night-1'
            : this.tideAt === null
              ? 'verge-1'
              : this.site.radius === LARGE
                ? this.surgeAt === null
                  ? 'vale-1'
                  : this.districtAt === null
                    ? 'surge-1'
                    : this.windAt === null
                      ? 'hearth-1'
                      : this.ironAt === null
                        ? 'wind-1'
                        : this.gridAt === null
                          ? 'iron-1'
                          : this.arkAt === null
                            ? 'grid-1'
                            : 'ark-1'
                : 'flood-1',
      ...(this.arkAt === null ? {} : { arkAt: this.arkAt }),
      ...(this.gridAt === null ? {} : { gridAt: this.gridAt }),
      ...(this.ironAt === null ? {} : { ironAt: this.ironAt }),
      ...(this.windAt === null ? {} : { windAt: this.windAt }),
      ...(this.districtAt === null ? {} : { districtAt: this.districtAt }),
      ...(this.surgeAt === null ? {} : { surgeAt: this.surgeAt }),
      ...(this.tideAt === null ? {} : { tideAt: this.tideAt }),
      ...(this.meetingAt === null ? {} : { meetingAt: this.meetingAt }),
      ...(this.nightAt === null ? {} : { nightAt: this.nightAt }),
      rate: HZ,
      seed: this.seed,
      end: this.p.tick,
      track: structuredClone(this.track),
      events: structuredClone(this.p.events),
    }
  }
  // Rewind to just before the chosen tide, using the same recording and
  // validation boundary as a file import. Keep work from the preparation.
  beforeDeparture() {
    const t = this.p.night?.launch?.anchor
    if (t == null) throw Error('还没有启动撤离')
    const data = this.export()
    data.end = t
    data.track = data.track.filter((c) => c.tick < t)
    data.events.length = this.p.night.launch.prefix
    return data
  }
  static read(data, site, map, seed) {
    const ark = data?.version === 'ark-1'
    const grid = ark || data?.version === 'grid-1'
    const iron = grid || data?.version === 'iron-1'
    const wind = iron || data?.version === 'wind-1'
    const district = wind || data?.version === 'hearth-1'
    const storm = district || data?.version === 'surge-1'
    const wide = storm || data?.version === 'vale-1'
    const hasFlood = wide || data?.version === 'flood-1'
    if (
      data?.format !== FORMAT ||
      (ark
        ? !Number.isInteger(data.arkAt) || data.arkAt < data.gridAt || data.arkAt > data.end
        : data.arkAt !== undefined) ||
      (grid
        ? !Number.isInteger(data.gridAt) || data.gridAt < data.ironAt || data.gridAt > data.end
        : data.gridAt !== undefined) ||
      (iron
        ? !Number.isInteger(data.ironAt) || data.ironAt < data.windAt || data.ironAt > data.end
        : data.ironAt !== undefined) ||
      (wind
        ? !Number.isInteger(data.windAt) || data.windAt < data.districtAt || data.windAt > data.end
        : data.windAt !== undefined) ||
      (district
        ? !Number.isInteger(data.districtAt) || data.districtAt < data.surgeAt || data.districtAt > data.end
        : data.districtAt !== undefined) ||
      (storm
        ? !Number.isInteger(data.surgeAt) || data.surgeAt < 0 || data.surgeAt > data.end
        : data.surgeAt !== undefined) ||
      (wide && (data.nightAt !== 0 || data.tideAt !== 0 || data.meetingAt !== 0)) ||
      ![
        'shore-1',
        'night-1',
        'verge-1',
        'flood-1',
        'vale-1',
        'surge-1',
        'hearth-1',
        'wind-1',
        'iron-1',
        'grid-1',
        'ark-1',
      ].includes(data.version) ||
      (hasFlood
        ? !Number.isInteger(data.tideAt) || data.tideAt < data.meetingAt || data.tideAt > data.end
        : data.tideAt !== undefined) ||
      (data.version === 'verge-1' || hasFlood
        ? !Number.isInteger(data.meetingAt) || data.meetingAt < data.nightAt || data.meetingAt > data.end
        : data.meetingAt !== undefined) ||
      (data.version !== 'shore-1' &&
        (!Number.isInteger(data.nightAt) || data.nightAt < 0 || data.nightAt > data.end)) ||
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
    if ((site.radius === LARGE) !== wide) site = landfall(map, wide ? LARGE : 100)
    const copy = new Journey(
      site,
      map,
      seed,
      data.version === 'shore-1' ? null : data.nightAt,
      data.meetingAt ?? null,
      data.tideAt ?? null,
      data.surgeAt ?? null,
      data.districtAt ?? null,
      data.windAt ?? null,
      data.ironAt ?? null,
      data.gridAt ?? null,
      data.arkAt ?? null,
    )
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
