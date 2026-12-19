import {has} from './model.ts'
import type {State} from './model.ts'

// Derive both views from the voyage flags. A corrected paper remains in hand.
export function records(s:State) {
  const rows:string[]=[]
  if (has(s,'cargoTicket')) rows.push('签回的工票｜正式配载时取得｜'+
    (has(s,'cargoRelease')?'已拆账，原联留存':'换船后仍有效，可在转运港拆账'))
  if (has(s,'cargoWeights')) rows.push('重量底联｜货船复核配载时取得｜'+
    (has(s,'cargoCorrection')?'已对封签，原联留存':'换船后仍有效，可在转运港核对封签'))
  if (has(s,'cargoReceipt')) rows.push('冷库回执｜无标箱复检时取得｜'+
    (has(s,'cargoTransfer')?'已核对移交，原联留存':'换船后仍有效，可在转运港查交接'))
  if (has(s,'navEchoUsed') || has(s,'navEcho')) rows.push('回波记录｜冷掉的求救灯塔校验所得｜'+
    (has(s,'navEchoUsed')?'已核验，记录已交出':'有效，可在转运港核验备用入口'))
  return rows
}

export function reason(s:State,key:string) {
  if (s.id==='FRT-04' && key==='X') return '本船能联系夏岚，随身仪器可以比对重复信号。'
  if (s.id!=='CAR-07') return ''
  if (key==='A' && has(s,'cargoTicket')) return '签回的工票把床位和货损分开列明，可以分别结账。'
  if (key==='B' && has(s,'cargoReceipt')) return '冷库回执上的箱号能追到下一次移交。'
  if (key==='B' && has(s,'cargoWeights')) return '凭货船复核时带走的重量底联，可以重做货损单。'
  if (key==='V' && has(s,'navEcho')) return '灯塔留下的三段回声能核对假航线，交出后不再保留。'
  if (key==='Z') return '随身调度牌上的工号可供值班工头查验。'
  return ''
}
