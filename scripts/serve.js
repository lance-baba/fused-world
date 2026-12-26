import { createServer } from 'node:http'
import { readFileSync, createReadStream, statSync } from 'node:fs'
const game = readFileSync(new URL('../TinyPlanet.html', import.meta.url))
const blind = readFileSync(new URL('../Blind.html', import.meta.url))
const port = Number(process.env.PORT || 4173)
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/land' || path === '/LastLand.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(readFileSync(new URL('../LastLand.html', import.meta.url)))
  }
  const media = path.match(/^\/examples\/p36\/(rain|cabin|flowers)\.(mp4|jpg)$/)
  const pilot = /^\/examples\/p37\/[abcd]\.mp4$/.test(path)
  if (media || pilot) {
    // Only public pilot media. Never expose the local footage or feedback directory.
    const file = new URL('..' + path, import.meta.url)
    const size = statSync(file, { throwIfNoEntry: false })?.size
    if (!size) return res.writeHead(404).end()
    const range = req.headers.range
    const match = range?.match(/^bytes=(\d+)-(\d*)$/)
    const start = match ? Number(match[1]) : 0
    const end = match?.[2] ? Math.min(size - 1, Number(match[2])) : size - 1
    if (range && (!match || start > end))
      return res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end()
    res.writeHead(range ? 206 : 200, {
      'Content-Type': pilot || media[2] === 'mp4' ? 'video/mp4' : 'image/jpeg',
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      ...(range ? { 'Content-Range': 'bytes ' + start + '-' + end + '/' + size } : {}),
    })
    if (req.method === 'HEAD') return res.end()
    createReadStream(file, { start, end })
      .on('error', () => res.destroy())
      .pipe(res)
    return
  }
  if (path === '/compare' || path === '/Compare.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(readFileSync(new URL('../Compare.html', import.meta.url)))
  }
  const screening = path === '/screening' || path === '/Screening.html'
  if (!screening && !['/', '/blind', '/Blind.html'].includes(path)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(
    screening ? readFileSync(new URL('../Screening.html', import.meta.url)) : path === '/' ? game : blind,
  )
})
server.listen(port, '127.0.0.1', () =>
  console.log('http://127.0.0.1:' + server.address().port + '  ·  Ctrl+C 停止'),
)
