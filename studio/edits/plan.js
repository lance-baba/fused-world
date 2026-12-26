// A 2 x 2 cut. All edit points use output seconds. Blocks move intact,
// including the exact recorded phrases. No event is generated in this file.
export const variants = {
  a: { hook: 'guess', order: 'rule' },
  b: { hook: 'chance', order: 'rule' },
  c: { hook: 'guess', order: 'result' },
  d: { hook: 'chance', order: 'result' },
}
export const fps = 24,
  seconds = 30
// Source ranges refer to uncaptioned camera renders, never the old MP4.
// Each line contains local subtitle times, text, and trim points on the read.
const blocks = {
  guess: {
    clip: 'pickups',
    from: 9,
    to: 12,
    len: 3.5,
    lines: [[0, 3.4, '你猜，\\N她会不会停下来等他？', 0.22, 3.47]],
  },
  chance: {
    clip: 'pickups',
    from: 0,
    to: 3,
    len: 3.5,
    lines: [[0, 3.4, '我还以为，\\N他俩是碰巧坐一块儿的。', 30.53, 34]],
  },
  sunny: {
    clip: 'rain',
    from: 3,
    to: 7.5,
    len: 5.5,
    lines: [
      [0, 2.16, '刚才啊，红衣服的姑娘走累了。', 3.94, 6.12],
      [2.18, 5.42, '穿白衣服的就留下来，\\N陪她坐了会儿。', 6.13, 9.44],
    ],
  },
  copy: { clip: 'rain', from: 7.5, to: 11, len: 3.5, lines: [[0, 1.38, '后来下雨了。', 9.78, 11.13]] },
  rule: {
    clip: 'rain',
    from: 0,
    to: 3,
    len: 4,
    lines: [[0.14, 3.92, '有一边，我让她忘了\\N刚才那几秒。', 14.05, 17.78]],
  },
  result: {
    clip: 'rain',
    from: 11,
    to: 18,
    len: 7,
    lines: [
      [0.24, 2.72, '你看，两边她都到了。', 18.32, 20.75],
      [3.35, 5.96, '可只有一边，她在等人。', 21.2, 23.92],
    ],
  },
  alone: {
    clip: 'pickups',
    from: 3,
    to: 6,
    len: 3,
    lines: [[0.07, 2.92, '他陪她坐了那么一小会儿。', 24.37, 27.08]],
  },
  together: {
    clip: 'pickups',
    from: 6,
    to: 9,
    len: 3.5,
    lines: [[0, 3.04, '这回啊，换她等他了。', 27.2, 29.99]],
  },
}
export function edit(key) {
  if (!Object.hasOwn(variants, key)) throw Error('请选择 a、b、c 或 d')
  const { hook, order } = variants[key]
  const list = [
    hook,
    'sunny',
    'copy',
    ...(order === 'result' ? ['result', 'rule'] : ['rule', 'result']),
    'alone',
    'together',
  ]
  let clock = 0
  const shots = [],
    cues = [],
    voice = []
  for (const id of list) {
    const { clip, from, to, len, lines } = blocks[id]
    shots.push({ id, at: clock, clip, from, to, len })
    for (const [a, b, text, start, end] of lines) {
      cues.push([clock + a, clock + b, text])
      voice.push([start, end, clock + a])
    }
    clock += len
  }
  cues.splice(4, 0, [10.64, 12.45, '同一场雨　·　两次回放'])
  const split = shots.find((s) => s.id === 'result').at
  const labels = [
    [split, split + 7, 110, order === 'rule' ? '记得' : '第一遍'],
    [split, split + 7, 754, order === 'rule' ? '忘了那几秒' : '第二遍'],
    [23.5, 26.5, 223, '忘了那几秒'],
    [26.5, 30, 223, '记得'],
  ]
  return { shots, voice, cues, split, labels, end: clock, series: '游戏对照重放', accent: 'FFE5A4' }
}
export function frames(key) {
  return edit(key).shots.flatMap(({ clip, from, to, len }) =>
    Array.from(
      { length: len * fps },
      (_, i) =>
        clip + '/' + String(from * fps + Math.floor((i * (to - from)) / len)).padStart(4, '0') + '.jpg',
    ),
  )
}
