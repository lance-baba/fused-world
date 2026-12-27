import { command, tick } from './sim.js'
import { catalog, patterns, maxBlocks, neighbourhood, zones } from './frontier.js'
import {
  quarryCap,
  utilities,
  serviceArea,
  priceText,
  shops,
  works,
  policies,
  policyNotes,
  landmark,
  projectStatus,
  projectReady,
  materials,
  runs,
  cityGoal,
  stages,
  usesCrew,
  bottleneck,
  period,
} from './industry.js'
const { floor, ceil } = Math
const designNotes = {
  town: '3 座云庭、2 座穹田、风塔和食坊',
  park: '货运站居中 · 邻接采矿、炼制、制芯和研究',
  infill: '优先利用附近余地',
  coast: '潮墙居中 · 风塔与穹田各两座、食坊和光场',
}
export function setPattern(g, desk, plot) {
  const p = neighbourhood(g, desk.kind, plot, desk.turn)
  Object.assign(desk, { plot, sites: p.sites || [], cost: p.cost, score: p.score, invalid: p.error || '' })
}
export function startPattern(g, desk, k) {
  if (k === 'infill' && !g.city.skills.includes('line')) return '先研究磁轨输电，可跨空地补建'
  const options = zones(g, k)
  if (!options.length)
    return g.city.nodes.length < 5
      ? '先建五个街区'
      : g.city.nodes.length > maxBlocks - 7
        ? '还剩不到七个街区 · 可补建或单独选址'
        : '需要连着城区的七块空地'
  Object.assign(desk, { kind: k, options, turn: 0 })
  setPattern(g, desk, options[0])
  return ''
}
export function seekPlant(g, k) {
  const found = g.city.nodes.filter((n) => n.kind === k)
  return found.find((n) => !n.on || (usesCrew(k) && bottleneck(g, n))) || found[0]
}
// Pause on the player's actual tick, apply the selected order on a copy,
// and show the next 30s. Shipments expire at the same crest as in play.
export function previewShift(g, arg) {
  const s = JSON.parse(JSON.stringify(g)),
    c = s.city
  if (arg.mode !== c.industry.policy) {
    const reason = command(s, 'city', arg)
    if (reason) return reason
  }
  for (let j = 0; j < 600; j++) tick(s, null)
  const f = c.industry
  return (
    '30 秒后 · ' +
    c.live +
    ' 户联网　粮 ' +
    s.stores +
    '　合金 ' +
    f.steel +
    '　芯片 ' +
    f.chip +
    '　餐 ' +
    f.kits
  )
}
const goods = (f) =>
  '<span class="cargo">' +
  Object.entries(materials)
    .map(([k, label]) => '<span>' + label + ' <b>' + f[k] + '</b></span>')
    .join('') +
  '</span>'
const small = (name, desc) => name + '<small>' + desc + '</small>'
export function metropolis(g, tool, d, b, hint) {
  const c = g.city,
    f = c.industry,
    n = landmark(c)
  const back = b('close', '返回')
  const select = (k, label) => b('build-' + k, small(label, catalog[k][1] + ' 石'))
  const count = (k) => c.nodes.filter((n) => n.kind === k).length
  let tip = '',
    tools = '',
    actions = ''
  if (tool === 'industry') {
    const jam = c.nodes.find((a) => usesCrew(a.kind) && (!a.on || bottleneck(g, a)))
    const advice = jam
      ? catalog[jam.kind][0] + ' · ' + (!jam.on ? '已停机' : bottleneck(g, jam))
      : !count('mill')
        ? '先建铸造厂，矿脉产矿更快'
        : !count('smelt')
          ? '先建合金炉，3 矿炼 2 合金'
          : !count('logic')
            ? '晶片厂用合金和研究点制芯'
            : !count('pantry')
              ? '食坊把余粮做成安置餐包'
              : '点设施可定位 · 暂停晶片厂能留出合金'
    tip =
      goods(f) + hint('矿 → 合金 → 芯片　·　粮 → 餐包', '班组 ' + f.assigned + '/' + f.crews + '　' + advice)
    tools = Object.keys(shops)
      .map((k) => {
        const a = seekPlant(g, k)
        return a
          ? b(
              'seek-' + k,
              small(
                shops[k][0],
                !a.on ? '停机' : k === 'depot' ? '仓容 ' + f.cap : bottleneck(g, a) ? '待工' : '生产中',
              ),
            )
          : select(k, shops[k][0])
      })
      .join('')
    actions =
      back + b('policy', '调度') + b('trains', '班列') + b('projects', '地标', c.nodes.length >= 24 && !n)
  } else if (tool === 'factory') {
    tip = hint('工业街区 · 选设施布置', '矿脉铸造厂供矿 · 住宅每 8 联网户出一班工人')
    tools = Object.keys(shops)
      .map((k) => select(k, shops[k][0]))
      .join('')
    actions = b('catalog', '基础') + b('industry', '生产') + b('projects', '地标')
  } else if (tool === 'policy') {
    const choice = d.mode
    tip = hint(policies[choice] + ' · ' + policyNotes[choice], d.projection || '选一种调度试算未来 30 秒')
    tools = policies
      .map((name, i) => b('mode-' + i, name + (f.policy === i ? ' ✓' : ''), i === choice))
      .join('')
    actions =
      b('industry', '返回') +
      b(
        'change',
        f.cool ? '换班还需 ' + f.cool + ' 秒' : choice === f.policy ? '保持现状' : '执行 · 锁定 30 秒',
        choice !== f.policy && !f.cool,
      )
  } else if (tool === 'utilities') {
    const station = d.plot,
      type = d.service
    const name = utilities[type][0]
    const targets = serviceArea(c, station, type)
    const existing = station.utility
    const effect =
      type === 'dyke'
        ? targets.length + ' 区防线 +8 米'
        : targets.length + ' 处风光发电，共 +' + 4 * targets.length + ' 电'
    const status = existing === type ? '已建成 · 同类不叠加' : priceText(utilities[type][1])
    tip =
      goods(f) +
      hint(
        name + ' · ' + effect,
        status + (existing && existing !== type ? ' · 替换' + utilities[existing][0] : ''),
      )
    tools =
      b('utility-dyke', '分洪堤网', type === 'dyke') +
      b('utility-grid', '储能电网', type === 'grid') +
      b('station', '下一站')
    actions =
      b('industry', '返回') +
      b(
        'upgrade',
        c.nodes.length < 60
          ? '建满 60 区解锁'
          : existing === type
            ? '已建成'
            : existing
              ? '拆旧并改造'
              : '改造此站',
        !existing && c.nodes.length >= 60,
      )
  } else if (tool === 'trains') {
    tip =
      goods(f) +
      hint(
        f.train ? '本汛已发车 · ' + runs[f.train][0] : '一汛一班 · ' + runs[d.run][0],
        !count('depot') ? '先从建城 → 产业，建一座货运站' : runs[d.run][1],
      )
    if (d.trial) {
      const { before: a, after: b } = d.trial
      const delta =
        d.run === 'export'
          ? '即时 +' + Math.min(floor(quarryCap(c) - g.stock), 130) + ' 石'
          : d.run === 'arrivals'
            ? '联网低点 ' + a.lowest + '→' + b.lowest + ' 户'
            : '转移 ' + a.moved + '→' + b.moved + ' 户'
      const markers =
        a.wet.some(Boolean) || b.wet.some(Boolean)
          ? '<br><span style="color:#72f8df">◇ 可保住</span>　<span style="color:#ffae98">● 仍有受淹风险</span>'
          : ''
      tip = hint(
        '本汛试算 · ' + runs[d.run][0] + '　' + delta,
        '峰值淹水 ' + a.off + '→' + b.off + ' 区　餐包 ' + (a.kits || 0) + '→' + (b.kits || 0) + markers,
      )
    }
    tools = Object.entries(runs)
      .map(([k, [title]]) => b('run-' + k, title, k === d.run))
      .join('')
    actions =
      b('industry', '返回') +
      (count('depot') ? b('services', '改造') : '') +
      (!f.train ? b('shipmentTrial', '试算') : '') +
      b('depart', f.train ? '已发车' : '确认发车', !f.train)
  } else if (tool === 'projects') {
    if (n) {
      tip =
        goods(f) +
        hint(
          works[n.kind][0] +
            ' · ' +
            (f.tier === 3 ? '已竣工' : '第 ' + (f.tier + 1) + ' 期') +
            '　' +
            projectStatus(g, n),
          f.tier === 3
            ? cityGoal(c)
            : '三期需 60 / 88 / 120 联网户 · ' + (f.building ? '恢复运转后继续施工' : period(f.tier) + ' 秒'),
        )
      tools = b('seek-' + n.kind, '查看地标') + b('panorama', '全城 ' + c.nodes.length + '/' + maxBlocks)
      actions =
        back +
        b('industry', '产业') +
        (f.tier === 3 || f.building ? '' : b('fund', '投入本期材料', !projectReady(g, n)))
    } else {
      tip = hint('一星一座 · 24 区和 60 户开工', '三期需 60 / 88 / 120 联网户，完工后永久保留')
      tools = Object.keys(works)
        .map((k) => select(k, works[k][0]))
        .join('')
      actions = b('industry', '返回') + b('panorama', '全城 ' + c.nodes.length + '/' + maxBlocks)
    }
  } else if (tool === 'plans') {
    tip = hint('成片规划 · 一次最多七区', '可旋转试摆 · 补建用磁轨接通零散地块')
    tools = Object.entries(patterns)
      .map(([k, [name]]) =>
        b(
          'zone-' + k,
          small(name, { town: '住宅与粮食', park: '制造与研究', coast: '能源防洪', infill: '零散空地' }[k]),
        ),
      )
      .join('')
    actions = b('catalog', '返回') + b('panorama', '俯瞰全城')
  } else if (tool === 'pattern') {
    const shortage = ceil(d.cost - g.stock)
    const sites = d.sites
    const benefit = sites.filter(
      (n) =>
        (n.kind === 'mill' && n.ore) || (n.kind === 'garden' && n.shore) || (n.kind === 'wind' && n.y > 11),
    ).length
    const summary = d.kind === 'infill' ? sites.map((n) => catalog[n.kind][0]).join(' · ') : designNotes[d.kind]
    tip = hint(
      patterns[d.kind][0] + ' · ' + (d.invalid ? '需要换址' : d.cost + ' 石　优势地块 ' + benefit),
      d.invalid || summary,
    )
    actions =
      b('plans', '返回') +
      b('cyclePlot', '换址') +
      b('rotate', '旋转') +
      b('zoneBuild', shortage > 0 ? '等石 ' + shortage : '建 ' + sites.length + ' 区', !d.invalid)
  } else if (tool === 'overview') {
    tip = hint(
      (f.rank ? stages[f.rank - 1][0] : '全城') +
        ' · ' +
        c.nodes.length +
        '/' +
        maxBlocks +
        ' 区　' +
        c.live +
        ' 户联网',
      f.tier === 3 ? cityGoal(c) : '点街区查看 · 拖动转向，双指缩放',
    )
    tools = b('centre', '主控塔') + (n ? b('seek-' + n.kind, '地标') : '') + b('plans', '成片建设')
    actions = back + b('industry', '产业') + b('catalog', '建城', true)
  } else return null
  return { tip, tools, actions }
}
