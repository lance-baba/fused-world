import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
const game = readFileSync(new URL('../TinyPlanet.html', import.meta.url))
const blind = readFileSync(new URL('../Blind.html', import.meta.url))
const port = Number(process.env.PORT || 4173)
createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (!['/', '/blind', '/Blind.html'].includes(path)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(path === '/' ? game : blind)
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '  ·  Ctrl+C 停止'))
