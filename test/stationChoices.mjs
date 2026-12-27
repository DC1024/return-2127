import assert from 'node:assert/strict'
import { replay, code, step, depart, version } from '../src/journey.ts'
import { stationScenes } from '../src/stationScenes.ts'
import { localNotes, letter } from '../src/stationChoices.ts'
import { earned } from '../src/achievements.ts'
import { has } from '../src/model.ts'
import { tasks } from '../src/logbook.ts'

const cases={
  a:[2127001,'A-'], c:[31,'A-CA-AAA'], d:[4,'B-BCBC-'], u:[1,'B-AABA-ACB-'],
  f:[31,'A-CA-AAA'], h:[17,'A-aCCA-CBB-'], i:[4,'B-BCBC-dAAB-'],
  m:[31,'A-CA-AAAf-AAA-AA'], n:[31,'A-CA-AAAf-AAA-AAm'],
  o:[1,'C-AA-cfBBC-iB-RC','F002024--'],
  p:[2127001,'C-BC-cfBCA-jCB-mnBBB-'], s:[2127001,'A-aBB-ACB-BAA-RCC-C-BB-A']
}
const get=([seed,path,plan='0000024--'],mask=0,v=version)=>replay([v,seed,0,mask,1,plan,path].join('/'))
const rows=(s,k)=>stationScenes(s).groups.find(g=>g.key===k)?.rows??[]
const bits={h:1,i:2,n:4}
const goals={a:'cargoExam',c:'repairExam',d:'fault',u:'fault',f:'zeroed',h:'delivered',i:'restoredPump',m:'measured',n:'crossed',o:'rimSignalVerified',p:'instrument',s:'dispatchBadge'}
let count=0
for(const [k,args] of Object.entries(cases)){
  const plain=get(args), old=get(args,0,'0.3.11')
  assert.equal(rows(old,k).length,k==='i'?2:1)
  assert.equal(code(old).split('/')[0],'0.3.11')
  assert.throws(()=>replay(code(old)+':'+k+'C'))
  for(const mask of [0,1,2,4,7]){
    const s=get(args,mask)
    const labels=rows(s,k).map(t=>letter(t.key)).join('')
    assert.equal(labels,(bits[k]&mask)?'ABCD':'ABC')
  }
  assert.throws(()=>step(plain,':'+k+'D'))
  const s=get(args,7)
  for(const t of rows(s,k)){
    const next=step(s,t.key)
    count++
    const l=letter(t.key)
    const full=l==='A'||l==='D'||(l==='B'&&['i','f','m'].includes(k))
    assert.equal(has(next,goals[k]),full,k+l)
    assert.equal(next.stamina,s.stamina-t.cost)
    assert.equal(next.credits,s.credits-(t.credit??0))
    for(const field of ['id','station','fuel','rng','route','pendingLeg','queue','contacts','mask','traces'])
      assert.deepEqual(next[field],s[field])
    assert.equal(next.history.length,s.history.length+1)
    assert(next.history.at(-1).side)
    assert.deepEqual(earned(s,next),[])
    assert.deepEqual(replay(code(next)),next)
    assert(!rows(next,k).length)
    for(const r of rows(s,k))assert.throws(()=>step(next,r.key))
    if(t.credit)assert.throws(()=>step({...s,credits:0},t.key))
    if(t.cost)assert.throws(()=>step({...s,stamina:0},t.key))
    if(!full)assert.equal(has(next,'settled'),has(s,'settled'))
    assert.deepEqual(localNotes(next),localNotes(replay(code(next))))
    assert(!tasks({...s,fuel:0}).length)
    assert(rows({...s,stamina:0,credits:0,fuel:1},k).some(a=>!a.cost&&!a.credit))
  }
}
assert.equal(count,39)
const later=step(get(cases.i),':iC')
let next=later
for(const k of 'AAA-BBCB-')next=k==='-'?depart(next):step(next,k)
assert.equal(next.station,5)
assert(!rows(next,'i').length)
assert(!has(next,'settled'))
assert(!rows(step(get(cases.f),':fC'),'f').length)
assert(!rows(step(get(cases.m),':mC'),'n').length)
assert(has(step(get(cases.i),'j'),'dockShift'))
assert.throws(()=>replay(code(get(cases.i))+':iB'))
assert.throws(()=>replay(code(get(cases.h))+':iC'))
assert.throws(()=>replay(code(get(cases.h))+':h'))
assert(!rows(get([1,'C-AA-cfBBC-iB-','F002024--']),'o').length)
console.log('PASS 12 station stories, 36 ordinary and 3 trained outcomes, 5 masks, r5 isolation, no retry, resources and replay')
