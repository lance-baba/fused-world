// Recut existing P3.6 plates and the new P3.7 angles, retaining shared sound.
// With no private audio folder, use the released dialogue mix in each pilot.
import fs from 'node:fs'
import { resolve, join } from 'node:path'
import { spawn } from 'node:child_process'
import { pipeline } from 'node:stream/promises'
import { once } from 'node:events'
import { titles } from '../director/titles.js'
import { variants, edit, frames, fps, seconds } from './plan.js'
const [root, out, audio] = process.argv.slice(2)
if (!root || !out || fs.existsSync(out)) throw Error('请指定帧目录和未使用的输出目录')
fs.mkdirSync(out, { recursive: true })
for (const key of Object.keys(variants)) {
  const { srt, ass } = titles(key, edit(key))
  fs.writeFileSync(join(out, key + '.srt'), srt)
  fs.writeFileSync(join(out, key + '.ass'), ass)
  const plate = frames(key)
  const input = audio ? resolve(audio, key + '.m4a') : resolve('examples/p37', key + '.mp4')
  const job = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-xerror',
      '-n',
      '-framerate',
      String(fps),
      '-f',
      'image2pipe',
      '-c:v',
      'mjpeg',
      '-i',
      'pipe:0',
      '-i',
      input,
      '-map',
      '0:v',
      '-map',
      '1:a:0',
      '-vf',
      'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,ass=' + key + '.ass',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-threads',
      '4',
      '-crf',
      '18',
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
      '-movflags',
      '+faststart',
      '-c:a',
      'copy',
      '-t',
      String(seconds),
      key + '.mp4',
    ],
    { cwd: out, stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const [status] = await Promise.all([
    once(job, 'close'),
    pipeline(async function* () {
      for (const f of plate) yield fs.readFileSync(join(root, f))
    }, job.stdin),
  ])
  if (status[0] !== 0) throw Error(key + ' 导出失败')
  console.log(key, plate.length, '帧')
}
