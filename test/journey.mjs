import assert from 'node:assert/strict'
import {
  actionFor,
  fresh,
  encounter,
  ending,
  options,
  step,
  depart,
  preview,
  legAction,
  rest,
  awaitingDeparture,
  code,
  replay,
  percent,
} from '../src/journey.ts'
import * as old from '../src/rules.ts'
import { has, reachable, skills, shipment, dream, port } from '../src/model.ts'
import { d20, supplied, rate } from '../src/chance.ts'
import { book } from '../src/text.ts'
const seen = new Set(),
  paths = {},
  tags = new Set()
let rng = 17
for (let d = 0; d < 3; d++) {
  const rates = []
  for (let station = 1; station <= 7; station++) {
    let n = 0
    for (let seed = 0; seed < 12000; seed++)
      n += Number(supplied({ seed, station, difficulty: d, flags: [] }))
    assert(Math.abs(n / 120 - rate[d]) < 2)
    rates.push((n / 120).toFixed(1))
  }
  let wins = 0
  for (let seed = 0; seed < 650; seed++) {
    let s = fresh(seed, seed % 2 ? 3 : 0, seed % 2 ? 7 : 0, d)
    let visits = 0
    while (!s.end) {
      assert(s.sequence.length < 85, code(s))
      if (awaitingDeparture(s)) {
        const delta = preview(s, legAction(s)),
          n = depart(s)
        assert.equal(n.stamina - s.stamina, delta.stamina)
        assert.equal(n.fuel - s.fuel, delta.fuel)
        if (n.station === 4 && dream(n)) seen.add('EGG-01')
        s = n
        continue
      }
      seen.add(s.id)
      const snap = JSON.stringify(s),
        as = options(s)
      assert((['MIHE-LATE', 'MAIN-DOCK'].includes(s.id) ? [1] : [3, 4]).includes(as.length))
      if (as[3]) assert(as[3].text.endsWith('（' + skills[as[3].skill] + '解锁）'))
      if (s.id === 'SOS') {
        assert.throws(() => depart(s))
        if (!shipment(s) && (!port(s) || !supplied(s))) assert(!preview(s, as[0]))
        if (!preview(s, as[0]) && s.credits >= 2 && !as[1].fuel && !as[3]) {
          assert.equal(step(s, 'B').id, 'FAIL-01')
          paths.stranded ??= code(s)
        }
      }
      const pause = rest(s)
      if (pause) as.push(pause)
      const legal = []
      for (const [i, a] of as.entries()) {
        const k = a === pause ? 'R' : 'ABCD'[i]
        const delta = preview(s, a)
        if (!delta) continue
        legal.push(k)
        if (a.dc) {
          assert.equal(percent(a), (21 - a.dc) * 5)
          assert(a.miss)
        } else assert.equal(percent(a), 100)
        if (a.redeem) {
          assert(!shipment(step(s, k)))
          tags.add('redeem')
        }
      }
      assert.equal(snap, JSON.stringify(s))
      if (actionFor(s,'Q')) legal.push('Q')
      assert(legal.length, code(s) + ' ' + s.id)
      rng = (Math.imul(1664525, rng) + 1013904223) >>> 0
      const key = s.id === 'MAIN-01' ? 'ABC'[seed % 3] : legal[Math.floor((rng / 4294967296) * legal.length)]
      const a = actionFor(s,key)
      const miss = a.dc && d20(s) < a.dc
      const delta = preview(s, miss ? a.miss : a),
        n = step(s, key)
      assert.deepEqual(
        [n.stamina - s.stamina, n.fuel - s.fuel, n.credits - s.credits, n.traces - s.traces],
        [delta.stamina, delta.fuel, delta.credits, delta.traces],
      )
      assert(n.stamina >= 0 && n.stamina <= 6)
      if (key === 'R') {
        assert.equal(n.stamina - s.stamina, a.stamina ?? 0)
        tags.add('rest')
      }
      if (a.dc) {
        assert(n.recap.includes('掷出 ' + d20(s) + ' · 需 ≥ ' + a.dc + ' · ' + (miss ? '失败' : '成功')))
        tags.add(miss ? 'fail' : 'pass')
        if (miss && a.stamina < 0) {
          assert(n.stamina < s.stamina)
          tags.add('cost')
        }
        if (miss && a.miss.fatal) {
          assert.equal(n.id, 'FAIL-03')
          tags.add('fatal')
        }
      }
      if (s.id === 'EXL-08' && key === 'A') {
        assert(has(s, 'help') && !has(s, 'seat') && has(n, 'seat') && n.credits === s.credits + 1)
        assert(++visits === 1)
        tags.add('favor')
      }
      if (s.id === 'SOS') {
        assert.equal(n.station, s.station)
        assert.equal(n.id === 'FAIL-01', n.fuel === 0)
        if (n.fuel > 0) tags.add('rescued')
      }
      s = n
    }
    seen.add(s.id)
    assert.deepEqual(replay(code(s)), s)
    if (s.end === 'earth') {
      wins++
      if (!s.mask) paths[d + s.sequence[0]] ??= code(s)
    }
  }
  console.log('difficulty', d, 'station supply %', rates.join(' '), 'random completions', wins, '/650')
}
console.log(
  paths,
  [...tags],
  Object.keys(book).filter((id) => !seen.has(id)),
)
for (const id of Object.keys(book)) assert(seen.has(id), id)
// Fixed witnesses from the default start, without permanent skills.
for (const [d, seqs] of [
  ['A-CAB-AAC-CAB-RBB--BA-CC-AA', 'B-BAAA-CBA-BCB-RBB-CAA-BA-C-BAA', 'C-AAB-BCB-AAA-BCB-B-BR-CC-AA'],
  ['A-CB-AAA-BA-RBB--CA-CC-AA', 'B-BABA-CCA-BAC-BCC-AA-BAB-CC-AA', 'C-AB-BBA-CBR-BBC-AA-AC-C-BAA'],
  ['A-CB-AAC-BC-BCC--RB-CC-AA', 'B-BABA-BAC-BA-BCC-CA-BR--AA', 'C-AB-BCR-BC-CCB--AC-CC-AA'],
].entries())
  for (const seq of seqs) assert.equal(replay('0.3.0/2127001/0/0/' + d + '/' + seq).end, 'earth')
const dry = replay('0.3.0/2127001/0/0/1/B-ABAA-ABC-')
assert(port(dry) && dry.credits >= 2 && !supplied(dry))
assert.throws(() => step(dry, 'A'))
const aided = step(dry, 'B')
assert.equal(aided.id, 'EXL-08')
assert(has(aided, 'aidUsed'))
assert.equal(step({ ...aided, id: 'SOS', fuel: 0 }, 'B').id, 'FAIL-01')
const returned = step(aided, 'A')
assert.equal(returned.credits, aided.credits + 1)
assert(has(returned, 'seat'))
const paid = step(replay('0.3.0/4/0/0/1/A-AA-AAC-'), 'A')
assert.throws(() => step({ ...paid, id: 'SOS', fuel: 0 }, 'A'))
const skilled = { ...dry, mask: 2, start: 1, traces: 1 }
assert.equal(preview({ ...skilled, stamina: 1 }, options(skilled)[3]), null)
const rolls = new Set()
for (let seed = 0; seed < 500; seed++) {
  const s = { ...skilled, seed }
  const n = step(s, 'D')
  rolls.add(d20(s))
  assert.equal(n.stamina, s.stamina - 2)
  assert.equal(n.id === 'FAIL-01', d20(s) < 4)
}
assert.equal(rolls.size, 20)
assert(paths.stranded)
for (const tag of ['rest', 'fail', 'pass', 'cost', 'fatal', 'favor', 'rescued', 'redeem'])
  assert(tags.has(tag), tag)
for (const raw of [
  '0.2.0/2127001/3/1/1/A-BBC-BCA-',
  '0.2.2/2127001/0/0/1/A-BBC-BCA-BCBC-A~',
  '0.2.2/2127001/0/0/1/B-',
]) {
  const before = old.replay(raw),
    s = replay(raw)
  assert.deepEqual(s.history, before.history)
  assert.equal(s.stamina, 6)
  assert.deepEqual(s, replay(code(s)))
  const n = step(s, 'C')
  assert.deepEqual(n, replay(code(n)))
}
console.log('PASS rules, coverage and mixed saves')

// Exercise current rules as well as the archived v0.3.0 witnesses above.
for (const [d, seqs] of [
  ['A-CAB-AAC-CAB-RBB--BA-CC-AA', 'B-AAAA-ABA-BBB-CRB-ABA-AB-B-BB', 'C-AAB-BCB-AAA-BCB-B-BR-CC-AA'],
  ['A-CB-AAA-BA-RBB--CA-CC-AA', 'B-BABA-CAA-CBB-CAC--AA-CB-AC', 'C-AB-ABA-BB-ACB-AA-CA-C-BAC'],
  ['A-CB-AAC-BC-BCC--RB-CC-AA', 'B-ACBA-ACB-BA-BCC-AC-BR--BA', 'C-AB-BCR-BC-CCB--AC-CC-AA'],
].entries())
  for (const seq of seqs) assert.equal(replay('0.3.1/2127001/0/0/' + d + '/' + seq).end, 'earth')

const start = '0.3.1/2127001/0/0/1/B-'
const lobby = replay(start)
assert(!reachable(lobby, 'res') && !lobby.people.includes('res'))
for (const [k, proof, label, suffix, detail] of [
  ['A', 'transferPass', '护送名单', 'C-BCR-A-AA-C-AB', '护送名单'],
  ['B', 'callSign', '呼号回电', 'C-ARC-A-BA-C-AC', '尾码'],
  ['C', 'dispatchStub', '压印', 'A-BCC--BC-BB-AC', '两道压印'],
]) {
  const choice = step(lobby, k)
  assert(has(choice, proof) && !has(choice, 'help'))
  assert.equal(reachable(choice, 'res'), k !== 'C')
  assert.equal(choice.route, k === 'A' ? 'res' : null)
  assert.equal(choice.stamina, k === 'A' ? 5 : 6)
  const atDock = replay(start + k + 'ABA-CAA-B')
  assert.equal(atDock.id, 'EXL-03')
  assert.equal(atDock.route, 'frt')
  assert.equal(atDock.station, 3)
  const msg = encounter(atDock)
  assert(msg.body.includes('全部改靠西港'))
  assert(msg.options['ABC'.indexOf(k)].text.includes(label))
  assert.equal(msg.body.includes('你给的那张转运表'), k === 'A')
  assert.equal(msg.body.includes('苔灯四'), k === 'B')
  assert.equal(msg.face === 'radio', k === 'C')
  assert.equal(encounter({ ...atDock, contacts: [] }).face, 'radio')
  const next = step(atDock, k)
  assert.equal(next.fuel, atDock.fuel)
  const earth = replay(code(next) + suffix)
  assert.equal(earth.end, 'earth')
  assert(ending(earth).includes(detail) && ending(earth).includes('封条还在'))
  assert(!earth.history.some(x => ['EXL-04','EXL-08'].includes(x.id)))
  if (k === 'C') {
    assert(!reachable(earth, 'res') && !ending(earth).includes('弥禾'))
    assert(!earth.history.some(x => x.id === 'EXL-05'))
  }
  const reset = fresh(earth.seed, earth.traces, 1)
  const before = JSON.stringify(reset)
  replay(code(earth))
  assert.equal(JSON.stringify(reset), before)
  assert.equal(reset.traces, earth.traces)
  assert.equal(reset.mask, 1)
  assert.deepEqual([reset.flags, reset.people, reset.contacts, reset.queue], [[],[],[],[]])
}
const classic = replay('0.3.0/2127001/0/0/1/B-CA')
assert(reachable(classic,'res') && has(classic,'avoid'))
assert.equal(code(classic), '0.3.0/2127001/0/0/1/B-CA')
assert(!reachable(replay(start + 'CA'), 'res'))
assert.throws(() => replay(start + 'A!C'))
console.log('PASS mihe routes, contact gating, Earth callbacks, fresh run isolation and v0.3.0 history')

// Same seed and dock, different evidence. Also catch evidence lost in a transfer.
for (const [sequence, option, evidence, resolution, callback, switched] of [
  ['A-BB-ACB-BAA-RCC-C-BB-AC-BA', 'A', 'cargoTicket', 'cargoRelease', '承运方那一栏留空', false],
  ['A-CA-CBB-AC-CAB-B-BRC-BC-CC', 'B', 'cargoWeights', 'cargoCorrection', '原来的重量底联', false],
  ['A-AB-ABB-BC-CCB--BC-CB-AA', 'C', '', 'cargoWaybill', '运费抵扣船位', false],
  ['A-CB-BBB-C-BCC-A-AB-BC-BCB', 'B', 'cargoWeights', 'cargoCorrection', '原来的重量底联', true],
]) {
  const raw = '0.3.2/2127001/0/0/1/' + sequence
  const result = replay(raw)
  const row = result.history.find(h => h.id === 'CAR-07')
  assert.equal(row.key, option)
  assert.equal(row.station, 7)
  assert.equal(row.route !== 'frt', switched)
  assert.equal(result.end, 'earth')
  assert(has(result, resolution))
  assert(ending(result).includes(callback))
  if (evidence) assert(has(result, evidence))
  else assert(!['cargoWeights', 'cargoTicket', 'cargoReceipt'].some(f => has(result, f)))
  assert.equal(code(result), raw)
  assert(!fresh(result.seed, result.traces).flags.some(f => f.startsWith('cargo')))
}
const oldCargo = replay('0.3.1/2127001/0/0/1/A-CB-AAA-BA-RBB--CA-CC-AA')
assert.equal(oldCargo.end,'earth')
assert(!oldCargo.cargoArc && !ending(oldCargo).includes('重量底联'))
console.log('PASS cargo evidence, default job, independent port clearance and old v0.3.1 replay')
