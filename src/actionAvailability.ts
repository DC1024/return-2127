import { awaitingDeparture, energy } from './journey.ts'
import { shipment } from './model.ts'
import type { Action, State } from './model.ts'

// Called only for an unavailable action. Do not use this view to gate choices.
export function unavailableReasons(s: State, a: Action): string[] {
  if (a.blocked) return [a.blocked]
  if (s.end) return ['航程已结束']
  if (a.redeem && a.redeem !== shipment(s)) return ['缺少可核销的凭证']

  const fuel = Math.max(0, -(a.fuel ?? 0) - s.fuel, awaitingDeparture(s) ? 1 - s.fuel : 0)
  const credits = -(a.money ?? 0) - s.credits
  // Navigation checks also require enough stamina to pay their failure cost.
  const failureCost = a.attribute !== undefined && a.miss ? -(a.miss.stamina ?? 0) : 0
  const stamina = Math.max(-(a.stamina ?? 0), failureCost) - energy(s)
  const reasons: string[] = []
  if (fuel > 0) reasons.push('燃料不足（缺 ' + fuel + ' 格）')
  if (stamina > 0) reasons.push('体力不足（缺 ' + stamina + ' 点）')
  if (credits > 0) reasons.push('信用点不足（缺 ' + credits + ' 点）')
  return reasons.length ? reasons : ['当前条件未满足']
}
