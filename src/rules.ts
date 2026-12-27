import { contactDock, contactDockTitle } from './firstContact.ts'
import {
  version,
  priorVersion,
  levels,
  getSkills,
  learned,
  places,
  shortcutFor,
  has,
  done,
  shipment,
  reachable,
  port,
  people,
} from './model.ts'
import type { State, Action, Difficulty } from './model.ts'
import { card } from './events.ts'
import { miheTitle } from './miheExpansion.ts'
import { book } from './text.ts'
import { schedule } from './schedule.ts'
export function fresh(seed: number, start = 0, mask = 0, difficulty: Difficulty = 1): State {
  return {
    seed,
    rng: seed,
    start,
    traces: start,
    mask,
    difficulty,
    station: 0,
    route: null,
    id: 'MAIN-01',
    end: '',
    fuel: levels[difficulty].fuel,
    credits: levels[difficulty].credits,
    history: [],
    flags: [],
    queue: [],
    sequence: '',
    count: 0,
    threat: 0,
    errors: 0,
    people: [],
    contacts: [],
    pendingLeg: false,
    recap: '',
    overload: 0,
  }
}
export const boarded = (s: State) => !s.station && s.route !== null
export const awaitingDeparture = (s: State) => s.pendingLeg || boarded(s)
export const firstLeg: Action = {
  text: '离港，驶往环带中转站',
  result: '系缆松开。穿过碎石带后，我们靠上了环带中转站的栈桥。',
  fuel: -1,
}
export function legAction(s: State, forecast = false): Action {
  if (boarded(s)) return firstLeg
  const extra = Number(s.overload > 0 && s.route === 'frt') + Number(has(s, 'tax'))
  const saved = Number(has(s, 'saving')) + Number(!forecast && has(s, 'beacon') && s.seed % 3 === 0)
  const token = shipment(s)
  const pickup = token && (has(s, 'redirect') || (done(s, 'RES-12') && !has(s, 'held'))) ? token : undefined
  const n = s.station + 1
  const late = has(s, 'late') && s.credits > 0 && port({ ...s, station: n })
  return {
    redeem: pickup,
    text:
      (pickup ? '核销凭证并提货，' : '') +
      '启程，前往' +
      places[n] +
      (extra ? ' · ' + (has(s, 'tax') ? '绕行核验' : '超载航行') : '') +
      (late ? ' · 补交靠港费' : '') +
      (saved ? ' · 途中补给' : ''),
    result:
      (pickup ? '货签注销，预付款已兑成燃料。' : '') +
      '走完这一段，我们抵达' +
      places[n] +
      '。' +
      (saved ? '中继信标送来了航程补贴。' : '') +
      (extra && !pickup && !saved && s.fuel <= extra ? '余油耗尽，我们靠惯性滑到接管点。' : ''),
    fuel: -Math.min(s.fuel, 1 + extra) + saved + (pickup === 'box' ? 5 : pickup ? 3 : 0),
    money: late ? -1 : 0,
  }
}
export function options(s: State) {
  if (s.end || awaitingDeparture(s)) return []
  return card(s).options.filter((a) => a.skill === undefined || learned(s.mask, a.skill))
}
export function preview(s: State, a: Action) {
  if (s.end || (a.redeem && a.redeem !== shipment(s)) || (awaitingDeparture(s) && !s.fuel)) return null
  const fuel = a.fuel || 0,
    credits = a.money || 0,
    left = s.fuel + fuel
  if (left < 0 || s.credits + credits < 0) return null
  let ending = ''
  if (a.fatal) ending = 'FAIL-03'
  else if (s.id === 'SOS' && !left) ending = 'FAIL-01'
  else if (left > 0 && !awaitingDeparture(s)) {
    if (a.error && s.errors >= 2) ending = 'FAIL-03'
    else if ((a.threat || 0) > 0 && s.threat + (a.threat || 0) >= 3) ending = 'FAIL-02'
    else if (s.id === 'MAIN-03') {
      if (!done(s, 'MAIN-02') || !has(s, 'signal') || s.station !== 8) return null
      ending = 'MAIN-04'
    }
  }
  return { fuel, credits, traces: Number(!!ending) + Number(!!a.trace), ending }
}
export function apply(old: State, a: Action, key: string): State {
  const delta = preview(old, a)
  if (!delta) throw Error('行动不可用')
  const s: State = {
    ...old,
    fuel: old.fuel + delta.fuel,
    credits: old.credits + delta.credits,
    traces: old.traces + delta.traces,
    sequence: old.sequence + key,
    flags: [...old.flags],
    queue: [...old.queue],
    people: [...old.people],
    contacts: [...old.contacts],
    history: [...old.history],
    pendingLeg: false,
    recap: a.result,
  }
  const flag = (x: string) => {
    if (!has(s, x)) s.flags.push(x)
  }
  const remove = (...xs: string[]) => (s.flags = s.flags.filter((x) => !xs.includes(x)))
  if (a.redeem) {
    remove(a.redeem, 'redirect')
    flag('paid')
  }
  if (key === '-') {
    s.station++
    if ((s.station > 5 && !has(s, 'redirect')) || s.station > 7) remove('box', 'pin', 'redirect')
    s.count = 0
    remove('tax', 'saving', 'beacon')
    if (port(s)) remove('late')
    if (s.overload > 0) s.overload--
    if (!s.overload || s.station >= 7) {
      remove('heavy')
      s.overload = 0
    }
    const i = s.history.length - 1
    s.history[i] = {
      ...s.history[i],
      result: s.history[i].result + ' ' + a.result,
      arrival: s.station,
      fuel: s.fuel,
      credits: s.credits,
    }
  } else {
    const id = old.id
    if (id !== 'SOS' && !a.stay && !a.side) s.count++
    // The public evacuation shuttle does not give out a private frequency.
    const contact = old.miheArc && id === 'MAIN-01' && a.board === 'res' ? undefined : a.meet || a.board
    if (contact && !s.people.includes(contact)) s.people.push(contact)
    if (contact && !s.contacts.includes(contact)) s.contacts.push(contact)
    if (a.board) {
      if (s.route !== a.board) {
        remove('heavy', 'crowded')
        s.overload = 0
      }
      s.route = a.board
    }
    a.flags?.forEach(flag)
    if (a.flags?.includes('heavy')) s.overload = 3
    if (a.remove) remove(...a.remove)
    if (s.explicitContracts && id === 'CAR-05' && a.remove?.includes('heavy')) s.overload = 0
    if (a.flags?.includes('cutRes')) s.contacts = s.contacts.filter((x) => x !== 'res')
    if (a.flags?.includes('cutFrt')) s.contacts = s.contacts.filter((x) => x !== 'frt')
    if (
      a.follow &&
      !done(s, a.follow.id) &&
      !s.queue.some((q) => q.id === a.follow!.id && q.need === a.follow!.need)
    )
      s.queue.push(a.follow)
    s.threat = Math.max(0, s.threat + (a.threat || 0))
    s.errors += Number(!!a.error)
    if (a.error) s.recap += ' 姿态校准线又灭了一条。'
    if ((a.threat || 0) > 0) s.recap += ' 我的呼号被抄进了拦截名单。'
    if (s.miheArc && id === 'EXL-01' && s.station === 1 && !a.board) s.route = null
    if (id === 'CAR-08' || id === 'FRT-08') s.route = null
    if (id === 'MAIN-03') {
      s.station = 9
      flag('gift')
    }
    const shortcut = shortcutFor(a)
    if (shortcut) {
      s.station = shortcut.destination
      s.count = 0
      remove('shortcut')
      flag('skipped')
      s.queue = []
    }
    s.history.push({
      id,
      title: id === contactDock ? contactDockTitle : book[id]?.title || miheTitle(id) || '断供接管',
      ...(a.side ? { side: true as const } : {}),
      key,
      action: a.text,
      result: s.recap,
      station: s.station,
      route: s.route,
      fuel: s.fuel,
      credits: s.credits,
      cause: (a.error || a.fatal ? 'E' : '') + ((a.threat || 0) > 0 ? 'T' : ''),
    })
  }
  if (delta.ending) {
    s.end = delta.ending === 'MAIN-04' ? 'earth' : 'lost'
    s.id = delta.ending
  } else if (!boarded(s) && !a.stay) {
    s.id = schedule(s)
    s.pendingLeg = !s.id
  }
  return s
}
export function depart(s: State) {
  if (!awaitingDeparture(s) || !s.fuel || s.end) throw Error('不可离港')
  return apply(s, legAction(s), '-')
}
export function step(s: State, key: string) {
  return resolve(s, key, false)
}
function resolve(s: State, key: string, historical: boolean) {
  const actions = historical && s.id === 'SOS' && !s.end && !awaitingDeparture(s)
    ? card(s, true).options.filter((a) => a.skill === undefined || learned(s.mask, a.skill))
    : options(s)
  const a = actions['ABCD'.indexOf(key)]
  if (!a || key.length !== 1) throw Error('无效选择')
  return apply(s, a, key)
}
// A tilde marks the exact upgrade boundary. Only the recorded prefix may use old SOS outcomes.
export function code(s: State) {
  const n = s.legacySteps || 0
  const inputs = n ? s.sequence.slice(0, n) + '~' + s.sequence.slice(n) : s.sequence
  return [version, s.seed, s.start, s.mask, s.difficulty, inputs].join('/')
}
export function replay(raw: string) {
  const fields = raw.trim().split('/')
  const [v, seed, start, mask, d, seq] = fields
  if (
    (v !== version && v !== priorVersion) ||
    fields.length !== 6 ||
    !/^\d{1,10}$/.test(seed) ||
    +seed > 4294967295 ||
    !/^\d{1,15}$/.test(start) ||
    !/^[0-7]$/.test(mask) ||
    +start < getSkills(+mask).length ||
    !/^[012]$/.test(d) ||
    seq.length > 129 || !/^(?:[-ABCD]+~)?[-ABCD]*$/.test(seq) ||
    (v === priorVersion && seq.includes('~')) || seq.replace('~', '').length > 128
  )
    throw Error('复盘版本或数据不符')
  let s = fresh(+seed, +start, +mask, +d as Difficulty)
  const boundary = v === priorVersion ? seq.length : seq.indexOf('~')
  for (const k of seq.replace('~', ''))
    s = k === '-' ? depart(s) : resolve(s, k, s.sequence.length < boundary)
  if (boundary > 0) s.legacySteps = boundary
  return s
}
export function ending(s: State) {
  if (s.end === 'earth') {
    const first =
      {
        A: '撤离时，我只敢跟着绿色箭头走。',
        B: '撤离时，我跟着一条没有署名的短信走。',
        C: '撤离时，我挤到值班室门口，只想再核一遍日志。',
      }[s.sequence[0]] || ''
    return (
      '机器智能的引航灯在云层外熄灭。渡船停上地球隔离港的水泥坪，空气里有湿气和铁锈味。这是我第一次踩到地球的地面。\n' +
      first +
      (has(s, 'ledger') ? '周领班的半本账簿沉在包底。' : '') +
      (has(s, 'letterHome') ? '我替联名信上的人先看了一眼故土的天色。' : '') +
      (has(s, 'sketch') ? '夏岚的红线越过纸上最后一道刻度。' : '') +
      '\n2127 年离开时，我只带着父亲的一段录音。' +
      (has(s, 'old') ? '我在登记表边写下七号泊位。终端角落的几何符号闪了一下。' : '') +
      '我把那枚冰凉的外星录音片放在父亲的播放器旁。封条还在。'
    )
  }
  const tag = s.id === 'FAIL-02' ? 'T' : s.id === 'FAIL-03' ? 'E' : ''
  const lines = s.history
    .filter((h, i) =>
      tag ? h.cause.includes(tag) : h.id === 'SOS' || h.fuel < (s.history[i - 1]?.fuel ?? 9),
    )
    .slice(-3)
  return (
    (tag === 'T'
      ? '封锁通告里念出了我的完整呼号。前方所有通道都已关闭。我把船停稳，舱门外传来磁力靴的脚步声。'
      : tag === 'E'
        ? '最后一条姿态线熄灭了。星图定格成一片雪花，船在碎石流里失去了方向。我收好了父亲的录音。'
        : '最后一根油管被收回去。应急灯照着空空的油表。我靠住舱壁，又听了一遍父亲的留言。') +
    '\n\n航程回溯\n' +
    lines
      .map(
        (h) =>
          '《' +
          h.title +
          '》' +
          h.key +
          '　' +
          (tag
            ? h.result.split('。')[0] + '。' + (h.id === 'RES-11' ? '仪表缺损，航向报错。' : '')
            : '剩余 ' + h.fuel + ' 格油'),
      )
      .join('\n')
  )
}
