// Optional offline observation aid. No network or path names in the report.
// Event timing cannot show what someone noticed, understood or enjoyed.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Journey } from '../src/landing/journey.js'
import { create } from '../src/land/world.js'
import { landfall } from '../src/landing/surface.js'
import { endTitles } from '../src/landing/ark.js'
import { tasks } from '../src/landing/night.js'
import { HZ } from '../src/landing/walk.js'

export function observations(data) {
  const map = create(data.seed, 'survival')
  const g = Journey.read(data, landfall(map), map, data.seed)
  const ending = g.p.night?.launch?.result
  const done = g.p.events.filter((e) => Object.hasOwn(tasks, e.type) || e.type === 'dawn')
  const seconds = (e) => (e ? (e.tick / HZ).toFixed(1) + ' 秒' : '没有记录')
  const when = (type) => seconds(g.p.events.find((e) => e.type === type))
  const first = done[0]
  const f = g.p.night?.storm,
    w = g.p.night?.wind,
    smith = g.p.night?.smith
  const approaches = [
    ...new Set(done.filter((e) => ['hoist', 'ferry', 'rinse'].includes(e.type)).map((e) => tasks[e.type][0])),
  ]
  return [
    '地面模拟时间从落地起算，暂停和降落动画不计时。',
    '首个完成的互动　' +
      (first ? tasks[first.type === 'dawn' ? 'sleep' : first.type][0] + '　' : '') +
      seconds(first),
    '前五分钟完成的动作　' + done.filter((e) => e.tick <= 300 * HZ).length + ' 次',
    '摸桩　' + when('rings') + '　翻贝壳　' + when('shell') + '　听到往事　' + when('memory'),
    '实际完成的办法　' + (approaches.join('、') || '没有记录'),
    ...(f
      ? [
          '大潮预警　' + when('swell') + '　开始涨水　' + when('secondRise'),
          '加固粮仓　' + when('shoreUp') + '　再升一层　' + when('jackUp') + '　绑浮木　' + when('lash'),
          '空手升旗　' + when('beacon') + '　带粮升旗　' + when('provision') + '　补粮　' + when('restock'),
          '离村　' +
            when('inland') +
            '　受困　' +
            when('isolated') +
            '　解缆　' +
            when('launch') +
            '　到达　' +
            when('ashore'),
          '热粥　' + when('supper') + '　清泉　' + when('comfort') + '　回村　' + when('homeAgain'),
          '记录结束时　仓中 ' +
            g.p.night.vale.stock +
            ' 捆　备粮 ' +
            f.stock +
            ' 捆　湿麦 ' +
            f.wet +
            ' 捆　损失 ' +
            f.lost +
            ' 捆',
        ]
      : []),
    ...(g.p.night?.district?.homes || []).map((a) => {
      const log = g.p.events.filter((e) => e.location === a.key && Object.hasOwn(tasks, e.type))
      return (
        (a.i ? '织娘' : '木匠') +
        '　' +
        (log.map((e) => tasks[e.type][0] + ' ' + seconds(e)).join('　') || '没有记录') +
        '　到达 ' +
        when(a.i ? 'weaverSafe' : 'carpenterSafe')
      )
    }),
    ...(w
      ? [
          '手摇井　' +
            when('fitPump') +
            '　风帆井　' +
            when(w.pump && g.p.events.some((e) => e.type === 'fitPump') ? 'rig' : 'fitWind') +
            '　第一袋干粮　' +
            when('groundMeal'),
          '井水补入 ' +
            w.replenished +
            '，提取 ' +
            w.pumped +
            '，剩余 ' +
            w.water +
            '。干粮磨好 ' +
            w.ground +
            '，取走 ' +
            w.taken +
            '，剩余 ' +
            w.bags +
            '。',
        ]
      : []),
    ...(smith
      ? [
          '第一处锈壳　' + when('prospect') + '　点火　' + when('fireOre') + '　出铁　' + when('bloom'),
          '锻镐　' + when('makePick') + '　换斧刃　' + when('edgeAxe') + '　田边换轮　' + when('mountCog'),
          '已采铁矿 ' +
            Object.values(smith.taken).reduce((a, b) => a + b, 0) +
            '，背筐 ' +
            smith.ore +
            '，开炉 ' +
            smith.loads +
            ' 次，烧木料 ' +
            smith.fuel +
            '，存铁 ' +
            smith.stock +
            '。',
        ]
      : []),
    ...(g.p.night?.grid
      ? [
          '转子　' + when('armature') + '　接通山脊　' + when('link') + '　首趟运麦　' + when('delivery'),
          ...g.p.night.grid.history.map(
            (a) =>
              '守夜 ' +
              a.watch +
              '　' +
              (a.read ? '已测风' : '未测风') +
              (a.relayed ? ' · 织娘接力' : '') +
              '　' +
              (a.arrived ? '归港' : '折返') +
              '　' +
              (a.dry ? '仓干' : '湿麦 ' + a.wet + ' 捆') +
              '　引航 ' +
              (a.signal / HZ).toFixed(1) +
              ' 秒',
          ),
        ]
      : []),
    ...(ending?.repairs != null
      ? [
          '浮台抢修 ' +
            ending.repairs +
            ' 次' +
            (ending.help ? ' · 木匠加固' : '') +
            (ending.source ? ' · ' + ending.source : '') +
            (ending.gear ? ' · ' + ending.gear : ''),
        ]
      : []),
    ...(ending
      ? [
          '最后一次发射　' +
            endTitles[ending.kind] +
            '　' +
            (ending.extreme ? '急潮' : '长潮') +
            '　同船 ' +
            (ending.saved.join('、') || '无人') +
            '　留下 ' +
            (ending.left.join('、') || '无人') +
            '　种穗 ' +
            (ending.seed ? '已保留' : '未带走'),
        ]
      : []),
    '地面时长　' + seconds(g.p),
    '请另记玩家亲口说出的发现、猜想、依据、第二次尝试和离开的原因。',
  ].join('\n')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw Error('需要一份本地导出的足迹 JSON')
  console.log(observations(JSON.parse(readFileSync(process.argv[2], 'utf8'))))
}
