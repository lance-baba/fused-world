import { portGoal, portLine } from './shoal.js'
import { projects, extraJob, havenDiary } from './haven.js'
import { arkTasks, arkLine, arkMemo, arkStop } from './ark.js'
import { gridTasks, gridMemo, gridLine, gridStop } from './grid.js'
import { smithTasks, smithMemo, smithLine, smithStop } from './forge.js'
import { windStop, windLine, windMemo, windTasks } from './wind.js'
import { familyStop, familyMemo } from './households.js'
import { period, stormStop, stormLine, stormMemo } from './surge-hud.js'
import { openVale, stage } from './vale.js'
import { CLEAR } from './tide.js'
import { bearing, guide, names, secondaryAction, nearbyAction, notes, tasks, NIGHT, SUNSET } from './night.js'
import { distance } from './surface.js'

const $ = (s) => document.getElementById(s)
const txt = (el, s) => {
  if (el.textContent !== s) el.textContent = s
}
const hide = (el, hidden) => {
  if (el.hidden !== hidden) el.hidden = hidden
}
const labels = {
  wood: '木料',
  fruit: '星莓',
  water: '清泉',
  axe: '手斧',
  cell: '电芯',
  sail: '隔热帆',
  plate: '金属片',
  jam: '烤果酱',
}
function bag(s) {
  return (
    Object.entries(labels)
      .filter(([k]) => s[k])
      .map(([k, v]) => v + ' × ' + Number(s[k]))
      .join('　') || '背囊空空，去坠落舱看看。'
  )
}
function journal(q) {
  if (!q) return ''
  const lines = []
  if (q.memory) lines.push(notes.memory)
  if (q.rings) lines.push(notes.rings)
  if (q.shell) lines.push(notes.shell)
  if (q.carrying) lines.push('把种子送去坡上挂金穗旗的苗床。')
  else if (q.wet) lines.push(q.age >= CLEAR ? '石泉的水能洗掉盐壳。' : '篮子浸了海水，等退潮再看看。')
  else if (q.lifted && q.age < CLEAR) lines.push('种篮吊在高处，退水后会落回原处。')
  else if (q.rings && q.stock)
    lines.push(
      q.age < CLEAR ? '木桩屋左边能背种子，右边的绞盘缺一份木料或电芯。' : '木桩屋里还有种子，可以送到坡上。',
    )
  if (q.grain === 3) lines.push('三束金穗，一袋种子也没浪费。')
  else if (q.beds.length > q.grain) lines.push('苗床已种下 ' + q.beds.length + ' 袋，穗子变金黄就能摘。')
  if (q.lost) lines.push('盐水泡坏了 ' + q.lost + ' 袋种子。')
  return lines.join(' ')
}
function suggestedStop(s) {
  const v = s.vale
  if (v.load) return v.load === 'fresh' ? 'barn' : 'mill'
  if (s.tide.carrying) return 'ridge'
  if (!v.barn && s.wood < 2 && !v.hauled && v.lodge) return 'lodge'
  if (s.tide.wet) return s.water ? 'store' : 'spring'
  if (!v.field) {
    if (!s.tide.grain) return s.tide.beds.length ? 'ridge' : 'store'
    return v.barn ? 'barn' : ''
  }
  if (v.stock >= 2) return 'barn'
  if (v.planted === null && !s.water) return 'spring'
  return 'field'
}
function settlementNote(s) {
  const v = s.vale
  if (v.noRoute) return '采花人走不到田边了。亲手收麦送回仓里，再到风磨坊烤饼。'
  if (v.load)
    return v.load === 'fresh' ? '把刚割的麦子背回粮仓。' : '把仓里的麦子送到风磨坊，热饼能让你跑得更快。'
  if (!v.field)
    return (
      (v.barn
        ? '在粮仓旁 6 到 24 米开田，留出一条小路。开田前可以在仓边收回木料换地方。'
        : '去林场扛木料，或用手斧砍树。点建仓（B），转动镜头选平地，金色木桩表示可以建。') +
      (!s.tide.grain ? '把木桩屋的种子送到坡上，摘一束金穗来开田。' + journal(s.tide) : '')
    )
  return (
    '存麦 ' +
    v.stock +
    '/6 捆，已烤 ' +
    v.baked +
    ' 张饼。' +
    (v.worker ? '采花人帮忙收麦送仓。' : '可以亲手收麦，也可以送采花人一份食物，再到粮仓请她来帮忙。') +
    '每茬用一壶清泉，收两捆麦子。到粮仓取麦，送去风磨坊烤饼。'
  )
}
export function nightHud(title) {
  let preparing = false,
    powered = false,
    destinations = [],
    target = '',
    settled = false,
    automatic = ''
  const build = $('build')
  let showGuide = true
  $('guideMode').onclick = () => {
    showGuide = !showGuide
    txt($('guideMode'), showGuide ? '路标 · 开' : '路标 · 关')
  }
  let prefer = 'pod'
  const aim = $('guide'),
    direction = $('needle'),
    cue = $('cue'),
    action = $('use'),
    name = $('verb'),
    step = $('stepHint'),
    track = $('taskLine'),
    pack = $('pack'),
    options = $('choose'),
    cold = $('cold')
  function toggle() {
    if (settled) {
      const index = (destinations.indexOf(target) + 1) % destinations.length
      target = destinations[index]
      if (target === automatic && index === 0) target = destinations[1]
      return
    }
    prefer = prefer === 'camp' ? 'pod' : 'camp'
    title(prefer === 'camp' ? '泉边搭棚　·　木料 3 份，可留电芯' : '修补舱门　·　木料 1 份，消耗电芯')
  }
  options.onclick = toggle
  const key = matchMedia('(pointer:coarse)').matches ? '' : 'E　'
  function draw(p, map, yaw) {
    const s = p.night
    const job = s.work
    const special = extraJob(p),
      extra = $('extra')
    hide(extra, !special)
    if (special)
      txt(
        extra,
        (key ? 'F　' : '') +
          projects[special.type][0] +
          (special.reason ? ' · ' + special.reason : special.hint ? ' · ' + special.hint : ''),
      )

    const v = s.vale
    settled = openVale(s)
    const f = s.storm,
      alternative = secondaryAction(p, map)
    preparing = !!f && !f.done
    powered = !!s.wind?.rotor
    const suggested =
      settled &&
      (familyStop(s) ||
        (f && (f.status === 'adrift' || (f.status === 'safe' && !f.meals)) && stormStop(s)) ||
        arkStop(s) ||
        gridStop(s) ||
        smithStop(s) ||
        (s.smith?.installed && !s.grid && s.smith.goal && 'vein') ||
        windStop(s) ||
        (f && stormStop(s)) ||
        suggestedStop(s))
    if (f?.status === 'adrift' && !f.done) target = ''
    build.classList.toggle('braces', !!alternative)
    hide(build, !alternative && (!settled || !!v.field || !!job))
    if (settled || s.sea?.here) {
      automatic = suggested
      txt(
        build,
        alternative
          ? (key ? 'B　' : '') + tasks[alternative.type][0] + ' · ' + (alternative.label || '木 2')
          : v.plan
            ? '取消选址'
            : v.barn
              ? '开田'
              : '建仓',
      )
      destinations = [
        ...(s.launch?.chart ? ['pad', 'picker'] : []),
        ...(s.smith ? ['forge', 'vein'] : []),
        ...(f ? ['haven'] : []),
        ...(s.district?.homes || []).map((a) => a.key),
        ...(s.sea ? ['passage'] : []),
        'lodge',
        'store',
        'ridge',
        'spring',
        'barn',
        'field',
        'mill',
        'visitor',
        'pod',
        '',
      ].filter(
        (k) =>
          !k ||
          k === 'passage' ||
          (k === 'vein' && s.smith?.goal) ||
          (k === 'picker' && s.launch?.active) ||
          k === 'haven' ||
          s.district?.homes.some((a) => a.key === k) ||
          s.nodes.some((o) => o.key === k && !s.empty[k]),
      )

      if (!destinations.includes(target)) target = ''
    }
    const near = nearbyAction(p, map)
    const sleep = job?.type === 'sleep'
    $('pad').classList.toggle('asleep', sleep)
    hide(action, sleep || !(job || near))
    if (action.disabled !== !!job) action.disabled = !!job
    const type = job?.type || near?.type
    if (!action.hidden) {
      const hint =
        near?.reason ||
        near?.hint ||
        {
          provision: s.district ? '留下两捆麦 · 通知全村' : '留下两捆麦 · 通知采花人',
          beacon: s.district ? '通知全村往高处走' : '让采花人往高处走',
          restock: '存两捆麦煮粥',
          comfort: '清泉 × 1',
          desalinate: '清泉 × 1',
          rescueGrain: '清泉 × 1',
          launch: '帮她划向避难台',
          raise: '木料 × 2 · 转身选位置',
          furrow: '金穗 × 1 · 自带小路',
          packBarn: '收回木料 × 2',
          irrigate: '清泉 × 1',
          bake: '麦子 × 2',
          collect: f && !f.done ? '可送避难台或去磨坊' : '仓里还有 ' + v?.stock + ' 捆',
          hoist: s.wood ? '用木料 × 1' : '用电芯 × 1',
          ferry: s.tide?.age < CLEAR && !s.tide?.lifted ? '也可到旁边修绞盘' : '背到坡上苗床',
          rinse: '用清泉 × 1',
          share: '星莓 × 1',
          preserve: '烤果酱 × 1',
          pitch: '用掉隔热帆 · 木料 × 2',
          patch: '用掉隔热帆 · 木料和电芯',
          fire: '添木料 × 1',
          sleep: '吃星莓 · 喝清泉',
        }[type] ||
        ''
      txt(name, (job ? '' : key) + tasks[type][0])
      txt(step, job ? '' : hint)
      action.classList.toggle('missing', !!near?.reason)
      track.style.transform = 'scaleX(' + (job ? job.elapsed / job.total : 0) + ')'
    }
    const dest = target || suggested
    const goal =
      portGoal(p) ||
      (dest === 'passage' ? s.sea?.ports[0].jetty : null) ||
      (settled
        ? dest === 'picker'
          ? s.launch.people[0]
          : dest === 'vein'
            ? s.smith.goal
            : dest === 'haven'
              ? f.haven
              : dest === 'castaway'
                ? { key: 'castaway', n: f.evac.n }
                : s.district?.homes.find((o) => o.key === dest) || s.nodes.find((o) => o.key === dest)
        : guide(p, prefer))
    hide(aim, !!s.sea?.passage || !goal || sleep || !showGuide)
    if (goal && !sleep) {
      const d = Math.round(2 * p.radius * Math.asin(Math.min(1, distance(p.n, goal.n) / 2)))
      const a = bearing(p, goal.n) - yaw
      direction.style.transform = 'rotate(' + a + 'rad)'
      const label =
        s.grid?.station && goal.key === 'ridge'
          ? '山坡风标'
          : s.grid?.station && goal.key === 'haven'
            ? '引航灯塔'
            : goal.label || names[goal.key]
      txt(cue, label + (d > 2 ? '  ' + d + ' m' : ''))
    }
    hide(options, !!s.sea?.passage || !!s.sea?.here || (!settled && (!s.axe || !!s.choice)))
    txt(
      options,
      settled ? (target ? '换路标 ⇄' : '自动指引 ⇄') : prefer === 'pod' ? '指引 · 修舱 ⇄' : '指引 · 搭棚 ⇄',
    )
    const chilly = s.warmth < 62 && !s.done
    hide(cold, !chilly)
    if (chilly) txt(cold, '保暖 ' + Math.ceil(s.warmth) + '%')
    hide(pack, sleep || s.done || (!s.axe && !s.water && !s.wood && !s.fruit && !s.plate))
    if (settled) {
      const hint = v.load
        ? '背着麦子 × 2'
        : v.field
          ? ['待浇水', '出苗', '抽穗', '成熟'][stage(v)] + ' · 存麦 ' + v.stock + '/6'
          : '木 ' + s.wood + ' · 金穗 ' + s.tide.grain
      hide(pack, false)
      const urgent = familyStop(s)
      const residents =
        urgent && ['loom', 'saw'].includes(urgent) && f.done
          ? '安家 ' +
            s.district.homes.filter((a) => a.phase === 'settled').length +
            '/' +
            s.district.homes.length +
            ' · 木 ' +
            s.wood +
            (v.load ? ' · 背麦 2' : s.water ? ' · 清泉 ✓' : '')
          : ''
      txt(
        pack,
        residents ||
          (s.smith?.installed &&
            !s.grid &&
            !s.smith.hot &&
            !s.smith.remaining &&
            dest === 'vein' &&
            '发电机转子 · 铁矿 ' + s.smith.ore + '/2') ||
          arkLine(s) ||
          gridLine(s, dest) ||
          smithLine(s, dest) ||
          (s.wind && f.status !== 'adrift' && !(f.status === 'safe' && !f.meals) && windLine(s)) ||
          (f && stormLine(s)) ||
          hint +
            (v.boost
              ? ' · 疾跑 ' + Math.ceil(v.boost / 60) + 's'
              : s.district?.sling && v.load
                ? ' · 轻便背带'
                : ''),
      )
    } else if (!pack.hidden)
      txt(pack, [s.water ? '水 ✓' : '找水', s.fruit ? '果 ✓' : '采果', '木 ' + s.wood].join('　'))
    const line = portLine(p)
    if (line) {
      hide(pack, false)
      txt(pack, line)
    }
    if (s.sea?.here && !alternative) hide(build, true)
    if (s.sea?.passage) {
      hide(build, true)
      hide(action, true)
    }
  }
  return {
    draw,
    reset(s) {
      settled = false
      target = ''
      build.hidden = true
      prefer = s.choice || 'pod'
      for (const el of [aim, action, options, pack, cold]) el.hidden = true
      $('pad').classList.remove('asleep')
    },
    pause(s) {
      txt($('fieldNotes'), havenDiary(s))
      txt(
        $('period'),
        s.storm
          ? s.wind
            ? s.smith
              ? s.grid
                ? s.launch?.chart
                  ? '最后一次发射'
                  : '点亮黑夜 · 山脊电网'
                : '地下的财富 · 石炉'
              : '文明的火种 · 风帆井'
            : '第二场洪水 · ' + period(s.storm)
          : s.done
            ? s.tide?.age >= CLEAR
              ? '第二天 · 潮退'
              : s.tide?.level > 0
                ? '第二天 · 岸边'
                : '第二天 · 清晨'
            : s.age >= NIGHT
              ? '第一夜 · 星光'
              : s.age >= SUNSET
                ? '第一夜 · 黄昏'
                : '第一夜 · 海岸',
      )
      txt(
        $('bag'),
        [
          bag(s),
          s.tide?.carrying ? '种子 × 1' : '',
          s.vale?.load ? '麦子 × 2' : '',
          s.tide?.grain > (s.vale?.spent || 0) ? '金穗 × ' + (s.tide.grain - (s.vale?.spent || 0)) : '',
          s.flower === 'gold' ? '金盏花' : s.flower === 'blue' ? '蓝星花' : '',
        ]
          .filter(Boolean)
          .join('　'),
      )
      txt(
        $('memo'),
        (s.storm &&
          (s.smith
            ? s.grid
              ? arkMemo(s) || gridMemo(s)
              : smithMemo(s) + ' ' + windMemo(s)
            : s.wind
              ? windMemo(s) + ' ' + stormMemo(s)
              : stormMemo(s) + familyMemo(s))) ||
          (openVale(s) && settlementNote(s)) ||
          (s.done && journal(s.tide)) ||
          (s.flower
            ? '采花人认得你了。她送的花别在背囊上。'
            : s.done
              ? s.choice === 'camp'
                ? '泉边的帆棚留住了火种。背囊里多了一份烤果酱，电芯也还在。小路上有一串新脚印。'
                : '用一根木料封住舱门，电芯让暖气撑到了天亮。还有一颗星莓。小路上有一串新脚印。'
              : '先拆舱里的物资，做把手斧。去泉边装水、摘星莓。只有一张隔热帆，修舱用 1 份木料和电芯，搭棚生火共用 3 份木料。点左上方的指引可以换路。'),
      )
    },
    notify(event) {
      const { type, location } = event
      if (
        projects[type] ||
        arkTasks[type] ||
        type === 'skyMail' ||
        gridTasks[type] ||
        type === 'current' ||
        smithTasks[type] ||
        type === 'ironTrail' ||
        windTasks[type] ||
        ['swell', 'joinery', 'weaving', 'tow', 'leadHome', 'packTools', 'packCloth'].includes(type)
      )
        target = ''
      if (type === 'embarked') title(event.name + ' 登船了')
      else if (type === 'reserve') title('调整了仓底留粮，暂停可查看')
      else if (type === 'mountCog') title('铁轮转起来了。再炼一块铁入架，就能做发电机。')
      else if (type === 'onDuty') title('织娘接到晚饭了。到山坡读风标，她能多守十二秒。')
      else if (type === 'priority') title('供电 · ' + event.mode)
      else if (type === 'sampleSky')
        title('约 ' + event.until + ' 秒后停风，持续约 ' + event.duration + ' 秒')
      else if (type === 'dawnGrid')
        title(
          '天亮了 · ' +
            (event.arrived ? '风舟已归' : '风舟折返') +
            ' · ' +
            (event.dry ? '粮仓安全' : '仓闸待修'),
        )
      else if (type === 'landMail' && !event.upgrade) title('风舟平安归港，电池架已满。')
      else if (type === 'collect' && !preparing && powered) title('带去麦田磨干粮，或去风磨坊烤饼。')
      else if (type === 'collect' && preparing) title('背好了两捆麦。去避难台存粮，或去磨坊烤饼。')
      else if (type === 'dawn')
        title(location === 'camp' ? '第二天　·　炉边留了份烤果酱' : '第二天　·　舱里的暖气撑到了天亮')
      else if (type === 'begin' && event.action === 'sleep') title(notes.sleep)
      else if (type === 'prospect') title('锈壳下有 ' + event.left + ' 块铁矿')
      else if (type === 'dig' || type === 'chip')
        title(
          '收进铁矿 × ' +
            event.amount +
            (event.hard
              ? ' · 矿心需要铁镐'
              : event.left
                ? ' · 还剩 ' + event.left + ' 块'
                : ' · 这块岩石已采完'),
        )
      else if (type === 'bloom' && event.saved) title('铁烧红了！留下的炭够再炼一炉')
      else if (type === 'chop') title('收进木料 × ' + event.amount)
      else if (notes[type]) title(notes[type])
    },
  }
}
