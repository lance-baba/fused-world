// One power shaft, two outputs. Quantities, ticks and work units are integral.
// The moving parts read the same shaft counter as the field, even in a replay.
import { distance } from './surface.js'
import { HZ } from './walk.js'
import { stage, sow, roomForCrop } from './vale.js'

export const windTasks = {
  orderAxle: ['请木匠车轮轴', 52],
  orderSail: ['请织娘拼风帆', 53],
  helpAxle: ['合力打磨轮轴', 157],
  helpSail: ['一起缝帆', 144],
  takeAxle: ['背上轮轴', 40],
  takeSail: ['收起风帆', 39],
  fitPump: ['架起手摇井', 119],
  fitWind: ['架起风帆井', 143],
  rig: ['挂上风帆', 82],
  crank: ['摇柄提水', 129],
  grind: ['送麦入碾', 75],
  provisions: ['带上干粮', 47],
  furl: ['收帆', 41],
  unfurl: ['迎风展帆', 44],
}
export const windNotes = {
  spark: '木匠能车轮轴，织娘能拼帆。带一份木料去看看。',
  orderAxle: '木匠开工了。去找织娘，或留下帮把手。',
  orderSail: '织娘在缝旧布。可以先去忙别的。',
  axleReady: '木匠做好了轮轴，去他门前取。',
  sailReady: '拼帆缝好了，去织娘门前取。',
  takeAxle: '带轮轴去田边，手摇也能提水。',
  takeSail: '拼帆收好了。把它和轮轴装在田边。',
  fitPump: '手摇井架好了。摇柄提水，或找织娘加装风帆。',
  fitWind: '帆转了！缺水时自动提水。背两捆麦来还能磨干粮。',
  rig: '接上风力了。背两捆麦来试试石碾。',
  crank: '井水沿木槽流进了田里。',
  flushed: '咸水洗净了。再提一次水就能种麦。',
  watered: '风帆井浇好了下一茬。',
  grind: '风力先带石碾。磨好这袋就会接着浇田。',
  groundMeal: '干粮装袋了，到田边带上它吧。',
  provisions: '干粮收好了。只在赶路疾跑时消耗。',
  furl: '帆收好了。你可以手摇提水，石碾会保留进度。',
  unfurl: '风帆重新转起来了。',
}
windNotes.helpAxle = windNotes.takeAxle
windNotes.helpSail = windNotes.takeSail
const steps = ['orderAxle', 'orderSail', 'helpAxle', 'helpSail', 'takeAxle', 'takeSail']
const breeze = [1, 2, 3, 2]
export const still = (g) => !!g?.run && g.age >= g.eye && g.age < g.end
export const torqueAt = (tick) => breeze[Math.floor(tick / (4 * HZ)) % 4]
const partKey = ['axle', 'sail']
const pumpWork = 8 * HZ * 2
export const grindWork = 12 * HZ * 2
const recharge = 20 * HZ
export const rationTime = 60 * HZ
export const capacity = 3
// 0 unstarted, positive ticks left, -1 waiting on the bench, -2 picked up.
function bench(s, a) {
  const w = s.wind,
    left = w[partKey[a.i]]
  if (left === -2) return
  const type = steps[a.i + (left === 0 ? 0 : left > 0 ? 2 : 4)]
  return {
    type,
    target: { key: a.key, n: a.n },
    reason: type === 'orderAxle' && !s.wood ? '砍树取一份木料' : '',
    hint:
      left > 0 ? '帮忙就能直接带走' : left < 0 ? '带去麦田' : a.i ? '旧布 · 可先离开' : '木料 × 1 · 可先离开',
  }
}
export function workshop(p) {
  const s = p.night
  if (!s.wind) return
  let nearest = 2.12,
    result
  for (const a of s.district.homes) {
    const d = distance(p.n, a.n) * p.radius
    if (d > nearest) continue
    const req = bench(s, a)
    if (req) {
      nearest = d
      result = req
    }
  }
  return result
}
export function needsWater(s) {
  return s.storm.salted || (s.vale.planted === null && roomForCrop(s.vale))
}
export function fieldJob(s) {
  const w = s.wind
  if (!w) return
  const v = s.vale
  if (!w.pump && w.axle === -2) return w.sail === -2 ? 'fitWind' : 'fitPump'
  if (!w.pump) return
  if (!w.rotor && w.sail === -2) return 'rig'
  if (w.rotor && !s.grid?.cargo && v.load === 'milling' && !w.grinding && w.bags < capacity && !w.folded)
    return 'grind'
  const harvestByHand = !v.worker && stage(v) === 3 && !v.load
  if (w.bags && !w.road && !harvestByHand) return 'provisions'
  if (w.water && needsWater(s)) return 'crank'
}
export function fieldHint(s, type) {
  if (type === 'crank') return s.storm.salted ? '先洗盐 · 井水 × 1' : '浇下一茬 · 井水 × 1'
  if (type === 'grind') return '麦 × 2 · 暂停自动提水'
  if (type === 'provisions') return '疾跑 60 秒'
  if (type === 'fitWind' || type === 'rig') return '自动洗盐、浇水'
  if (type === 'fitPump') return '不用再去石泉'
}
// The second button also lets a full barn hire a worker before taking grain.
export function windSwitch(p) {
  const s = p.night,
    w = s?.wind
  if (!w || s.work || p.swim || !p.grounded) return
  const v = s.vale
  if (w.rotor && distance(p.n, v.field.n) * p.radius < v.field.r + 1.25)
    return { type: w.folded ? 'unfurl' : 'furl', target: v.field, label: w.folded ? '继续转动' : '暂停风力' }
  if (
    !v.worker &&
    !v.noRoute &&
    s.flower &&
    s.storm.status === 'returned' &&
    v.stock >= 2 &&
    !v.load &&
    !s.storm.wet &&
    distance(p.n, v.barn.n) * p.radius < v.barn.r + 1.23 &&
    distance(s.visitor.n, v.door) * p.radius <= 100
  )
    return { type: 'invite', target: v.barn, label: '自动收麦' }
}
function pour(p, emit, auto) {
  const s = p.night,
    w = s.wind
  w.water--
  w.pumped++
  w.lift = 0
  w.spill = HZ * 2
  if (s.storm.salted) {
    s.storm.salted = false
    emit(p, 'flushed', { location: 'field' })
  } else {
    sow(s.vale, s.tide.age)
    if (auto) emit(p, 'watered', { location: 'field' })
  }
}
export function finishWind(p, type, emit) {
  const s = p.night,
    w = s.wind
  switch (type) {
    case 'orderAxle':
      s.wood--
      w.axle = 12 * HZ
      break
    case 'orderSail':
      w.sail = 16 * HZ
      break
    case 'helpAxle':
    case 'takeAxle':
      w.axle = -2
      break
    case 'helpSail':
    case 'takeSail':
      w.sail = -2
      break
    case 'fitPump':
    case 'fitWind':
    case 'rig':
      w.pump = true
      w.rotor = type !== 'fitPump'
      break
    case 'crank':
      pour(p, emit, false)
      break
    case 'grind':
      s.vale.load = null
      w.grinding = grindWork
      break
    case 'provisions':
      w.bags--
      w.road = rationTime
      w.taken++
      break
    case 'furl':
      w.folded = true
      break
    case 'unfurl':
      w.folded = false
      break
  }
}
export function advanceWind(p, emit) {
  const s = p.night,
    v = s.vale
  if (!s.district?.finished || s.district.homes.length !== 2) return
  if (!s.wind) {
    s.wind = {
      axle: 0,
      sail: 0,
      pump: false,
      rotor: false,
      folded: false,
      shaft: 0,
      crankAngle: 0,
      turning: false,
      lift: 0,
      spill: 0,
      water: 2,
      refill: 0,
      pumped: 0,
      replenished: 0,
      grinding: 0,
      bags: 0,
      ground: 0,
      taken: 0,
      road: 0,
    }
    emit(p, 'spark')
  }
  const w = s.wind
  for (const k of partKey)
    if (w[k] > 0 && --w[k] === 0) {
      w[k] = -1
      if (s.work?.type !== (k === 'axle' ? 'helpAxle' : 'helpSail'))
        emit(p, k + 'Ready', { location: k === 'axle' ? 'saw' : 'loom' })
    }
  if (!w.pump) return

  if (w.spill) w.spill--
  if (w.water < 2 && ++w.refill >= recharge) {
    w.water++
    w.replenished++
    w.refill = 0
  }
  w.turning = false
  if (s.work?.type === 'crank') w.crankAngle += (2 * Math.PI * 2) / windTasks.crank[1]
  if (!w.rotor || w.folded) return
  // A repeating breeze in simulation time, never tied to frame rate.
  const calm = still(s.grid)
  if (calm && !s.grid.motor) return
  const torque = calm ? 1 : torqueAt(p.tick)
  if (!calm) w.shaft += torque
  const drive = s.smith?.installed ? 2 * torque : torque
  if (s.smith?.installed) w.extraTurns = (w.extraTurns || 0) + (calm ? drive : torque)
  if (w.grinding) {
    w.grinding = Math.max(0, w.grinding - drive)
    if (!w.grinding) {
      w.ground++
      w.bags++
      emit(p, 'groundMeal', { location: 'field', amount: 1 })
    }
    return
  }
  if (!needsWater(s)) {
    w.lift = 0
    return
  }
  if (s.haven?.outpost?.key === 'cistern' && s.haven.dew >= 30 * HZ && w.water < 2) {
    w.water++
    w.replenished++
    s.haven.dew = 0
    emit(p, 'dewFill', { location: 'field' })
  }
  if (!w.water || s.work?.target.key === 'field') return
  w.turning = true
  w.crankAngle += drive * 0.013
  w.lift += drive
  if (w.lift >= pumpWork) pour(p, emit, true)
}
export function windStop(s) {
  const w = s.wind
  if (!w) return
  const v = s.vale
  if (v.load === 'fresh') return 'barn'
  if (w.axle === 0) return s.wood ? 'saw' : !v.hauled ? 'lodge' : 'saw'
  if (w.sail === 0) return 'loom'
  if (w.axle !== -2) return 'saw'
  if (w.sail !== -2) return 'loom'
  if (!w.rotor) return 'field'
  if (v.load === 'milling') return w.bags === capacity && w.road ? 'mill' : 'field'
  if (s.storm.wet && v.stock <= 4) return s.water ? 'barn' : 'spring'
  if ((w.bags && !w.road) || w.folded || (!v.worker && stage(v) === 3)) return 'field'
  if ((!v.worker && !v.noRoute && s.flower) || v.stock >= 2) return 'barn'
  return 'field'
}
export function windLine(s) {
  const w = s.wind
  if (!w) return
  if (!w.rotor) {
    const state = (t) => (t === 0 ? '待做' : t > 0 ? Math.ceil(t / HZ) + '秒' : t === -1 ? '可取' : '✓')
    return (w.pump ? '手摇井' : '轮轴 ' + state(w.axle)) + ' · 帆 ' + state(w.sail) + ' · 木 ' + s.wood
  }
  const v = s.vale
  const line = w.folded
    ? '已收帆'
    : w.grinding
      ? '磨麦 ' + Math.floor(100 * (1 - w.grinding / grindWork)) + '%'
      : w.spill
        ? '浇灌中'
        : w.lift
          ? '提水 ' + Math.floor((100 * w.lift) / pumpWork) + '%'
          : v.stock >= 6
            ? '仓满'
            : !w.water && needsWater(s)
              ? '等井水'
              : ['待浇', '出苗', '抽穗', '成熟'][stage(v)]
  const bag = v.load
    ? '背麦 2'
    : v.boost
      ? '麦饼 ' + Math.ceil(v.boost / HZ) + 's'
      : w.road
        ? '干粮 ' + Math.ceil(w.road / HZ) + 's'
        : w.bags
          ? '干粮 ' + w.bags
          : '井水 ' + w.water
  return line + ' · 仓 ' + v.stock + '/6 · ' + bag
}
export function windMemo(s) {
  const w = s.wind
  if (!w) return ''
  if (!w.rotor)
    return '木匠用一份木料车轮轴，织娘用旧布缝帆。两家可以同时开工。回去取件或留下帮忙，带到田边架井。只有轮轴也能先手摇提水。'
  return (
    '浅井存两份水，每 20 秒回一份，仓满停浇。请采花人收麦，或亲自收割。背两捆仓麦到田边磨一袋干粮，石碾优先，收帆也能保留进度。田边存 ' +
    w.bags +
    '/3 袋，随身一袋只在疾跑时消耗。已提水 ' +
    w.pumped +
    ' 次，磨好 ' +
    w.ground +
    ' 袋。'
  )
}
