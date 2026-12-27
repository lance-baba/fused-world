import { phase } from './frontier.js'
import { factoryHeight } from './landmark.js'
export const topOf = (c, n) =>
  ({
    hub: n.kind === 'hub' ? 30 + phase(c) * 7 : 0,
    home: 9 + Math.floor(n.people / 4) * 5,
    lab: 21,
    garden: c.skills.includes('high') ? 15 : 10,
    wind: 29,
    sun: 9,
    mill: 16,
    levee: 10,
    arch: 39,
  })[n.kind] ?? factoryHeight(c, n.kind)
