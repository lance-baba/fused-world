// Store small trails immediately (including pagehide). Oversize trails use
// a rotating IndexedDB slot: publish its pointer only after transaction commit.
function transfer(key, data) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('tiny.journeys', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('trails')
    open.onerror = open.onblocked = () => reject(Error('无法访问存储'))
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction('trails', data ? 'readwrite' : 'readonly')
      const store = tx.objectStore('trails')
      const req = data ? store.put(data, key) : store.get(key)
      tx.oncomplete = () => {
        db.close()
        resolve(req.result)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}
export class TrailVault {
  constructor(key) {
    this.key = key
    this.back = key + '.previous'
    this.pending = null
  }
  previous() {
    try {
      return !!localStorage.getItem(this.back)
    } catch {
      return false
    }
  }
  async read(backup = false) {
    try {
      const item = localStorage.getItem(backup ? this.back : this.key)
      return item?.startsWith('@') ? await transfer(this.key + item) : JSON.parse(item)
    } catch {
      return null
    }
  }
  write(data, rotate, large = false) {
    const task = async () => {
      try {
        const old = localStorage.getItem(this.key),
          back = localStorage.getItem(this.back)
        if (rotate && old) {
          if (old.startsWith('@')) localStorage.setItem(this.back, old)
          else
            try {
              localStorage.setItem(this.back, old)
            } catch {
              const ptr = ['@a', '@b', '@c'].find((k) => k !== back)
              await transfer(this.key + ptr, JSON.parse(old))
              localStorage.setItem(this.back, ptr)
            }
        }
        if (!large && data.track.length < 14000) {
          try {
            localStorage.setItem(this.key, JSON.stringify(data))
            return true
          } catch {}
        }
        const ptr = ['@a', '@b', '@c'].find((k) => k !== old && k !== localStorage.getItem(this.back))
        await transfer(this.key + ptr, data)
        localStorage.setItem(this.key, ptr)
        return true
      } catch {
        return false
      }
    }
    const next = this.pending ? this.pending.then(task) : task()
    this.pending = next
    next.then(() => {
      if (this.pending === next) this.pending = null
    })
    return next
  }
}
