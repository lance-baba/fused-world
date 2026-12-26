// Only a single observation can be outstanding. Ignore late answers and
// dispose the isolated player when the session ends or the host cancels.
export function channel(port, profile, variation) {
  let pending
  const receive = ({ data }) => {
    if (!pending || data.turn !== pending.turn) return
    const p = pending
    pending = null
    clearTimeout(p.timer)
    if (data.error) p.reject(Error(data.error))
    else p.resolve(data.reply)
  }
  if (port.on) port.on('message', (data) => receive({ data }))
  else port.onmessage = receive
  port.postMessage({ profile, variation })
  return (seen) =>
    new Promise((resolve, reject) => {
      if (pending) throw Error('上个观察尚未处理')
      const timer = setTimeout(() => {
        pending = null
        reject(Error('试玩响应超时，已停止'))
      }, 5000)
      pending = { resolve, reject, timer, turn: seen.turn }
      port.postMessage({ seen })
    })
}
export function listen(port, create) {
  let choose
  const receive = ({ data }) => {
    try {
      if (!choose) {
        choose = create(data.profile, data.variation)
        return
      }
      port.postMessage({ turn: data.seen.turn, reply: choose(data.seen) })
    } catch (e) {
      port.postMessage({ turn: data.seen?.turn, error: e.message })
    }
  }
  if (port.on) port.on('message', (data) => receive({ data }))
  else port.onmessage = receive
}
