import {
  fresh,
  depart,
  step,
  options,
  code,
  preview,
  legAction,
  awaitingDeparture,
  replay,
  ending,
} from '../src/rules.ts'
import { has, done, reachable, dream, shipment, payable, getSkills, learned } from '../src/model.ts'
import { book } from '../src/text.ts'
import { card } from '../src/events.ts'
import { migrate, purchase, balance, importOnce } from '../src/save.ts'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('evidence', {recursive:true})
const expected = Object.entries({
  RES: 12,
  EXL: 8,
  CAR: 8,
  FRT: 8,
  SPC: 6,
  MAIN: 4,
  FAIL: 3,
  EGG: 1,
}).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => k + '-' + String(i + 1).padStart(2, '0')))
assert.deepEqual(Object.keys(book).sort(), expected.slice().sort())
const witness = {},
  stats = [],
  pool = [],
  special = {},
  allKeys = new Set()
let r = 17,
  checks = 0,
  pairs = [],
  receipts = {},
  redemptions = 0
function visit(seed, d, mask, mode = 'random') {
  let s = fresh(seed, getSkills(mask).length, mask, d),
    visible = [],
    steps = [],
    tags = [],
    count = 0,
    items = 0,
    routeOnly = true,
    leave = 0
  const push = (id) => {
    if (expected.includes(id)) {
      visible.push(id)
      witness[id] ??= code(s)
    }
  }
  const initial = ['frt', 'res', 'rim'][seed % 3]
  while (!s.end) {
    assert(s.sequence.length < 68, code(s))
    const leg = awaitingDeparture(s),
      id = leg ? 'leg' : s.id
    push(id)
    if (!leg && id !== 'SOS') {
      assert(!done(s, id), [id, code(s)].join(' '))
      count++
    }
    if (s.fuel === 0) {
      assert.equal(id, 'SOS')
      assert.throws(() => depart(s))
    }
    if (id === 'RES-12') assert(payable(s).length || shipment(s))
    if (id === 'CAR-05') assert(has(s, 'heavy') || has(s, 'crowded'), code(s))
    if (id === 'EXL-08' || id === 'EXL-04') {
      assert(!has(s, 'seat'))
      assert(reachable(s, 'res'))
    }
    if (id === 'EXL-08') assert(has(s, 'help'))
    if (id === 'MAIN-03') {
      assert(done(s, 'MAIN-02') && has(s, 'signal'))
      const words = options(s)
        .map((x) => x.text)
        .join('/')
      for (const [k, name] of Object.entries({ frt: '周领班', res: '弥禾', rim: '夏岚' }))
        assert.equal(words.includes(name), reachable(s, k))
    }
    const ops = leg ? [legAction(s)] : options(s)
    assert(leg || ops.length === 3 || ops.length === 4)
    if (ops.length === 4) assert(learned(s.mask, ops[3].skill))
    let keys = []
    const snapshot = JSON.stringify(s)
    for (const [i, a] of ops.entries()) {
      assert(a.text && a.result, id)
      const k = leg ? '-' : 'ABCD'[i],
        delta = preview(s, a)
      assert.deepEqual(delta, preview(s, a))
      if (delta) keys.push(k)
      else if (!leg && seed % 127 === 0) assert.throws(() => step(s, k))
    }
    assert.equal(JSON.stringify(s), snapshot)
    assert(keys.length, code(s))
    r = (Math.imul(1664525, r) + 1013904223) >>> 0
    const k = leg
      ? '-'
      : id === 'MAIN-01'
        ? 'ABC'[seed % 3]
        : mode === 'same'
          ? keys.includes('B')
            ? 'B'
            : keys[0]
          : keys[Math.floor((r / 4294967296) * keys.length)]
    const a = ops[leg ? 0 : 'ABCD'.indexOf(k)]
    if (a.redeem) {
      items++
      tags.push('redeem-' + id)
      if (has(s, 'redirect')) {
        assert.equal(s.station, 7)
        tags.push('redirect')
      }
      assert.equal(a.redeem, shipment(s))
      redemptions++
      receipts[id] = (receipts[id] || 0) + 1
    }
    if (k === 'D' && id.startsWith('SPC')) tags.push(id + 'D')
    const delta = preview(s, a),
      n = leg ? depart(s) : step(s, k)
    assert.deepEqual(
      [n.fuel - s.fuel, n.credits - s.credits, n.traces - s.traces],
      [delta.fuel, delta.credits, delta.traces],
    )
    assert.equal(n.history.length, s.history.length + Number(!leg))
    if (leg) {
      assert.equal(n.station, s.station + 1)
      assert.equal(n.history.at(-1).station, s.history.at(-1).station)
      leave++
    } else if (!n.end && !has(n, 'skipped')) assert.equal(n.station, s.station)
    if (s.fuel === 0) assert.equal(n.id === 'FAIL-01', n.fuel === 0)
    if (id === 'MAIN-01') assert.equal(s.fuel, n.fuel)
    if (id === 'RES-01') assert.equal(has(n, 'quota'), k === 'B')
    if (id === 'RES-04') assert.equal(n.traces, s.traces)
    if (a.redeem) assert(!shipment(n))
    if (n.route && n.route !== initial) routeOnly = false
    if (id === 'EXL-08' && s.route === 'frt' && k === 'A') tags.push('cross')
    steps.push([id, k, n.fuel, n.credits, n.traces - s.traces])
    checks++
    s = n
    if (leg && s.station === 4 && dream(s)) push('EGG-01')
  }
  assert(items <= 1)
  push(s.id)
  if (s.end === 'earth') {
    if (tags.includes('cross')) tags.push('crossWin')
    if (visible.includes('EGG-01')) tags.push('dreamWin')
    if (has(s, 'usedNotes')) tags.push('notes')
    assert.equal(s.station, 9)
    assert.deepEqual(visible.slice(-3), ['MAIN-02', 'MAIN-03', 'MAIN-04'])
    assert(has(s, 'gift') && ending(s).endsWith('封条还在。'))
    if (routeOnly && mask === 0) tags.push(initial + '-' + d)
  }
  if (has(s, 'old')) assert(done(s, 'EXL-05'))
  if (has(s, 'ledger')) assert(done(s, 'CAR-08'))
  if (has(s, 'sketch')) assert(done(s, 'FRT-08'))
  if (s.id === 'FAIL-03') assert(s.errors >= 3)
  if (s.id === 'FAIL-02') assert(s.threat >= 3)
  assert.equal(s.traces, s.start + 1 + Number(has(s, 'usedNotes')))
  assert.deepEqual(replay(code(s)), s)
  const sample = {
    seed,
    d,
    mask,
    steps,
    visible,
    tags,
    log: code(s),
    end: s.id,
    count,
    turns: s.history.length,
  }
  if (mode === 'random') {
    stats.push(sample)
    if (seed < 2000 || tags.length) pool.push(sample)
  }
  return sample
}
for (let d = 0; d < 3; d++) for (let seed = 0; seed < 3000; seed++) visit(seed, d, seed < 1500 ? 0 : seed % 8)
for (let d = 0; d < 3; d++) {
  const rows = stats.filter((x) => x.d === d),
    wins = rows.filter((x) => x.end === 'MAIN-04')
  const describe = (ns) => {
    ns.sort((a, b) => a - b)
    return [
      ns[0],
      ns[Math.floor(ns.length / 2)],
      ns.at(-1),
      (ns.reduce((a, b) => a + b) / ns.length).toFixed(2),
    ]
  }
  console.log(
    'difficulty',
    d,
    '3000 runs',
    Object.fromEntries(
      ['MAIN-04', 'FAIL-01', 'FAIL-02', 'FAIL-03'].map((id) => [id, rows.filter((x) => x.end === id).length]),
    ),
    'wins min/median/max/mean',
    describe(wins.map((x) => x.count)),
    'with rescue',
    describe(wins.map((x) => x.turns)),
    'resources',
    describe(wins.map((x) => x.visible.filter((id) => id.startsWith('RES')).length)),
  )
}
console.log('preview checks', checks, 'receipt consumptions', redemptions, receipts)
const seen = new Map()
for (let seed = 0; seed < 500 && !pairs.length; seed += 3) {
  const x = visit(seed, 1, 0, 'same'),
    seq = x.log.split('/').at(-1),
    y = seen.get(seq)
  if (
    y &&
    x.end === 'MAIN-04' &&
    y.end === x.end &&
    x.visible.filter((id, i) => id !== y.visible[i]).length >= 3 &&
    !x.visible.includes('EGG-01') &&
    !y.visible.includes('EGG-01')
  )
    pairs = [y, x]
  seen.set(seq, x)
}
assert.equal(pairs.length, 2)
for (const x of pairs) console.log('same inputs', x.log, x.visible.join(' '))
for (const seed of [1, 4, 7, 10]) {
  let s = step(depart(step(fresh(seed), 'B')), 'A')
  assert.equal(s.id, 'EXL-06')
  // Same seed and actions, changing only the evidence decision at the registry.
  let a = step(s, 'B'),
    b = step(s, 'C')
  while (a.station < 3 && !a.end) {
    assert.equal(a.id, b.id)
    if (awaitingDeparture(a)) {
      a = depart(a)
      b = depart(b)
      continue
    }
    const k = 'ABC'[options(a).findIndex((o) => preview(a, o) && !o.board && !o.follow)] || 'A'
    if (!preview(a, options(a)['ABC'.indexOf(k)])) break
    a = step(a, k)
    b = step(b, k)
  }
  if (a.id === 'EXL-08' && b.id === 'EXL-04') {
    console.log('same seed, alternate cause', code(a), a.id, code(b), b.id)
    special.cause = [code(a), code(b)]
    break
  }
}
assert(special.cause)
const old = '0.1.4/2127001/0/0/1/BCAAAA'
assert.throws(() => replay(old))
const previous = migrate(old)
assert.equal(balance(previous), 1)
assert.throws(() => importOnce(previous, old))
const underway = { ...previous, game: step(previous.game, 'B') }
assert(!purchase(underway, 0))
assert.equal(balance(underway), 1)
assert.equal(underway.game.mask, 0)
assert(purchase(previous, 0) && !purchase(previous, 0))
assert.equal(previous.game.mask, 1)
assert.equal(balance(previous), 0)
const goals = new Set([
  ...expected,
  'crossWin',
  'dreamWin',
  'notes',
  'redirect',
  'redeem-leg',
  'redeem-SOS',
  'redeem-RES-12',
  'redeem-FRT-07',
  ...expected.filter((x) => x.startsWith('SPC')).map((x) => x + 'D'),
  ...['frt', 'rim', 'res'].flatMap((r) => [0, 1, 2].map((d) => r + '-' + d)),
])
const chosen = []
while (goals.size) {
  let best,
    score = 0
  for (const x of pool) {
    const n = [...x.visible, ...x.tags].filter((k) => goals.has(k)).length
    if (n > score) {
      score = n
      best = x
    }
  }
  assert(best, [...goals].join(','))
  chosen.push(best)
  for (const id of [...best.visible, ...best.tags]) goals.delete(id)
}
console.log(
  'coverage',
  Object.keys(witness).length,
  'selected UI journeys',
  chosen.length,
  'all routes × 3 difficulties without skills, all 6 specialist actions, echo transfer',
)
writeFileSync('evidence/journeys.json', JSON.stringify({ chosen, pairs, ...special }, null, 1))
writeFileSync(
  'CARDS.md',
  '# 《2127：返航》事件索引\n\n按 ID 列出版本、种子、起始累计航迹、专长掩码、难度和到达该卡前的操作。短横线表示确认航行。纯演出不写入选择串，梦境需实玩到该次抵达。\n\n| ID | 标题 | 一次触发记录 |\n|---|---|---|\n' +
    expected.map((k) => '| ' + k + ' | ' + book[k].title + ' | `' + witness[k] + '` |').join('\n') +
    '\n',
)
