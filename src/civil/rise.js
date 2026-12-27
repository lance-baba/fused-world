import { metropolis } from './metro-ui.js'
import {
  isShop,
  isWork,
  usesCrew,
  productionText,
  landmark,
  works,
  stages,
  cityGoal,
  projectStatus,
} from './industry.js'
import { command, tick, restore, warning, crest, gates, onset } from './sim.js'
import {
  homeKey,
  stars,
  rim,
  plinthCost,
  planets,
  phase,
  eras,
  atBlock,
  catalog,
  supply,
  dock,
  canPlace,
  ceiling,
  launchNeed,
  discoveries,
  residents,
  candidates,
  findPlot,
  snap,
  neighbour,
  plotPrice,
  sill,
  platform,
  distance,
} from './frontier.js'
import { floor as ground } from './pilot.js'
import { land } from './land.js'
import { topOf, yawOf } from './skyline.js'
const { floor, ceil, min, max } = Math
export const button = (id, t, hot = false) =>
  '<button data-id="' + id + '" class="' + (hot ? 'hot' : '') + '">' + t + '</button>'
const b = button
const hint = (a, t) => '<strong>' + a + '</strong><small>' + t + '</small>'
const delta = (x) => (x > 0 ? '+' : '') + x.toFixed(1)
export function readCities(store) {
  const slots = []
  for (let i = 0; i < planets.length; i++)
    try {
      const g = restore(store.getItem(homeKey + i))
      if (g.city?.planet === i) slots[i] = g
    } catch {}
  return slots
}
export const entry = (has) =>
  '<button data-id="rise" class="enter">✦ ' + (has ? '继续建城' : '文明崛起') + '　›</button>'
export const setView = (g, n, r = 167, angle = 0.26, pitch = 0.66) => {
  if (!g.drone) command(g, 'fly')
  Object.assign(g.d, { x: n.x, z: n.z, range: r, yaw: angle, pitch, vx: 0, vz: 0, framed: null })
}
export const aimCity = (g) => {
  if (!g.city || !g.drone || g.d.z >= -134) return
  const { framed, x, z } = g.d
  if (framed && framed.x === x && framed.z === z) return framed.y
  return max(g.level, land(x, z)) + 10
}
// Score the visible width as well as the centre ray. A tower cutting across
// the lower half of the aperture should lose to a slightly more oblique shot.
// This runs once when the user picks a district, never during free camera use.
export function frameDistrict(g, n) {
  const c = g.city,
    gate = n.kind === 'arch',
    base = gate ? yawOf(n) : 0.29
  const y = platform(c, n) + (gate ? 22 : topOf(c, n) * 0.5)
  const range = gate ? 86 : isWork(n.kind) ? max(108, topOf(c, n) * 1.62) : 92,
    half = gate ? 17 : 10
  let best
  for (const pitch of [0.23, 0.39, 0.57, 0.75, 0.94])
    for (const side of [0, Math.PI]) {
      for (let j = -4; j <= 4; j++) {
        const yaw = base + side + j * 0.15,
          dx = -Math.sin(yaw),
          dz = -Math.cos(yaw)
        const far = range * Math.cos(pitch),
          slope = Math.tan(pitch)
        let cost = Math.abs(j) * 0.34 + Math.abs(pitch - (gate ? 0.23 : 0.39)) * 6 + side * 0.08
        for (const a of c.nodes)
          if (a !== n) {
            const x = a.x - n.x,
              z = a.z - n.z
            const d = x * dx + z * dz
            if (d <= 0 || d > far + 12) continue
            const gap = Math.abs(x * dz - z * dx)
            const width = half * max(0, 1 - d / far)
            const cover = 12 + width - gap
            if (cover <= 0) continue
            const h = platform(c, a) + topOf(c, a) + (a.kind === 'wind' ? 11 : 4)
            cost += cover * max(0, h - (y + max(0, d - 9) * slope - width))
          }
        if (best && cost >= best.cost) continue
        for (let u = 12; u < far + 5; u += 7)
          cost += 20 * max(0, land(n.x + dx * u, n.z + dz * u) + 6 - y - u * slope)
        if (!best || cost < best.cost) best = { cost, pitch, yaw }
      }
    }
  setView(g, n, range, best.yaw, best.pitch)
  g.d.framed = { x: n.x, z: n.z, y }
}
export const blueprints = (slots) => [...new Set(slots.flatMap((g) => g?.city.legacy.skills || []))]
export function inspectAt(g, p) {
  const c = g.city
  const n = atBlock(c, snap(c.planet, p))
  return n || c.nodes.find((a) => distance(a, p) < 16)
}
export function design(g, kind, point) {
  const options = candidates(g, kind)
  const plot = point ? findPlot(g.city.planet, snap(g.city.planet, point)) : options[0]
  return { kind, plot, options, sites: null, turn: 0, invalid: canPlace(g, kind, plot || { q: 0, r: 0 }, true) }
}
export function showSurvey(g, d) {
  if (!d.plot) return
  // Looking down makes the guidance marks line up with the ground.
  setView(g, d.plot, d.kind === 'infill' ? 372 : d.sites ? 204 : 138, 0.06, 1.13)
}
export function walk(g, n) {
  if (!n) return
  const c = g.city
  const next =
    c.nodes.find((b) => b !== n && b.on && b.kind === 'home' && neighbour(n, b)) ||
    c.nodes[n.parent] ||
    c.nodes.find((b) => b !== n && neighbour(n, b))
  const exit = next ? Math.atan2(next.x - n.x, next.z - n.z) : 0.22
  const yaw = exit - 1.52
  const x = n.x + rim * Math.sin(exit),
    z = n.z + rim * Math.cos(exit)
  const y = ground(g, x, z)
  if (y < g.level) return '广场进水，退水后再去'
  if (g.drone) command(g, 'fly')
  Object.assign(g.p, {
    x,
    z,
    y: y + 0.38,
    yaw,
    angle: yaw,
    pitch: 0.16,
    vy: 0,
    vx: 0,
    vz: 0,
    swim: false,
    grounded: false,
    range: 6.82,
  })
  return ''
}
// Run both branches with the live tick function, only on explicit request.
// No thumbnails, saved references or temporary scene edits enter the real timeline.
export function compareWorks(g, order) {
  if (!g.mine) return { error: '请先选定主控塔' }
  const project = (choice) => {
    const branch = JSON.parse(JSON.stringify(g))
    if (choice) {
      const error = command(branch, 'city', choice)
      if (error) return { error }
    }
    // Keep the union of future wet roofs separate from the peak count in
    // the report. A flood can recede on one bank before hitting the other.
    const wet = order?.op === 'train' ? new Uint8Array(branch.city.nodes.length) : null
    let lowest = branch.city.live
    while (branch.wave === g.wave) {
      tick(branch, null)
      lowest = min(lowest, branch.city.live)
      if (wet && branch.city.last === branch.tick)
        for (let i = 0; i < wet.length; i++) if (branch.city.nodes[i].wetNow) wet[i] = 1
    }
    return { ...branch.report[0], lowest, wet }
  }
  const after = project(order)
  if (after.error) return after
  const before = project()
  return { before, after }
}
export function cityEvent(g, v = null) {
  const c = g.city,
    oldTier = c.industry.tier,
    rank = c.industry.rank,
    moved = c.moved,
    old = c.offline,
    lv = phase(c),
    s = floor(c.science),
    job = g.job,
    w = g.wave,
    prog = c.progress
  const before = g.clock - onset(g)
  tick(g, v)
  if (w !== g.wave) {
    const r = g.report[0]
    return (
      '第 ' +
      w +
      ' 汛结束 · ' +
      (r.off ? '淹 ' + r.off + ' 区' : '新区无积水') +
      ' · 转移 ' +
      r.moved +
      ' 户 · 安置 ' +
      r.aid +
      ' 粮' +
      (r.kits ? ' · ' + r.kits + ' 餐包' : '')
    )
  }
  if (job && !g.job) return '水工完工 · 可以预演下一次洪峰'
  if (rank !== c.industry.rank) return '城市晋级 · ' + stages[rank][0] + ' · 仓容提升'
  if (oldTier !== c.industry.tier)
    return (
      works[landmark(c).kind][0] + (oldTier === 2 ? '落成 · 全城生效' : ' · 第 ' + (oldTier + 1) + ' 期建成')
    )
  if (!moved && c.moved) return '居民转往主控塔 · 退水通电后陆续回家'
  if (old < c.offline) return '城区断联 · 点暗色街区查看'
  if (old > 0 && !c.offline) return '街区全部复工'
  if (prog < 120 && c.progress >= 120) return '星门储能已满'
  if (lv !== phase(c)) return '城市成长 · ' + eras[phase(c)]
  if (
    Object.entries(discoveries).some(([k, d]) => !c.skills.includes(k) && s < d[1] && c.science >= d[1]) &&
    c.nodes.some((n) => n.on && n.kind === 'lab')
  )
    return '有新科技可以研究'
  const t = g.clock - onset(g)
  if (before < -8 && t >= -8) return '洪水将至 · 留意低地'
  if (before < 48 && t >= 48) return '主峰逼近 · 检查能源网络'
  if (!prog && c.progress > 0) return '星门正在充入余电'
  return ''
}
export function jumpCity(g, until = null) {
  if (!g.mine) return ''
  for (let i = 0; i < 600; i++) {
    const event = cityEvent(g)
    if (event) return event
    if (until?.()) return '物资备齐'
  }
  return '已推进 30 秒'
}
export const grantable = (g, k) =>
  !g.city.skills.includes(k) &&
  g.city.science >= discoveries[k][1] &&
  g.city.nodes.some((n) => n.kind === 'lab' && n.on)
const count = (c, kind) => c.nodes.filter((n) => n.kind === kind).length
export function advice(g) {
  const c = g.city
  if (c.shield) return '防潮屏障 · 还剩 ' + c.shield + ' 秒'
  if (c.industry.active && !c.flooded) {
    if (c.offline && c.power < c.demand) return '电力紧张 · 产业 → 调度，可以先保住宅'
    if (c.debt) return '还需安置粮 ' + c.debt + ' · 靠水建穹田'
    if (g.stores < 4) return '暂缓扩张，补充穹田和储粮'
    if (
      c.industry.tier === 3 &&
      c.nodes.length >= 60 &&
      !c.industry.train &&
      warning(g) > 0 &&
      warning(g) <= 32 &&
      count(c, 'depot')
    )
      return '洪峰将至 · 产业 → 班列，可试算加固效果'
  }
  if (c.industry.tier === 3 && !c.flooded) return cityGoal(c)
  if (c.industry.plan && !c.flooded) {
    const n = landmark(c)
    return works[n.kind][0] + ' · ' + projectStatus(g, n)
  }
  if (c.opened && !c.flooded)
    return c.nodes.length < 24 ? '成片扩到 24 区 · 解锁地标工程' : '进入产业，选择一座城市地标'
  if (c.flooded && c.refuge) return c.refuge + ' 户避险 · 点受淹街区垫高地基'
  if (c.flooded) return c.flooded + ' 区受淹 · 建潮墙保护周围六区'
  if (c.demand > c.power && g.charge < 40) return '电力不足 · 建风塔或让工厂休眠'
  if (c.debt) return '还需安置粮 ' + c.debt + ' · 靠水建穹田'
  if (!count(c, 'garden') || g.stores <= 5) return '靠水建穹田 · 迁入和安置都需要粮'
  if (!count(c, 'home')) return '把云庭建在穹田旁 · 居民会更快迁入'
  if (!count(c, 'mill')) return '矿脉上建铸造厂，加快开采'
  if (!count(c, 'lab')) return '把研究院建在铸造厂旁，解锁科技'
  if (!count(c, 'levee') && !g.wall && !g.job && warning(g) < 50)
    return '来水 ' + crest(g) + ' 米 · 预演或给低地建潮墙'
  if (c.skills.length < 2 && Object.keys(discoveries).some((k) => grantable(g, k)))
    return '选择一项科技 · 改变全城'
  if (residents(c) < 36 && count(c, 'home') * ceiling(c) + 4 < 36) return '扩建云庭，或研究垂直城市'
  if (phase(c) < 2) return '都会 · ' + residents(c) + '/36 户　科技 ' + c.skills.length + '/2'
  if (!dock(c)) return '已能建星门 · 预留 84 石'
  return launchNeed(g) || '窗口开启 · 点亮星门'
}
const badges = (c) => (c ? '★'.repeat(stars(c)) + '☆'.repeat(3 - stars(c)) : '')
export function cityMenu(g) {
  const c = g.city
  return (
    '<strong>' +
    planets[c.planet].name +
    '　/　' +
    eras[phase(c)] +
    '</strong><small>自动保存 · 各星球独立建设</small>' +
    b('rehearse', '240 区演练 · 第七汛') +
    '<p>' +
    badges(c) +
    '　星章' +
    (c.legacy.best ? ' · 最快 ' + c.legacy.best + ' 秒' : '') +
    '<br>启航 · 首次开启星门<br>守护 · 开门前没有转移或安置损耗<br>自立 · 不带蓝图、不筑坝开门。可以开渠。<br>星章可分次获得，重建仍保留。</p>' +
    '<p>先落主控塔，连着它建城。点地块换位置，金色菱形表示选址加成。点已建街区可以回收或停机。沿海多粮，低地易淹，断电时沿着亮线找断点。</p>' +
    '<p>一户迁入用一粮。铸造厂产石，研究院提供科技。优先给穹田和住宅供电。潮墙保护相邻六区。选址时点试算，对比本汛淹水和安置。房屋泡水八秒后居民转往主控塔，恢复供电和粮食后回家。点建筑可花 20 石垫高六米。缺少的安置粮会从丰收中补足。</p>' +
    '<p>36 户和两项科技解锁星门。守到第二汛退水，用余电蓄满 120 能，备 12 粮。' +
    ['晴川需要 36 户联网。', '赤砾还需 48 户联网，两座矿脉铸造厂运行。', '霜潮还需 44 户联网，三座风塔运行。'][
      c.planet
    ] +
    '开门后可带一项蓝图去下一星球。</p>' +
    g.report
      .slice(0, 3)
      .map(
        (r) =>
          '<small>第 ' +
          r.wave +
          ' 汛 · 水位 ' +
          r.peak +
          ' 米　受淹 ' +
          r.off +
          ' 区　转移 ' +
          r.moved +
          ' 户　安置 ' +
          r.aid +
          ' 粮' +
          (r.kits ? ' · 用掉 ' + r.kits + ' 餐包' : '') +
          '</small>',
      )
      .join('') +
    '<p>建城 → 成片，旋转七区图纸。铸造厂供矿，合金炉炼料，晶片厂制芯。货运站加快周边生产，每汛可派一班车。建满 60 区，可在货运站改造两圈内的防洪或储能设施，同类不叠加。产业里可以试算三种用电和排班顺序。</p>' +
    '<p>本星只能完成一座地标。三期建设需要 60、88、120 户联网。竣工后挑战 60、120、200 区，暴雨中全城运行 30 秒，电粮收支持平或有余，存粮至少 12，无安置欠款。每汛最多晋级一次。</p>' +
    '<small>历次竣工 · ' +
    (Object.keys(works)
      .filter((k, i) => c.legacy.monuments & (1 << i))
      .map((k) => works[k][0])
      .join('、') || '暂无') +
    '　最高 ' +
    (stages[c.legacy.rank - 1]?.[0] || '尚未晋级') +
    '</small>' +
    (g.mine ? b('panorama', '俯瞰全城') : '') +
    b('worlds', '星图') +
    b('leaveCity', '返回原世界') +
    b('view', '净景') +
    b('resetCity', '重建本星') +
    b('more', '继续', true)
  )
}
export function cityHud(g, tool, desk, slots, held) {
  const c = g.city,
    p = planets[c.planet]
  const t = warning(g),
    forecast = t > 0 ? ceil(t) + ' 秒' : g.level.toFixed(1) + ' m'
  const info = hint(
    p.name + ' · ' + (stages[c.industry.rank - 1]?.[0] || eras[phase(c)]),
    g.mine ? '第 ' + g.wave + ' 汛 ' + forecast + (held ? ' · 暂停' : '') : '文明崛起',
  )
  const nav = g.mine
    ? b('ledger', '石 ' + floor(g.stock) + '　粮 ' + g.stores) +
      b('ledger', '电 ' + floor(g.charge)) +
      b('census', residents(c) + ' 户 · ' + c.nodes.length + ' 区')
    : ''
  let tools = '',
    actions = '',
    tip = ''
  const back = b('close', '返回')
  const n = desk.plot
  const extra = metropolis(g, tool, desk, b, hint)
  if (extra) return { ...extra, info, nav }
  if (tool === 'worlds') {
    tip = hint('选择建城地点', '各自保存进度 · 已开启的星门可以传送蓝图')
    actions = back
    tools = planets
      .map((f, i) =>
        b(
          'world-' + i,
          f.name +
            '<small>' +
            (slots[i]?.city.legacy.best
              ? badges(slots[i].city)
              : slots[i]?.mine
                ? eras[phase(slots[i].city)] + ' · ' + residents(slots[i].city) + ' 户'
                : '尚未建城') +
            '</small>',
          i === c.planet,
        ),
      )
      .join('')
  } else if (!g.mine && tool !== 'design') {
    tip = hint(p.name + '　/　建立新城', p.hint)
    tools = planets
      .map((f, i) => b('world-' + i, f.name + (slots[i]?.mine ? ' ›' : ''), i === c.planet))
      .join('')
    const transfer = blueprints(slots)
    actions =
      (transfer.length ? b('inherit', desk.inherit ? discoveries[desk.inherit][0] : '不带蓝图') : '') +
      b('rehearse', '240 区演练') +
      b('build-hub', '选择落点', true)
  } else if (tool === 'catalog') {
    tip = '点建筑看实景，再点地面选址'
    tools = Object.entries(catalog)
      .slice(1, 9)
      .map(([k, [name, cost]]) =>
        b(
          'build-' + k,
          name + '<small>' + cost + ' 石</small>',
          (k === 'arch' && phase(c) === 2 && !dock(c)) || (!count(c, 'garden') && k === 'garden'),
        ),
      )
      .join('')
    actions = back + b('factory', '产业') + b('plans', '成片', c.nodes.length >= 5) + b('waterworks', '水工')
  } else if (tool === 'design') {
    const k = desk.kind
    const [, cost, desc] = catalog[k],
      amt = n ? plotPrice(k, n) : cost
    const warning = canPlace(g, k, n, true)
    const bonus =
      n &&
      (k === 'garden' && n.shore
        ? '滨水增产'
        : k === 'wind' && n.y > 11
          ? '高空强风'
          : k === 'mill' && n.ore
            ? '矿脉增产'
            : k === 'home' && c.nodes.some((a) => a.kind === 'garden' && neighbour(a, n))
              ? '邻田加速'
              : '')
    tip = hint(
      catalog[k][0] + '　' + (k === 'hub' ? '点地面换位置' : amt + ' 石') + (bonus ? ' · ' + bonus : ''),
      warning || desc + (n && k !== 'hub' ? ' · ' + n.y + ' 米' : ''),
    )
    actions =
      b(k === 'hub' ? 'close' : isWork(k) ? 'projects' : isShop(k) ? 'factory' : 'catalog', '返回') +
      b('cyclePlot', '换地块') +
      (!warning && k !== 'hub' && g.stock >= amt ? b('trial', '试算') : '') +
      b('construct', !warning && g.stock < amt ? '等石 ' + ceil(amt - g.stock) : '落成', !warning)
  } else if (tool === 'district' && n) {
    const title = catalog[n.kind][0]
    const s = n.wetNow ? '受淹' : !n.enabled ? '休眠' : !n.linked ? '断联' : !n.on ? '缺电' : '运作中'
    let desc = catalog[n.kind][2]
    if (n.kind === 'home')
      desc = n.away
        ? n.away + ' 户避险'
        : n.people +
          ' / ' +
          ceiling(c) +
          ' 户 · ' +
          (c.nodes.some((d) => d.kind === 'garden' && d.on && neighbour(n, d)) ? '邻田迁入' : '普通迁入')
    if (n.kind === 'mill') desc = n.ore ? '矿脉增产' : '未连到矿脉'
    if (n.kind === 'garden') desc = n.shore ? '滨水增产' : '内陆种植'
    if (supply(g, n) > 0) desc = '发电 ' + supply(g, n).toFixed(1) + ' / 秒'
    if (usesCrew(n.kind) && n.on) desc = productionText(g, n)
    if (isWork(n.kind)) desc = projectStatus(g, n)
    if (n.kind === 'arch') desc = c.opened ? '已送出星图' : launchNeed(g) || '可以开启星门'
    tip = hint(title + ' · ' + s, desc + ' · ' + (n.kind === 'hub' ? '高台' : sill(c, n) + ' 米防线'))
    actions = back + b('street', '到街上') + (n.kind === 'hub' ? '' : b('scrap', '回收'))
    if (isShop(n.kind) || ['lab', 'home', 'garden', 'mill'].includes(n.kind))
      tools = b('toggle', n.enabled ? '暂停供电' : '恢复供电')
    if (n.kind === 'depot') tools += b('services', '车站改造')
    if (isWork(n.kind)) tools = b('projects', '工程进度', true)
    if (isWork(n.kind) && c.industry.tier === 3) actions = back + b('street', '到街上')
    if (n.kind === 'arch' && !c.opened) tools = b('openGate', '开启星门', true)
    if (!n.raised && !['hub', 'levee'].includes(n.kind))
      tools +=
        b('raise', '垫高 6 米 · ' + plinthCost + ' 石') + (g.stock >= plinthCost ? b('trial', '试算') : '')
  } else if (tool === 'scrap' && n) {
    tip =
      '回收 ' +
      floor(n.paid * 0.65) +
      ' 石。' +
      (n.people + n.away ? n.people + n.away + ' 户会迁出。' : '') +
      (isWork(n.kind)
        ? '已投材料和施工进度将失去。'
        : n.utility
          ? '附近的改造效果也会消失。'
          : '相邻街区可能断联。')
    actions = b('cancelScrap', '取消') + b('remove', '确认回收')
  } else if (tool === 'science') {
    const k = desk.tech,
      item = discoveries[k]
    tip = hint(item[0] + ' · ' + (c.skills.includes(k) ? '已应用' : item[1] + ' 研究'), item[2])
    tools = Object.entries(discoveries)
      .map(([key, [name]]) => b('tech-' + key, name + (c.skills.includes(key) ? ' ✓' : ''), k === key))
      .join('')
    actions = back + b('learn', '研究 ' + floor(c.science) + ' / ' + item[1], grantable(g, k))
  } else if (tool === 'ledger' || tool === 'census') {
    tip = hint(
      c.live + ' 户联网 · ' + c.offline + ' 区停机' + (c.refuge ? ' · 避险 ' + c.refuge + ' 户' : ''),
      '每秒　石 ' +
        delta(c.metal) +
        '　粮 ' +
        delta(c.grain) +
        '　电 ' +
        delta(c.power - c.demand) +
        '　研究 ' +
        delta(c.study),
    )
    actions = back + b('centre', '回新城') + b('street', '到街上')
    tools = b('science', '科技') + b('waterworks', '水工') + b('worlds', '星图') + b('panorama', '全城')
  } else if (tool === 'waterworks') {
    tip = hint(
      '来水 ' +
        crest(g) +
        ' 米 · ' +
        (g.wall ? '库水 ' + g.pool.toFixed(1) + ' 米' : '河道 ' + g.level.toFixed(1) + ' 米'),
      g.job ? '施工 ' + g.job.done + ' / ' + g.job.cost + ' 石' : '水坝减缓洪峰，开渠将水送进西洼',
    )
    tools = g.job
      ? b('pause', g.pause ? '复运' : '停运') + b('cancel', '撤建')
      : (!g.wall ? b('dam', '筑坝') : '') + (!g.dig ? b('cut', '开渠') : '')
    if (g.wall || g.dig) tools += b('gate', gates[g.gate])
    actions = back + b('centre', '回新城') + b('model', '预演', true)
  } else if (tool === 'triumph') {
    tip = hint(
      p.name + ' · 星门已开启 ' + badges(c),
      '启航' +
        (c.perfect ? ' · 守护' : '') +
        (c.independent ? ' · 自立' : '') +
        '　最快 ' +
        c.legacy.best +
        ' 秒',
    )
    actions = b('close', '继续经营') + b('worlds', '前往下一星球', true)
  } else if (!g.drone) {
    actions = b('jump', '跳跃') + b('jet', '喷射') + b('centre', '回新城')
  } else {
    tip = advice(g)
    tools =
      (c.shield || !c.skills.includes('surge') || c.used ? '' : b('screen', '防潮 −28 电')) +
      (c.opened ? b('worlds', '星图') : dock(c) && !launchNeed(g) ? b('openGate', '开启星门', true) : '') +
      (distance(g.d, c.nodes[0]) > 140 ? b('centre', '回新城') : '')
    actions =
      b('waterworks', '水工') +
      b('science', '科技 ' + floor(c.science)) +
      (c.nodes.length >= 5 ? b('industry', '产业') : '') +
      b('catalog', '建城', true)
  }
  if (desk.trial && ['design', 'district'].includes(tool)) {
    const { before: a, after: b } = desk.trial
    tip = hint(
      (tool === 'district' ? '垫高' : catalog[desk.kind][0]) +
        '前后 · 本汛受淹 ' +
        a.off +
        ' → ' +
        b.off +
        ' 区',
      '转移 ' + a.moved + ' → ' + b.moved + ' 户　安置 ' + a.aid + ' → ' + b.aid + ' 粮',
    )
  }
  return { info, tip, nav, tools, actions }
}
