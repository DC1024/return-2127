import { cards } from './events.ts'
import { voucher, learned, version, places, levels, has, getSkills, price } from './model.ts'
import type { State, Follow, Action, Difficulty } from './model.ts'
import { schedule, done } from './schedule.ts'
export function fresh(seed: number, start = 0, mask = 0, difficulty: Difficulty = 1): State {
  return {
    difficulty,
    seed,
    rng: seed,
    start,
    mask,
    traces: start,
    station: 0,
    route: null,
    fuel: levels[difficulty].fuel,
    credits: levels[difficulty].credits,
    people: [],
    contacts: [],
    flags: [],
    queue: [],
    history: [],
    id: 'trust',
    end: '',
  }
}
export function options(s: State): Action[] {
  if (s.end || awaitingDeparture(s)) return []
  return cards[s.id](s).options.filter(
    (a): a is Action => !!a && (a.skill === undefined || learned(s.mask, a.skill)),
  )
}
function next(s: State) {
  const id = schedule(s)
  if (id) s.id = id
  else s.pendingLeg = true
}
// Boarding is a checkpoint inside the opening card. The leg is confirmed separately.
export const boarded = (s: State) => s.station === 0 && s.route !== null
export const firstLeg: Action = {
  text: '离港，驶往环带中转站',
  result: '系缆松开。穿过碎石带后，我们靠上了环带中转站的栈桥。',
  leg: true,
}
export const awaitingDeparture = (s: State) => boarded(s) || !!s.pendingLeg
export const legAction = (s: State): Action =>
  boarded(s)
    ? firstLeg
    : {
        text: '离港，驶往' + places[s.station + 1],
        result: '航段结束，抵达' + places[s.station + 1] + '。',
        leg: true,
      }
// Pure arithmetic only. Neither the draw queue nor the PRNG runs during preview.
export function preview(s: State, a: Action) {
  if (s.end || (a.redeem && !voucher(s)) || (a.leg && !s.fuel)) return null
  if (a.leg && s.station >= 3 && !(s.station === 3 && s.id === 'fare' && has(s, 'gift') && done(s, 'signal')))
    return null
  if (a.leg && s.station === 0 && !boarded(s)) return null
  const fuel = (a.fuel ?? 0) + (a.redeem ? 2 : 0) - (a.leg ? 1 : 0)
  const credits = a.money ?? 0
  const balance = s.fuel + fuel
  if (balance < 0 || s.credits + credits < 0) return null
  const end: State['end'] =
    s.fuel === 0 && !balance ? 'lost' : s.station + Number(!!a.leg) === 4 && balance > 0 ? 'earth' : ''
  return { fuel, credits, traces: end ? 1 : 0, end }
}
function resources(old: State, a: Action) {
  const d = preview(old, a)
  if (!d) throw Error('资源不足或凭证无效')
  return {
    fuel: old.fuel + d.fuel,
    credits: old.credits + d.credits,
    traces: old.traces + d.traces,
    station: old.station + Number(!!a.leg),
    end: d.end,
  }
}
export function depart(old: State): State {
  if (!awaitingDeparture(old) || !old.history.length) throw Error('当前不在离港确认点')
  const leg = legAction(old)
  const s: State = {
    ...old,
    ...resources(old, leg),
    queue: [...old.queue],
    history: [...old.history],
  }
  delete s.pendingLeg
  const row = s.history.at(-1)!
  s.history[s.history.length - 1] = {
    ...row,
    result: row.result + ' ' + leg.result,
    station: s.station,
    fuel: s.fuel,
  }
  next(s)
  return s
}
export function step(old: State, key: string): State {
  const a = options(old)['ABCD'.indexOf(key)]
  if (!a || key.length !== 1 || old.end) throw Error('无效行动')
  const s: State = {
    ...old,
    ...resources(old, a),
    flags: [...old.flags],
    people: [...old.people],
    contacts: [...old.contacts],
    queue: [...old.queue],
    history: [...old.history],
  }
  const add = (f: State['flags'][number]) => {
    if (!s.flags.includes(f)) s.flags.push(f)
  }
  if (a.redeem) add('paid')
  if (a.board) s.route = a.board
  if (a.meet && !s.people.includes(a.meet)) s.people.push(a.meet)
  if (a.connect && s.people.includes(a.connect) && !s.contacts.includes(a.connect)) s.contacts.push(a.connect)
  if (a.disconnect) s.contacts = s.contacts.filter((r) => r !== a.disconnect)
  a.flags?.forEach(add)
  const enqueue = (q: Follow) => {
    if (!s.queue.some((item) => item.id === q.id) && !done(s, q.id)) s.queue.push(q)
  }
  if (a.follow) {
    if ('id' in a.follow) enqueue(a.follow)
    else a.follow.forEach(enqueue)
  }
  if (old.id === 'beds') enqueue({ id: 'call', at: 1, rank: 3 })
  s.history.push({
    id: old.id,
    title: cards[old.id](old).title,
    key,
    action: a.text,
    result: a.result + (a.leg && s.station < 4 ? '　航段结束，抵达' + places[s.station] + '。' : ''),
    station: s.station,
    route: s.route,
    fuel: s.fuel,
    credits: s.credits,
  })
  if (!s.end && !boarded(s)) next(s)
  return s
}
export function code(s: State) {
  return [
    version,
    s.seed,
    s.start,
    s.mask,
    s.difficulty,
    s.history.map((h) => h.key).join('') + (boarded(s) ? '~' : s.pendingLeg ? '~' + s.station : ''),
  ].join('/')
}
export function replay(str: string) {
  const fields = str.trim().split('/')
  // Revalidate against frozen builds before accepting these versions in a larger pool.
  const legacy = fields[0] === '0.1.3' || fields[0] === '0.1.2'
  if (fields[0] === '0.1.3') fields[0] = version
  // v0.1.2 had a single economy, equivalent to Standard.
  if (fields[0] === '0.1.2' && fields.length === 5) {
    fields[0] = version
    fields.splice(4, 0, '1')
  }
  const [v, seed, start, mask, difficulty, keys, ...more] = fields
  if (
    v !== version ||
    more.length ||
    !/^[012]$/.test(difficulty ?? '') ||
    !/^[0-7]$/.test(mask ?? '') ||
    !/^\d{1,10}$/.test(seed) ||
    +seed > 4294967295 ||
    !/^\d{1,15}$/.test(start) ||
    +start < getSkills(+mask).length * price ||
    (legacy && !/^(?:[ABC]~|[ABCD]{0,15})$/.test(keys ?? '?')) ||
    !/^(?:[ABCD]{1,128}~[12]?|[ABCD]{0,128})$/.test(keys ?? '?')
  )
    throw Error('复盘码不匹配')
  let s = fresh(+seed, +start, +mask, +difficulty as Difficulty)
  const [actions, stop] = keys.split('~')
  for (let i = 0; i < actions.length; i++) {
    s = step(s, actions[i])
    while (awaitingDeparture(s)) {
      if (stop !== undefined && i === actions.length - 1 && s.station === Number(stop)) return s
      s = depart(s)
    }
  }
  if (stop !== undefined) throw Error('无效的停泊记录')
  return s
}
