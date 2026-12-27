// Optional offline sampler. Each chapter contains ordinary public inputs.
// Decode a chapter only on request and always pass it back through Journey.read.
export function chapters(clips, start) {
  const list = document.createElement('select')
  list.id = 'chapters'
  list.setAttribute('aria-label', '选择试玩起点')
  for (const [name] of clips) list.add(new Option(name))
  const drop = document.getElementById('drop'),
    brief = document.getElementById('brief')
  brief.before(list)
  brief.textContent = '试玩进度独立保存'
  drop.textContent = '从这里开始'
  const resume = document.getElementById('continue')
  resume.textContent = '继续试玩'
  let opening = false
  drop.onclick = async () => {
    if (opening) return
    opening = true
    drop.disabled = list.disabled = resume.disabled = true
    brief.textContent = '正在还原旅程'
    try {
      const bytes = Uint8Array.from(atob(clips[list.selectedIndex][1]), (c) => c.charCodeAt(0))
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      const take = await new Response(stream).json()
      brief.textContent = '试玩进度独立保存'
      await start(true, take)
    } catch {
      brief.textContent = '请使用新版浏览器，或在游戏里载入足迹'
    } finally {
      opening = false
      drop.disabled = list.disabled = resume.disabled = false
    }
  }
}
