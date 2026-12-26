const key = 'tiny-planet.river-2',
  old = 'tiny-planet.river-1'
// Only the worker can accept a save. Never reuse the slot it accepted
// until the replacement has been stored, read back and selected.
export function vault(storage) {
  let current
  function* candidates() {
    const first = storage.getItem(key) === 'b' ? 'b' : 'a'
    for (const slot of [first, first === 'b' ? 'a' : 'b', 'legacy']) {
      const data = storage.getItem(slot === 'legacy' ? old : key + '.' + slot)
      if (data !== null) yield { slot, data }
    }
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
