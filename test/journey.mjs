import assert from 'node:assert/strict'
import {
  fresh,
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
import { has, skills, shipment, dream, port } from '../src/model.ts'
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
      assert([3, 4].includes(as.length))
      if (as[3]) assert(as[3].text.endsWith('（' + skills[as[3].skill] + '解锁）'))
      if (s.id === 'SOS') {
        assert.throws(() => depart(s))
        if (!shipment(s) && (!port(s) || !supplied(s))) assert(!preview(s, as[0]))
        if (!preview(s, as[0]) && s.credits >= 2 && !as[1].fuel && !as[3]) {
          assert.equal(step(s, 'B').id, 'FAIL-01')
          paths.stranded ??= code(s)
        }
      }
      if (rest(s)) as.push(rest(s))
      const legal = []
      for (const [i, a] of as.entries()) {
        const k = a.text.startsWith('放弃这次机会') ? 'R' : 'ABCD'[i]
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
      assert(legal.length, code(s) + ' ' + s.id)
      rng = (Math.imul(1664525, rng) + 1013904223) >>> 0
      const key = s.id === 'MAIN-01' ? 'ABC'[seed % 3] : legal[Math.floor((rng / 4294967296) * legal.length)]
      const a = key === 'R' ? rest(s) : as['ABCD'.indexOf(key)]
      const miss = a.dc && d20(s) < a.dc
      const delta = preview(s, miss ? a.miss : a),
        n = step(s, key)
      assert.deepEqual(
        [n.stamina - s.stamina, n.fuel - s.fuel, n.credits - s.credits, n.traces - s.traces],
        [delta.stamina, delta.fuel, delta.credits, delta.traces],
      )
      assert(n.stamina >= 0 && n.stamina <= 6)
      if (key === 'R') {
        assert(n.stamina > s.stamina)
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
console.log('PASS v0.3.0 rules, coverage and mixed saves')
