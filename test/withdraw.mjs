import assert from 'node:assert/strict'
import {replay,step,code,rest,options,preview,depart,version} from '../src/journey.ts'
const ordinary='81/0/0/1/0200024--/B-BBBC-BAcRf-hiCCB-'
const dry='18/0/0/2/0300024--/B-BBBC-dACBf-iABA-mABA'
const calibrated='1/0/0/1/F002024--/C-AA-cfBBC-iB-'
const at=(c,v=version)=>replay(v+'/'+c)
for(const v of ['0.3.7','0.3.8','0.3.9',version]){
  const s=at(ordinary,v), n=step(s,'R')
  assert.equal(s.id,'FRT-03')
  assert.deepEqual([n.id,n.stamina,n.fuel],['RES-05',v===version?2:5,2])
  assert.equal(code(n),v+'/'+ordinary+'R')
  assert.deepEqual(replay(code(n)),n)
  assert.equal(rest(n)?.stamina,v===version?3:undefined)
}
const s=at(ordinary), n=step(s,'R')
assert.equal(step(n,'B').fuel,4)
assert.equal(step(n,'C').fuel,1)
assert.deepEqual(n.flags,s.flags)
assert.equal(n.history.length,s.history.length+1)
const c=at(calibrated)
assert.match(options(c)[0].text,/校准/)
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
