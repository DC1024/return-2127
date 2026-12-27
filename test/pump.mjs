import assert from 'node:assert/strict'
import { replay, code, depart, step, version } from '../src/journey.ts'
import { has } from '../src/model.ts'
import { reportTurningPoints } from '../src/reportCauses.ts'
import { echoStatus } from '../src/evidence.ts'
const prefix = '/2127001/0/7/1/0000024--/C-BC-cfBCA-'
for(const k of ['i','j',':iD',':iC']){
  const path=prefix+k+'CB-mnBBB'
  const s=replay(version+path)
  const shared=k===':iC'
  const after=depart(s), legacy=replay('0.3.16'+path+'-')
  assert.equal(has(after,'restoredPump'),!shared)
  assert.equal(has(after,'settled'),!shared)
  assert.equal(has(after,'trained1'),!shared)
  assert.equal(has(after,'pumpReply'),!shared)
  assert.equal(has(after,'waterReply'),shared)
  assert.match(after.recap,shared?/照片/:/机房录音/)
  assert.doesNotMatch(legacy.recap,/照片|机房录音/)
  for(const prop of ['rng','count','id','credits','stamina','fuel','traces','queue','errors','threat'])
    assert.deepEqual(after[prop],legacy[prop])
  assert.deepEqual(replay(code(after)),after)
  assert.throws(()=>step(after,'i'))
  assert(!has(depart({...s,contacts:[]}),'pumpReply'))
  assert(!has(depart({...s,fuel:1}),'pumpReply'))
  assert(!has(depart({...s,flags:s.flags.filter(f=>f!=='repairExam')}),'pumpReply'))
}
for(const key of ['i',':iC']){
  const result=replay(version+prefix.replace('/7/','/0/')+key+'CB-mnBBB-BABB-RB-CC-BAAA')
  assert.equal(result.end,'earth')
  const points=reportTurningPoints(result)
  assert.equal(points.length,2)
  assert.match(points[0].consequence,key==='i'?/录音/:/照片/)
}
const home=replay(version+'/47/1/0/1/E000024--/A-CAC-CBC-ABB-YBC-BA-BA-V-BAAA')
const turns=reportTurningPoints(home)
assert.equal(turns.length,2)
assert.match(turns[0].choice,/重量底联/)
assert.match(turns[1].consequence,/备用闸口/)
assert.deepEqual(reportTurningPoints({...home,simulation:{pass:true,refill:false}}),[])
const e=replay(version+'/47/1/0/1/E000024--/A-CAC-CBC-ABB-Y')
assert.match(echoStatus(e),/有效/)
assert.match(echoStatus({...e,flags:['navEcho']}),/还需货运凭据/)
assert.match(echoStatus({...e,station:8}),/本次未交验/)
console.log('PASS repair, shared valve, news, old results, actual echo handoff, report order')
