import type { Follow, ID, State } from './model.ts'
import { has, reachable, voucher } from './model.ts'
// A card belongs to one phase. Story beats and promises are resolved before drawing.
export type Candidate = {
  id: ID
  station: number
  topic: string
  when: (s: State) => boolean
  weight: (s: State) => number
}
export const pool: Candidate[] = [
  { id: 'beds', station: 1, topic: 'people', when: (s) => s.route === 'res', weight: () => 1 },
  { id: 'rim', station: 1, topic: 'chart', when: (s) => s.route === 'rim', weight: () => 1 },
  { id: 'freight', station: 1, topic: 'trade', when: (s) => s.route === 'frt', weight: () => 1 },
  {
    id: 'archive',
    station: 2,
    topic: 'chart',
    when: (s) => !done(s, 'supply'),
    weight: (s) => (s.flags.includes('paper') ? 7 : s.route === 'res' ? 4 : 2),
  },
  {
    id: 'supply',
    station: 2,
    topic: 'trade',
    when: (s) => !done(s, 'archive'),
    weight: (s) => (s.route === 'frt' ? 6 : 3) + (voucher(s) ? 3 : 0),
  },
  {
    id: 'cross',
    station: 2,
    topic: 'passage',
    when: (s) => done(s, 'supply') || done(s, 'archive'),
    weight: () => 1,
  },
]
export const done = (s: State, id: ID) => s.history.some((h) => h.id === id)

const deadline = (q: Follow) => q.until ?? q.at
function ready(s: State, q: Follow) {
  return (
    q.at <= s.station &&
    s.station <= deadline(q) &&
    (!q.stations || q.stations.includes(s.station)) &&
    (!q.routes || (s.route !== null && q.routes.includes(s.route))) &&
    (!q.requires || q.requires.every((f) => has(s, f))) &&
    (!q.contact || reachable(s, q.contact))
  )
}
// Runs on the freshly copied state only. Never called during preview or render.
export function schedule(s: State, candidates: readonly Candidate[] = pool): ID | null {
  s.queue = s.queue.filter((q) => !done(s, q.id) && s.station <= deadline(q))
  if (s.fuel === 0) return 'rescue'
  if (s.station === 0) return 'trust'
  const final = s.station === 3
  if (final && done(s, 'signal')) return 'fare'
  // Explicit lead-ins (the existing call from the flotilla) are part of the
  // signal prerequisite. A stale, unreachable or ordinary task cannot hold it.
  const due = s.queue
    .filter((q) => (!final || q.beforeSignal) && ready(s, q))
    .sort((a, b) => b.rank - a.rank || deadline(a) - deadline(b))[0]
  if (due) {
    s.queue = s.queue.filter((q) => q.id !== due.id)
    return due.id
  }
  if (final) return 'signal'
  const bag = weighted(s, candidates)
  if (!bag.length) {
    if (s.station === 2 && !done(s, 'cross')) return 'cross'
    // No valid card. Offer explicit passage, never invent a meeting or jump.
    return null
  }
  if (bag.length === 1) return bag[0].id
  // Mulberry32, one draw only when there is a choice.
  let x = (s.rng = (s.rng + 0x6d2b79f5) >>> 0)
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  let n = (((x ^ (x >>> 14)) >>> 0) / 4294967296) * bag.reduce((v, c) => v + c.w, 0)
  for (const c of bag) if ((n -= c.w) < 0) return c.id
  return bag[bag.length - 1].id
}

// An outstanding promise reserves its card, including while out of range.
// Positive finite weights only. Any recent match applies one penalty.
export function weighted(s: State, candidates: readonly Candidate[] = pool) {
  const recent = s.history.slice(-2).map((h) => candidates.find((c) => c.id === h.id)?.topic)
  return candidates
    .filter(
      (c) => c.station === s.station && !done(s, c.id) && !s.queue.some((q) => q.id === c.id) && c.when(s),
    )
    .map((c) => ({ id: c.id, w: c.weight(s) * (recent.includes(c.topic) ? 0.55 : 1) }))
    .filter((c) => Number.isFinite(c.w) && c.w > 0)
}
