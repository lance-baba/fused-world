import { build } from 'esbuild'
import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8')
async function bundle(entry, define = {}) {
  return (
    await build({
      entryPoints: [entry],
      write: false,
      bundle: true,
      platform: 'browser',
      format: 'iife',
      minify: true,
      define: { LAND_LIGHTS: 'false', ...define },
      target: 'es2021',
    })
  ).outputFiles[0].text
}
if (!process.argv.includes('--land-only')) {
  const worker = await bundle('src/core/clock.js')
  const mind = await bundle('src/player/worker.js')
  const game = await bundle('src/client/app.js', {
    WORKER: JSON.stringify(worker),
    MIND: JSON.stringify(mind),
  })
  const html =
    read('src/client/index.html')
      .replace('/*css*/', () => read('src/client/style.css'))
      .replace('/*game*/', () => game.replace(/<\/script/gi, '<\\/script')) +
    '\n<!-- Three.js math library\n' +
    read('node_modules/three/LICENSE') +
    '-->\n'
  const size = Buffer.byteLength(html)
  if (size > JSON.parse(read('plan.json')).opening.maxHtmlBytes) throw Error('HTML budget exceeded')
  fs.writeFileSync('TinyPlanet.html', html)
  console.log(size, 'bytes')
}

// Keep the river archive and its launch path independent of the new rules.
const clock = await bundle('src/land/clock.js')
const land = await bundle('src/land/app.js', { LAND_LIGHTS: 'true', CLOCK: JSON.stringify(clock) })
const lab =
  read('src/land/index.html')
    .replace('/*css*/', () => read('src/land/style.css'))
    .replace('/*game*/', () => land.replace(/<\/script/gi, '<\\/script')) +
  '\n<!-- Three.js math library\n' +
  read('node_modules/three/LICENSE') +
  '-->\n'
if (Buffer.byteLength(lab) > JSON.parse(read('plan.json')).opening.maxHtmlBytes)
  throw Error('P4 HTML budget exceeded')
fs.writeFileSync('LastLand.html', lab)
console.log('LastLand', Buffer.byteLength(lab), 'bytes')
