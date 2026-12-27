import { TrailVault } from '../landing/vault.js'
import { Passage } from './trail.js'

// Alternate two independently addressable slots. A synchronous local write
// protects short runs on pagehide. Large histories use TrailVault's IndexedDB.
function stamp(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0
  return h
}
export class Safe {
  constructor(seed, creative) {
    this.seed = seed
    this.creative = creative
    this.key = 'tiny.valley.v2.' + (creative ? 'studio.' : '') + seed
    this.slots = [0, 1].map((i) => new TrailVault(this.key + '.' + i))
    this.legacy = new TrailVault(this.key.replace('.v2.', '.v1.'))
    this.locked = true
  }
  async slot(i) {
    const entry = await this.slots[i].read()
    if (!entry || stamp(entry.payload) !== entry.sum) throw Error('校验失败')
    const record = JSON.parse(entry.payload)
    if (record.data.seed !== this.seed || record.data.creative !== this.creative) throw Error('模式不符')
    return Passage.resume(record)
  }
  async load() {
    const k = localStorage.getItem(this.key)
    if (k === null && !this.slots.some((v) => localStorage.getItem(v.key) !== null)) {
      let b = null
      if (localStorage.getItem(this.legacy.key) !== null) {
        const old = await this.legacy.read()
        if (!old || old.seed !== this.seed || old.creative !== this.creative) throw Error('旧档未能读回')
        b = await Passage.restore(old)
      }
      this.locked = false
      return b
    }
    for (const i of k === '1' ? [1, 0] : [0, 1]) {
      if (localStorage.getItem(this.slots[i].key) === null) continue
      try {
        const b = await this.slot(i)
        this.current = i
        this.rescued = k !== String(i)
        this.locked = this.rescued
        return b
      } catch {}
    }
    throw Error('没有可安全恢复的进度')
  }
  write(b) {
    if (this.locked) return Promise.resolve(false)
    if (this.run) return this.run.then(() => this.write(b))
    const task = async () => {
      let ok = false

      try {
        if (this.b !== b || b.g.tick - this.base.g.tick >= 900) {
          this.base = b.checkpoint()
          this.b = b
        }
        const record = { base: this.base, data: b.export() }
        const payload = JSON.stringify(record),
          i = this.current === 0 ? 1 : 0
        const entry = { payload, sum: stamp(payload) }
        const slot = this.slots[i]
        let sync = false
        if (payload.length < 400000)
          try {
            const raw = JSON.stringify(entry)
            localStorage.setItem(slot.key, raw)
            sync = localStorage.getItem(slot.key) === raw
          } catch {}
        if (!sync) {
          if (!(await slot.write({ ...entry, track: [] }, false, true))) throw Error('写入失败')
          const copy = await slot.read()
          if (copy?.payload !== payload || copy.sum !== entry.sum) throw Error('复查失败')
        }
        localStorage.setItem(this.key, String(i))
        this.current = i
        ok = true
      } catch {
        ok = false
      }

      return ok
    }
    this.run = task().finally(() => {
      this.run = null
    })
    return this.run
  }
}
