import assert from 'node:assert/strict'
import {replay, version, options, step, preview, code, actionFor} from '../src/journey.ts'
import {cargoEvidence} from '../src/cargo.ts'
import {earned} from '../src/achievements.ts'
import {has} from '../src/model.ts'
const base = '/2127001/0/0/1/W000024--/A-AA-A'
const s=replay(version+base)
const d=actionFor(s,'D')
assert.equal(s.id,'CAR-03')
for(const raw of ['0.3.16'+base,...['0','F','E'].map(k=>version+base.replace('W',k))]){
  assert.deepEqual(options(replay(raw)),options(s).slice(0,3))
  assert.throws(()=>replay(raw+'D'))
}
assert(!preview({...s,stamina:0},d))
assert.throws(()=>step({...s,stamina:0},'D'))
assert(preview({...s,stamina:0},options(s)[2]))
assert(!preview({...s,credits:0},options(s)[2]))
assert(preview({...s,credits:0},d))
const watched=step(s,'D')
assert.deepEqual(replay(code(watched)),watched)
assert.equal(watched.stamina,s.stamina-1)
for(const prop of ['threat','credits','fuel','errors','traces']) assert.equal(watched[prop],s[prop])
assert(has(watched,'witnessedBoxes') && !cargoEvidence(watched))
assert(!['breach','hidden','settled','signed','advance','navTransferTried'].some(f=>has(watched,f)))
assert.deepEqual(earned(s,watched),[])
assert(cargoEvidence(step(s,'C')))
const held=step(replay(version+'/2/0/0/1/W000024--/A-CAB-AC'),'D')
assert(has(held,'cargoWeights') && !has(held,'cargoReceipt'))
const counter=replay(code(held)+'-CAA-BBR-BABB-BB-')
assert.equal(counter.id,'CAR-07')
assert(actionFor(counter,'Z'))
assert(has(step(counter,'Z'),'navTransferTried'))
console.log('PASS CAR-03 W tradeoff, no forgery, Z available, ordinary routes and old W preserved')
