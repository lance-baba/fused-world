// One recorded performance, edited into four readings. Private Sound files
// and continuation data are not needed for local re-dubbing.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { variants, edit, seconds } from './plan.js'
const [folder, out] = process.argv.slice(2)
if (!folder || !out) throw Error('请指定私有录音目录与输出目录')
function mix(files, filters, output) {
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-n',
      ...files.flatMap((f) => ['-i', f]),
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[out]',
      '-t',
      String(seconds),
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      output,
    ],
    { stdio: 'inherit' },
  )
}
function cue(id, input, a, b, t, gain, fade = 0.022) {
  return (
    '[' +
    input +
    ':a]atrim=start=' +
    a +
    ':end=' +
    b +
    ',asetpts=PTS-STARTPTS,afade=t=in:d=' +
    fade +
    ',afade=t=out:st=' +
    (b - a - fade) +
    ':d=' +
    fade +
    ',volume=' +
    gain +
    'dB,adelay=' +
    Math.round(1000 * t) +
    ':all=1[' +
    id +
    ']'
  )
}
const beds = new Set()
for (const [key, { order }] of Object.entries(variants)) {
  const { voice, split } = edit(key)
  const name = join(out, order + '.m4a')
  if (!beds.has(order)) {
    const fx = [
      [1, 8, 11.5, 0, 19],
      [1, 0, 5.5, 3.5, 12],
      [1, 3, 24, 9, 18],
      [2, 2.36, 2.97, split + 0.37, -5],
      [2, 3.02, 3.41, split + 1, -5],
      [2, 2.36, 2.98, split + 2.13, 0],
      [2, 3.01, 3.4, split + 2.8, -2],
    ]
    const filters = [
      '[0:a]volume=-3dB[m]',
      ...fx.map(([i, a, b, t, g], j) => cue('s' + j, i, a, b, t, g, i === 1 ? 0.24 : 0.018)),
    ]
    filters.push(
      '[m]' +
        fx.map((_, j) => '[s' + j + ']').join('') +
        'amix=inputs=' +
        (fx.length + 1) +
        ':duration=first:normalize=0,afade=t=out:st=29.5:d=0.5[out]',
    )
    mix(
      ['score37', 'weather', 'foley'].map((n) => join(folder, n + '.wav')),
      filters,
      name,
    )
    beds.add(order)
  }
  const filters = voice.map(([a, b, t], i) => cue('v' + i, 1, a, b, t, 9.7))
  filters.push(
    '[0:a]' +
      voice.map((_, j) => '[v' + j + ']').join('') +
      'amix=inputs=' +
      (voice.length + 1) +
      ':duration=first:normalize=0,alimiter=limit=0.84:level=false:latency=true[out]',
  )
  mix([name, join(folder, 'river37.wav')], filters, join(out, key + '.m4a'))
}
