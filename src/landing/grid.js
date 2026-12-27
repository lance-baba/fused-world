// One tick of charge lights the beacon for one simulation tick. Energy,
// grain, the bucket in transit and the weather clock all live in Journey.
import { HZ } from './walk.js'
import { distance } from './surface.js'
import { hash } from '../land/globe.js'
import { still, torqueAt, grindWork, needsWater } from './wind.js'
import { depth, deck, stepRoute } from './surge.js'
import { clamp } from '../view/mesh.js'

export const gridTasks = {
  armature: ['绕制转子', 123],
  cable: ['拆回舱线', 95],
  dynamo: ['接上发电机', 117],
  feeder: ['架线到粮仓', 106],
  battery: ['装盐水电池', 104],
  link: ['接通山脊', 102],
  liftKit: ['装运麦吊篮', 113],
  shuttleOn: ['开启运麦', 40],
  shuttleOff: ['暂停运麦', 40],
  seal: ['缝好防雨篷', 111],
  station: ['架起测风塔', 128],
  watch: ['点灯守夜', 72],
  sampleSky: ['校准风标', 83],
  priority: ['切换供电', 28],
  pedal: ['手摇发电', 153],
  supperLine: ['请织娘守镜', 81],
  bail: ['压泵排水', 106],
  mirror: ['转动信号镜', 99],
  resetLine: ['修复仓闸', 89],
}
export const gridStrikes = [
  'armature',
  'cable',
  'dynamo',
  'feeder',
  'battery',
  'link',
  'liftKit',
  'station',
  'resetLine',
]
export const gridNotes = {
  current: '铁架上有了铁锭。试着绕一只发电机转子。',
  supperLine: '一袋干粮从田边发出。到家后，织娘会在灯灭时接替你。',
  onDuty: '织娘接到晚饭了。校准风标，能让她守镜更久。',
  relay: '织娘举起了信号镜！先去照看粮仓吧。',
  armature: '转子做好了。坠落舱里还有一卷能用的旧线。',
  cable: '带着舱线回田边，把发电机接到铁轮上。',
  dynamo: '风帆带动了转子。把第一段电线拉到粮仓。',
  feeder: '粮仓通了电。去找木匠，用一份木料装电池。',
  battery: '木匠给电池加了盐水。到避难台接通两户人家。',
  link: '天色渐暗，山上的灯亮了。去台边架测风塔吧。',
  liftKit: '吊篮开动了。仓里会留两捆麦，留给村民。',
  shuttleOn: '吊篮恢复运麦。',
  shuttleOff: '吊篮停在缆上。背麦也能送去磨。',
  seal: '篷布挡住横雨。守夜时排水用电减半。',
  station: '瞭望台就绪。去木匠家装吊篮，或在这里点灯守夜。',
  watch: '远处有一艘迷航的风舟。去山坡风标读风，等它循灯归航。',
  sampleSky: '风标已校准，引航后自动改用省电闪灯。',
  warning: '风正在变小。留电给引航灯，或给粮仓的水泵。',
  still: '风停了！台边能手摇发电，织娘有信号镜。',
  blackout: '电池空了！在避难台摇柄，或去织娘家转动信号镜。',
  pumpLeak: '仓闸进水了。天亮后可以修闸，湿麦可以洗晒。',
  guided: '风舟看见灯光了，正在降落！',
  landMail: '风舟捎来一只蓄电匣，已装进电池架。',
  missed: '风舟绕去了外海。下一个夜晚还能接它回来。',
  pedal: '补进一段电，看看架上的电格。',
  mirror: '信号镜接住月光，能替灯塔指路十二秒。',
  bail: '积水排空了。接下来十二秒水泵可以歇歇。',
  resetLine: '仓闸修好了，吊篮可以重新开动。',
  priority: '电闸已切换。',
  dawnGrid: '天亮了。守夜记录已写入手记。',
}
export const routes = ['两边兼顾', '保引航灯', '保粮仓']
export const crossing = 6 * HZ,
  supperTrip = 15 * HZ
export const limit = (g) => (40 + Math.min(3, g.rescues) * 8) * HZ
const seconds = (t) => Math.max(0, Math.ceil(t / HZ))
const charged = (g) => Math.floor((g.charge * 100) / limit(g))
const fade = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const canSignal = (g) => g.signal >= g.need
const atRisk = (g) => g.run && !g.fault && g.age < g.end
const here = (p, o, r) => distance(o.n, p.n) * p.radius < (r ?? o.r + 1.24)
const full = (g) => g.charge >= limit(g)
export function gridJob(p, alt = false) {
  const s = p.night,
    g = s?.grid
  if (!g || s.work || (!p.grounded && !p.swim)) return
  const v = s.vale,
    m = s.smith,
    f = s.storm
  const ask = (type, target, hint, reason = '') => ({ type, target, hint, label: hint, reason })
  const [saw, loom] = s.district.homes
  if (!alt && here(p, v.barn) && still(g) && !g.fault)
    return ask('bail', v.barn, '排干积水 · 不用电', g.hand ? '仓底还是干的' : '')
  if (p.swim) return
  if (alt) {
    if (g.link && here(p, f.haven)) return ask('priority', f.haven, routes[(g.mode + 1) % 3])
    if (g.lift && here(p, v.barn) && !g.fault)
      return ask(g.auto ? 'shuttleOff' : 'shuttleOn', v.barn, g.cargo ? '吊篮有麦' : '留两捆麦')
    return
  }
  if (!g.rotor && here(p, m.forge) && !m.hot && !m.remaining)
    return ask('armature', m.forge, '铁锭 × 1', m.stock ? '' : '先炼一块铁锭')
  if (g.rotor && !g.cable && here(p, s.nodes[0])) return ask('cable', s.nodes[0], '回收旧线和绝缘套')
  if (g.cable && !g.generator && here(p, v.field)) return ask('dynamo', v.field, '铁轮带动转子')
  if (g.generator && !g.barn && here(p, v.barn)) return ask('feeder', v.barn, '把盘线挂在仓梁上')
  if (g.barn && here(p, saw, 2.1)) {
    if (!g.battery)
      return ask(
        'battery',
        saw,
        s.cell ? '复用留下的电芯' : '木料 × 1 · 造电池架',
        s.cell || s.wood ? '' : '先去砍一棵树',
      )
    if (g.link && !g.lift) return ask('liftKit', saw, '改造旧绞盘 · 自动送麦')
  }
  const order = g.rescues && g.lift && !g.parcel && !g.help && (!g.run || g.age < g.eye)
  const byLoom = g.link && here(p, loom, 2.1)
  const workshopCloser =
    byLoom && (still(g) || !g.seal || order) && distance(p.n, loom.n) < distance(p.n, f.haven.n)
  if (g.battery && here(p, f.haven) && !workshopCloser) {
    if (!g.link) return ask('link', f.haven, '送电给两家人')
    if (!g.station) return ask('station', f.haven, '用旗杆和旧舱表')
    if (!g.run && f.stock >= 2 && !v.load && !s.tide.carrying) return
    if (!g.run)
      return ask(
        'watch',
        f.haven,
        '等风舟 · 约一分半',
        g.fault ? '先去修好粮仓的闸门' : s.wind.folded ? '先把田边的风帆展开' : '',
      )
    if (g.age < g.end) return ask('pedal', f.haven, '最多补十二秒灯电', full(g) ? '电池已满' : '')
  }
  if (byLoom) {
    if (still(g))
      return ask(
        'mirror',
        loom,
        '月光接力 · 不用电',
        canSignal(g) ? '风舟已看见灯光' : g.mirror ? '镜面正对着风舟' : '',
      )
    if (!g.seal) return ask('seal', loom, '旧帆缝篷 · 排水省电')
    if (order)
      return ask(
        'supperLine',
        loom,
        '吊运干粮 × 1 · 熄灯时接力',
        g.fault
          ? '先修仓闸'
          : !g.auto
            ? '去粮仓开动吊篮'
            : s.wind.folded
              ? '先展开风帆'
              : !s.wind.bags
                ? '田边缺干粮，先磨麦'
                : '',
      )
  }
  if (g.run && g.age < g.eye && !g.read && here(p, s.tide.ridge))
    return ask('sampleSky', s.tide.ridge, '看停风时间和持续时长')
  if (here(p, v.barn)) {
    if (g.fault && !g.run) return ask('resetLine', v.barn, '扶正浮子，重新合闸')
  }
}
// Don't let a timed task settle after the phase it belongs to has passed.
export function gridAllowed(s, work) {
  const g = s.grid
  switch (work.type) {
    case 'supperLine':
      return !g.run || g.age < g.eye
    case 'mirror':
      return still(g) && !canSignal(g)
    case 'bail':
      return still(g) && !g.fault
    case 'pedal':
      return g.run && g.age < g.end
    case 'sampleSky':
      return g.run && g.age < g.eye
    case 'shuttleOff':
    case 'shuttleOn':
      return !g.fault
    default:
      return true
  }
}
function store(g, n, source) {
  const amount = Math.min(n, limit(g) - g.charge)
  g.charge += amount
  g[source] += amount
  return amount
}
function begin(g, site, map, s) {
  const watch = g.history.length + 1
  // The shutters and the anemometer draw from the very same pressure curve.
  const pattern = hash(map.seed, watch, 712)
  const eye = (40 + (pattern % 9)) * HZ
  const duration = (24 + Math.min(watch - 1, 3) * 3 + (pattern % 3)) * HZ
  const low = site.sample(s.storm.haven.n).ground - site.radius
  const crest = Math.max(
    0.25,
    Math.min(low - 0.38, s.storm.peak - 0.37, s.tide.peak * (0.86 + 0.06 * (pattern % 5))),
  )
  Object.assign(g, {
    run: true,
    watch,
    startNight: g.night,
    age: 0,
    eye,
    end: eye + duration,
    need: Math.floor(duration * 0.65),
    crest,
    read: false,
    relayed: false,
    signal: 0,
    leak: 0,
    hand: 0,
    mirror: 0,
    unlit: false,
    wet: 0,
    peakLeak: 0,
    sky: 0,
    high: 0,
  })
}
export function finishGrid(p, site, map, job, emit) {
  const s = p.night,
    g = s.grid
  const { type, target } = job
  const detail = { location: target.key }
  switch (type) {
    case 'armature':
      s.smith.stock--
      g.rotor = true
      break
    case 'cable':
      g.cable = true
      break
    case 'dynamo':
      g.generator = true
      break
    case 'feeder':
      g.barn = true
      break
    case 'battery':
      if (s.cell) {
        s.cell--
        g.recycled = true
      } else s.wood--
      g.battery = true
      break
    case 'link':
      g.link = true
      g.evening = 0
      break
    case 'liftKit':
      g.lift = true
      g.auto = true
      break
    case 'shuttleOn':
      g.auto = true
      break
    case 'shuttleOff':
      g.auto = false
      break
    case 'seal':
      g.seal = true
      break
    case 'station':
      g.station = true
      break
    case 'supperLine':
      s.wind.bags--
      s.wind.taken++
      g.parcel = supperTrip
      g.sentMeals++
      break
    case 'watch':
      begin(g, site, map, s)
      detail.watch = g.watch
      break
    case 'sampleSky':
      g.read = true
      detail.until = seconds(g.eye - g.age)
      detail.duration = seconds(g.end - g.eye)
      break
    case 'priority':
      g.mode = (g.mode + 1) % 3
      detail.mode = routes[g.mode]
      break
    case 'pedal':
      detail.energy = store(g, 12 * HZ, 'manual')
      break
    case 'bail':
      g.leak = 0
      g.hand = 12 * HZ
      break
    case 'mirror':
      g.mirror = 12 * HZ
      break
    case 'resetLine':
      g.fault = false
      break
  }
  emit(p, type, detail)
}
function freight(p, g, emit) {
  const s = p.night,
    v = s.vale,
    w = s.wind
  // In transit the grain lives only in the bucket. Reserve the mill slot
  // until it arrives, including while the automatic drive is paused.
  if (!g.auto || g.fault || s.wind.folded || !g.powered) return
  if (g.parcel && --g.parcel === 0) {
    g.help = true
    emit(p, 'onDuty', { location: 'loom' })
  }
  if (g.back) {
    g.back--
    return
  }
  if (!g.cargo) {
    if (
      still(g) ||
      ['departure', 'tempest'].includes(s.work?.type) ||
      s.work?.type === 'seedCase' ||
      v.stock < (s.haven?.reserve ?? 2) + 2 ||
      w.grinding ||
      w.bags >= 3 ||
      v.load ||
      s.work?.target.key === 'barn' ||
      s.work?.type === 'grind'
    )
      return
    v.stock -= 2
    g.cargo =
      s.haven?.outpost?.key === 'winchPost'
        ? Math.round(crossing / (1 + 0.42 * s.haven.outpost.rate))
        : crossing
    if (s.haven) g.tripTime = g.cargo
    g.sent++
    emit(p, 'dispatch', { location: 'barn', amount: 2 })
  } else if (!w.grinding && w.bags < 3 && --g.cargo === 0) {
    w.grinding = grindWork
    g.arrived++
    g.back = crossing
    emit(p, 'delivery', { location: 'field', amount: 2 })
  }
}
function drainage(s, g, emit, p) {
  if (g.fault) return
  if (g.drain || g.hand) g.leak = Math.max(0, g.leak - 2)
  else g.leak++
  g.peakLeak = Math.max(g.peakLeak, g.leak)
  if (g.leak < 9 * HZ) return
  const v = s.vale
  // A carried bundle or grain in the bucket never gets charged twice.
  const n = s.storm.wet ? 0 : Math.min(2, Math.max(0, v.stock - (s.work?.type === 'collect' ? 2 : 0)))
  v.stock -= n
  s.storm.wet += n
  g.wet = n
  g.fault = true
  emit(p, 'pumpLeak', { location: 'barn', amount: n })
}
function forecast(p, site, emit) {
  const s = p.night,
    g = s.grid,
    f = s.storm
  g.age++
  if (g.age === g.eye - 10 * HZ) emit(p, 'warning')
  if (g.age === g.eye) emit(p, 'still')
  if (g.age === g.end) {
    const found = canSignal(g)
    if (found) g.rescues++
    emit(p, found ? 'landMail' : 'missed', {
      location: 'haven',
      watch: g.watch,
      upgrade: found && g.rescues <= 3,
    })
  }
  // Connected sea and collision sampling use the same tide. Existing high
  // stilts and floating beds continue to follow the water.
  const wave = fade((g.age - g.eye + 12 * HZ) / (14 * HZ)) * (1 - fade((g.age - g.end) / (13 * HZ)))
  const level = (s.tide.level = g.crest * wave)
  g.sky = wave
  f.barnDepth = depth(site, s.vale.barn.n, level)
  f.fieldDepth = depth(site, s.vale.field.n, level)
  f.lift = f.raft ? Math.max(0, f.fieldDepth + 0.06) * fade(f.fieldDepth / 0.2) : 0
  f.dock = f.floating ? depth(site, f.haven.n, level) : 0
  g.high = Math.max(g.high, f.barnDepth)
  g.night =
    (g.startNight + (0.81 - g.startNight) * fade(g.age / (13 * HZ))) *
    (1 - fade((g.age - g.end - 2 * HZ) / (13 * HZ)))
  if (g.age >= g.end + 15 * HZ) {
    const log = {
      watch: g.watch,
      arrived: canSignal(g),
      dry: !g.fault,
      wet: g.wet,
      signal: g.signal,
      need: g.need,
      eye: g.eye,
      duration: g.end - g.eye,
      peak: g.high,
      read: g.read,
      mode: g.mode,
      relayed: g.relayed,
    }
    g.history.push(log)
    g.run = false
    g.night = 0
    g.sky = 0
    g.evening = -1
    g.mirror = g.hand = 0
    emit(p, 'dawnGrid', log)
  }
}
// The harvester finishes a trip before following the same surveyed path
// as during the flood. Reverse from the current position on an early retry.
function escort(s, site) {
  const f = s.storm,
    w = s.vale.worker
  if (!w || f.status !== 'returned' || (!s.grid.run && !f.evac)) return
  f.stop = true
  if (w.phase !== 'waiting') return
  const a = (f.evac ??= { n: w.n, f: w.f, at: 0, walk: false, travel: w.travel, lift: 0 })
  const out = s.grid.run,
    top = Math.max(1, f.path.length - 3)
  const i = out ? Math.min(top, a.at + 1) : Math.max(0, a.at - 1)
  a.walk = false
  if (a.n !== f.path[i]) stepRoute(a, f.path[i], i, site)
  if (!out && a.n === f.path[0]) {
    w.travel = a.travel
    w.f = a.f
    f.evac = null
    f.stop = false
  } else {
    const d = s.tide.level > 0 ? depth(site, a.n, s.tide.level) : 0
    a.lift = d > 0.04 ? d + 0.11 : 0
  }
}
export function advanceGrid(p, site, map, emit) {
  const s = p.night
  if (!s.grid) {
    if (!s.smith?.installed || !s.smith.stock) return
    s.grid = {
      rotor: false,
      cable: false,
      generator: false,
      barn: false,
      battery: false,
      link: false,
      station: false,
      lift: false,
      auto: false,
      parcel: 0,
      sentMeals: 0,
      help: false,
      cargo: 0,
      sent: 0,
      arrived: 0,
      seal: false,
      mode: 0,
      charge: 0,
      wind: 0,
      manual: 0,
      spent: 0,
      run: false,
      history: [],
      rescues: 0,
      age: 0,
      night: 0,
      sky: 0,
      lit: false,
      fault: false,
    }
    emit(p, 'current')
  }
  const g = s.grid,
    w = s.wind
  if (!g.generator) return
  if (g.run) forecast(p, site, emit)
  else if (g.link && g.evening >= 0) g.night = 0.81 * fade(++g.evening / (13 * HZ))
  escort(s, site)
  const calm = still(g)

  // While the shaft is busy only its spare output charges the bank.
  const flow = w.folded || calm ? 0 : torqueAt(p.tick)
  if (g.battery && flow) store(g, w.grinding || w.turning ? 1 : flow + 2, 'wind')
  const drain = calm && atRisk(g) && !g.hand && g.mode !== 1
  const lamp = g.link && g.night > 0.09 && (!calm || g.mode !== 2)
  const motor =
    calm &&
    !w.folded &&
    g.mode === 0 &&
    (w.grinding ||
      w.turning ||
      (g.auto && !g.fault && (g.cargo || g.back || g.parcel)) ||
      (w.water && needsWater(s) && s.work?.target.key !== 'field'))
  const pay = (cost) => {
    if (!cost) return false
    if (flow) return true
    if (g.charge < cost) return false
    g.charge -= cost
    g.spent += cost
    return true
  }
  // A calibrated vane can drop to a marker flash after the pilot signals back.
  const marker = calm && g.read && canSignal(g)
  g.lit = lamp && (marker && g.age % 6 !== 0 ? g.charge > 0 : pay(1))
  g.beam = g.lit && (!marker || g.age % 90 < 15)
  g.drain = drain && pay(g.seal || (s.storm.tier > 0 && g.high <= deck[s.storm.tier]) ? 1 : 2)
  g.motor = !!motor && pay(1)
  g.powered = !!flow || g.motor
  freight(p, g, emit)
  if (!calm) return
  if (!g.lit && !g.mirror && !canSignal(g) && g.help) {
    g.mirror = (g.read ? 24 : 12) * HZ
    g.help = false
    g.relayed = true
    emit(p, 'relay', { location: 'loom', duration: g.mirror / HZ })
  }
  if (!g.unlit && !g.lit && !g.mirror && !g.charge && !canSignal(g)) {
    g.unlit = true
    emit(p, 'blackout')
  }
  if ((g.lit || g.mirror) && !canSignal(g)) {
    if (++g.signal === g.need) emit(p, 'guided', { location: 'haven' })
  }
  drainage(s, g, emit, p)
  if (g.mirror) g.mirror--
  if (g.hand) g.hand--
}
export function gridStop(s) {
  const g = s.grid
  if (!g) return
  if (!g.rotor) return 'forge'
  if (!g.cable) return 'pod'
  if (!g.generator) return 'field'
  if (!g.barn) return 'barn'
  if (!g.battery) return 'saw'
  if (!g.link || !g.station) return 'haven'
  if (g.run) {
    if (g.age < g.eye && !g.read) return 'ridge'
    if (still(g) && !g.drain && !g.hand && !g.fault && g.leak >= HZ) return 'barn'
    if (still(g) && !g.lit && !g.mirror && !canSignal(g)) return 'loom'
    return 'haven'
  }
  if (g.fault) return 'barn'
  if (s.wind.folded) return 'field'
  if (!g.lift) return 'saw'
  if (!g.seal || (g.rescues && g.lift && !g.help && !g.parcel && s.wind.bags && g.auto)) return 'loom'
  return 'haven'
}
export function gridLine(s, dest) {
  const g = s.grid
  if (!g) return
  const percent = charged(g) + '%'
  if (g.run) {
    if (g.age < g.eye)
      return g.read
        ? '停风约 ' + seconds(g.eye - g.age) + ' 秒后 · 持续 ' + seconds(g.end - g.eye) + ' 秒'
        : '风标在山坡 · 电 ' + percent
    if (still(g))
      return (
        '电 ' +
        percent +
        ' · ' +
        (canSignal(g) ? '已引航' : '灯 ' + Math.floor(g.signal / HZ) + '/' + seconds(g.need)) +
        ' · ' +
        (g.fault ? '闸坏' : g.drain || g.hand ? '仓干' : '进水 ' + seconds(9 * HZ - g.leak) + '秒')
      )
    return canSignal(g) ? '风舟归港 · 潮水渐退' : '风舟折返 · 潮水渐退'
  }
  if (g.parcel)
    return (
      '送晚饭 · ' +
      (g.auto && g.powered && !g.fault
        ? '还要 ' + seconds(g.parcel) + ' 秒'
        : g.fault
          ? '先修仓闸'
          : !g.auto
            ? '吊篮已停'
            : '等风')
    )
  if (g.fault) return '粮仓进水 · 先修闸'
  if (g.link && s.wind.folded) return '风帆已收 · 到田边展帆'
  if (g.help) return '织娘在守镜 · ' + routes[g.mode]
  if (g.rescues && g.lift && g.seal && dest === 'loom') return '一袋干粮 · 请织娘守镜'
  if ((dest === 'forge' && g.rotor) || dest === 'vein') return
  if (!g.rotor) return '铁锭 × ' + s.smith.stock + ' · 绕制转子'
  if (!g.cable) return '拆回坠落舱的线缆'
  if (!g.generator) return '回田边 · 接上转子'
  if (!g.barn) return '把线拉到粮仓'
  if (!g.battery) return '电池架 · ' + (s.cell ? '有电芯' : '木 ' + s.wood + '/1')
  if (!g.link) return '电 ' + percent + ' · 接通山脊'
  if (dest === 'saw' && !g.lift) return '木匠家 · 装运麦吊篮'
  if (dest === 'loom' && !g.seal) return '织娘家 · 缝防雨篷'
  return '电 ' + percent + ' · ' + routes[g.mode] + (g.cargo ? ' · 运麦中' : g.auto ? ' · 自动' : '')
}
export function gridMemo(s) {
  const g = s.grid,
    last = g.history.at(-1)
  const story = last
    ? '上次守夜，' +
      (last.arrived ? '风舟平安落地' : '风舟绕回外海') +
      '，' +
      (last.dry ? '粮仓干燥' : '仓闸进水，湿麦 ' + last.wet + ' 捆') +
      '。'
    : ''
  const report =
    g.run && g.read
      ? '风标读数预计第 ' + seconds(g.eye) + ' 秒左右停风，持续约 ' + seconds(g.end - g.eye) + ' 秒。'
      : ''
  const team = g.rescues
    ? '织娘愿意接班了。装吊篮和雨篷后，去她家从田边调一袋干粮。遇到熄灯，她能守镜十二秒，读过风标就能守二十四秒。'
    : ''
  return (
    story +
    report +
    team +
    '先用一块铁锭绕转子，再拆舱线，田边接电，粮仓架线。木匠装电池和吊篮，织娘能缝防雨篷。避难台上架塔守夜，第二个按钮切换电闸。停风时灯塔靠电池引航，粮仓靠泵挡水。山坡风标校准后，引航成功会切到省电闪灯。电不够就摇柄，去粮仓压泵或找织娘转镜。天亮后可再守一夜。' +
    '已接回 ' +
    g.rescues +
    ' 艘，电池 ' +
    charged(g) +
    '%，吊篮送到 ' +
    g.arrived * 2 +
    ' 捆麦。'
  )
}
