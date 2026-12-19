import { contactDock, contactPreview } from './firstContact.ts'
import { miheDue } from './miheExpansion.ts'
import { cargoEvidence } from './cargo.ts'
import { has, done, reached, reachable, shipment, payable } from './model.ts'
import type { State } from './model.ts'
import { supplied } from './chance.ts'
export const topics: Record<string, string> = {}
for (const [topic, list] of Object.entries({
  oil: 'RES-01 RES-03 RES-09 RES-10 RES-12',
  work: 'RES-02 RES-04 RES-07 CAR-02 CAR-07',
  cargo: 'CAR-03 CAR-04 CAR-05 RES-05',
  passage: 'CAR-01 CAR-06 CAR-08 EXL-04 EXL-07 EXL-08 SPC-03',
  people: 'EXL-01 EXL-02 EXL-03 EXL-06 RES-06',
  repair: 'SPC-01 SPC-02 FRT-01',
  chart: 'FRT-02 FRT-07 FRT-08 RES-08 SPC-06',
  signal: 'FRT-03 FRT-04 FRT-05 FRT-06',
  change: 'SPC-05 RES-11',
}))
  for (const id of list.split(' ')) topics[id] = topic
export function schedule(s: State) {
  const n = s.station,
    count = s.count,
    h = (x: string) => has(s, x),
    d = (x: string) => done(s, x)
  // The verified approach may spend the last unit of fuel; the ship is
  // already at the connector and confirmation will supply the original +2.
  if (n === 8 && contactPreview(s) && d('MAIN-02') && !h('signal')) return contactDock
  if (!s.fuel) return 'SOS'
  if (n === 8) {
    if (d('MAIN-02')) return 'MAIN-03'
    if (!h('skipped') && s.route === 'rim' && reachable(s, 'rim') && !d('FRT-08')) return 'FRT-08'
    return 'MAIN-02'
  }
  const res = reachable(s, 'res'),
    cargo = s.route === 'frt' && reachable(s, 'frt'),
    rim = s.route === 'rim' && reachable(s, 'rim')
  const service = !(h('drift') && n === reached(s, 'SPC-05') + 1)
  const eligible = (id: string) => !d(id) && (!['EXL-04', 'EXL-08'].includes(id) || !h('seat'))
  s.queue = s.queue.filter((q) => q.until >= n && eligible(q.id) && (!q.need || h(q.need)))
  const deliver = shipment(s)
  const pending = s.queue
    .filter(
      (q) =>
        q.at <= n &&
        q.where.includes(n) &&
        (!q.link || reachable(s, q.link)) &&
        (q.id !== 'RES-12' || (service && (payable(s).length || deliver))),
    )
    .sort((a, b) => b.rank - a.rank || a.until - b.until)
  const due = pending[0]
  if (due) {
    // A matching box may also be opened on the maintenance ship. No second entitlement.
    if (due.id === 'RES-12' && deliver === 'box' && !payable(s).length && rim && !d('FRT-07')) return 'FRT-07'
    s.queue = s.queue.filter((q) => q.id !== due.id)
    return due.id
  }
  if (n === 1 && !count) return { res: 'EXL-01', frt: 'CAR-01', rim: 'FRT-01' }[s.route!]
  if (n === 1 && (s.route === 'res' || (s.miheArc && d('EXL-01'))) && !d('EXL-06')) return 'EXL-06'
  if (n === 1 && d('EXL-06') && !d('EXL-07') && count >= 3) return 'EXL-07'
  if ((n === 2 || n === 3) && reached(s, 'EXL-01') < n && s.history.some(x=>x.id==='EXL-01' && x.key!=='R') && !d('EXL-02')) return 'EXL-02'
  if (n === 2 && cargo && !d('CAR-02') && reached(s, 'CAR-01') < 2) return 'CAR-02'
  if (n === 2 && rim && !d('FRT-02') && reached(s, 'FRT-01') < 2) return 'FRT-02'
  if (!s.miheArc && n === 3 && count < 3 && s.route === 'res' && res && !d('EXL-03')) return 'EXL-03'
  if (n === 4 && cargo && h('heavy') && !d('CAR-05')) return 'CAR-05'
  const returnVisit = s.miheArc
    ? h('escortCopy') || h('radioCheck') || (d('EXL-04') && (h('help') || h('loanCard') || h('manifest')))
    : d('EXL-03') || d('EXL-04')
  if (n === 5 && res && returnVisit && !d('EXL-05')) return 'EXL-05'
  if (n === 7 && deliver && service && !d('FRT-07') && rim) return 'FRT-07'
  if (n === 7 && (cargo || (s.cargoArc && cargoEvidence(s))) && !d('CAR-07')) return 'CAR-07'
  if (n === 7 && cargo && !d('CAR-08') && count >= 1) return 'CAR-08'
  const extraStory = miheDue(s)
  if (extraStory) return extraStory
  if (count >= [0, 3, 3, 3, 3, 2, 2, 2][n]) return ''
  const bag: { id: string; w: number }[] = []
  const recent = s.history.filter(x => !x.side).slice(-2).map((x) => topics[x.id])
  const stock = s.stamina === undefined || supplied(s)
  const add = (id: string, w: number, condition = true) => {
    if (!stock && ['RES-01','RES-03','RES-04','RES-08','RES-09','RES-10','SPC-02'].includes(id)) return
    if (!condition || !eligible(id) || s.queue.some((q) => q.id === id)) return
    if (id.startsWith('RES') && s.history.filter((x) => x.id.startsWith('RES')).length >= 5) return
    bag.push({ id, w: w * (topics[id] && recent.includes(topics[id]) ? 0.55 : 1) })
  }
  // A public bulletin competes with ordinary dock events, even after switching ships.
  if (s.miheArc && service && (n === 3 || n === 5) && d('EXL-01') && n - reached(s, 'EXL-01') >= 2 &&
      (h('transferPass') || h('callSign') || h('dispatchStub'))) add('EXL-03', 12)
  const low = s.fuel <= 2
  if (n <= 3) {
    add('RES-09', 14, low && s.credits <= 1)
    add('RES-01', low ? 7 : 3)
    add('RES-02', s.credits < 2 ? 7 : 3)
    add('RES-03', low ? 6 : 2)
    add('RES-04', 2)
    add('RES-10', 10, n === 2 && s.credits >= 3)
    add('SPC-04', 3, n === 2)
    add('EXL-01', 3, n === 2 && !res)
    add('CAR-01', 2, n === 2 && !cargo && !d('CAR-02'))
    add('FRT-01', 2, n === 2 && !rim)
    add('CAR-03', 9, n === 2 && cargo && (d('CAR-01') || d('CAR-02')))
    add('CAR-04', 10, n === 3 && cargo)
    add('CAR-06', 8, n === 3 && cargo && !h('crowded') && !h('hidden') && !h('casual'))
    if (!s.miheArc) add('EXL-03', 6, n === 3 && res)
    add('SPC-03', 8, n === 3 && res && reachable(s, 'frt'))
  }
  if (n === 3 || n === 5 || n === 7) {
    add('RES-07', rim ? 5 : 2, service)
    add('SPC-02', 4, n !== 3)
    add('FRT-07', 5, n === 5 && rim && service)
    add('CAR-06', 3, n === 5 && cargo && !h('crowded') && !h('hidden') && !h('casual'))
    add('SPC-04', 2, n === 7)
    add('RES-04', 2, n === 7 && service)
  }
  if (n === 4 || n === 6) {
    add('RES-05', cargo ? 4 : 2)
    add('RES-06', res ? 4 : 1)
    add('RES-08', 3)
    add('RES-11', low ? 5 : 2)
    add('SPC-01', h('dust') || h('injury') || h('damage') ? 8 : 2)
    add('SPC-05', 8, s.threat > 0)
    add('CAR-05', h('packed') ? 9 : 4, cargo && (h('heavy') || h('crowded')))
    add('FRT-03', rim ? 15 : 4, n === 4)
    add('FRT-04', rim ? 12 : 4, n === 4)
    add('FRT-05', rim ? 10 : 5)
    add('FRT-06', rim ? 12 : 5, n === 6)
    add('SPC-06', 6, n === 6)
  }
  if (bag.length < 2) return bag[0]?.id || ''
  let x = (s.rng = (s.rng + 0x6d2b79f5) >>> 0)
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  let pick = (((x ^ (x >>> 14)) >>> 0) / 4294967296) * bag.reduce((v, c) => v + c.w, 0)
  for (const c of bag) if ((pick -= c.w) < 0) return c.id
  return bag.at(-1)!.id
}
