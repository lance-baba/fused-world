import { create } from '../land/world.js'
import { Journey } from './journey.js'
import { landfall, LARGE } from './surface.js'
import { soundscape } from './sound.js'
import { TOUCHDOWN, IMPACT } from './flight.js'
import { HZ } from './walk.js'

// Sequential offline capture. Reset the camera, warm-up and input cursor
// together to repeat a shot. Never touch the lab or the local save.
export function trailFilm(view) {
  let run, take, draw, index, previous
  return {
    load(data) {
      const map = create(data.seed, 'survival'),
        site = landfall(
          map,
          ['vale-1', 'surge-1', 'hearth-1', 'wind-1', 'iron-1', 'grid-1', 'ark-1', 'haven-1'].includes(
            data.version,
          )
            ? LARGE
            : 100,
        )
      take = Journey.read(data, site, map, data.seed).export()
      view.set({ surface: map, probe: map.probe, sea: 0, reset: true })
      run = new Journey(
        site,
        map,
        data.seed,
        take.nightAt ?? null,
        take.meetingAt ?? null,
        take.tideAt ?? null,
        take.surgeAt ?? null,
        take.districtAt ?? null,
        take.windAt ?? null,
        take.ironAt ?? null,
        take.gridAt ?? null,
        take.arkAt ?? null,
        take.havenAt ?? null,
        take.seaAt ?? null,
      )
      draw = view.launch(site)
      index = 0
      previous = -1
      return TOUCHDOWN + take.end / HZ
    },
    async audio() {
      if (!take || take.end > HZ * 120) throw Error('单次离线混音最多支持两分钟地面足迹')
      const seconds = TOUCHDOWN + take.end / HZ
      const ctx = new OfflineAudioContext(1, Math.ceil(seconds * 44100), 44100)
      const fx = soundscape(ctx)
      const soundRun = new Journey(
        run.site,
        run.map,
        take.seed,
        take.nightAt ?? null,
        take.meetingAt ?? null,
        take.tideAt ?? null,
        take.surgeAt ?? null,
        take.districtAt ?? null,
        take.windAt ?? null,
        take.ironAt ?? null,
        take.gridAt ?? null,
        take.arkAt ?? null,
        take.havenAt ?? null,
        take.seaAt ?? null,
      )
      fx.start()
      fx.on(true)
      let i = 0,
        j = 0
      for (let k = 0; k < Math.round(seconds * HZ); k++) {
        const t = k / HZ
        fx.seek(t)
        if (k === Math.round(IMPACT * HZ)) fx.impact()
        if (k >= TOUCHDOWN * HZ) {
          const cmd = take.track[i]
          soundRun.advance(cmd?.tick === soundRun.p.tick ? take.track[i++] : soundRun.input)
          while (j < soundRun.p.events.length) {
            const event = soundRun.p.events[j++]
            fx.event(event)
            if (event.type === 'discover') fx.signal()
            if (event.type === 'land' || event.type === 'splash') fx.touch()
          }
        }
        fx.update(
          soundRun.p,
          t >= IMPACT ? 0 : Math.sin((t / IMPACT) * Math.PI),
          Math.min(1, Math.max(0, 1 - (soundRun.p.r - soundRun.site.radius) * 0.22)),
        )
        if (k === Math.floor(seconds * HZ) - 12) fx.on(false)
      }
      const buffer = await ctx.startRendering()
      const pcm = Int16Array.from(buffer.getChannelData(0), (v) =>
        Math.round(32767 * Math.max(-1, Math.min(1, v))),
      )
      const bytes = new Uint8Array(pcm.buffer)
      let encoded = ''
      for (let n = 0; n < bytes.length; n += 32768)
        encoded += String.fromCharCode(...bytes.subarray(n, n + 32768))
      return btoa(encoded)
    },
    frame(t) {
      if (!take || !Number.isFinite(t) || t < 0 || t < previous || t > TOUCHDOWN + take.end / HZ)
        throw Error('请按顺序重拍')
      previous = t
      const stop = Math.max(0, Math.round((t - TOUCHDOWN) * HZ))
      while (run.p.tick < stop) {
        const cmd = take.track[index]
        run.advance(cmd?.tick === run.p.tick ? take.track[index++] : run.input)
      }
      draw(run.p, run.input, Math.min(t, TOUCHDOWN), t)
      return { ...view.metrics, tick: run.p.tick, travel: run.p.travel }
    },
  }
}
