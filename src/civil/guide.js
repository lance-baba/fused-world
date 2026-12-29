// All directions are derived from the live world. Nothing here issues an order,
// modifies a save, consumes resources or advances simulated time.
import { cargo, ready, remaining } from './voyage.js'
import { catalog, launchNeed, discoveries, residents } from './frontier.js'
import { isShop, landmark, projectStatus, cityGoal } from './industry.js'
import { station } from './ward.js'

export const chapters = {
  valley: '自由建设',
  voyage: '三汛起航',
  city: '文明崛起',
  drill: '第七汛演练',
}
export const chapter = (g, drill) => (drill ? 'drill' : g.city ? 'city' : g.voyage ? 'voyage' : 'valley')
const courses = {
  valley: {
    start: ['第一次降落', '洪水将冲进河谷。派无人机找矿，建坝或开渠保护桥西港。选矿才开始计时。'],
    camera: ['转身与缩放', '单指拖动空白处转动镜头，双指捏合缩放。电脑拖动鼠标，用滚轮缩放。'],
    motion: ['跳跃、喷射与降落', '推满摇杆奔跑。键盘用 WASD、Shift、空格和 F。'],
    swim: ['游泳与上岸', '朝河里走，水过腰会自动划水。找缓岸游回去。'],
    climb: ['攀坡与翻越', '面朝山坡往上推。直壁用喷射，松手后落地补能。'],
    towns: ['三镇协作', '航图选镇，到街上或直接启动。浮仓护粮，索道运石，风轮供电。每汛选一镇。'],
    water: ['筑坝与开渠', '坝能拦水也会淹矿道。渠能分洪也会淹田。先看预演，再定规模。'],
    forecast: [
      '预演与闸门',
      '切换方案，拖时间轴到主峰，比转移户数。返回现场不会下令。开闸泄水，闭闸也会关渠。',
    ],
    supply: ['供电、种粮与排涝', '光伏铺高处，温室耗电产粮，排涝站保护附近港区。设航点可改变运石路线。'],
  },
  voyage: {
    start: ['三汛启航', '先防洪再修船。第三汛需装好机芯，攒满 100 能和 36 份可装船的粮。'],
    power: ['分配能量与排险', '供城保生产，稳流、强流用水充能，并网用电。预演里把时间拖到险情前，再预排开泵。'],
    relief: ['口粮与轨道支援', '看可装船的粮，给居民留足口粮。有限的轨道支援可补粮或补能。'],
    yard: ['船体、机芯与点火', '船坞和水坝共用施工队。水轮适合泄水，光帆适合供电。第三汛才可点火。'],
    retry: [
      '快进、重排与接力',
      '快进停在下个决策点。航图可回到汛前，会覆盖之后的航程。升空后可接力另一条山谷。',
    ],
  },
  city: {
    start: ['从主控塔到新城', '先接通穹田、云庭和电源，再沿亮线扩张。金色菱形是选址加成。'],
    watch: [
      '汛前巡城',
      '红点会受淹，黄点会断联。拖动水位线看避险户数，试垫高和潮墙。青点是保住的街区，确认前不扣石。',
    ],
    blocks: ['管理街区与巡街', '点街区可停机、垫高、回收或到街上。回收前先看哪些邻区会断开。'],
    science: ['研究与防潮', '研究院挨着铸造厂。磁轨跨峡，垂直城市增容，浮升利于浅水，潮汐可开防潮屏障。'],
    water: ['全城防洪', '坝渠分流，潮墙护住一圈。用水工预演看受淹范围，低地可垫高。'],
    zones: ['成片规划', '旋转街区，换址找加成。零散的空地用补建，跨峡先研究磁轨。'],
    factory: ['从矿石到芯片', '铸造厂供矿，合金炉炼合金，晶片厂再用研究制芯片。食坊把余粮做成餐包。'],
    shifts: ['换班与试算', '民生保迁入，重工加快炉厂，备汛保餐包和潮墙。先看 30 秒预测。'],
    train: ['货运班列', '每汛一班。接驳需要空房，出口换石，加固能保护全城。发车前先试算。'],
    station: ['车站改造', '60 区后选货运站。看覆盖的两圈，再选堤网或电网。改造会取代旧设施。'],
    monument: [
      '三期地标与晋级',
      '一星一座。24 区、60 联网户起步，后两期需 88、120 户。完成后还要经受汛期考验。',
    ],
    gate: [
      '星门、星章与传承',
      '攒人口、研究两项科技。建星门后留余电充能。开门后去星图，未建城的星球可带蓝图。',
    ],
    drill: ['240 区实战演练', '在演练里试几种救城方案，比较退水时的转移户数。原城不会被改动。'],
  },
}
export function lessons(mode) {
  if (mode === 'voyage')
    return {
      ...courses.voyage,
      ...Object.fromEntries(
        ['camera', 'motion', 'swim', 'climb', 'towns', 'water', 'forecast', 'supply'].map((k) => [
          k,
          courses.valley[k],
        ]),
      ),
    }
  if (mode === 'city') return { ...courses.city, camera: courses.valley.camera }
  if (mode === 'drill') return { drill: courses.city.drill }
  return courses[mode]
}
const point = (target, text) => ({ target, text })
const win = (text) => ({ text, done: true })
const wait = (held, text) => (held ? point('hold', '点「继续」，让时间流动') : point('', text))
const hasWater = (g) => g.works.some((w) => w.type === 'dam' || w.type === 'cut')
const first = (g) =>
  !g.drone
    ? point('fly', '点无人机，升空找河道和矿脉')
    : !g.scan
      ? point('scan', '点扫描，找出东西两座矿')
      : point('mine0,mine1', '西矿近河道，东矿快。选好才计时')
const pending = (g, held) =>
  g.pause ? point('pause', '运输暂停了，点复运') : wait(held, '等蜂群送石完工，可点上方倍速')
const back = point('close', '先点返回，回到现场')

export function direction(g, topic, ctx = {}, seen = {}) {
  const { tool = '', held = false, drill, desk = {}, bad, relay } = ctx
  const p = g.p,
    v = g.voyage,
    c = g.city
  if (drill) {
    if (g.wave !== drill.wave) return win('退水了！换个方案，比比转移户数')
    if (tool === 'trains')
      return desk.trial
        ? point('depart', '比较转移户数，再确认发车')
        : point('shipmentTrial', '选一班车，试算能救多少户')
    if (tool) return back
    return point('resolveDrill', '可先开防潮屏障，再推演至退水')
  }
  if (topic === 'camera')
    return !seen.turned
      ? point('', '拖动空白处，试着转动镜头')
      : !seen.zoomed
        ? point('', '双指捏合或滚动鼠标滚轮，试试远近')
        : win('镜头已调整好！')
  if (topic === 'drill') return point(g.mine ? 'more' : 'rehearse', '选「240 区演练」，试救一座大城')
  if (topic === 'retry') return point('more', '航图里选回到哪一汛，确认前都能取消')
  if (['motion', 'swim', 'climb'].includes(topic)) {
    if (tool) return back
    if (g.drone) return point('fly', '点落地，回到人物视角')
    if (held) return wait(true)
    if (topic === 'swim')
      return seen.swam
        ? p.grounded
          ? win('上岸了！遇到高岸可以喷射')
          : point('stick', '朝浅滩游，脚碰到底就能走')
        : point('stick', '向深水走，过腰会自动划水')
    if (topic === 'climb')
      return seen.climbed ? win('爬上来了！直壁可长按喷射') : point('stick', '朝陡坡持续前进，会自动攀登')
    if (!seen.jump) return point('jump', '双脚落地后，轻点跳跃')
    if (!seen.jet) return point('jet', '按住喷射飞起来，松手降落')
    return p.grounded || p.swim ? win('着陆成功！停在地面可补充推进剂') : point('', '松开喷射，等角色落地')
  }
  if (topic === 'towns') {
    if (g.relay) return win('协作已启动，下汛可以换一镇')
    const i = tool ? -1 : station(g)
    return i < 0 ? point('more', '打开航图，在三镇里挑一镇') : point('core' + i, '点亮协作台，本汛只能选一镇')
  }
  if (topic === 'forecast') {
    if (seen.preview) return win('已返回现场。可切换闸门再比较')
    if (tool === 'list') return back
    return point(g.drone && (g.mine || g.scan) ? 'model' : 'more', '进预演，换方案，再拖到主峰比较')
  }
  if (c && !g.mine) {
    if (tool === 'worlds') return point('close', '选一颗星，再回到落点界面')
    if (tool !== 'design') return point('build-hub', '先选一颗星，再选主控塔落点')
  } else if (!c && !g.mine) {
    if (!v && topic === 'start') {
      if (!g.drone) {
        if (ctx.desktop) return point('fly', '洪水将从北峡涌来。按 Tab 派无人机找矿筑坝。')
        if (!seen.walk && !g.scan) return point('stick', '洪水将至。点无人机找石料筑坝，也可以先推摇杆探索。')
        return point('fly', '点无人机升空，准备为桥西港筑坝。')
      }
      if (!g.scan)
        return point('scan', ctx.desktop ? '按 E 扫描山谷，找到两岸的石矿。' : '点扫描山谷，找出东西两座石矿。')
      return point('mine0,mine1', '东矿出石快，西矿靠近河道。选定一座矿才开始计时。')
    }
    return first(g)
  }
  if (bad) return point(tool === 'dam' ? 'site' : '', '这里不能建。看下方原因，换个位置')
  if (relay) return point('', '点地面设中转点，绕开险区')
  if (['dam', 'cut', 'pump', 'farm', 'solar'].includes(tool))
    return point(
      'ok',
      tool === 'dam' || tool === 'cut' ? '选好规模，点开工。想先看结果就点预演' : '点干燥平地，位置合适再开工',
    )
  if (c) return cityStep(g, topic, ctx, seen)
  if (!g.drone) return point('fly', '点无人机，回到空中调度')
  if (tool === 'list') {
    if (v && topic === 'power') return point('power', '点上方能量条，安排充能')
    if (v && topic === 'relief') return back
    if (topic === 'supply') return supply(g)
    if (v && (topic === 'yard' || (topic === 'start' && hasWater(g))))
      return point('yard', '打开船坞，检查船体')
    return point('dam,cut', '选水坝拦洪，或开渠分洪')
  }
  if (v) {
    if (tool === 'drop') return point('drop1,drop2', '缺什么补什么，一次只能选一样')
    if (tool === 'power' && topic === 'power' && v.mode && !v.spent && v.at == null)
      return point('testPower', '点对比预演，拖到主峰前试排开泵')
    if (tool === 'power')
      return point(
        'route1,route2,route3',
        topic === 'power' ? '选充能方式。要定时开泵先点对比预演' : '有水用稳流，有余电用并网',
      )
    if (tool === 'cargo') return g.job || cargo(g) >= 36 ? back : point('farm', '粮不够时，点建温室')
    if (tool === 'yard') {
      if (ready(g)) return point('ignite', '已备齐！点火后本次航程结束')
      if (g.job) return back
      if (!v.hull) return point('ship0', '备好 44 石，再修船体')
      if (!v.engine) return point('ship1,ship2', '水多选水轮，电多选光帆')
      return point('close', '船已修好，返回检查粮和能量')
    }
    if (topic === 'power')
      return v.spent || v.at != null
        ? win('泵已安排。预排可在调度里取消')
        : point('power', '点上方能量，看配电和应急泵')
    if (topic === 'relief' && seen.relief) return win('轨道补给已送达')
    if (topic === 'relief')
      return remaining(v)
        ? point('drop', '点轨道支援，看看能补什么')
        : point('cargo', '点上方粮食，查看能装船的数量')
    if (topic === 'yard' || (topic === 'start' && hasWater(g))) {
      if (ready(g)) return point('yard', '进船坞，准备点火')
      if (g.job) return pending(g, held)
      if (!v.engine) return point('yard', '点顶部船坞，修船并安装机芯')
      if (v.fuel < 100 && !v.mode) return point('power', '点中间的能量条，开始给船充能')
      if (cargo(g) < 36) return point('cargo', '点粮食，备够 36 粮才能发射')
      if (v.fuel < 100) return wait(held, '充能要到 100，没增长就换条线路')
      return held ? wait(true) : point('next', '等第三汛再点火，可快进到下一步')
    }
  }
  if (g.job) return pending(g, held)
  if (topic === 'supply') return supply(g, true)
  if (hasWater(g)) return win('水工已完成！点预演，看主峰能否守住')
  return point('list', '点新建工程，先给港口挡洪水')
}
function supply(g, open = false) {
  const k = ['solar', 'farm', 'pump'].find((t) => !g.works.some((w) => w.type === t))
  if (!k) return win('电、粮和排涝都已接入')
  return point(
    open ? 'list' : k,
    { solar: '先在高处铺光伏，避免被淹', farm: '建温室，把电变成粮食', pump: '在桥西港 175 米内建排涝站' }[k],
  )
}

function cityStep(g, topic, { desk = {}, tool = '', held }, seen) {
  const c = g.city,
    f = c.industry
  const has = (k) => c.nodes.some((n) => n.kind === k)
  if (tool === 'design')
    return desk.invalid
      ? point('cyclePlot', '这格不合适，点换地块或点空地')
      : point(
          'construct',
          desk.kind === 'hub' ? '点地面选高地，再落成主控塔' : '看下方加成，满意再落成。缺石可等石',
        )
  if (tool === 'triumph') return point('worlds', '星门已开，去下一颗星可带蓝图')
  if (tool === 'worlds') return point('world-0,world-1,world-2', '选目标星，各星独立保存')
  if (!g.drone)
    return topic === 'blocks' ? win('到街上了！点回新城恢复俯瞰') : point('centre', '点回新城，恢复俯瞰')
  if (topic === 'watch' && seen.watch) return win('会看汛情了！下次也可从街区直接巡城')
  if (topic === 'watch' && c.nodes.length > 1 && (!tool || tool === 'district'))
    return point('watch', '点巡城，拖动水位线看险情。试算不花石')
  if (tool === 'district') return point('street', '点到街上走走，也能在这里调整供电')
  if (tool === 'scrap') return point('cancelScrap', '先看断网影响，想保留就取消')
  if (tool === 'ledger' || tool === 'census') return point('street', '看供需和人口，点到街上巡查')
  if (tool === 'plans' && c.nodes.length < 5) return point('catalog', '成片要先有 5 区，返回基础单独建')
  if (tool === 'plans') return point('zone-town,zone-park,zone-coast,zone-infill', '按需求选一组街区，先试摆')
  if (tool === 'pattern')
    return desk.invalid
      ? point('rotate,cyclePlot', '地块冲突了。旋转或换址')
      : point('zoneBuild', '看好耗石和优势地块，再整片建造')
  if (tool === 'waterworks')
    return g.job
      ? back
      : hasWater(g)
        ? point('model', '对比闸门方案，看受淹街区')
        : point('dam,cut', '拦洪选水坝，给河水让路选开渠')
  if (tool === 'science') {
    if (c.skills.includes(desk.tech)) return point('close', '这项已研究，换一项或返回')
    const cost = discoveries[desk.tech]?.[1] || 0
    return c.science >= cost
      ? point('learn', '确认研究，下方显示需要的研究点')
      : point('close', '还缺 ' + Math.ceil(cost - c.science) + ' 研究点，返回让研究院运转')
  }
  if (tool === 'policy')
    return desk.mode === f.policy
      ? point('mode-0,mode-1,mode-2', '试点另一种班次，看 30 秒预测')
      : f.cool
        ? point('industry', '还在换班，先返回让时间流动')
        : point('change', '看供需变化，满意再执行')
  if (tool === 'utilities' && seen.upgraded) return win('车站改造已生效')
  if (tool === 'utilities')
    return c.nodes.length < 60
      ? point('industry', '先扩到 60 区，再来改造')
      : point('upgrade', '看亮起的覆盖区，选堤网或电网再改造')
  if (tool === 'trains') {
    if (!has('depot')) return point('industry', '先返回产业，建货运站')
    if (topic === 'station') return point('services', '点改造，查看车站覆盖')
    if (f.train) return win('班列已发出，下汛才能再发')
    return desk.trial
      ? point('depart', '看收益和消耗，确定后再发车')
      : point('shipmentTrial', '先选线路，再试算。每汛仅一班')
  }
  if (tool === 'projects') {
    const n = landmark(c)
    if (!n) return point('build-breakwater,build-canopy,build-orbital', '按防洪、粮食或建材选一座地标')
    if (f.tier === 3) return win(cityGoal(c))
    return point(f.building ? 'close' : 'fund', projectStatus(g, n))
  }
  const industrial = ['train', 'station', 'monument', 'shifts'].includes(topic)
  if (
    tool === 'industry' &&
    industrial &&
    (topic === 'monument' || has('depot') || (topic === 'shifts' && f.active))
  )
    return point(
      { shifts: 'policy', train: 'trains', station: 'trains', monument: 'projects' }[topic],
      {
        shifts: '进调度，比较不同班次',
        train: '打开班列，选本汛的线路',
        station: '进班列，再点改造',
        monument: '进地标，查看三期工程',
      }[topic],
    )
  const build = (k) => {
    const label = '建' + catalog[k][0] + ' · ' + catalog[k][2].split(' · ')[0]
    if (tool === 'catalog' || tool === 'factory' || tool === 'industry') {
      if (isShop(k) && tool === 'catalog') return point('factory', '点产业，找到' + catalog[k][0])
      if (!isShop(k) && tool !== 'catalog')
        return point(tool === 'factory' ? 'catalog' : 'close', '先回基础建筑，找' + catalog[k][0])
      return point('build-' + k, label)
    }
    return point('catalog', label)
  }
  if (topic === 'watch' && c.nodes.length === 1) return build('garden')
  if (['zones', 'monument', 'station', 'train', 'shifts'].includes(topic) && c.nodes.length < 5) {
    const kind = ['garden', 'home', 'wind', 'mill'].find((k) => !has(k)) || 'home'
    const step = build(kind)
    return point(step.target, '先建满 5 区 · 还差 ' + (5 - c.nodes.length) + ' 区，选' + catalog[kind][0])
  }
  if (topic === 'train' && !f.train) {
    const missing = ['mill', 'lab', 'smelt', 'logic', 'depot'].find((k) => !has(k))
    if (missing) return build(missing)
  }
  if (topic === 'monument' && c.nodes.length >= 24 && c.live < 60 && !landmark(c))
    return point('census', '先让 60 户联网。查住房、粮食和电力')
  if (topic === 'blocks') return point('census', '点上方户数看居民，或直接点已建街区')
  if (topic === 'water')
    return g.job
      ? pending(g, held)
      : seen.preview
        ? win('已看过推演。低地可用潮墙加固')
        : point('waterworks', '打开水工，查看坝渠与预演')
  if (
    topic === 'zones' ||
    (topic === 'station' && c.nodes.length < 60) ||
    (topic === 'monument' && c.nodes.length < 24)
  )
    return seen.zoned && topic === 'zones'
      ? win('新区落成，点户数查入住情况')
      : tool === 'catalog' || tool === 'overview'
        ? point('plans', '点成片，一次规划多个街区')
        : point('catalog', '打开建城，选择成片扩张')
  if (topic === 'science' || (topic === 'gate' && c.skills.length < 2)) {
    if (!has('lab')) return build('lab')
    if (!has('wind') && !has('sun')) return build('wind')
    if (seen.learned && topic === 'science') return win('研究生效！可在科技里看下一项')
    if (c.skills.length === 4) return win('科技已齐，汛期可用防潮屏障')
    return tool ? back : held ? wait(true) : point('science', '点科技，挑一项适合这颗星的研究')
  }
  if (topic === 'gate') {
    if (c.opened) return win('星门已开启，到星图选择下一颗星')
    if (residents(c) < 36)
      return c.nodes.filter((n) => n.kind === 'home').length < 3
        ? build('home')
        : point('census', '还差 ' + (36 - residents(c)) + ' 户，检查住房、粮食和电力')
    if (!has('arch')) return build('arch')
    const reason = launchNeed(g)
    return reason ? point('', reason) : point('openGate', '点开启星门，前往下一颗星')
  }
  if (industrial) {
    if (topic === 'shifts' && seen.shifted) return win('换班成功！留意供电和仓库变化')
    if (topic === 'train' && f.train) return win('本汛已发车，下汛可以换线路')
    if (topic === 'station' && seen.upgraded) return win('改造完成，覆盖范围内的街区已受益')
    if (!has('depot') && topic !== 'monument' && !(topic === 'shifts' && f.active)) return build('depot')
    if (tool === 'catalog') return point('factory', '点产业，再进入生产')
    return c.nodes.length < 5 && !tool
      ? point('catalog', '进建城，点产业，再点生产')
      : point('industry', '打开产业，查看产线和调度')
  }
  const sequence =
    topic === 'factory'
      ? ['garden', 'home', 'wind', 'mill', 'lab', 'smelt', 'logic', 'pantry', 'depot']
      : ['garden', 'home', 'wind', 'mill']
  const next = sequence.find((k) => !has(k) && !(k === 'wind' && has('sun')))
  if (next) return build(next)
  if (topic === 'factory')
    return f.chip && f.kits
      ? win('芯片和餐包都已入库，可以调班列')
      : held
        ? wait(true)
        : point('industry', '查看停工原因，等芯片和餐包入库')
  return win('新城站稳了！航图里可接着学产业')
}
