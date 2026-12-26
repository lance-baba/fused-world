// Reuse the inputs from the last public build. No copies of private saves.
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const assets = [
  'LastLand.html',
  'examples/p433/PLAY.txt',
  ...['Rain.html', 'meet-camp.json', 'meet-pod.json', 'rain-camp.json'].map(
    (file) => 'examples/p432/' + file,
  ),
]
const dest = resolve('examples/p433/Portrait.zip')
mkdirSync('local/p433/bundle', { recursive: true })
for (const entry of assets) {
  const name = entry.split('/').pop()
  writeFileSync(join('local/p433/bundle', name), readFileSync(entry))
}
execFileSync('zip', ['-X', '-q', '-9', dest, ...assets.map((file) => file.split('/').pop())], {
  cwd: 'local/p433/bundle',
})
console.log('Portrait.zip', readFileSync(dest).length, 'bytes')
