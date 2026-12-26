// node studio/director/master.js frames new-folder [rain|cabin|flowers]
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { films, duration } from './cuts.js'
import { titles } from './titles.js'

const [root, out, ...keys] = process.argv.slice(2)
if (!root || !out) throw Error('请指定逐帧目录与输出目录')
fs.mkdirSync(out, { recursive: true })
for (const key of keys.length ? keys : Object.keys(films)) {
  if (!Object.hasOwn(films, key)) throw Error('未知影片')
  const { ass, srt } = titles(key)
  const seconds = duration(films[key])
  for (let i = 0; i < seconds * 24; i++) {
    if (!fs.existsSync(join(root, key, String(i).padStart(4, '0') + '.jpg')))
      throw Error('画面尚未拍完 ' + key + ' ' + i)
  }
  fs.writeFileSync(join(out, key + '.ass'), ass, { flag: 'wx' })
  fs.writeFileSync(join(out, key + '.srt'), srt, { flag: 'wx' })
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-n',
      '-framerate',
      '24',
      '-i',
      resolve(root, key, '%04d.jpg'),
      '-i',
      resolve('examples/p36', key + '.m4a'),
      '-vf',
      'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,ass=' + key + '.ass',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-threads',
      '3',
      '-crf',
      '17',
      '-profile:v',
      'high',
      '-g',
      '48',
      '-colorspace',
      'bt709',
      '-color_trc',
      'bt709',
      '-color_primaries',
      'bt709',
      '-c:a',
      'copy',
      '-t',
      String(seconds),
      '-movflags',
      '+faststart',
      key + '.mp4',
    ],
    { cwd: out, stdio: 'inherit' },
  )
}
