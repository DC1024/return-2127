import assert from 'node:assert/strict'
import { replay, code, depart, step, version, legAction } from '../src/journey.ts'
import { tasks } from '../src/logbook.ts'
import { has, reachable } from '../src/model.ts'
import { read, save } from '../src/save.ts'

const at = (route,v=version) => {
  const s = replay(v+'/'+route)
  assert.equal(code(s),v+'/'+route)
  return s
}
const gate = '9/0/0/0/0000024--/B-CCBR-BBA-'
const copy = at(gate)
assert(has(copy,'manifest') && !has(copy,'cargoExam'))
assert(tasks(copy).some(t=>t.key==='u'))
assert.throws(()=>step(copy,'h'))
assert(has(at(gate+'h','0.3.16'),'creditCargo'))
const job=at('17/0/0/1/0000024--/A-aCCA-CBB-')
assert(has(job,'cargoExam') && !has(job,'manifest'))
for(const flags of [job.flags,[...job.flags,'manifest']]){
  const signed=step({...job,flags},'h')
  assert(has(signed,'creditCargo') && has(signed,'settled'))
  assert(!has(signed,'trained0'))
  assert.throws(()=>step(signed,'h'))
}
assert(!has(step(job,':hB'),'settled'))
const ride=at('1/0/0/0/0000024--/B-AAAB-')
assert.equal(ride.route,'frt')
assert(!reachable(ride,'frt'))
assert.match(ride.history.at(-1).result,/临时铺号/)
const dump='2/0/0/1/0000024--/A-CAB-ACA-CBA-BBA'
const old=at(dump,'0.3.16'), now=at(dump)
for(const s of [old,now]){
  assert(has(s,'breach')&&!has(s,'heavy'))
  assert.equal(s.fuel,6)
  assert.equal(s.rng,old.rng)
  assert.equal(depart(s).fuel,s.fuel+legAction(s,true).fuel)
}
assert.deepEqual([old.overload,now.overload,depart(old).fuel,depart(now).fuel],[2,0,4,5])
assert.equal(legAction({...now,flags:[...now.flags,'tax']},true).fuel,-2)
assert.equal(at(dump.slice(0,-3)+'A').overload,2)
const oldSlot = 'return2127.0.3.16'
const data=new Map([[oldSlot,JSON.stringify({code:code(old),version:'0.3.16',owned:0,started:true})]])
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const resumed=read()
assert.deepEqual(resumed.game,old)
resumed.game=depart(resumed.game)
assert(save(resumed))
assert.equal(read().game.fuel,4)
assert.equal(JSON.parse(data.get(oldSlot)).code,code(old))
for(const path of ['35/0/0/1/F000024--/A-CB-CAB-BAC-BXCB-BA-AA-VC-BAAA','47/1/0/1/E000024--/A-CAC-CBC-ABB-YBC-BA-BA-V-BAAA'])
  for(const v of ['0.3.16',version]) assert.equal(at(path,v).end,'earth')
console.log('PASS explicit job, temporary bunk, unloading, v16 save, replay and echo routes')
