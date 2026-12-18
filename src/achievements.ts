import { has } from './model.ts'
import type { State } from './model.ts'
import { cargoEvidence } from './cargo.ts'

export const achievements = [
  ["地球的灯","你见过许多港灯。第一次在舷窗外认出地球的那一盏，才知道什么叫到家。"],
  ["底联还在","船换了，口袋里的纸没换。到了转运港，让那张从旧船带下来的底联替你开口。"],
  ["下一艘船","你验清了那条路，却没领走那份油。公用浮标还亮着，下一艘船会看见。"],
  ["名单上的最后一行","名单上没有那艘驳船。把它补进去，等领航艇为那一行字掉头。"],
  ["这一班算我的","手里没有一张可用的货凭。那张账单的最后一笔，是你在窗口值完的一班工划掉的。"],
  ["回声作证","别让那段回声留在熄灯的塔里。把记录带到转运港，交给值班员核验。"],
  ["逆风返航","出港前，你选了最难走的一档。后来，地球港还是为你亮了灯。"],
] as const

// Match the document actually redeemed, then require a later change of ship.
export function transferred(before: State, after: State) {
  for (const [result, proof, event, key] of [
    ['cargoRelease','cargoTicket','CAR-01','B'],
    ['cargoCorrection','cargoWeights','CAR-01','C'],
    ['cargoTransfer','cargoReceipt','CAR-03','C'],
  ]) {
    if (!has(before,proof) || has(before,result) || !has(after,result)) continue
    const i = before.history.findIndex(h => h.id === event && h.key === key)
    if (i >= 0 && before.history.slice(i+1).some(h => h.route && h.route !== before.history[i].route)) return true
  }
  return false
}

export function earned(before: State, after: State) {
  if (after.simulation || before.simulation || before.end) return []
  const gained = (f: string) => !has(before,f) && has(after,f)
  const port = before.id === 'CAR-07'
  const earth = after.end === 'earth'
  return [
    earth,
    port && transferred(before,after),
    before.id === 'FRT-08' && (gained('rimTideShared') || gained('rimSignalShared')),
    before.id === 'EXL-03' && gained('escortCopy'),
    port && !cargoEvidence(before) && gained('cargoShift'),
    port && has(before,'navEcho') && !has(after,'navEcho') && gained('navEchoUsed'),
    earth && before.difficulty === 2,
  ].flatMap((yes,i) => yes ? [i] : [])
}

const records = new Set<number>()
const key = (i:number) => 'return2127.achievement.' + i
export function achieved(i:number) {
  try { if (localStorage.getItem(key(i)) === '1') records.add(i) } catch {}
  return records.has(i)
}
// Only called by the live player, never by the replay engine.
export function recordAchievements(before: State, after: State) {
  const ids = earned(before,after).filter(i=>!achieved(i))
  for (const i of ids) {
    records.add(i)
    try { localStorage.setItem(key(i),'1') } catch { /* Tab only. */ }
  }
  return ids
}
