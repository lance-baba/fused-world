// Run from the repository root. Preview uses exactly the same cameras as filming.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import fs from 'node:fs'
import { pickups } from './pickups.js'
import { inspect } from './find.js'
import { films, duration } from './cuts.js'

const [out, mode = 'preview', ...keys] = process.argv.slice(2)
if (!out || !['preview', 'film'].includes(mode)) throw Error('请传入新目录和 preview 或 film')
const preview = mode === 'preview'
const width = preview ? 288 : 720
const js = await build({
  entryPoints: ['studio/director/screen.js'],
  write: false,
  bundle: true,
  minify: true,
})
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--enable-unsafe-swiftshader', '--disable-gpu-watchdog'],
})
try {
  for (const name of keys.length ? keys : Object.keys(films)) {
    const film = name === 'pickups' ? pickups : films[name]
    const take = JSON.parse(fs.readFileSync('examples/' + film.source + '.json'))
    const selection = JSON.parse(fs.readFileSync('examples/p36/selection.json'))
    const pick = selection.selected.find((s) => s.genre === film.genre)
    const story = inspect(take, film.source.split('/').at(-1) + '.json').found.find(
      (s) => s.genre === film.genre && s.event === film.event,
    )
    if (!story || JSON.stringify(pick) !== JSON.stringify(story)) throw Error('该分镜与选材依据不符')
    const omit = story.compare?.omit ?? null
    const dir = out + '/' + name
    fs.mkdirSync(out, { recursive: true })
    fs.mkdirSync(dir)
    const page = await browser.newPage({ viewport: { width, height: (width * 16) / 9 } })
    await page.setContent(
      '<canvas id="stars"></canvas><div id="sky"></div><div id="halo"></div><canvas id="view"></canvas>',
    )
    await page.addScriptTag({ content: js.outputFiles[0].text })
    await page.evaluate((a) => window.prepare(...a), [take, film, omit])
    const fps = preview ? 1 : 24
    for (let i = 0; i < duration(film) * fps; i++) {
      const jpg = await page.evaluate((t) => window.paint(t), (i + (preview ? 0.45 : 0)) / fps)
      fs.writeFileSync(dir + '/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(jpg, 'base64'))
      if (i % 96 === 0) console.log(name, i, new Date().toISOString())
    }
    await page.close()
  }
} finally {
  await browser.close()
}
