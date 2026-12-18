import assert from 'node:assert/strict'
import { receiveJoint, jointLetter } from '../src/joint.ts'
import { fresh } from '../src/journey.ts'
for (const contacts of [[],['frt'],['res'],['frt','res']]) {
  const s = {...fresh(4), people:['frt','res'], contacts, history:[{result:''}]}
  for (const station of [5,7]) receiveJoint(Object.assign(s,{station}))
  assert.equal(s.history[0].result,'')
  s.flags.push('joint')
  for (const station of [5,7]) receiveJoint(Object.assign(s,{station}))
  assert.equal(jointLetter(s),'')
  s.flags.push('letterHome')
  assert.equal(s.flags.includes('freightSigned'),contacts.includes('frt'))
  assert.equal(s.flags.includes('shuttleSigned'),contacts.includes('res'))
  assert.equal(jointLetter(s).includes('两道签名'),contacts.length===2)
  assert.equal(!!jointLetter(s),!!contacts.length)
  assert.equal(s.fuel,4)
  assert.equal(s.rng,4)
}
console.log('PASS joint departure receipts require both contact and open channel')
import { encounter, replay } from '../src/journey.ts'
const corridor = replay('0.3.6/4/0/0/1/0000024--/A-CB-AAC-ACA-BBC-AB-')
assert.equal(corridor.id,'FRT-06')
assert.match(encounter(corridor).body,/两份记录对上/)
for(const proof of [[],['notes'],['survey'],['wreck'],['survey','wreck']]){
  const view=encounter({...corridor,flags:proof})
  assert.equal(view.body.includes('两份记录对上'),proof.length===2)
  assert.deepEqual(view.options.map(a=>[a.fuel,a.dc,a.stamina]),encounter(corridor).options.map(a=>[a.fuel,a.dc,a.stamina]))
}
