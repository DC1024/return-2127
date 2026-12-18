import assert from 'node:assert/strict'
import {replay,code,step} from '../src/journey.ts'
import {tasks} from '../src/logbook.ts'
import {account,post,points} from '../src/account.ts'
const db=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}})
const run=(seed,path)=>replay('0.3.7/'+seed+'/0/0/1/0000024--/'+path)
const cargo=run(17,'A-aCCA-CBB-')
assert(cargo.flags.includes('changedCarrier')&&cargo.flags.includes('cargoWeights'))
const noPaper=run(2127001,'A-aAB-')
assert(!noPaper.flags.includes('settled'))
const fallback=run(1,'B-AABA-ACB-u')
assert.equal(fallback.station,3)
assert(tasks({...fallback,stamina:0}).some(t=>t.key==='j'&&!t.cost))
for (const [s,key] of [[cargo,'h'],[fallback,'j'],[run(2127001,'C-BC-cBCA-'),'i']]){
  const n=step(s,key)
  assert(n.flags.includes('settled')&&!s.flags.includes('settled'))
  assert.deepEqual(replay(code(n)),n)
  const id='1'.repeat(32)
  assert.deepEqual(post(s,{...n,simulation:{}},id),[])
  post(s,n,id)
  assert.equal(points(account()),1)
  assert.deepEqual(post(s,n,id),[])
}
assert.throws(()=>run(17,'A-b'))
assert.throws(()=>replay('0.3.7/17/0/0/1/00000240-/A-'))
assert(!run(17,'A-CCA-CBB-AB-ABC-BC-BC-').flags.includes('settled'))
console.log('PASS story growth, transfer, shuttle fallback, no claims from replay or simulation')

import {records,reason} from '../src/evidence.ts'
const echo=path=>replay('0.3.7/17/0/0/1/F300024--/A-CCA-CBB-AB-ABX'+path)
const port=echo('C-BC-BC-')
assert.match(records(cargo).join(),/重量底联.*换船后仍有效/)
assert.match(reason(port,'B'),/重量底联/)
assert.match(reason(port,'V'),/灯塔/)
assert.match(records(port).join(),/回波记录.*有效/)
const used=step(port,'V')
assert.match(records(used).join(),/已核验/)
assert.throws(()=>step(used,'V'))
assert.equal(records(run(1,'B-')).length,0)
assert.match(records(step(port,'B')).join(),/已对封签/)
