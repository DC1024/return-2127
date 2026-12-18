import { has, reached } from './model.ts'
import type { State } from './model.ts'

// Independent keyed draws. No mutable generator is shared with the event bag.
// The mixer is a permutation of 32-bit words. Reject the short final bucket.
function draw(seed: number, index: number, stream: number, faces: number) {
  let key = (seed ^ Math.imul(index + 1, 0x9e3779b1) ^ stream) >>> 0
  for (;;) {
    let x = key
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
    x = (x ^ (x >>> 16)) >>> 0
    if (x < Math.floor(4294967296 / faces) * faces) return (x % faces) + 1
    key = (key + 1) >>> 0
  }
}
const committedTurns = (s: State) => s.progression ? s.history.filter(h => !h.side).length : s.history.length
export const d20 = (s: State) => draw(s.seed, committedTurns(s), 0xd200abcd, 20)
export const navigationD20 = (s: State) => draw(s.seed, committedTurns(s), 0xd2009b11, 20)
export const rate = [75, 50, 25]
export const supplied = (s: State) =>
  s.station >= 1 &&
  s.station <= 7 &&
  !(has(s, 'drift') && s.station === reached(s, 'SPC-05') + 1) &&
  draw(s.seed, s.station, 0x4f494c21, 4) <= rate[s.difficulty] / 25
