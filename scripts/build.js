import { build } from 'esbuild'
import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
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
      define: { LAND_LIGHTS: 'false', BASIN: 'false', ...define },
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
async function buildLand(path, clips) {
  const land = await bundle('src/land/app.js', {
    LAND_LIGHTS: 'true',
    CLOCK: JSON.stringify(clock),
    HAVEN_SAMPLE: JSON.stringify(path.endsWith('/Harbor.html')),
    ARK_SAMPLE: JSON.stringify(path.endsWith('/Launch.html')),
    CHAPTERS: clips ? JSON.stringify(clips) : 'undefined',
  })
  const extra = clips
    ? '#chapters{display:block;margin:0 auto 10px;max-width:95vw;font:inherit;font-size:16px;border:1px solid #d7b672;border-radius:24px;color:#fff0cd;background:#122f43;padding:12px 18px;}#welcome #brief{font-size:12px;margin:5px auto 9px}'
    : ''
  let lab =
    read('src/land/index.html')
      .replace('/*css*/', () => read('src/land/style.css') + extra)
      .replace('/*game*/', () => land.replace(/<\/script/gi, '<\\/script')) +
    '\n<!-- Three.js math library\n' +
    read('node_modules/three/LICENSE') +
    '-->\n'
  if (Buffer.byteLength(lab) > JSON.parse(read('plan.json')).opening.maxHtmlBytes)
    throw Error('P4 HTML budget exceeded')
  if (path === 'LastLand.html') {
    const city = await bundle('src/basin/game.js', { LAND_LIGHTS: 'true', BASIN: 'true' })
    const valley = JSON.stringify(read('src/basin/index.html'))
    const style = JSON.stringify(read('src/basin/style.css'))
    const original = lab.slice(lab.indexOf('<script>') + 8, lab.lastIndexOf('</script>'))
    const combine = (first) =>
      lab
        .slice(0, lab.indexOf('<script>'))
        .replace(
          '<small id="brief">',
          '<button id="city" style="display:block;margin:auto auto 8px;background:#ffc86a;color:#33230f;height:45px;padding:0 28px;border-radius:24px">P5 · 进入山谷城</button><small id="brief">',
        ) +
      '<script>if(location.hash==="#valley" || (' +
      first +
      ' && location.hash!=="#coast")){document.title="一粒星球 · 重塑世界";document.querySelector("style").textContent=' +
      style +
      ';document.body.innerHTML=' +
      valley +
      ';' +
      city +
      '}else{document.querySelector("#city").onclick=()=>{location.hash="valley";location.reload()};' +
      original +
      '}' +
      lab.slice(lab.lastIndexOf('</script>'))
    const main = combine(false),
      chapter = combine(true)
    if (Buffer.byteLength(main) > 1750000) throw Error('Valley budget exceeded')
    fs.writeFileSync('Valley.html', chapter)
    lab = main
  }
  fs.writeFileSync(path, lab)
  console.log(path, Buffer.byteLength(lab), 'bytes')
}
await buildLand('LastLand.html')
if (process.argv.includes('--watch')) {
  const folder = 'examples/p475/'
  const stages = [
    ['watch', '第一晚 · 点灯守夜'],
    ['rotor', '从头接电 · 绕转子'],
    ['switch', '傍晚 · 点亮两家窗户'],
    ['basket', '田边 · 运麦吊篮'],
    ['bare', '不装雨篷 · 挑战停风'],
    ['dark', '停电了 · 紧急救援'],
    ['wet', '天亮后 · 抢救湿麦'],
    ['order', '第二晚 · 请织娘守镜'],
  ]
  const clips = stages.map(([key, label]) => [
    label,
    gzipSync(read(folder + key + '.json'), { level: 9 }).toString('base64'),
  ])
  await buildLand(folder + 'Watch.html', clips)
}
if (process.argv.includes('--ark')) {
  const folder = 'examples/p48/'
  const stages = [
    ['ready', '撤离前 · 选择普通潮或急潮'],
    ['chart', '从头造船 · 展开星图'],
    ['pod', '坠落舱 · 拆下返航芯'],
    ['drive', '风帆井 · 制作燃料'],
    ['weld', '发射台 · 自动焊接中'],
    ['adrift', '水漫粮仓 · 放救生索'],
    ['surge', '错过首班 · 展开双舱'],
    ['fast', '三人到齐 · 点火升空'],
  ]
  await buildLand(
    folder + 'Launch.html',
    stages.map(([key, label]) => [
      label,
      gzipSync(read(folder + key + '.json'), { level: 9 }).toString('base64'),
    ]),
  )
}
if (process.argv.includes('--haven')) {
  const folder = 'examples/p489/'
  const stages = [
    ['departure', '逐潮海 · 从石门乘鳐起航'],
    ['city1', '鲸脊埠 · 领幼鳐回家'],
    ['garden', '海上花径 · 听潮台的回声'],
    ['city2', '赭羽窑 · 重燃三炉'],
    ['city3', '月盏泽 · 花间传粉'],
    ['city4', '北冕灯市 · 点亮灯镜'],
    ['ready', '整装待发 · 织娘的信旗'],
    ['chart', '山坡 · 拼合旧海图'],
    ['plot', '仓边 · 自选雨棚或索站'],
    ['forge', '石炉 · 先造铁轮还是斧刃'],
    ['storm', '急潮 · 抢修浮台'],
    ['window', '最后一道云隙 · 带走春天'],
  ]
  await buildLand(
    folder + 'Harbor.html',
    stages.map(([key, name]) => [
      name,
      gzipSync(read(folder + key + '.json'), { level: 9 }).toString('base64'),
    ]),
  )
}
