import assert from 'node:assert/strict'
import { actionFor, awaitingDeparture, code, depart, encounter, ending, replay, step, miheLateRelease as version } from '../src/journey.ts'
import { d20 } from '../src/chance.ts'
import { has, reachable } from '../src/model.ts'
import { landfall } from '../src/mihe.ts'

const run = (seed,path,v=version) => replay(v+'/'+seed+'/3/7/0/0000024--/'+path)
const stampPath = 'B-CABA-CAB-CAA-B'
const lampPath = 'B-CAAC-CBB-BAA-'
const radioPath = 'B-BBAB-CBB-ABB-'
const stamp = run(5,stampPath)
for(const s of [stamp, run(30,lampPath), run(7,radioPath), run(21,'B-ABAB-RCC-AAC-')]){
  assert.equal(s.id,'MIHE-01')
  assert.equal(s.station,4)
  assert.match(encounter(s).body,/名单未到/)
  const skip=step(s,'Q')
  const same=replay(code(s).replace(version,'0.3.12'))
  assert.equal(skip.id,same.id)
  assert.equal(skip.count,same.count)
  assert.equal(skip.rng,same.rng)
  assert.equal(d20(skip),d20(same))
  assert.equal(code(same).split('/')[0],'0.3.12')
  assert(!actionFor(same,'Q'))
  assert.throws(()=>replay(code(same)+'Q'))
  assert.deepEqual(replay(code(skip)),skip)
}
const publicLamp=run(30,lampPath)
assert(has(publicLamp,'lampCheck'))
assert(!reachable(publicLamp,'res'))
assert.match(encounter(publicLamp).body,/公共频道.*没见过/s)
assert.doesNotMatch(encounter(publicLamp).body,/苔灯四/)
const radio=run(7,radioPath)
assert(reachable(radio,'res'))
assert(has(radio,'radioCheck'))
assert.match(encounter(radio).body,/苔灯四.*尾码/s)
assert(!actionFor({...stamp,mask:0},'D'))
const signed=step({...stamp,threat:2},'A')
assert(!signed.end)
assert.equal(signed.threat,2)
assert.match(signed.recap,/待复核/)
assert.equal(signed.history.at(-1).cause,'')
assert.equal(signed.count,stamp.count)
const act2=run(5,stampPath+'CBC-')
assert.equal(act2.id,'MIHE-02')
assert.match(encounter(act2).body,/预留的六个座让给了下一队/)
assert.throws(()=>step({...act2,stamina:0},'A'))
assert.throws(()=>step({...act2,credits:1},'C'))
assert.equal(step({...act2,fuel:1},'A').id,'SOS')
const third=run(5,stampPath+'CBC-BDC-RA-CA')
assert.equal(third.id,'MIHE-03')
assert(third.history.some(h=>h.id==='CAR-07'))
assert.match(encounter(third).body,/热水壶已洗净，谢了/)
assert.equal(actionFor(third,'A').money??0,0)
for(const k of 'ABCDQ'){
  const n=step({...third,threat:2},k)
  assert(!n.end)
  assert.equal(n.threat,2)
  assert(has(n,'stampCheck'))
  assert(n.history.at(-1).side)
  assert(!n.history.at(-1).cause)
  assert.doesNotMatch(n.recap,/拦截风险|拦截名单/)
}
const paid=run(30,'B-BDAC-ACC-ABB-ACCB-CCA-BB-C')
assert.equal(paid.id,'MIHE-03')
assert.equal(actionFor(paid,'A').money,-1)
assert.equal(step(paid,'A').credits,paid.credits-1)
assert.match(step(paid,'A').recap,/红圈还在/)
assert.match(step(paid,'D').recap,/靠泊记录/)
assert.doesNotMatch(step(paid,'D').recap,/二号引灯的时刻/)
const byLamp=run(30,'B-CCCA-CAB-ABB-ARAC-ACA-BD-')
assert.equal(byLamp.id,'MIHE-03')
assert.match(step(byLamp,'D').recap,/二号引灯的时刻/)
for(const state of [third,paid,byLamp]){
  let g=step(state,'B')
  for(let n=0;n<24 && !g.end;n++){
    if (awaitingDeparture(g)) g=depart(g)
    else {
      const choices=[...'ABCDR'].map(k=>[k,actionFor(g,k)]).filter(([,a])=>a)
      const next=choices.flatMap(([k])=>{ try { return [step(g,k)] } catch { return [] } })
        .sort((a,b)=> Number(a.end==='lost')-Number(b.end==='lost') || b.fuel-a.fuel)
      assert(next.length)
      g=next[0]
    }
  }
  assert.equal(g.end,'earth')
  assert.equal(ending(g).split('那一栏还写着我的工号。').length,2)
  assert(ending(g).includes(landfall(g)))
  assert.deepEqual(replay(code(g)),g)
}
console.log('PASS Mihe three acts, four proof paths, optional skip, original callbacks, no threat changes and old save/replay')

const latePath='A-CAB-CCB-ABB-BCB-'
function lateAt(v,moves='') {
  return replay(v+'/2/0/0/1/0000024--/'+latePath+moves)
}
assert.equal(lateAt(version).id,'EXL-03')
assert.equal(lateAt(version,'A').id,'CAR-06')
assert(!actionFor(lateAt(version,'A'),'Q'))
for (const proof of ['B','C']) {
  const s=lateAt(version,proof)
  assert.equal(s.id,'MIHE-LATE')
  assert.equal(s.station,5)
  assert.equal(encounter(s).title,'迟到的副页')
  assert.match(encounter(s).body,/随船名单还没到/)
  assert(!actionFor(s,'B'))
  assert(!actionFor(s,'D'))
  const accept=step(s,'A')
  assert.equal(accept.id,'MIHE-02')
  assert.match(encounter(accept).body,/六户人站在暖气管边/)
  assert.doesNotMatch(encounter(accept).body,/我守到换班/)
  assert.deepEqual([accept.fuel,accept.credits,accept.stamina,accept.threat,accept.count],[s.fuel,s.credits,s.stamina,s.threat,s.count])
  assert.deepEqual(replay(code(accept)),accept)
  const decline=step(s,'Q')
  assert.equal(decline.id,'CAR-06')
  assert.equal(decline.rng,lateAt('0.3.13',proof).rng)
  assert.equal(lateAt(version,proof+'QA-BA-CC-AB').end,'earth')
  assert.equal(lateAt(version,proof+'ABA-BA-CCA-AB').end,'earth')
}
assert.equal(lateAt('0.3.13','C').id,'CAR-06')
assert.equal(lateAt('0.3.12','C').id,'CAR-06')
const previous = run(5,stampPath+'CBC-','0.3.13')
assert.equal(previous.id,'MIHE-02')
assert.match(encounter(previous).body,/它晚了一班/)
assert.equal(code(previous).split('/')[0],'0.3.13')
assert.equal(run(5,stampPath+'QBC-',version).history.filter(h=>h.id.startsWith('MIHE')).length,1)
assert.equal(lateAt(version,'CABA-BA-CCA-AB').history.filter(h=>h.id==='MIHE-01'||h.id==='MIHE-LATE').length,1)
console.log('PASS late verification opt-in/skip, no-proof and early-skip boundaries, successful end, and original v0.3.13 replay')
