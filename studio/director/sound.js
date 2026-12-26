// Mix the cleared instrumental and foley masters into a speech-free bed.
// Unreleased source WAVs stay on the editor's machine. The portable M4As
// are enough to master all three shorts and to replace any narration.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { films, duration } from './cuts.js'
const [source, dir] = process.argv.slice(2)
if (!source || !dir) throw Error('请指定音源目录和输出目录')
// source: 1 = stereo weather, 2 = wet footsteps and timber impacts.
// entries are input, source start/end, placement in the cut, gain in dB.
const cues = {
  rain: [
    [1, 8, 11.05, 0, 24],
    [1, 0.5, 5, 3, 19],
    [1, 7.5, 22, 7.5, 25],
    [2, 2.38, 2.91, 0.18, -1],
    [2, 2.38, 2.96, 11.38, 1],
    [2, 3.01, 3.4, 11.97, 0],
    [2, 2.38, 2.96, 13.02, 4],
    [2, 3.01, 3.4, 13.58, 3],
    [2, 2.38, 2.96, 13.98, 4],
  ],
  cabin: [
    [1, 0, 6.2, 0, 21],
    [1, 6, 19, 6, 25],
    [2, 3.41, 3.62, 3.87, -3],
    [2, 3.41, 3.62, 4.41, -2],
    [2, 3.41, 3.62, 5.36, 0],
    [2, 2.34, 3.38, 8.1, 9],
    [2, 2.4, 3.18, 11, 6],
    [2, 3.41, 3.62, 14.17, 0],
    [2, 3.41, 3.62, 14.53, -2],
    [2, 3.41, 3.62, 15.07, 0],
  ],
  flowers: [
    [1, 0, 9.98, 0, 21],
    [1, 8, 22, 10, 26],
    [2, 3.41, 3.62, 5.87, -7],
    [2, 2.32, 3.37, 11.01, 5],
    [2, 2.38, 2.96, 13.13, 0],
    [2, 3.01, 3.4, 13.78, -2],
    [2, 2.38, 2.96, 16.97, -1],
    [2, 3.01, 3.4, 17.62, -2],
  ],
}
for (const [key, film] of Object.entries(films)) {
  const end = duration(film)
  const chain = ['[0:a]volume=' + { rain: 5, cabin: 2, flowers: 0 }[key] + 'dB[m]']
  let channels = '[m]'
  for (const [i, [track, start, to, at, gain]] of cues[key].entries()) {
    const fade = track === 1 ? 0.23 : 0.016
    chain.push(
      '[' +
        track +
        ':a]atrim=start=' +
        start +
        ':end=' +
        to +
        ',asetpts=PTS-STARTPTS,afade=t=in:d=' +
        fade +
        ',afade=t=out:st=' +
        (to - start - fade) +
        ':d=' +
        fade +
        ',volume=' +
        gain +
        'dB,adelay=' +
        Math.round(at * 1000) +
        ':all=1[c' +
        i +
        ']',
    )
    channels += '[c' + i + ']'
  }
  chain.push(
    channels +
      'amix=inputs=' +
      chain.length +
      ':normalize=0:duration=first,alimiter=limit=0.87:level=false:latency=true,afade=t=out:st=' +
      (end - 0.32) +
      ':d=0.32[b]',
  )
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-n',
    ...[key, 'weather', 'foley'].flatMap((k) => ['-i', join(source, k + '.wav')]),
    '-filter_complex',
    chain.join(';'),
    '-map',
    '[b]',
    '-t',
    String(end),
    '-ac',
    '2',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    join(dir, key + '.m4a'),
  ])
}
