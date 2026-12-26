// Optional offline observation aid. No network or path names in the report.
// Event timing cannot show what someone noticed, understood or enjoyed.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Journey } from '../src/landing/journey.js'
import { create } from '../src/land/world.js'
import { landfall } from '../src/landing/surface.js'
import { tasks } from '../src/landing/night.js'
import { HZ } from '../src/landing/walk.js'

export function observations(data) {
  const map = create(data.seed, 'survival')
  const g = Journey.read(data, landfall(map), map, data.seed)
  const done = g.p.events.filter((e) => Object.hasOwn(tasks, e.type) || e.type === 'dawn')
  const seconds = (e) => (e ? (e.tick / HZ).toFixed(1) + ' 秒' : '没有记录')
  const when = (type) => seconds(g.p.events.find((e) => e.type === type))
  const first = done[0]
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
    '地面时长　' + seconds(g.p),
    '请另记玩家亲口说出的发现、猜想、依据、第二次尝试和离开的原因。',
  ].join('\n')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw Error('需要一份本地导出的足迹 JSON')
  console.log(observations(JSON.parse(readFileSync(process.argv[2], 'utf8'))))
}
