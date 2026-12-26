import { RISE2, HIGH2, FALL2, deck, safeBarn } from './surge.js'
import { HZ } from './walk.js'
const states = {
  home: '还在村里',
  watch: '在村里候潮',
  moving: '转移途中',
  adrift: '等你帮忙',
  safe: '已到避难台',
  return: '正在回村',
  returned: '已回村',
}
export function period(f) {
  return f.age < RISE2
    ? '大潮将至'
    : f.age < HIGH2
      ? '涨水'
      : f.age < FALL2
        ? '洪峰'
        : f.done
          ? '退水后'
          : '退潮'
}
export function stormStop(s) {
  const f = s.storm,
    v = s.vale
  if (f.status === 'adrift') return f.done && !s.water ? 'spring' : 'castaway'
  if (!f.done) {
    if (!f.signal) {
      if (!v.load && v.stock >= 2 && f.age < RISE2 && !f.breached) return 'barn'
      return 'haven'
    }
    if (v.load && f.stock < 4) return 'haven'
    if (f.age >= RISE2) return 'haven'
    if (!f.stock && !f.meals && v.stock >= 2) return 'barn'
    if (!safeBarn(f) && f.tier < 2 && v.stock && !f.breached) return 'barn'
    if (!f.raft && f.fieldMax > 0.22) return 'field'
    return 'haven'
  }
  if (f.status === 'safe' && !f.meals) return s.water || v.load ? 'haven' : 'spring'
  if (f.wet && v.stock <= 4 && !v.load) return s.water ? 'barn' : 'spring'
  if (f.salted) return s.water ? 'field' : 'spring'
  if (f.stock && !v.load) return 'haven'
  return ''
}
export function stormLine(s) {
  const f = s.storm,
    v = s.vale
  if (!f.done) {
    const time = f.age < RISE2 ? '起涨 ' + Math.ceil((RISE2 - f.age) / HZ) + ' 秒' : period(f)
    const bag = v.load ? ' · 背麦 2' : ' · 木 ' + s.wood
    return time + ' · 仓 ' + v.stock + ' · 备 ' + f.stock + bag
  }
  if (f.status === 'adrift' || (f.status === 'safe' && !f.meals)) return '送清泉给采花人'
  if (f.wet && !v.load && v.stock <= 4) return '湿麦 ' + f.wet + ' · 带清泉去仓边'
  if (f.salted) return '盐田 · 用清泉洗掉盐壳'
  if (f.stock && !v.load) return '避难台 · 余粮 ' + f.stock + ' 捆可取回'
}
export function stormMemo(s) {
  const f = s.storm,
    v = s.vale
  const guest = '采花人' + states[f.status] + '。'
  const store = '仓里 ' + v.stock + ' 捆，避难台 ' + f.stock + ' 捆。' + (f.meals ? '两捆麦已煮成热粥。' : '')
  if (!f.done) {
    const risk = safeBarn(f)
      ? '粮袋高过了红线。'
      : f.tier === 2
        ? '红线比最高仓底还高，赶快把麦背走。'
        : '仓边每次用两份木料垫高，红线是预计水位。'
    return (
      guest +
      store +
      (f.status === 'adrift'
        ? '游到红旗小筏旁，帮她解缆。'
        : !f.signal
          ? '到避难台升旗，带两捆麦能一起存好口粮。'
          : '') +
      (f.breached ? '仓底进了海水。' : risk) +
      (f.raft ? '浮木已系好。' : f.fieldMax > 0.22 ? '田边用两份木料绑浮木。' : '麦田在高处。') +
      '仓底高 ' +
      deck[f.tier].toFixed(1) +
      ' 米，预计水深 ' +
      f.barnMax.toFixed(1) +
      ' 米。'
    )
  }
  const barn = f.breached
    ? '水进了仓，泡坏 ' +
      f.lost +
      ' 捆。' +
      (f.wet ? '带一壶清泉还能救回 ' + f.wet + ' 捆。' : f.recovered ? '已经洗净救回两捆。' : '')
    : '仓底没进水。'
  return (
    guest +
    (f.status === 'adrift' || (f.status === 'safe' && !f.meals) ? '给她送一壶清泉就能回村。' : '') +
    store +
    barn +
    (f.cropLost ? '这一茬麦子被水冲走了。' : '') +
    (f.salted
      ? s.wind?.pump
        ? '井水可洗盐，再提水播种。'
        : '去石泉装水洗盐，再浇灌播种。'
      : f.brined
        ? '田里的盐已洗掉。'
        : f.raft
          ? '浮田安稳落回原地。'
          : '麦田没有进水。') +
    (f.stock ? '避难台的余粮可以取回。' : '')
  )
}
