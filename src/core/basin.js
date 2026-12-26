import { routes } from './routes.js'
// Spatial contract: map coordinates are metres on the north cube face.
// Logical positions are integer centimetres. The renderer alone curves the map.
export const VERSION = 'river-1',
  RATE = 10,
  CYCLE = 2400
export const depot = [2, 0],
  pier = [-6, 0]
export const plots = [
  [-4, 6],
  [3, 6],
  [10, 5],
  [-5, -5],
  [2, -6],
  [10, -5],
  [-5, 12],
  [4, 12],
  [12, 11],
  [12, -12],
  [3, -12],
]
export const names =
  '阿禾 青棠 岚生 小榆 鹿鸣 岩松 麦穗 澄月 叶秋 远川 白梨 西岭 苏木 冬青 朝露 南星 桔梗 竹溪 糯米 砚山 枝枝 木棉 小满 松果'.split(
    ' ',
  )
export const woods = Array.from({ length: 12 }, (_, i) => [15 + (i % 3) * 1.55, Math.floor(i / 3) * 2 - 3])
export const river = (z) => -10 + 2.2 * Math.sin(z * 0.19 + 0.3)
export const risk = (id) => plots[id][0] < 0
export const cost = (id) => (risk(id) ? 3 : plots[id][0] > 8 ? 6 : 4)
export const place = (id) =>
  ['浅滩', '风草地', '高坡'][cost(id) === 3 ? 0 : cost(id) === 4 ? 1 : 2] + (id + 1)
export const wet = (s) => s.level >= 4
export const raining = (s) => s.tick % CYCLE >= 700 && s.tick % CYCLE < 1300
const path = routes(plots)
const node = ([x, z]) => [Math.round(x * 100), Math.round(z * 100)]
const store = (i) => [200 + ((i % 3) - 1) * 67, ((i % 5) - 2) * 39]
export function create(seed = 42) {
  if (!Number.isInteger(seed) || seed < 1 || seed > 4294967295) throw Error('无效世界编号')
  return {
    version: VERSION,
    tick: 0,
    seed,
    level: 1,
    wood: [-1, -2, -3, -4, -5, -6],
    water: 10,
    trees: woods.map(() => 0),
    homes: [],
    jobs: [],
    protected: false,
    harvest: 0,
    people: names.map((_, i) => ({
      x: -316 + (i % 6) * 155,
      z: 62 + Math.floor(i / 6) * 86 + ((i * 43) % 46),
      wait: i * 2,
      goal: null,
      load: 0,
      kind: '',
      work: 0,
      away: false,
      tree: -1,
      job: 0,
    })),
  }
}
export function quote(s, id) {
  if (!Number.isInteger(id) || !plots[id]) return '请点选地块'
  if (s.jobs.some((j) => j.id === id) || s.homes.includes(id)) return '已有住户或正在施工'
  if (wet(s) && risk(id)) return '洪水未退，请改选高处'
  if (s.jobs.length) return '等上一间屋完工再动手'
  if (s.homes.length >= 8 && (!s.homes.some(risk) || risk(id))) return '八户都已安居'
  if (s.wood.length < cost(id)) return '木料不足，等村民运回木材'
  if (s.water < 2) return '还需要两桶水'
  return ''
}
export function view(s) {
  return {
    tick: s.tick,
    wood: s.wood.length,
    water: s.water,
    level: s.level,
    protected: s.protected,
    plots: plots.map((_, id) => ({
      id,
      cost: cost(id),
      status: quote(s, id),
      occupied: s.homes.includes(id),
    })),
    people: s.people.map(({ x, z, kind }) => ({ x, z, kind })),
  }
}
function act(s, a, emit) {
  if (!a || !['build', 'reserve'].includes(a.type)) throw Error('未知指令')
  if (a.type === 'reserve') {
    s.protected = !s.protected
    emit('reserve', s.protected ? '林缘已划作保留地' : '恢复林缘采伐')
    return
  }
  const id = a.plot,
    problem = quote(s, id)
  if (problem) throw Error(problem)
  const from = s.homes.find(risk)
  if (s.homes.length === 8 && (risk(id) || from === undefined)) throw Error('请迁往高处')
  const move =
    !risk(id) && from !== undefined && (wet(s) || s.homes.length === 8 || a.move === true) ? from : -1
  const logs = s.wood.splice(0, cost(id))
  s.water -= 2
  s.jobs.push({ id, move, logs, started: s.tick, delivered: 0, issued: 0, progress: 0 })
  emit('order', move < 0 ? '选定' + place(id) + '，开始备料' : place(move) + '的住户准备迁往' + place(id), {
    plot: id,
    from: move,
    logs,
  })
}
function assign(s, p, i) {
  const job = s.jobs[0],
    role = i % 3
  p.away = true
  p.job = 0
  p.tree = -1
  p.load = 0
  if (role === 2 && job && job.issued < job.logs.length) {
    p.goal = node([plots[job.id][0] + ((i % 4) - 1.5) * 0.46, plots[job.id][1] + 1.68])
    p.load = job.logs[job.issued++]
    p.kind = '送木料'
    p.job = 1
  } else if (role === 0 && s.wood.length < 16) {
    const n = s.trees.findIndex(
      (t, k) => t <= s.tick && (!s.protected || k % 3 === 2) && !s.people.some((q) => q.tree === k),
    )
    if (n >= 0) {
      p.tree = n
      p.kind = '伐木'
      p.goal = node(woods[n])
      return
    }
    return relax(s, p, i)
  } else if (role === 1 && s.water < 22) {
    p.goal = [-608 - (i % 5) * 33, ((i % 3) - 1) * 26]
    p.kind = '取水'
  } else return relax(s, p, i)
}
function relax(s, p, i) {
  const h = s.homes[Math.floor(i / 3)]
  const visit = h !== undefined && !(risk(h) && wet(s))
  const dest = visit
    ? plots[h]
    : [
        [4, 3],
        [5, -2],
        [-2, 1.5],
        [8, 4],
      ][i % 4]
  p.goal = node([dest[0] + ((i % 3) - 1) * 0.7, dest[1] + (visit ? 1.7 : (i % 5) * 0.37)])
  p.kind = visit ? '回家' : '散步'
}
function person(s, p, i, emit) {
  if (p.wait > 0) {
    p.wait--
    return
  }
  if (!p.goal) {
    assign(s, p, i)
    const route = path([p.x, p.z], p.goal)
    p.route = [...route, p.goal]
    p.goal = p.route.shift()
    return
  }
  const dx = p.goal[0] - p.x,
    dz = p.goal[1] - p.z,
    r = Math.hypot(dx, dz)
  if (r > 17) {
    p.x += Math.round((dx * 17) / r)
    p.z += Math.round((dz * 17) / r)
    return
  }
  ;[p.x, p.z] = p.goal
  if (p.route.length) {
    p.goal = p.route.shift()
    return
  }
  if (!p.work) {
    p.work = 1
    p.wait = p.tree >= 0 ? 32 : p.job ? 15 : 12
    return
  }
  p.work = 0
  if (p.away) {
    if (p.tree >= 0) {
      const tree = p.tree
      if (!s.protected || tree % 3 === 2) {
        p.load = ++s.harvest
        s.trees[tree] = s.tick + 650
        emit('cut', names[i] + '在林边采下一份木材', { tree, log: p.load, person: i })
      }
      p.tree = -1
    } else if (p.job) {
      const j = s.jobs[0]
      j.delivered++
      emit('deliver', names[i] + '把木料送到' + place(j.id), { person: i, log: p.load, plot: j.id })
      p.job = 0
      p.load = 0
    } else if (p.kind === '取水') p.load = 1
    p.kind = p.load ? (p.kind === '取水' ? '提水' : '运木') : '返程'
    p.away = false
    p.route = [...path([p.x, p.z], store(i)), store(i)]
    p.goal = p.route.shift()
  } else {
    if (p.kind === '运木') {
      s.wood.push(p.load)
      emit('store', names[i] + '将木料送回仓库', { log: p.load, person: i })
    }
    if (p.kind === '提水') s.water++
    p.kind = '歇脚'
    p.goal = null
    p.load = 0
    p.wait = 8 + (i % 11)
  }
}
// Called only by the authoritative clock or a private replay instance.
export function advance(s, a) {
  const events = []
  const emit = (type, text, more = {}) =>
    events.push({ tick: s.tick, id: s.tick + '.' + events.length, type, text, ...more })
  if (a) act(s, a, (type, text, more) => emit(type, text, { ...more, id: s.tick + '.action' }))
  const t = ++s.tick % CYCLE
  if (!t) emit('day', '新的一天，河湾醒了')
  if (t === 700) emit('rain', '雨点落在屋顶上')
  if (t === 1300) emit('clear', '雨停了，河水开始退去')
  const peak = 3 + (((Math.imul(s.seed, 13) + Math.floor(s.tick / CYCLE)) >>> 0) % 4)
  const level = 1 + Math.floor((peak - 1) * Math.max(0, Math.min(1, (t - 700) / 330, (1620 - t) / 320)))
  // The seasonal rain window is driven by the same integer clock as construction.
  if (level !== s.level) {
    s.level = level
    emit('river', '水位变为 ' + level + ' 级', { level })
    if (level === 4 && t <= 1030)
      for (const id of s.homes.filter(risk)) emit('flood', place(id) + '进水，住户暂回营地', { plot: id })
  }
  if (t % 300 === 0) s.water = Math.max(0, s.water - 3)
  s.people.forEach((p, i) => person(s, p, i, emit))
  const j = s.jobs[0]
  if (j && j.delivered === j.logs.length && !(risk(j.id) && wet(s)) && ++j.progress >= 45) {
    if (j.move >= 0) s.homes.splice(s.homes.indexOf(j.move), 1, j.id)
    else s.homes.push(j.id)
    s.jobs.shift()
    emit('built', place(j.id) + (j.move < 0 ? '的新屋落成' : '迁居完成'), {
      plot: j.id,
      from: j.move,
      logs: j.logs,
    })
  }
  return events
}
