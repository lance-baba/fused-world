import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
const game = readFileSync(new URL('../TinyPlanet.html', import.meta.url))
const port = Number(process.env.PORT || 4173)
createServer((req, res) => {
  if (req.url.split('?')[0] !== '/') {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(game)
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '  ·  Ctrl+C 停止'))
