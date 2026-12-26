import { miheCaseResult } from './miheExpansion.ts'
import { has, places } from './model.ts'
import type { State } from './model.ts'

type Entry = State['history'][number]
type Cause = { choice: string; consequence: string }

// Keep earlier reports in their original order. New voyages add at most one
// evidenced turn, ordered by the player's decision, never by reward value.
export function reportTurningPoints(s:State): Cause[] {
  const cargo=reportCargoCause(s)
  const mihe=miheCaseResult(s)
  const rows: Array<Cause & {index:number}>=[]
  const find=(id:string,key?:string)=>s.history.findIndex(h=>h.id===id && (!key || h.key===key))
  if (mihe) rows.push({index:find('MIHE-02'),choice:mihe.cause,consequence:mihe.effect})
  if (cargo) rows.push({...cargo,index:cargo.index})
  if (!s.explicitContracts || !s.end || s.simulation) return rows
  const taken=s.history.findIndex(h=>h.id==='FRT-04' && (h.key==='X'||h.key==='Y'))
  const submitted=find('CAR-07','V')
  const pump=s.history.findIndex(h=>h.id==='LOG' && ['i','j',':iC',':iD'].includes(h.key))
  const shortcut=find('SPC-06','D')
  if (taken>=0 && submitted>taken && has(s,'navEchoUsed')) {
    rows.push({index:taken,choice:at(s.history[taken],s.history[taken].key==='Y'?'你出舱核对航标，记录匣留下了三段回波。':'你用辨频仪核实了重复的求救声。'),
      consequence:at(s.history[submitted],'值班员收走记录，打开了备用闸口。')})
  } else if (pump>=0 && (has(s,'pumpReply') || has(s,'waterReply'))) {
    const shared=has(s,'waterReply')
    const arrival=s.history[pump].station+2
    if (s.history.slice(pump).some(h=>h.arrival===arrival))
      rows.push({index:pump,choice:at(s.history[pump],shared?'你把新阀让给了供水机，交回的泵没有试机。':'你和修理坞完成了循环泵试机。'),
        consequence:places[arrival]+'：'+(shared?'修理坞的照片里，等水的人都装满了壶。':'夏岚寄来的录音里，水泵仍在平稳运转。')})
  } else if (shortcut>=0 && has(s,'skipped')) {
    rows.push({index:shortcut,choice:places[6]+'：你走了静默航路。',consequence:'你直达星图外缘，略过了最后的转运港。'})
  }
  return rows.sort((a,b)=>a.index-b.index)
}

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

export function reportCargoCause(s: State): (Cause & {index:number}) | undefined {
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
    index: s.history.indexOf(used.h),
    choice: at(used.h,used.c.kept),
    consequence: at(later,used.c.settled),
  }
  // One example, not an inventory or a list of missed branches.
  const unused = held[0]
  if (!unused) return
  const choice = at(unused.h,unused.c.kept)
  if (!later) return {
    index: s.history.indexOf(unused.h), choice,
    consequence: s.end === 'lost' ? '航程中断前，这份凭据没有用上。' : '这趟航程结束时，这份凭据还没用上。',
  }
  if (later.key === 'R') return {
    index: s.history.indexOf(unused.h), choice,
    consequence: at(later,'你撤掉了联运预订，这份凭据没有提交。'),
  }
  if (later.key === 'A' && has(s,'cargoPaid')) return {
    index: s.history.indexOf(unused.h), choice,
    consequence: at(later,'你按窗口报价付现结账，没有用这份凭据。'),
  }
  if (later.key === 'C' && has(s,'cargoWaybill')) return {
    index: s.history.indexOf(unused.h), choice,
    consequence: at(later,'你接了偏港转运单抵账，没有用这份凭据。'),
  }
  return {
    index: s.history.indexOf(unused.h), choice,
    consequence: at(later,'你没有用这份凭据完成核验。'),
  }
}
