import assert from 'node:assert/strict'
import { fresh, step, depart, options, replay, preview, code, legAction } from '../src/rules.ts'
import { schedule } from '../src/schedule.ts'
import { shipment, has, reachable } from '../src/model.ts'
import { migrate, importOnce, purchase, balance } from '../src/save.ts'
import { readFileSync } from 'node:fs'

const runs = JSON.parse(readFileSync('evidence/journeys.json', 'utf8')).chosen
const route = (tag) => runs.find((x) => x.tags.includes(tag))
const before = (tag, event) => {
  const x = route(tag)
  const i = x.steps.findIndex((row) => row[0] === event)
  assert(i >= 0)
  return replay(x.log.slice(0, x.log.lastIndexOf('/') + 1) + x.log.split('/').at(-1).slice(0, i))
}
for (const k of 'ABC') {
  const s = step(fresh(1), k),
    n = depart(s)
  assert.deepEqual(
    [s.station, s.fuel, n.station, n.fuel, s.history.length, n.history.length],
    [0, 4, 1, 3, 1, 1],
  )
  assert.throws(() => depart(n))
}
// A real arrival at zero just before mandatory contact. The earlier rescue already spent the favor.
const out = replay('0.2.2/4/0/0/0/B-ACCA-BCB-ABC-CCC-BCC-BA-A-')
const dry = step(out, 'A')
assert.deepEqual([out.station, out.fuel, out.id], [8, 0, 'SOS'])
assert.throws(() => depart(out))
assert.equal(step(out, 'C').id, 'FAIL-01')
assert.equal(step(out, 'B').id, 'FAIL-01')
assert.equal(dry.id, 'MAIN-02')
assert(has(out, 'aidUsed'))
assert.equal(out.credits - dry.credits, 2)
assert.equal(preview({ ...dry, id: 'MAIN-03' }, options({ ...dry, id: 'MAIN-03' })[0]), null)
const after = step({ ...dry, fuel: 1 }, 'C')
assert.equal(after.fuel, 2)
assert.equal(after.id, 'MAIN-03')
const silent = { ...after, contacts: [] }
assert(
  !/弥禾|周领班|夏岚/.test(
    options(silent)
      .map((x) => x.text)
      .join(),
  ),
)
assert.equal(options(silent).length, 3)
assert.equal(step(silent, 'C').id, 'MAIN-04')
const sw = before('crossWin', 'EXL-08')
assert.equal(sw.route, 'frt')
assert(reachable(sw, 'res'))
const next = step(sw, 'A')
assert.equal(next.station, sw.station)
assert.equal(next.route, 'rim')
assert.equal(next.fuel, sw.fuel)
assert(has(next, 'seat'))
assert(!next.queue.some((q) => q.id === 'EXL-04'))
console.log(
  'PASS boarding, no same-port burn, SOS before contact, AI gate, same-turn offset, absent contacts, transferred berth',
)
const choice = replay('0.2.2/2515/2/3/1/B-CAAB-CCA-ABB-CCC-')
assert.equal(shipment(choice), 'box')
for (const id of ['RES-12', 'FRT-07', 'SOS', 'leg']) {
  const test = {
    ...choice,
    id,
    flags: [...choice.flags],
    pendingLeg: id === 'leg',
    fuel: id === 'SOS' ? 0 : 1,
  }
  if (id === 'leg') test.history = [...test.history, { id: 'RES-12', station: 5, result: '核账' }]
  const a = id === 'leg' ? legAction(test) : options(test)[0]
  assert.equal(a.redeem, 'box')
  const n = id === 'leg' ? depart(test) : step(test, 'A')
  assert.equal(n.fuel - test.fuel, id === 'leg' ? 4 : 5)
  assert(!shipment(n) && has(n, 'paid') && !has(n, 'box'))
  assert.equal(preview(n, a), null)
}
const redirected = step(before('redirect', 'RES-12'), 'B')
assert(!shipment(redirected))
assert(shipment({ ...redirected, station: 7 }))
console.log('PASS single box across four settlement windows, delayed handoff unavailable at origin')
// Synthetic queue and exhausted pool tests supplement the actual paths.
const q = (rank) => ({ id: rank === 8 ? 'EXL-05' : 'EXL-08', at: 4, until: 5, where: [5], rank, link: 'res' })
const held = { ...sw, station: 4, count: 20, queue: [q(2), q(8)] }
assert.equal(schedule(held), '')
assert.equal(held.queue.length, 2)
held.station = 5
assert.equal(schedule(held), 'EXL-05')
assert.equal(schedule(held), 'EXL-08')
assert.equal(held.queue.length, 0)
const expired = { ...held, station: 6, queue: [q(8)] }
assert.equal(schedule(expired), '')
assert.equal(expired.queue.length, 0)
const pool = { ...fresh(7), station: 1, route: 'frt', count: 1 }
let repeat = 0,
  normal = 0
for (let i = 0; i < 4096; i++) {
  const test = (history) => schedule({ ...pool, history, rng: i })
  const oil = ['RES-01', 'RES-03']
  normal += Number(oil.includes(test([])))
  repeat += Number(oil.includes(test([{ id: 'RES-10' }])))
}
assert(repeat < normal)
const depleted = { ...pool, history: ['01', '02', '03', '04'].map((n) => ({ id: 'RES-' + n })) }
assert.equal(schedule(depleted), '')
console.log(
  'PASS delayed queue, priority, expiry, empty pool, repeat-topic picks without/with recent oil',
  normal,
  repeat,
)
for (const [old, traces, mask] of [
  ['0.1.1/2126/2/CABC', 3, 3],
  ['0.1.2/7/1/4/CD', 1, 4],
  ['0.1.3/7/1/4/2/CD', 1, 4],
  ['0.1.4/2127001/0/0/1/BCAAAA', 1, 0],
]) {
  assert.throws(() => replay(old))
  const migrated = migrate(old)
  assert.equal(migrated.game.traces, traces)
  assert.equal(migrated.owned, mask)
  assert.equal(migrated.game.history.length, 0)
  assert.throws(() => importOnce(migrated, old))
}
for (let i = 0; i < 3; i++) {
  const wallet = migrate('0.1.4/2127001/0/0/1/BCAAAA')
  const atStart = { ...wallet, started: true }
  assert(!purchase(atStart, i))
  const underway = { ...wallet, game: step(wallet.game, 'B') }
  assert(!purchase(underway, i))
  assert.equal(balance(underway), 1)
  assert.equal(underway.owned, 0)
  assert(purchase(wallet, i))
  assert(!purchase(wallet, i))
  assert(!purchase(wallet, (i + 1) % 3))
  assert.equal(wallet.game.mask, 1 << i)
  assert.equal(wallet.owned, 1 << i)
  assert.equal(balance(wallet), 0)
}
for (const bad of [
  '0.2.0/7/1/4/2/D',
  '0.2.0/1/0/0/1/-',
  '0.2.0/1/0/0/1/B--',
  '0.2.0/1/0/7/1/',
  '0.2.0/1/0/0/3/',
])
  assert.throws(() => replay(bad))
console.log(
  'PASS growth-only migration v0.1.1–4, invalid logs, choice of skills, no double-spend and no mid-run skill rewrite',
)

// Default seed. The prepaid box is not yet valid at station 3.
const dryInputs = 'A-BBC-BCA-'
const current = '0.2.2/2127001/0/0/1/'
const previous = '0.2.0/2127001/0/0/1/'
const stranded = replay(current + dryInputs)
assert.deepEqual([stranded.station, stranded.credits, stranded.fuel, stranded.id], [3, 0, 0, 'SOS'])
assert(has(stranded, 'box') && !shipment(stranded))
assert.throws(() => step(stranded, 'A'))
assert.throws(() => depart(stranded))
assert.throws(() => step(stranded, 'D'))
for (const k of 'BC') {
  const lost = step(stranded, k)
  assert.equal(lost.id, 'FAIL-01')
  assert.equal(lost.station, 3)
  assert.equal(lost.history.length, stranded.history.length + 1)
  assert.equal(lost.traces, 1)
  assert.throws(() => step(lost, k))
  assert.deepEqual(replay(code(lost)), lost)
}
const paid = step(replay(current + 'B-AABA-ACC-'), 'A')
assert.deepEqual([paid.station, paid.fuel, paid.credits, paid.id], [3, 3, 3, 'EXL-03'])
const aid = replay(current + 'B-ABBA-ACC-')
assert.equal(step({...aid, contacts: []}, 'B').id, 'FAIL-01')
const helped = step(aid, 'B')
assert.equal(helped.fuel, 2)
assert(has(helped, 'aidUsed'))
const fixed = step(replay('0.2.2/2127001/1/2/1/' + dryInputs), 'D')
assert.equal(fixed.fuel, 3)
assert.equal(fixed.credits, 0)
for (const state of [fixed, helped]) {
  for (const station of [3, 4, 5, 6, 7, 8]) {
    const again = {...replay(code(state)), id:'SOS', station, pendingLeg:false, fuel:0, credits:0}
    assert.throws(() => step(again, 'D'))
    assert.equal(step(again, 'B').id, 'FAIL-01')
    assert(!options(again).some(a => preview(again, a)?.fuel > 0 && !a.redeem))
  }
}
const repeated = dryInputs + 'BCBC-ABABAB-BBA-BABAB-BAB-CA'
const oldWin = replay(previous + repeated)
assert.equal(oldWin.end, 'earth')
assert.equal(oldWin.history.filter(h => h.id === 'SOS').length, 9)
assert.throws(() => replay(current + repeated))
assert.deepEqual(replay(code(oldWin)), oldWin)
const pending = replay(previous + dryInputs + 'BCBC-A')
assert.equal(pending.id, 'SOS')
const mixed = step(pending, 'B')
assert.equal(mixed.id, 'FAIL-01')
assert.equal(code(mixed), current + dryInputs + 'BCBC-A~B')
assert.deepEqual(replay(code(mixed)), mixed)
assert.throws(() => replay(current + dryInputs + '~~B'))
console.log('PASS automatic fuel loss, paid rescue, single-use help and repair, historical and mixed replay')
