import assert from 'node:assert/strict'
import { actionFor, code, depart, encounter, ending, preview, replay, step, version } from '../src/journey.ts'
import { miheCaseResult } from '../src/miheExpansion.ts'

const prep = 'B-CABA-CAB-CAA-BABC-'
const shared = 'DC-RA-CA'
const prefix = (v) => v+'/5/3/7/0/0000024--/'
const nextRelease = '0.3.15'
const integrated = version !== '0.3.14'
const route = (moves) => integrated ? replay(prefix(nextRelease)+moves)
  : {...replay(prefix('0.3.14')+moves), nextPreview:true}
const move = (s, suffix) => [...suffix].reduce((n, k) => k === '-' ? depart(n) : step(n,k), s)
const enabled = (s,k) => !!actionFor(s,k) && !!preview(s,actionFor(s,k))
const balances = ({fuel,stamina,credits,threat,traces}) => [fuel,stamina,credits,threat,traces]

const bridge = route(prep)
assert.equal(bridge.id,'MIHE-02')
assert.match(encounter(bridge).body,/查我的工号/)
assert.deepEqual(balances(bridge).slice(0,3),[5,5,5])
const witness = move(bridge,'A'+shared)
const paper = move(bridge,'B'+shared)
assert.deepEqual([witness.id,paper.id],['MIHE-03','MIHE-03'])
assert.match(encounter(witness).body,/报了自己的工号/)
assert.match(encounter(paper).body,/更正联先送到了/)
assert.deepEqual(balances(witness).slice(0,3),[10,4,5])
assert.deepEqual(balances(paper).slice(0,3),[11,4,5])
assert(!enabled(witness,'A') && enabled(witness,'B'))
assert(enabled(paper,'A') && !enabled(paper,'B'))
assert.throws(()=>step(witness,'A'))
assert.throws(()=>step(paper,'B'))
assert(!miheCaseResult(witness) && !miheCaseResult(paper))

const atPort = (s,k) => step(s,k)
const signed = atPort(paper,'A')
const interviewed = atPort(witness,'B')
assert.deepEqual(balances(signed),balances(paper))
assert.deepEqual(balances(interviewed),[witness.fuel,witness.stamina-1,witness.credits,witness.threat,witness.traces])
assert(signed.flags.includes('stampCheck'))
assert(interviewed.flags.includes('stampCheck'))
assert.equal(miheCaseResult(signed)?.mode,'paper')
assert.equal(miheCaseResult(interviewed)?.mode,'witness')
for (const [s, line] of [[signed,/沿着印记查到了原名单/],[interviewed,/人在窗外|人就在窗外/]]) {
  assert(s.history.at(-1).side)
  assert.equal(s.history.filter(h=>h.id==='MIHE-03').length,1)
  let finalApproach = move(s,'-A')
  if (finalApproach.id === 'MAIN-DOCK') finalApproach = step(finalApproach,'A')
  const earth = step(finalApproach,'A')
  assert.equal(earth.end,'earth')
  assert.match(ending(earth),line)
  if (integrated) assert.deepEqual(replay(code(earth)),earth)
}

const onlyMooring = {...paper,flags:paper.flags.filter(f=>f!=='stampCheck').concat('lampCheck','radioCheck')}
assert(!enabled(onlyMooring,'A'))
assert(!enabled(onlyMooring,'B'))
assert(enabled(onlyMooring,'D'))
assert.equal(miheCaseResult(step(onlyMooring,'D'))?.mode,'pending')
assert.match(step(onlyMooring,'D').recap,/乘客姓名仍待核实/)
assert(!enabled({...witness,stamina:0},'B'))
for (const s of [{...onlyMooring,stamina:0,credits:0},{...witness,stamina:0,credits:0}]) {
  assert(enabled(s,'C') && enabled(s,'Q'))
  assert.deepEqual(balances(step(s,'C')),balances(s))
  assert.deepEqual(balances(step(s,'Q')),balances(s))
  assert.equal(miheCaseResult(step(s,'Q')),undefined)
}
assert.equal(step({...bridge,fuel:1},'A').id,'SOS')
const noSteward = move(route(prep.replace('BA'+'BC-','BC'+'BC-')),'A'+shared)
assert.equal(noSteward.id,'MIHE-03')
assert(!enabled(noSteward,'B'))
const paid = move(bridge,'C'+shared)
assert(!enabled(paid,'A') && !enabled(paid,'B'))
const both = move(bridge,'D'+shared)
assert(enabled(both,'A') && enabled(both,'B'))
assert.equal(step(both,'A').history.filter(h=>h.id==='MIHE-03').length,1)
assert(!enabled(move(step(bridge,'Q'),shared),'Q'))

const old = replay(prefix('0.3.14')+prep+'A'+shared)
assert(enabled(old,'A') && enabled(old,'B'))
assert.match(actionFor(old,'A').text,/按已经核对/)
assert.equal(miheCaseResult(step(old,'B')),undefined)
assert.deepEqual(replay(code(step(old,'B'))),step(old,'B'))
console.log('PASS Mihe same-seed paper/witness methods, case state, budget, skip, SOS and older replay')
