import type { State } from './model.ts'
import { schedule } from './schedule.ts'

export type Simulation = Readonly<{ refill: boolean; pass: boolean }>
export type Preferences = Simulation & { enabled: boolean }
export const simulationKey = 'return2127.simulation.v1'
export const disabled = (): Preferences => ({ enabled: false, refill: false, pass: false })

export function readSimulation(): Preferences | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(simulationKey) ?? 'null')
    if (value && ['enabled','refill','pass'].every(k => typeof value[k] === 'boolean'))
      return { enabled: value.enabled, refill: value.refill, pass: value.pass }
  } catch { /* Optional storage. */ }
}

export function snapshot(p?: Preferences): Simulation | undefined {
  if (p?.enabled && (p.refill || p.pass)) return Object.freeze({ refill: p.refill, pass: p.pass })
}

// Keep the longest matching prefix, including overlapping runs of Up.
export function titleSequence() {
  const sequence = '↑↑↓↓←→←→ba!'
  const keys = new Map(Object.entries({ ArrowUp:'↑', ArrowDown:'↓', ArrowLeft:'←', ArrowRight:'→',
    b:'b', B:'b', a:'a', A:'a', Enter:'!' }))
  let prefix = ''
  return (key: string) => {
    prefix += keys.get(key) ?? '?'
    while (!sequence.startsWith(prefix)) prefix = prefix.slice(1)
    if (prefix !== sequence) return false
    prefix = ''
    return true
  }
}

export function refill(s: State, capacity: number): State {
  if (!s.simulation?.refill || s.end) throw Error('不可补给')
  const next = { ...s, fuel: Math.max(8, s.fuel), stamina: capacity }
  // Re-enter the existing scheduler only if fuel exhaustion interrupted it.
  if (s.id === 'SOS') {
    next.id = schedule(next)
    next.pendingLeg = !next.id
  }
  return next
}
