import assert from 'node:assert/strict'
import {replay,step,code,rest,options,preview,depart,version} from '../src/journey.ts'
const legacy='81/0/0/1/0200024--/B-BBBC-BAcRf-hiCCB-'
// EXL-02 no longer offers an unaccepted freight task in new games.
const ordinary=legacy.replace('-hi','-i')
assert.throws(()=>replay(version+'/'+legacy))
const dry='18/0/0/2/0300024--/B-BBBC-dACBf-iABA-QmABA'
const calibrated='1/0/0/1/F002024--/C-AA-cfBBC-iB-'
const at=(c,v=version)=>replay(v+'/'+c)
for(const v of ['0.3.7','0.3.8','0.3.9','0.3.16',version]){
  const route=v===version?ordinary:legacy
  const s=at(route,v), n=step(s,'R')
  assert.equal(s.id,'FRT-03')
  assert.deepEqual([n.id,n.stamina,n.fuel],['RES-05',v===version||v==='0.3.16'?2:5,2])
  assert.equal(code(n),v+'/'+route+'R')
  assert.deepEqual(replay(code(n)),n)
  assert.equal(rest(n)?.stamina,v===version||v==='0.3.16'?3:undefined)
}
const s=at(ordinary), n=step(s,'R')
assert.equal(step(n,'B').fuel,4)
assert.equal(step(n,'C').fuel,1)
assert.deepEqual(n.flags,s.flags)
assert.equal(n.history.length,s.history.length+1)
const c=at(calibrated)
assert.equal(options(c)[0].dc,9)
assert(!step(c,'R').flags.includes('rimSignalVerified'))
assert.equal(step(c,'R').id,'FRT-05')
assert.equal(step(step(c,'R'),'R').stamina,4)
const d=at(dry)
assert.deepEqual([d.fuel,d.stamina,d.credits],[1,0,0])
const sos=depart(step(d,'R'))
assert.equal(sos.id,'SOS')
assert.equal(step(d,'R').stamina,3)
assert(options(sos).every((a,i)=>!preview(sos,a)||step(sos,'ABC'[i]).end==='lost'))
for(const fuel of [1,2,3,5])for(const stamina of [0,1,2,3])for(const tax of [false,true]){
  const t={...d,fuel,stamina,flags:tax?['tax']:[],credits:0}
  if(stamina>2){assert(!rest(t));continue}
  const next=step(t,'R')
  assert.equal(next.stamina,stamina+(fuel<=1+Number(tax)?3:0))
  assert.equal(next.fuel,fuel)
  assert.equal(depart(next).fuel,Math.max(0,fuel-1-Number(tax)))
}

import {tasks} from '../src/logbook.ts'
import {encounter} from '../src/journey.ts'
const verified='rimSignalVerified'
const old=at(calibrated,'0.3.9')
assert(step(old,'A').flags.includes(verified))
assert(tasks(old).some(t=>t.key==='o'))
for(const scene of [c,step(c,'R')]){
  assert(!tasks(scene).some(t=>t.key==='o'))
  assert.match(encounter(scene).body,/叠在一起|电流声/)
  for(const k of 'ACR')assert(!step(scene,k).flags.includes(verified))
  for(const altered of [{contacts:[]},{flags:[]},{history:scene.history.filter(h=>h.id!=='FRT-02')}]){
    const t={...scene,...altered}
    assert.doesNotMatch(encounter(t).body,/叠在一起|电流声/)
    assert(!step(t,'B').flags.includes(verified))
  }
  for(const stamina of [0,2,3,6]){
    const low={...scene,stamina,fuel:1,credits:0,flags:['calibrated']}
    const safe=step(low,rest(low)?'R':'A')
    assert.equal(safe.fuel,1)
    assert(!safe.flags.includes(verified))
    assert.equal(safe.id,scene===c?'FRT-05':'FRT-04')
    assert.equal(step(safe,'C').fuel,scene===c?0:1)
  }
}
assert(at(calibrated+'RC').flags.includes('wave'))
for(const path of ['B','RB','BB']){
  const t=at(calibrated+path)
  assert.equal(t.flags.filter(f=>f===verified).length,1)
  assert(!t.flags.includes('instrument'))
  assert.match(t.recap,path==='B'?/成功/:/失败/)
  assert.equal(t.recap.includes('辨伪记录'),path!=='BB')
}
const dock=at(calibrated+'RBC-')
assert.equal(dock.station,5)
const gift=step(dock,'p')
assert(gift.flags.includes('instrument'))
assert.throws(()=>step(gift,'p'))
assert.deepEqual(replay(code(gift)),gift)
