// Self contained. This file is the complete dependency graph of the player.
// The host passes a new observation on each turn, never the game or a clock.
const temperaments = {
  scout: { curiosity: 0.94, thrift: 1.18, caution: 0.24, patience: 0.73, people: 0.95 },
  keeper: { curiosity: 0.65, thrift: 0.81, caution: 1.1, patience: 1.14, people: 0.51 },
}
export function newcomer(profile, variation) {
  if (
    !Object.hasOwn(temperaments, profile) ||
    !Number.isInteger(variation) ||
    variation < 1 ||
    variation > 4294967295
  )
    throw Error('试玩偏好无效')
  // Independent variation in attention, reading pace and taste. Never seed this from the world.
  let stream = variation
  function rand() {
    stream = (stream + 0x6d2b79f5) >>> 0
    let z = stream
    z = Math.imul(z ^ (z >>> 15), z | 1)
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61)
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296
  }
  const traits = { ...temperaments[profile] }
  for (const k in traits) traits[k] *= 0.85 + 0.3 * rand()
  const { curiosity, thrift, caution, patience, people } = traits
  const memory = { sites: new Map(), faces: new Map(), warning: null, flood: null, firstRain: null }
  let riskEstimate = 0.1 + 0.52 * caution + rand() * 0.19,
    concern = false,
    scared = false
  // Language choices never consume motion randomness. A different line must
  // not make a player choose a different house.
  const say = (one, two, three) => [one, two, three][(variation + (profile === 'scout' ? 0 : 1)) % 3]
  const spoken = new Set()
  let firstCoat = '',
    firstName = '',
    firstMeeting,
    misses = 0,
    scan = 0,
    rest = 0,
    voiceRest = 0,
    waits = 0,
    needLook = false,
    visitedHome = false,
    recovery = false
  let previous,
    spins = 0,
    looks = 0,
    visits = 0,
    houses = 0,
    probes = 0,
    reconsidered = false,
    followTime = 0,
    person = null,
    activity = '',
    workSeen = false,
    justFinished = false,
    favourite = '',
    followCoat = '',
    focus = 0,
    freshRain = false,
    newSite = false,
    compare = 0,
    lastOrder = null,
    panDir = rand() > 0.5 ? 1 : -1
  const choice = (a) => a[Math.floor(rand() * a.length)]
  function value(c) {
    // Prices and warnings exist only after opening a card. A warning changes
    // the expected cost, while an actual flooded home is much stronger evidence.
    const worry = c.warning ? riskEstimate * (4 + caution * 5) + (concern ? 5 : 0) : 0
    return -c.wood * thrift - worry + (c.warning ? 1.52 * curiosity : 0) + c.taste
  }
  return function decide(o) {
    if (o.turn !== (previous?.turn ?? -1) + 1) throw Error('观察序号错误')
    const can = (op) => o.tools.includes(op)
    const targets = (type) => o.targets.filter((t) => t.kind === type)
    const cite = (...ids) => [...new Set([o.turn, ...ids.filter(Number.isInteger)])]
    function act(op, seconds, note = '', more = {}, from = []) {
      const correction = note.startsWith('认错了')
      if (note && !floodNow && !correction && (voiceRest > 0 || spoken.has(note))) note = ''
      if (note) {
        spoken.add(note)
        voiceRest = choice([1, 2])
      } else voiceRest--
      waits = op === 'wait' ? waits + 1 : 0
      const hold = Math.max(10, Math.round(seconds * 10 * (0.83 + 0.34 * rand()) * (0.82 + 0.18 * patience)))
      previous = { turn: o.turn, op, hold, note, from: cite(...from), ...more }
      return previous
    }
    function wait(s, note, from) {
      return act('wait', s, note, {}, from)
    }
    function back(text = '') {
      return act('back', 1.7, text)
    }
    function shift(op, text = '') {
      const amount = Math.round((32 + rand() * 94) * panDir)
      panDir *= -1
      return act(op, 2.5, text, { dx: amount, dy: Math.round((rand() - 0.5) * 54) })
    }
    function glance() {
      looks++
      return shift(rand() < 0.6 ? 'turn' : 'pan')
    }
    let floodNow = false
    if (o.screen === 'orbit') {
      if (!previous) return wait(1.9)
      const want = curiosity * (spins ? 0.34 : 1.15)
      if (spins < 2 && rand() < want) {
        spins++
        return shift('spin', spins === 1 ? say('咦，能转得动？', '转过去看看。', '背面还有地方吗？') : '')
      }
      return act('land', 3.3, say('河湾……先下去看看。', '先落到这儿吧。', '往河边去。'))
    }
    for (const e of o.news) {
      if (e.type === 'order') {
        misses = 0
        rest = 0
        justFinished = false
        if (lastOrder) {
          scared = !!lastOrder.warning
          concern = false
        }
        workSeen = false
      }
      if (e.type === 'built') {
        visitedHome = false
        houses++
        justFinished = true
        looks = 0
      }
      if (e.type === 'clear' && !concern && scared) riskEstimate *= 0.83
      if (e.type === 'flood') {
        memory.flood = o.turn
        concern = true
        needLook = true
        riskEstimate = 1.45
      }
    }
    if (o.rain && memory.firstRain === null) {
      memory.firstRain = o.turn
      freshRain = true
    }
    floodNow = memory.flood === o.turn
    if (floodNow) {
      freshRain = false
      return wait(2.6, '啊？' + o.news.find((e) => e.type === 'flood').text.split('，')[0] + '了？', [
        memory.warning,
      ])
    }
    if (freshRain) {
      freshRain = false
      if (scared && memory.warning !== null) {
        riskEstimate += 0.26
        return wait(2.8, '刚才说水高了会进屋……要不要搬？', [memory.warning])
      }
      return wait(2.6, say('下雨了。', '咦，天暗下来了。', '雨点都落下来了。'))
    }
    if (o.screen === 'follow') {
      const r = o.resident
      if (concern) return back('先回去看看房子。')
      if (!followTime) {
        followTime++
        const old = memory.faces.get(r.name)
        memory.faces.set(r.name, { turn: o.turn, coat: followCoat, activity: r.activity })
        if (!favourite) {
          favourite = followCoat
          firstName = r.name
          firstMeeting = o.turn
          firstCoat = followCoat
        }
        person = r.name
        activity = r.activity
        if (
          visits > 1 &&
          previous.op === 'follow' &&
          previous.note.includes('这身衣服') &&
          firstName !== r.name
        )
          return wait(3.1, '认错了，是' + r.name + '。', [firstMeeting])
        if (old)
          return wait(
            3.1,
            '又是' +
              r.name +
              '。' +
              (old.activity === '回家' ? '上回碰见时正要回家。' : '上次见到还在' + old.activity + '呢。'),
            [old.turn],
          )
        const remark =
          r.activity === '取水'
            ? '这一趟是去打水呀。'
            : r.activity === '运木'
              ? '原来木头是这么运回来的。'
              : r.activity === '送木料'
                ? '往工地送的？跟一段。'
                : r.activity === '回家'
                  ? '这是要回自己家了？'
                  : r.activity === '伐木'
                    ? '去林子里砍树？'
                    : r.name + '，记住了。'
        return wait(2.8, visits < 3 || rand() < 0.34 ? remark : '')
      }
      const change = activity !== r.activity
      const pickedUp = r.activity === '运木' || r.activity === '提水'
      activity = r.activity
      if (
        followTime < 4 &&
        !justFinished &&
        ((change && pickedUp) || rand() < (people * 1.08) / followTime)
      ) {
        followTime++
        return wait(3.1, change && pickedUp && visits < 3 ? person + '拿到了。再看看要送哪儿。' : '')
      }
      return back()
    }
    if (o.screen === 'plots') {
      if (!o.card && misses > 0 && !scan && can('pan')) {
        scan++
        return act('pan', 2.2, '换一边看看。', { dx: -75, dy: misses % 2 === 1 ? 138 : -135 })
      }
      function leavePlots() {
        misses++
        rest = Math.min(6, misses * 2)
        recovery = true
        return back('先缓缓。')
      }
      const card = o.card,
        pins = targets('lot')
      if (card) {
        const old = memory.sites.get(card.ref)
        memory.sites.set(card.ref, { ...card, taste: old?.taste ?? (rand() - 0.5) * 1.7, turn: o.turn })
        if (card.warning) memory.warning = o.turn
        if (previous.op === 'try') {
          probes++
          if (!old) newSite = true
        }
      }
      const opened = pins.map((p) => memory.sites.get(p.ref)).filter(Boolean)
      // A card stays readable even if it covers its own marker.
      if (card && !opened.some((c) => c.ref === card.ref)) opened.push(memory.sites.get(card.ref))
      const eligible = opened.filter(
        (c) =>
          !c.msg &&
          c.wood <= o.hud.wood &&
          c.water <= o.hud.water &&
          !((concern || memory.flood !== null || o.rain) && c.warning),
      )
      const best = eligible.sort((a, b) => value(b) - value(a))[0]
      const fresh = pins.filter((p) => !memory.sites.has(p.ref))
      const missing = card?.msg?.includes('木料') || card?.msg?.includes('清水')

      const needSafe = concern || memory.flood !== null || o.rain || (card?.warning && caution > 0.7)
      const wantsCheap = !needSafe && thrift > 0.96 && (!best || !best.warning) && houses < 2 && rand() < 0.8
      const inspect = (p) => {
        // A glint of water draws the eye. The cost is still unknown here.
        const distance = Math.hypot(p.x - 500, p.y - 500) / 500
        return (
          (p.byWater ? (needSafe ? -1.2 : wantsCheap ? 1.23 : 0.15) : 0) - distance * 0.84 + rand() * 0.91
        )
      }
      const explore = fresh.map((p) => [inspect(p), p]).sort((a, b) => b[0] - a[0])[0]?.[1]
      function preview(ref, note = '', from = []) {
        return act('try', probes ? 1.95 : 2.8, note, { ref }, from)
      }
      if (!card) {
        if (best && (!explore || rand() < 0.5 || concern))
          return preview(best.ref, concern ? '上次看过这块，离河远。' : '', [best.turn])
        if (explore) return preview(explore.ref)
        const revisit = pins.filter((p) => !concern || !memory.sites.get(p.ref)?.warning)
        if (revisit.length) return preview(choice(revisit).ref)
        return leavePlots()
      }
      if (missing && !best && probes >= 2) return back('料还不够，等他们运回来。')
      if (
        explore &&
        probes < 5 &&
        (!best || probes < compare || (needSafe && best.warning) || (wantsCheap && probes < 3))
      ) {
        let note = ''
        if (probes === 1) {
          if (card.msg) note = card.msg.split('，')[0] + '。换个地方。'
          else if (card.warning)
            note = say('会进水？旁边那块呢？', '这儿便宜，可它说会淹。', '河会涨到这么高吗？')
          else if (card.wood >= 6) note = '得用' + card.wood + '份木头？再找找。'
          else if (!houses)
            note = say('先别动工，我想比一比。', '记住这个价，再看看。', '换块地要用的料也一样吗？')
        }
        return preview(explore.ref, note)
      }
      if (!best) return leavePlots()
      if (best.ref !== card.ref) {
        if (probes > 6) return back()
        return preview(best.ref, !houses ? '还是刚才那儿吧。' : '', [best.turn])
      }
      if (!reconsidered && !houses && newSite && !concern && rand() < 0.26 * curiosity) {
        reconsidered = true
        return back('等一等，我想再看一眼周围。')
      }
      if (!can('confirm')) return back()
      const move = can('move') && (concern || (o.rain && riskEstimate > 0.7))
      if (!card.warning && scared && !move && !card.moved) lastOrder = { ...card, warning: true }
      else lastOrder = card
      const thought =
        card.moved || move
          ? concern
            ? '这回往里搬，离水远些。'
            : '趁还来得及，先搬吧。'
          : houses
            ? ''
            : card.warning
              ? say('省点木头。水应该涨不了那么高吧？', '能省一份是一份。', '就赌河水涨不到这儿。')
              : memory.warning !== null
                ? '多用几根木头，住着踏实点。'
                : '就这里吧。'
      return act(move ? 'move' : 'confirm', 2.25, thought, {}, [memory.warning, memory.flood])
    }
    function browse(note = '') {
      scan = 0
      probes = 0
      newSite = false
      compare = houses ? 1 + Number(rand() < 0.27) : 2 + Number(rand() < 0.62 * caution)
      return act('browse', 2.15, note, {}, [memory.flood])
    }
    if (needLook) {
      const roof = targets('home').find((h) => h.wet)
      if (!roof && can('out')) return act('out', 1.95)
      needLook = false
      if (roof) return act('inspect', 3.8, '', { ref: roof.ref }, [memory.flood])
    }
    if (rest > 0) rest--
    if (concern && can('browse') && !recovery && !rest) return browse('找块稳妥的地方。')
    if (justFinished) {
      justFinished = false
      const roofs = targets('home')
      if (roofs.length && !o.hud.work && (!can('out') || roofs.length === 1)) {
        visitedHome = true
        return act(
          'inspect',
          4,
          houses === 1 ? say('屋顶都盖好了。', '哎，盖起来了！', '比我想的快。') : '',
          { ref: roofs.at(-1).ref },
        )
      }
      return wait(3.2, houses === 1 ? say('屋顶都盖好了。', '哎，盖起来了！', '比我想的快。') : '')
    }
    const peopleHere = targets('person')
    function trail() {
      const interest = (p) =>
        rand() * 0.7 + (p.load ? 1 : 0) + (p.coat === favourite ? 0.55 : 0) - Math.abs(p.x - 500) / 750
      const who = peopleHere.map((p) => [interest(p), p]).sort((a, b) => b[0] - a[0])[0][1]
      followTime = 0
      visits++
      looks++
      followCoat = who.coat
      const recall = visits > 1 && who.coat === firstCoat && firstName
      return act(
        'follow',
        2.3,
        recall
          ? '这身衣服……是' + firstName + '吗？'
          : visits === 1
            ? who.load
              ? say('手里抱着什么？', '这是要送去哪儿？', '等一下，跟上去看看。')
              : say('点一下这个人试试。', '这位走得好急。', '我能跟过去吗？')
            : '',
        { ref: who.ref },
        recall ? [firstMeeting] : [],
      )
    }
    if (recovery) {
      recovery = false
      if (peopleHere.length) return trail()
      return glance()
    }
    if (o.hud.work) {
      if (waits >= 2) {
        if (can('out')) return act('out', 2.1)
        if (peopleHere.length && rand() < 0.63) return trail()
        return glance()
      }
      if (!workSeen && can('site') && (rand() < 0.68 || !peopleHere.length)) {
        workSeen = true
        return act(
          'site',
          3.4,
          houses === 0 ? say('等会儿，怎么还没盖起来？', '得等木头送到吗？', '走近点儿看。') : '',
          { ref: targets('site')[0].ref },
        )
      }
      if (!workSeen && peopleHere.length) {
        workSeen = true
        return trail()
      }
      if (can('out') && previous.op === 'wait' && rand() < 0.23) return act('out', 2.1)
      return wait(3.4)
    }
    if (can('out')) return act('out', 2.6)
    if (!visitedHome && can('inspect') && rand() < 0.33 * curiosity) {
      visitedHome = true
      return act('inspect', 3.9, '', { ref: choice(targets('home')).ref })
    }
    if (!houses && !looks && rand() < 0.47 * curiosity) return glance()
    const enough =
      !memory.sites.size ||
      [...memory.sites.values()].some((c) => c.wood <= o.hud.wood && c.water <= o.hud.water)
    const wander = people * (houses > 0 ? 1.15 : 1.05)
    const ready = looks >= (houses ? 3 : 2) || rand() > wander / (1 + looks * 0.6)
    if (can('browse') && ready && enough && !rest)
      return browse(
        !houses && !probes ? say('点这个能选地方吗？', '先看看盖房子要什么。', '让我试着摆一间。') : '',
      )
    if (peopleHere.length && previous.op !== 'back' && (rand() < people || looks === 1) && visits < 9)
      return trail()
    if (looks < 3 || waits >= 2 || (previous.op === 'wait' && focus < 2)) {
      focus++
      return glance()
    }
    return wait(3.6)
  }
}
