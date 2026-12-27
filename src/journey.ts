import { receivePumpNews } from './pump.ts'
import { echoStatus } from './evidence.ts'
import { advanceBook, bonusFor, emptyKit, initialPlan, packPlan, parsePlan, perform } from './logbook.ts'
import type { Plan } from './logbook.ts'
import { jointLetter, receiveJoint } from './joint.ts'
import { cargoLandfall, cargoStory } from './cargo.ts'
import { miheExpansionCard, miheExpansionLandfall, mihePass } from './miheExpansion.ts'
import { mihe, landfall } from './mihe.ts'
import { rimStory, rimLandfall } from './rim.ts'
import * as core from './rules.ts'
import { card } from './events.ts'
import { signalTrial, reachable, has, port, learned, skills, shipment, payable } from './model.ts'
import type { Action, State, Difficulty } from './model.ts'
import { d20, navigationD20, supplied } from './chance.ts'
import { attributes, navigationActions, packLoadout, unpackLoadout } from './progression.ts'
import type { Loadout, TrialKey } from './progression.ts'
export { awaitingDeparture, boarded, firstLeg } from './rules.ts'

export const version = '0.3.17'
export const echoRelease = '0.3.16'
export const contactRelease = '0.3.15'
export const miheLateRelease = '0.3.14'
export const miheTrialRelease = '0.3.13'
export const stationRelease = '0.3.12'
export const stationPreview = '0.3.11'
export const iceVersion = '0.3.10'
export const feedbackVersion = '0.3.9'
export const mobileVersion = '0.3.8'
export const firstStoryVersion = '0.3.7'
export const manualVersion = '0.3.6'
export const difficultyVersion = '0.3.5'
export const fixedDCVersion = '0.3.4'
export const rimVersion = '0.3.3'
export const cargoVersion = '0.3.2'
export const miheVersion = '0.3.1'
export const previous = '0.3.0'
export const rulesVersion = (s: State) => s.storyGrowth ? (s.originalStory ? firstStoryVersion : s.mobilePreview ? mobileVersion : s.feedbackPreview ? feedbackVersion : s.icePreview ? iceVersion : s.explicitContracts ? version : s.echoRecorder ? echoRelease : s.nextPreview ? contactRelease : s.miheLateEntry ? miheLateRelease : s.miheExpansion ? miheTrialRelease : s.stationChoices ? stationRelease : stationPreview) : s.plan ? manualVersion : s.progression ? (s.fixedNavigationDC ? fixedDCVersion : difficultyVersion) : s.rimArc ? rimVersion : s.cargoArc ? cargoVersion : s.miheArc ? miheVersion : previous
export function ending(s: State) {
  const body = core.ending(s)
  if (!s.miheArc || s.end !== 'earth') return body
  const memory = [landfall(s), miheExpansionLandfall(s), jointLetter(s), s.cargoArc ? cargoLandfall(s) : '', s.rimArc ? rimLandfall(s) : ''].filter(Boolean).join('\n')
  return memory ? body.replace('\n2127 年', '\n' + memory + '\n2127 年') : body
}
export const capacity = 6
export const energy = (s: State) => s.stamina ?? capacity
export function fresh(seed: number, start = 0, mask = 0, difficulty: Difficulty = 1, loadout: Loadout = emptyKit(), plan: Plan = initialPlan(), storyGrowth = true, echoRecorder = storyGrowth, explicitContracts = echoRecorder): State {
  const validated = parsePlan(packPlan(loadout,plan), storyGrowth && echoRecorder)
  return { ...core.fresh(seed, start, mask, difficulty), ...(storyGrowth ? {storyGrowth:true,stationChoices:true as const,miheExpansion:true as const,miheLateEntry:true as const,nextPreview:true as const,...(echoRecorder && explicitContracts ? {explicitContracts:true as const} : {}),...(echoRecorder ? {echoRecorder:true as const} : {})} : {}), miheArc: true, cargoArc: true, rimArc: true, progression: validated.kit, plan: validated.plan, stamina: capacity }
}
export function legAction(s: State, forecast = false): Action {
  const n = s.station + 1
  return { ...core.legAction(s, forecast), stamina: n > 1 && port({ ...s, station: n }) ? 1 : 0 }
}

// Cost is paid on either outcome. Only success carries the original rewards,
// flags, follow-up, and route change. Debt and delivery use different actions.
const work: Record<string, string> = {
  'RES-01': 'CD',
  'RES-02': 'ABC',
  'RES-03': 'BD',
  'RES-05': 'ABC',
  'RES-06': 'ABCD',
  'RES-07': 'ABC',
  'RES-08': 'BC',
  'RES-09': 'B',
  'EXL-01': 'A',
  'EXL-02': 'B',
  'EXL-03': 'AB',
  'EXL-06': 'BCD',
  'EXL-07': 'BC',
  'CAR-01': 'C',
  'CAR-02': 'A',
  'CAR-03': 'A',
  'CAR-04': 'AC',
  'CAR-05': 'C',
  'CAR-06': 'C',
  'CAR-07': 'BC',
  'FRT-01': 'AB',
  'FRT-02': 'B',
  'FRT-04': 'A',
  'FRT-07': 'AC',
  'SPC-01': 'D',
  'SPC-02': 'BD',
  'SPC-03': 'BCD',
  'SPC-04': 'D',
  'SPC-05': 'D',
  'SPC-06': 'D',
  SOS: 'D',
}
const heavy = new Set([
  'RES-02B',
  'RES-05A',
  'RES-06B',
  'RES-07B',
  'EXL-06C',
  'EXL-07B',
  'CAR-05C',
  'CAR-06C',
  'SPC-02B',
  'SOSD',
])
// Minimum d20, failure report, optional extra loss or critical accident.
const checks: Record<string, [number, string, ('fuel' | 'fatal')?]> = {
  'RES-01C': [5, '原船赶不上交接，撮合费没拿到。'],
  'RES-02A': [4, '工时单未通过复核，这班白忙了。'],
  'RES-03B': [6, '接头堵了，混合油全漏进回收槽。'],
  'RES-03D': [3, '滤芯破裂，油款已经付了。'],
  'RES-05A': [7, '拖缆断开，货柜滑进碎石带。'],
  'RES-05B': [8, '罐壁裂开，机械臂空手收回。'],
  'RES-06B': [5, '新阀口径不对，工料钱没能退回来。'],
  'RES-06D': [3, '阀芯碎了，只好替他们呼叫维修站。'],
  'RES-07A': [5, '芯片都受了潮，没人收。'],
  'RES-07B': [7, '泵里只有一层油泥。'],
  'RES-11A': [5, '暗礁击穿姿态舱，航船失去控制。', 'fatal'],
  'EXL-06C': [5, '复写纸已经褪色，名单核验没能通过。'],
  'EXL-06D': [2, '交接时刻不全，申请被退了回来。'],
  'EXL-02B': [6, '搬运单被退回，老人只能回去排队。'],
  'CAR-02A': [5, '配平单被退回，领班没付工钱。'],
  'CAR-03A': [7, '夹层卡住了，重新靠泊用掉一格油。', 'fuel'],
  'CAR-05C': [6, '锁扣断开，货舱失压，航行被迫终止。', 'fatal'],
  'FRT-03B': [6, '回波散了，搜索耗掉一格油。', 'fuel'],
  'FRT-05B': [6, '错过避风点，搜索耗掉一格油。', 'fuel'],
  'FRT-06B': [6, '碎石撞毁了姿态控制器。', 'fatal'],
  'SPC-01D': [3, '管路还在漏，损失了一格油。', 'fuel'],
  'SPC-02B': [8, '切割引发泄压，燃料芯被卷走了。'],
  'SPC-02D': [3, '气密门变形，没能取出燃料芯。'],
  'SPC-05C': [7, '飞船偏离航道，再也没能恢复姿态。', 'fatal'],
  'SPC-05D': [4, '引力井边缘打滑，多耗了一格油。', 'fuel'],
  'SPC-06D': [5, '拟合中断，没走成捷径。修正方向耗掉一格油。', 'fuel'],
  SOSD: [4, '转运泵未能复位，最后的接管时间到了。'],
}
export const percent = (a: Action) => (21 - (a.dc ?? 1)) * 5
export function encounter(s: State) {
  const extraStory = miheExpansionCard(s)
  if (extraStory) return extraStory
  const c = card(s)
  if (s.miheArc) mihe(s, c)
  if (s.cargoArc) cargoStory(s, c)
  const id = s.id,
    stock = supplied(s),
    ops = c.options
  // Work compensation is negotiated in advance, independent of the market.
  if (id === 'RES-02' || id === 'RES-07') {
    ops[1].fuel = Math.max(2, ops[1].fuel || 0)
  }
  if (id === 'CAR-02' && has(s, 'expert')) {
    c.body += '\n「上回你替我找出了三笔错账。今天把清单做完，再给你一格船油。」'
    ops[0].fuel = 1
    ops[0].result += ' 周领班兑现了承诺，把一格船油划给我。'
  }
  if (id === 'FRT-02' && (has(s, 'mechanic') || has(s, 'charts'))) {
    c.body += '\n「上回在维修坞多亏你搭手。帮我校完这把尺，备用油分你一格。」'
    ops[1].fuel = 1
    ops[1].result += ' 夏岚从自己的副罐分给我一格油。'
  }
  // A timely identification avoids the original trap, but the approach still burns fuel.
  const approach: Record<string, string> = {
    'FRT-03': '接近时发现了作废的前缀。我及时折返，没留下尾迹。',
    'FRT-04': '散热翼早已冰冷。我在伏击艇亮灯前脱离了接驳口。',
    'FRT-05': '我在禁航线前读懂了加密头，赶在警戒灯亮起之前转向。',
  }
  if (approach[id]) {
    const miss = ops[0]
    ops[0] = { text: miss.text, result: approach[id], fuel: miss.fuel, dc: 9, miss }
  }
  if (id === 'SOS') {
    const sale = port(s) && stock && !has(s, 'emergencySale' + s.station)
    const token = shipment(s)
    c.body = '油表归零，不能启程。只剩一次原地行动，仍为零就会自动中断。'
    if (token) c.body += '\n本站预付凭证有效。'
    else if (sale) c.body += '\n本站有一份应急油，限购一次。'
    else {
      c.body += '\n此处没有可售燃料，信用点无法换油。'
      ops[0].blocked = '无供应'
    }
    if (!token) ops[0].flags = ['emergencySale' + s.station]
    if (ops[1].fuel) c.body += '\n弥禾认出了我的工号。「上次你帮大家核了名单，这份油留给你。」'
    else if (!port(s) && stock && !has(s, 'tow' + s.station)) {
      c.body += '\n巡航拖船愿意分油，须自己出舱接管。'
      ops[1] = {
        text: '穿上作业服，出舱接驳。',
        result: '接头锁紧，拖船留下两格油。',
        stamina: -2,
        fuel: 2,
        flags: ['tow' + s.station],
        dc: 6,
        miss: { text: '', result: '对接超时，拖船离开了。' },
      }
    }
    if (!ops[1].fuel) ops[1].text = '发出最后一轮信号。附近没有救援船。'
    if (ops[3] && learned(s.mask, 1)) c.body += '\n栈桥还有一张转运泵急修单。'
  }
  if (id === 'EXL-08') {
    const witness = s.history.some((x) => x.id === 'EXL-06' && x.key === 'B')
    c.body += witness
      ? '\n「你替我作证，我才分到那张折叠床。今天轮到我替你付船费了。」'
      : '\n「你留下来帮我们对完名单。今天这趟船费算我们的。」'
    ops[0].money = 1
    ops[0].result += ' 当晚安置廊的幸存者把一枚船费转回我的账户。'
  }
  if (id === 'EXL-04' && ops[0].money && !stock)
    ops[0] = {
      text: '听完船规，替下一位乘客留着空位。',
      result: '船上没有多余的油，弥禾收好登记单。',
      flags: ['seat'],
    }
  if (id === 'CAR-08' && !stock) ops[0].blocked = '无供应'
  if (!stock && ['FRT-03', 'FRT-05'].includes(id)) {
    ops[1].fuel = 0
    ops[1].result = '我们找到了避风点，储罐已经空了。'
  }
  if (!stock && id === 'FRT-07') {
    ops[2].fuel = 0
    ops[2].result = '我把信标接好，值守箱里只剩空罐。'
  }
  if (id === 'EXL-05' && !has(s, 'wait') && !has(s, 'shuttle') && !has(s, 'help') && !has(s, 'loanCard')) {
    ops[2].fuel = 0
    ops[2].result = '弥禾点点头，让大家退回矿道。'
  }
  if (id === 'EXL-05' && has(s, 'shuttle'))
    c.body += ' 穿梭艇乘客托弥禾留了两枚燃料芯，提醒巡逻风险时可以带走。'
  if (s.progression && id === 'FRT-04' && has(s, 'navEcho'))
    c.body += '\n回波记录已存下。' + echoStatus(s)
  if (s.explicitContracts) {
    if (id==='CAR-04') ops[0].text += '（超载期间每段多耗 1 格油）'
    if (id==='CAR-05' && s.overload>0) ops[1].text += '（解除超载，仍需承担违约）'
    if (id==='SPC-04') ops[3].text += '（下一段绕行多耗 1 格油）'
    if (id==='SPC-05') ops[3].text += '（成功会错过下一站商业补给窗）'
    if (id==='FRT-06') ops[1].text += '（成功仍增加 1 次航向错误）'
  }
  if (s.progression && id === 'CAR-07' && has(s, 'navTransferTried'))
    c.body += '\n这班的担保没有办成，窗口仍可办理原有的转运方案。'
  c.options = ops
    .filter((a) => a.skill === undefined || learned(s.mask, a.skill))
    .map((a, i) => {
      const k = 'ABCD'[i],
        tag = id + k
      if (a.skill !== undefined) a.text += '（' + skills[a.skill] + '解锁）'
      if (!a.redeem && (work[id]?.includes(k) || (id === 'RES-12' && payable(s).length && k === 'B')))
        a.stamina = heavy.has(tag) ? -2 : -1
      const check = checks[tag]
      if (check) {
        const [dc, result, loss] = check
        a.dc = dc
        a.miss = {
          text: a.text,
          result,
          fatal: loss === 'fatal',
          fuel: loss === 'fuel' ? -1 : Math.min(0, a.fuel || 0),
          money: Math.min(0, a.money || 0),
        }
      }
      if (a.miss) Object.assign(a.miss, { text: a.text, stamina: a.stamina })
      return a
    })
  if (signalTrial(s)) {
    const ice = id === 'FRT-03'
    const labels = ice ? ['沿满格信号靠泊。','循低频钟接近。','沿冰环外缘绕开。']
      : ['跟一号警告信号走。','循二号民用引航码走。','稳住船体，记录三号波形。']
    labels.forEach((text,i) => {
      const action = ops[i]
      action.text = text
      if (action.miss) action.miss.text = text
    })
    if (has(s,'calibrated') && reachable(s,'rim')) {
      // RES-07 also sets calibrated, but only the receiver test records samples.
      const samples = s.history.some(h => h.id === 'FRT-02' && h.key === 'B' && !h.side)
      if (samples) c.body += ice
        ? '\n我把两段录音叠在一起。A 每次都在第三秒响一声杂音，分毫不差。B 的钟声忽高忽低，像在随船靠近。'
        : '\n一号信号连停顿里的电流声都一模一样。二号在杂讯里断了两次，但那段引航节奏没变。'
      if (!has(s,'rimSignalVerified')) {
        if (samples) for (const outcome of [ops[1],ops[1].miss]) if (outcome) {
          outcome.flags = [...(outcome.flags ?? []),'rimSignalVerified']
          outcome.result += '我把两段信号的差异记进了辨伪记录。'
        }
        // Only preserve the old crew-only exit if R is unavailable and
        // the deterministic C choice risks exhausting the next leg.
        const fuel = s.fuel + (ops[2].fuel ?? 0)
        if (s.route === 'rim' && !rest(s) && (fuel <= 0 || fuel + (legAction({...s,fuel},true).fuel ?? 0) <= 0))
          c.options[0] = {text:'保持航向，放弃接近。',result:'我保持航向，没有靠近信号源，也没做辨伪记录。'}
      }
    }
  } else if (s.rimArc) rimStory(s, c)
  return c
}
export function options(s: State) {
  return s.end || core.awaitingDeparture(s) ? [] : encounter(s).options
}
export function rest(s: State): Action | undefined {
  if (
    energy(s) > 2 ||
    !s.fuel ||
    s.end ||
    core.awaitingDeparture(s) ||
    (s.miheExpansion && s.id.startsWith('MIHE-')) ||
    s.id.startsWith('MAIN') ||
    ['EXL-04', 'EXL-08', 'EXL-05', 'RES-12', 'CAR-08', 'FRT-08'].includes(s.id) ||
    (s.id === 'FRT-07' && shipment(s))
  )
    return
  if (s.id === 'FRT-03' && signalTrial(s)) {
    // Budget only the known leg, even when another encounter might intervene.
    // Never consult the next draw, beacon roll or future rescue.
    if (s.fuel + (legAction(s, true).fuel ?? 0) > 0) return {
      text: '放弃这次靠泊，沿当前航向撤离。不回体，不补给，不核验坐标。',
      result: '我关掉靠泊请求，沿原航向撤离。没拿到补给，也没查明哪份坐标可信。整班值守，体力未恢复。',
    }
    return {
      text: '放弃靠泊，回舱休息。按当前油量，下一跳可能断供，休息不补油。',
      stamina: 3,
      result: '我睡过了这班交接。醒来时，窗口已关闭。',
    }
  }
  return {
    text: '放弃这次机会，回舱休息。',
    stamina: 3,
    result: s.cargoArc && s.id === 'CAR-07'
      ? '我撤下联运预订，回舱睡了一班。醒来时窗口已经关闭，散客廊还有一排候补座。'
      : '我睡过了这班交接。醒来时，窗口已关闭。',
  }
}
export function preview(s: State, a: Action) {
  if (a.blocked || (a.attribute !== undefined && a.miss && energy(s) + (a.miss.stamina ?? 0) < 0)) return null
  const d = core.preview(s, a)
  const stamina = Math.min(capacity - energy(s), a.stamina ?? 0)
  return !d || energy(s) + stamina < 0 ? null : { ...d, stamina }
}
function commit(s: State, a: Action, key: string) {
  const delta = preview(s, a)
  if (!delta) throw Error('行动不可用')
  const next = core.apply(s, a, key)
  if (s.simulation) next.traces = s.traces
  next.stamina = energy(s) + delta.stamina
  next.history.at(-1)!.stamina = next.stamina
  return next
}
export function depart(s: State) {
  if (!core.awaitingDeparture(s) || !s.fuel || s.end) throw Error('不可离港')
  const arrived = commit(s, legAction(s), '-')
  if (s.plan) receiveJoint(arrived)
  receivePumpNews(arrived)
  return advanceBook(s,arrived,'-')
}
export function actionFor(s: State, key: string) {
  return key === 'Q' ? mihePass(s) : key === 'R' ? rest(s) : /^[XYZV]$/.test(key) ? navigationActions(s)[key as TrialKey] : options(s)['ABCD'.indexOf(key)]
}
export function step(s: State, key: string) {
  if (s.plan && (/^[a-v024]$/.test(key) || (s.stationChoices && /^:[acdfhimnopsu][BCD]$/.test(key)))) return advanceBook(s,perform(s,key),key)
  const next = resolve(s,key)
  return advanceBook(s,next,key)
}
// Recomputed when replaying. Keep presentation data out of saves and the event log.
export const losses = new WeakMap<State['history'][number], string>()
function resolve(s:State,key:string) {
  const a = key.length === 1 && actionFor(s, key)
  if (!a || !preview(s, a)) throw Error('行动不可用')
  if (!a.dc || !a.miss) return commit(s, a, key)
  const review = a.attribute !== undefined && s.plan?.review === String(a.attribute) && !has(s,'reviewSpent')
  const checked = (outcome: Action) => {
    const next = commit(s,outcome,key)
    if (review) next.flags.push('reviewSpent')
    return next
  }
  if (s.simulation?.pass) return checked({ ...a, result: '模拟检定通过。' + a.result })
  const attribute = a.attribute
  const bonus = attribute === undefined ? 0 : bonusFor(s,attribute)
  const die = attribute === undefined ? d20(s) : navigationD20(s)
  const ok = die + bonus >= a.dc
  const outcome = ok ? a : a.miss
  const result =
    'd20 掷出 ' + die + ' · 需 ≥ ' + a.dc + ' · ' + (ok ? '成功' : '失败') +
    (attribute === undefined ? '' : '〔' + attributes[attribute] + (review ? '·复训' : '') + ' +' + bonus + '＝' + (die + bonus) + '〕') + '。' + outcome.result
  const next = checked({ ...outcome, result })
  if (!ok) {
    const cost = [
      ['燃料', next.fuel - s.fuel], ['体力', energy(next) - energy(s)],
      ['信用点', next.credits - s.credits], ['损伤', next.errors - s.errors],
      ['拦截风险', next.threat - s.threat],
    ] as const
    losses.set(next.history.at(-1)!, cost.filter(([,n]) => n)
      .map(([label,n]) => label + (n > 0 ? ' +' : ' −') + Math.abs(n)).join('、') || '未扣资源')
  }
  return next
}

// The old replay is resolved by the old engine up to !. Preserve its nested
// ~ boundary, route RNG, pending event and history. New draws use turn/station.
function upgrade(old: State): State {
  const s: State = { ...old, stamina: capacity }
  if (old.sequence.length) s.upgradedAt = old.sequence.length
  return s
}
export function code(s: State) {
  if (s.simulation) throw Error('模拟航程不生成复盘码')
  const n = s.upgradedAt ?? 0
  const prefix = n ? core.code({ ...s, sequence: s.sequence.slice(0, n) }).split('/')[5] + '!' : ''
  return [rulesVersion(s), s.seed, s.start, s.mask, s.difficulty, ...(s.plan ? [packPlan(s.progression!,s.plan)] : s.progression ? [packLoadout(s.progression)] : []), prefix + s.sequence.slice(n)].join('/')
}
export function replay(raw: string): State {
  const text = raw.trim()
  if (![version, echoRelease, contactRelease, miheLateRelease, miheTrialRelease, stationRelease, stationPreview, iceVersion, feedbackVersion, mobileVersion, firstStoryVersion, manualVersion, difficultyVersion, fixedDCVersion, rimVersion, cargoVersion, miheVersion, previous].includes(text.split('/', 1)[0])) return upgrade(core.replay(text))
  const fields = text.split('/')
  const contracts = fields[0] === version
  const echoRules = contracts || fields[0] === echoRelease
  const contactRules = echoRules || fields[0] === contactRelease
  const miheRules = contactRules || fields[0] === miheLateRelease || fields[0] === miheTrialRelease
  const story = miheRules || fields[0] === stationRelease || fields[0] === stationPreview || fields[0] === iceVersion || fields[0] === feedbackVersion || fields[0] === mobileVersion || fields[0] === firstStoryVersion
  const current = story || fields[0] === manualVersion
  const upgraded = current || fields[0] === difficultyVersion || fields[0] === fixedDCVersion
  const moves = fields.at(-1)!
  if (fields.length !== (upgraded ? 7 : 6) || moves.length > (miheRules || fields[0]===stationRelease ? 256 : 160) ||
    !(miheRules ? /^(?:[ABCDQRXYZVa-v024-]|:[acdfhimnopsu][BCD])*$/ : fields[0]===stationRelease ? /^(?:[ABCDRXYZVa-v024-]|:[acdfhimnopsu][BCD])*$/ : current ? /^[ABCDRXYZVa-v024-]*$/ : upgraded ? /^[ABCDRXYZV-]*$/ : /^(?:[ABCD-]+(?:~[ABCD-]*)?!)?[ABCDR-]*$/).test(moves))
    throw Error('复盘格式错误')
  const [prefix, seq] = moves.includes('!') ? moves.split('!') : ['', moves]
  if (current) {
    if (!/^[0-7]$/.test(fields[3])) throw Error('专长记录无效')
    const seed = core.replay(['0.2.2',fields[1],fields[2],'0',fields[4],''].join('/'))
    const { kit, plan } = parsePlan(fields[5],echoRules)
    if (story && (plan.job!=='-' || plan.offers!=='024')) throw Error('剧情航程无需预选委托')
    let state = fresh(seed.seed,seed.start,+fields[3],seed.difficulty,kit,plan,story,echoRules,contracts)
    if (!contactRules) delete state.nextPreview
    if (!contactRules && fields[0]!==miheLateRelease) delete state.miheLateEntry
    if (!miheRules) delete state.miheExpansion
    if (!miheRules && fields[0]!==stationRelease) delete state.stationChoices
    if (fields[0] === firstStoryVersion) state.originalStory=true
    if (fields[0] === iceVersion) state.icePreview=true
    if (fields[0] === feedbackVersion) state.feedbackPreview=true
    if (fields[0] === mobileVersion) state.mobilePreview=true
    for (const key of moves.match(/:..|./g)??[]) state = key==='-' ? depart(state) : step(state,key)
    return state
  }
  const base = ['0.2.2', ...fields.slice(1, 5), prefix].join('/')
  let s = upgrade(core.replay(base))
  if (fields[0] !== previous) {
    if (prefix) throw Error('旧局请使用原版复盘码')
    s.miheArc = true
    if (upgraded || fields[0] === rimVersion || fields[0] === cargoVersion) s.cargoArc = true
    if (upgraded || fields[0] === rimVersion) s.rimArc = true
    if (upgraded) s.progression = unpackLoadout(fields[5])
    if (fields[0] === fixedDCVersion) s.fixedNavigationDC = true
  }
  for (const key of seq) s = key === '-' ? depart(s) : step(s, key)
  return s
}
