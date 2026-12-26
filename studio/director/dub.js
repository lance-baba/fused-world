// Use an aligned local narration in place of the studio's optional voice.
// Reuse the separate music/effects bed so the video never needs re-encoding.
import { execFileSync } from 'node:child_process'
import { films, duration } from './cuts.js'
const [key, voice, out] = process.argv.slice(2)
if (!Object.hasOwn(films, key) || !voice || !out) throw Error('请传入影片代号、本地旁白音频、新的 MP4 文件名')
const end = duration(films[key])
const seconds = Number(
  execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voice]),
)
if (!Number.isFinite(seconds) || seconds <= 0 || seconds > end + 0.05)
  throw Error('请检查录音长度，应为 ' + end + ' 秒以内')
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-n',
    '-i',
    'examples/p36/' + key + '.mp4',
    '-i',
    'examples/p36/' + key + '.m4a',
    '-i',
    voice,
    '-filter_complex',
    '[1:a]volume=-9dB[m];[2:a]loudnorm=I=-16:TP=-2:LRA=8,aresample=48000,apad[v];[m][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.87:level=false:latency=true[a]',
    '-map',
    '0:v:0',
    '-map',
    '[a]',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-t',
    String(end),
    '-movflags',
    '+faststart',
    out,
  ],
  { stdio: 'inherit' },
)
