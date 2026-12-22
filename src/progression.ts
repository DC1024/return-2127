import { has, reachable } from './model.ts'
import type { Action, State } from './model.ts'

export const attributes = ['技术', '交涉', '耐力'] as const
export const navigation = { F: '辨频', W: '懂行规', E: '回声记录匣' } as const
export type NavSkill = keyof typeof navigation
export type Loadout = { equipped: '' | NavSkill; points: [number, number, number] }
export type TrialKey = 'X' | 'Y' | 'Z' | 'V'
export const defaultLoadout = (): Loadout => ({ equipped: '', points: [0, 0, 2] })
export const packLoadout = (loadout: Loadout) => (loadout.equipped || '0') + loadout.points.join('')
export function unpackLoadout(value: string): Loadout {
  if (!/^[0FWE][0-2]{3}$/.test(value)) throw Error('航行配置无效')
  const points: Loadout['points'] = [Number(value[1]), Number(value[2]), Number(value[3])]
  if (points[0] + points[1] + points[2] !== 2) throw Error('航行属性必须用满两点')
  const equipped = value[0] === 'F' ? 'F' : value[0] === 'W' ? 'W' : value[0] === 'E' ? 'E' : ''
  return { equipped, points }
}
export const formatLoadout = (loadout: Loadout) =>
  attributes.map((label, i) => label + ' ' + loadout.points[i]).join(' · ') +
  ' / ' + (loadout.equipped ? navigation[loadout.equipped] : '未携带航行专长')

export function gainNavigation(before: State, after: State): NavSkill | '' {
  if ((before.id === 'FRT-03' || before.id === 'FRT-05') && !has(before, 'rimSignalVerified') && has(after, 'rimSignalVerified')) return 'F'
  if (before.id === 'CAR-07' && !has(before, 'cargoRelease') && has(after, 'cargoRelease')) return 'W'
  return ''
}

// A separate, single-use attempt. It does not resample an event or change
// the old choice keys, and its roll is independent of old option rolls.
export function navigationActions(s: State): Partial<Record<TrialKey, Action>> {
  const kit = s.progression
  if (!kit || s.end || s.pendingLeg || s.fuel <= 0) return {}
  const trial = (attribute: 0 | 1 | 2, text: string, result: string, flag: string,
    failure: string, spent: boolean, stay = false): Action => {
    const attempted = attribute === 1 ? 'navTransferTried' : 'navDistressTried'
    return {
      text, result, flags: [attempted, flag], dc: s.fixedNavigationDC ? 11 : 10 + s.difficulty, attribute, stay, side: stay,
      miss: { text, result: failure, flags: [attempted], stamina: spent ? -1 : 0, stay: true, side: true },
    }
  }
  if (s.id === 'FRT-04' && s.route === 'rim' && reachable(s, 'rim') && !has(s, 'navDistressTried')) {
    const tryWithEnergy = (a: Action): Action => (s.stamina ?? 6) < 1 ? { ...a, blocked: '须留 1 点体力承受失败' } : a
    const result: Partial<Record<TrialKey, Action>> = {}
    if (kit.equipped === 'F') result.X = tryWithEnergy(trial(0, s.plan ? '使用旧式辨频仪校验回波。' : '校验回波（辨频）。',
      '回波间隔丝毫没变。这是录音，不是有人还活着。我截下能核对的三段回声；要不要绕，还可以再选。', 'navEcho',
      '接收端反复失锁。我从维护口排查了一遍，耗掉一点体力，没能证实信号真假。', true, true))
    const eva = trial(2, '沿安全绳出舱核对航标。',
      '我在本船航标上看清了那艘船的冷却状态。求救重复播放太久，阴影不安全；夏岚等我扣好舱门，从另一侧滑过去。', 'navEVA',
      '冰尘把我的面罩打成一片白。我沿安全绳撤回舱内，耗掉一点体力，原来的走法还在。', true)
    // Y still advances the event on success. Never add evidence to its miss.
    if (s.echoRecorder && kit.equipped === 'E' && !s.simulation) {
      eva.flags = [...(eva.flags ?? []), 'navEcho']
      eva.text += '成功后记录匣将留存回波。'
      eva.result += '记录匣保存了三段可供核验的回波。'
    }
    result.Y = tryWithEnergy(eva)
    return result
  }
  if (s.id === 'CAR-07' && has(s, 'navEcho') && !has(s, 'navEchoUsed')) {
    return { V: { text: kit.equipped === 'E' ? '使用回声记录匣，提交核验记录（消耗记录，无需检定）。' : '交出回波记录，核验备用入口（消耗记录，无需检定）。',
      result: kit.equipped === 'E' ? '回声记录匣把三段间隔留成可核对的交接凭据。值班员收下记录，打开安全交接路线。' : '值班员对上三段重播的间隔，划掉那条假航线。她收走记录，替我打开备用闸口。',
      remove: ['navEcho'], flags: ['navEchoUsed'] } }
  }
  if (s.id === 'CAR-07' && kit.equipped === 'W' && !has(s, 'navTransferTried')) {
    return { Z: trial(1, s.plan ? '出示盖章调度牌，请值班工头作担保。' : '请值班工头作担保（懂行规）。',
      '靠工头担保过关。值班工头在「临时转运」一栏签了工号。我独立登船，未额外用油；她的担保只对今天这一班有效。', 'navSponsor',
      '值班工头不愿担保。她把单子推回窗口，单据和原来的转运方案照常可用。', false) }
  }
  return {}
}
