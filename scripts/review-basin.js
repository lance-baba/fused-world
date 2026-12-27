import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { build } from 'esbuild'
const folder = 'examples/p5b/'
const data = {}
for (const file of readdirSync(folder)
  .filter((f) => f.endsWith('.json'))
  .sort()) {
  data[file.slice(0, -5)] = JSON.parse(readFileSync(folder + file))
}
const js = (
  await build({
    entryPoints: ['src/basin/reviewer.js'],
    bundle: true,
    write: false,
    minify: true,
    target: 'es2021',
    define: { LAND_LIGHTS: 'true', BASIN: 'true' },
  })
).outputFiles[0].text
const html = `<!doctype html><html lang="zh"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>三川谷 · 只读回放</title><style>
body{margin:0;font:15px system-ui;background:#0d2227;color:#ffe9b8}
canvas{display:block;width:100vw;height:100dvh}aside,section{position:fixed;left:50%;transform:translateX(-50%);background:#102938ed;padding:10px 12px;border-radius:16px;max-width:96vw;box-sizing:border-box}
section{top:max(12px,env(safe-area-inset-top));white-space:nowrap;pointer-events:none}
aside{bottom:max(12px,env(safe-area-inset-bottom));width:min(490px,98vw)}
progress{width:100%;height:7px;accent-color:#ffd275;display:block;margin-bottom:9px}
nav{display:flex;gap:5px}select,button{font:inherit;min-width:0;color:inherit;background:#123b47;border:1px solid #598189;border-radius:10px;padding:7px;min-height:43px;white-space:nowrap}#stories{flex:1}button{flex-shrink:0}#toggle{background:#ffdfa5;color:#19373c}
</style><canvas id="view"></canvas><section id="status">三川谷 · 只读回放</section><aside><progress id="time" max="1" value="0"></progress>
<nav><select aria-label="片段" id="stories"></select><select id="speed" aria-label="速度"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option><option value="12">12×</option><option value="60">60×</option></select><button id="reset">从头</button><button id="toggle">暂停</button></nav></aside>
<script type="application/json" id="trails">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
<script>${js.replaceAll('</script>', '<\\/script>')}</script><!--${readFileSync('node_modules/three/LICENSE', 'utf8')}--></html>`
writeFileSync(folder + 'Replay.html', html)
