import { has, places } from './model.ts'
import type { State } from './model.ts'

type Entry = State['history'][number]
type Cause = { choice: string; consequence: string }

// First sample: the old cargo documents. A document acquired earlier is not
// proof that the counter accepted it. Require both trips in the actual log
// and the outcome flag; for older replays the same facts are rebuilt by replay.
const cargoCases = [
  {
    source: 'CAR-01', take: 'B', receipt: 'cargoTicket',
    used: 'A', outcome: 'cargoRelease',
    kept: '你收下了签回的工票。',
    settled: '你用工票把床位费和货损分开，只结了自己的床位费，拿到乘客放行单。',
  },
  {
    source: 'CAR-03', take: 'C', receipt: 'cargoReceipt',
    used: 'B', outcome: 'cargoTransfer',
    kept: '你把无标箱交去冷库复检，拿到了交接回执。',
    settled: '你用冷库回执查到箱子的签收和移交次序，柜台把箱号写回交接簿，给了你更正联。',
  },
  {
    source: 'CAR-01', take: 'C', receipt: 'cargoWeights',
    used: 'B', outcome: 'cargoCorrection',
    kept: '你复核了船上的配载，留下重量底联。',
    settled: '你用重量底联对上原封签，柜台把两批货分开重记，将那笔货损从你的配载工时里划掉。',
  },
] as const

const at = (entry: Entry, sentence: string) => places[entry.station] + '：' + sentence

export function reportCargoCause(s: State): Cause | undefined {
  if (!s.end || !s.cargoArc || s.simulation) return

  const counter = s.history.findIndex(h => !h.side && h.id === 'CAR-07')
  const later = s.history[counter]
  // A real consequence outranks a second, unused document. Use only sources
  // actually acquired at an earlier station, never from a later signed entry.
  const held = cargoCases.flatMap(c => {
    if (!has(s,c.receipt)) return []
    const before = counter < 0 ? s.history : s.history.slice(0,counter)
    const h = before.find(e => !e.side && e.id === c.source && e.key === c.take &&
      (!later || e.station < later.station))
    return h ? [{c,h}] : []
  })
  const used = held.find(({c}) => later?.key === c.used && has(s,c.outcome))
  if (used && later) return {
    choice: at(used.h,used.c.kept),
    consequence: at(later,used.c.settled),
  }
  // One example, not an inventory or a list of missed branches.
  const unused = held[0]
  if (!unused) return
  const choice = at(unused.h,unused.c.kept)
  if (!later) return {
    choice,
    consequence: s.end === 'lost' ? '航程中断前，这份凭据没有用上。' : '这趟航程结束时，这份凭据还没用上。',
  }
  if (later.key === 'R') return {
    choice,
    consequence: at(later,'你撤掉了联运预订，这份凭据没有提交。'),
  }
  if (later.key === 'A' && has(s,'cargoPaid')) return {
    choice,
    consequence: at(later,'你按窗口报价付现结账，没有用这份凭据。'),
  }
  if (later.key === 'C' && has(s,'cargoWaybill')) return {
    choice,
    consequence: at(later,'你接了偏港转运单抵账，没有用这份凭据。'),
  }
  return {
    choice,
    consequence: at(later,'你没有用这份凭据完成核验。'),
  }
}
