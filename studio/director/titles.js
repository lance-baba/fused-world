import { words } from './words.js'
import { films, duration } from './cuts.js'

const two = (n) => String(n).padStart(2, '0')
function stamp(t, ass = false) {
  const cs = Math.round(t * 100)
  return (
    (ass ? '0:' : '00:') +
    two(Math.floor(cs / 6000)) +
    ':' +
    two(Math.floor(cs / 100) % 60) +
    (ass ? '.' : ',') +
    two(cs % 100) +
    (ass ? '' : '0')
  )
}
export function titles(key, timing) {
  const { series, accent, cues, labels } = timing ?? words[key],
    end = timing?.end ?? duration(films[key])
  const splitStart = timing?.split ?? 11,
    splitEnd = splitStart + 7,
    paired = timing || key === 'rain'
  const srt = cues
    .map(([a, b, t], i) =>
      [String(i + 1), stamp(a) + ' --> ' + stamp(b), t.replaceAll('\\N', '\n'), ''].join('\n'),
    )
    .join('\n')
  const yellow = '&H00' + accent.match(/../g).reverse().join('')
  const ass = [
    '[Script Info]',
    'ScriptType: v4.00+',
    'PlayResX: 720',
    'PlayResY: 1280',
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  ]
  function style(name, size, color, outline, shadow, align) {
    ass.push(
      'Style: ' +
        [
          name,
          'Noto Sans CJK SC',
          size,
          color,
          '&H00FFFFFF',
          '&H27102124',
          '&H680B1719',
          -1,
          0,
          0,
          0,
          100,
          100,
          1,
          0,
          1,
          outline,
          shadow,
          align,
          0,
          0,
          0,
          1,
        ].join(','),
    )
  }
  style('Text', 56, '&H00FFFFFF', 4, 2, 5)
  style('Accent', 60, yellow, 4, 2, 5)
  style('Mark', 32, '&H00FFF7E9', 1.7, 1, 4)
  style('Flag', 36, yellow, 0, 0, 4)
  ass.push('[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text')
  function add(a, b, style, text, layer = 1) {
    ass.push('Dialogue: ' + [layer, stamp(a, true), stamp(b, true), style, '', 0, 0, 0, '', text].join(','))
  }
  // A gradual bottom scrim keeps type legible on the lightest sunlit grass.
  const box = (a, b, x, y, w, h, color) =>
    add(
      a,
      b,
      'Flag',
      '{\\an7\\pos(' +
        x +
        ',' +
        y +
        ')\\bord0\\shad0\\1c&H1B1710&\\1a&H' +
        color +
        '&\\p1}m 0 0 l ' +
        w +
        ' 0 ' +
        w +
        ' ' +
        h +
        ' 0 ' +
        h +
        '{\\p0}',
      0,
    )
  const regions = paired
    ? [
        [0, splitStart],
        [splitEnd, end],
      ]
    : [[0, end]]
  for (const [a, b] of regions)
    for (let i = 0; i < 52; i++)
      box(a, b, 0, 760 + i * 10, 720, 10, (255 - Math.round(104 * Math.min(i / 29, 1))).toString(16))
  add(0, paired ? splitStart : end, 'Mark', '{\\pos(46,113)}一粒星球   /   ' + series)
  if (paired) add(splitEnd, end, 'Mark', '{\\pos(46,113)}一粒星球   /   ' + (timing ? series : '对照实验'))
  for (const [a, b, y, t] of labels) {
    const width = 39 + Array.from(t).reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 27 : 17), 0)
    box(a, b, 39, y - 26, width, 52, '32')
    add(a, b, 'Flag', '{\\pos(55,' + y + ')}' + t)
  }
  for (const [i, [a, b, t]] of cues.entries()) {
    const split = paired && a >= splitStart && a < splitEnd
    if (split) box(a, b, 0, 640 - (t.includes('\\N') ? 57 : 32), 720, t.includes('\\N') ? 114 : 64, '26')
    const emphasis = i === 0 || i === cues.length - 1 || (key === 'cabin' && i === 4)
    add(a, b, emphasis ? 'Accent' : 'Text', '{\\pos(350,' + (split ? 640 : 976) + ')\\fad(50,70)}' + t)
  }
  return { ass: ass.join('\n') + '\n', srt }
}
