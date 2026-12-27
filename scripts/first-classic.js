// Regression fixtures keep their original rules even after a new chapter ships.
import { Passage } from '../src/basin/trail.js'
import { walk } from './first-basin.js'
export { defend, finish, place, walk, wait, use } from './first-basin.js'
export function approach() {
  const b = new Passage(42, false, true)
  walk(b, -10, 0)
  return b
}
