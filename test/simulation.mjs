import assert from 'node:assert/strict'
import { code, replay, step, capacity } from '../src/journey.ts'
import { refill, snapshot, titleSequence } from '../src/simulation.ts'
import { save } from '../src/save.ts'
import { has } from '../src/model.ts'

const keys = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','B','A','Enter']
const secret = titleSequence()
assert(!keys.slice(1).some(secret))
assert(!keys.slice(0,-1).some(secret))
assert(!secret(''))
assert(!secret('Enter'))
assert(keys.map(secret).at(-1))

const settings = {enabled:true, refill:true, pass:true}
const simulation = snapshot(settings)
settings.enabled = settings.pass = settings.refill = false
assert(simulation.refill && simulation.pass)
assert(!snapshot({...settings,enabled:true}))
assert(!snapshot({...settings,pass:true}))
const regular = replay('0.3.5/15/0/0/1/0002/A-A')
assert.match(step(regular,'A').recap,/失败/)
const passed = step({...regular,simulation},'A')
assert.match(passed.recap,/模拟检定通过/)
assert.throws(()=>code(passed))
assert.equal(save({game:passed}),false)
assert.throws(()=>refill(regular,capacity))
assert.throws(()=>refill({...regular,simulation:{pass:true,refill:false}},capacity))
assert.equal(refill({...passed,fuel:12},capacity).fuel,12)
const sos = {...replay('0.3.5/2127001/0/0/1/0002/A-AA-AAC-C-'),simulation}
assert.equal(sos.id,'SOS')
const recovered = refill(sos,capacity)
assert.notEqual(recovered.id,'SOS')
assert.equal(recovered.fuel,8)
assert.equal(recovered.stamina,capacity)
assert.equal(sos.fuel,0)
const beacon = {...replay('0.3.5/3/0/0/1/F200/C-BAC-ABC-BC-B'),simulation}
assert(has(step(beacon,'X'),'navEcho'))
assert.throws(()=>step({...beacon,stamina:0},'X'))
assert.throws(()=>step({...beacon,progression:{equipped:'',points:[2,0,0]}},'X'))
const port = {...replay('0.3.5/17/0/0/1/W020/A-CCA-CBB-AB-ABC-BC-BC-'),simulation}
assert.throws(()=>step(port,'V'))
assert(has(step(port,'Z'),'navSponsor'))
const lost = step(sos,'C')
assert.equal(lost.end,'lost')
assert.equal(lost.traces,sos.traces)
assert.throws(()=>refill(lost,capacity))
console.log('PASS simulation snapshot, gates, SOS, no rewards and no export')
