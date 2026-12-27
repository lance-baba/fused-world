import { stone } from './stone-civil.js'
import { build } from 'esbuild'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const result = await build({
  entryPoints: ['src/civil/game.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2021',
  define: {
    PLATES: JSON.stringify(Buffer.from(stone()).toString('base64')),
    LAND_LIGHTS: 'true',
    BASIN: 'true',
    CIVIL: 'true',
  },
})
const read = (p) => fs.readFileSync(p, 'utf8')
const html =
  read('src/civil/index.html').replace('/*game*/', () =>
    result.outputFiles[0].text.replace(/^[ \t]+$/gm, '').replace(/<\/script/gi, '<\\/script'),
  ) +
  '\n<!-- Three.js\n' +
  read('node_modules/three/LICENSE') +
  '-->\n'
fs.writeFileSync('Civilization.html', html)
fs.mkdirSync('examples/p6', { recursive: true })
if (!process.argv.includes('--html'))
  execFileSync('zip', ['-jXq', 'examples/p6/Civilization.zip', 'Civilization.html'])
console.log('Civilization.html', Buffer.byteLength(html))
