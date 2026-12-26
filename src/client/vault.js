const key = 'tiny-planet.river-3',
  previous = 'tiny-planet.river-2',
  old = 'tiny-planet.river-1'
// Only the worker can accept a save. Never reuse the slot it accepted
// until the replacement has been stored, read back and selected.
export function vault(storage) {
  let current
  function* candidates() {
    for (const prefix of [key, previous]) {
      const first = storage.getItem(prefix) === 'b' ? 'b' : 'a'
      for (const slot of [first, first === 'b' ? 'a' : 'b']) {
        const data = storage.getItem(prefix + '.' + slot)
        if (data !== null) yield { slot: prefix === key ? slot : 'legacy', data }
      }
    }
    const data = storage.getItem(old)
    if (data !== null) yield { slot: 'legacy', data }
  }
  return {
    candidates,
    accept(slot) {
      current = slot
    },
    write(data) {
      const slot = current === 'a' ? 'b' : 'a'
      const path = key + '.' + slot
      storage.setItem(path, data)
      if (storage.getItem(path) !== data) throw Error('存档写入失败')
      storage.setItem(key, slot)
      current = slot
    },
  }
}

// Catch up on ambient encounters together. Every event stays on the timeline.
// Building, family milestones, explicit saves and leaving the page stay immediate.
export function shouldSave(elapsed, events) {
  return (
    elapsed >= 150 ||
    events.some(
      (e) =>
        (e.cast && (e.site === undefined || elapsed >= 75)) ||
        ['built', 'order', 'reserve', 'flood'].includes(e.type),
    )
  )
}
