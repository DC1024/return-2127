import assert from 'node:assert/strict'
import { fresh, step, depart, code, replay, ending, options, preview, awaitingDeparture } from '../src/journey.ts'
import { has } from '../src/model.ts'
import { account, affordable, embark, points, post, rotation, tuition } from '../src/account.ts'
import { bonusFor, tasks, selected } from '../src/logbook.ts'

const db = new Map()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}})
const id = n=>n.toString(16).padStart(32,'0')
const cases=[
  [2127001,'A-bCB-CAC-hBB-CCA--C'],
  [33,'A-CBA-gBAC-C-BBB-C-CB-B-CBB'],
  [2127001,'C-BC-cBCA-jCB-ABB-BC-'],
  [2127001,'A-BB-eACB-kBAA-RCC-'],
  [2127001,'C-BC-fBCA-CB-mnABB-'],
  [2127001,'C-BC-fBCA-CB-mABB-qBC-AR-'],
]
function run(index,job,moves=cases[job][1],seed=cases[job][0],difficulty=1) {
  let s=fresh(seed,0,0,difficulty,{equipped:"",points:account().levels},{offers:job%2?'135':'024',job:String(job),review:'-'},false)
  const runId=id(index)
  const start=points(account())
  embark(s,runId,0)
  for(const key of moves) {
    const old=s
    s=key==='-'?depart(s):step(s,key)
    post(old,s,runId)
    assert.deepEqual(post(old,s,runId).filter(m=>m.includes('技能点')),[])
    assert.equal(points(account()),start+Number(has(s,'settled')))
    const frozen=JSON.stringify(account())
    assert.deepEqual(replay(code(s)),s)
    assert.equal(JSON.stringify(account()),frozen)
  }
  return s
}
assert.equal(rotation(account()),'024')
assert.equal(points(account()),0)
for(let j=0;j<6;j++) {
  const result=run(j,j)
  assert(has(result,'settled'),code(result))
  assert(!rotation(account()).includes(String(j)))
  if (!j) assert.equal(result.end,'lost')
}
assert.equal(points(account()),6)
assert.equal(account().trained,6)
assert(has(run(6,4,'A-CC-fAAA-BA-mnABA-B'),'objective'))
assert.equal(points(account()),6)
const old=replay('0.3.6/2127001/0/0/1/00000240-/A-bCB-CAC-hBB-CCA')
const arrival=depart(old)
post(old,arrival,id(0))
post(old,{...arrival,simulation:{pass:true,refill:true}},id(99))
assert.equal(points(account()),6)
const cargo=run(7,0,'A-aBB-ACB-BAA-RCC-C-BB-AsC-BA')
assert(has(cargo,'dispatchBadge') && has(cargo,'trained0'))
assert.equal(account().trained,7)
const radio=replay('0.3.6/2127001/0/0/1/0000024--/C-BC-BCA-CB-ABB-')
assert(!has(radio,'instrument') && has(step(radio,'p'),'instrument'))
let swap=replay('0.3.6/33/0/0/1/00001351-/A-CBA-g')
assert(tasks(swap).some(t=>t.key==='2'))
swap=step(swap,'2')
assert.equal(selected(swap),'2')
assert.throws(()=>step(swap,'0'))
assert.deepEqual(replay(code(swap)),swap)
assert.equal(tuition([3,0,0]),6)
assert.equal(tuition([3,3,3]),18)
assert(!affordable(account(),[3,3,3],'-'))
for(let i=7;i<21;i++)run(i+1,0)
assert.equal(points(account()),21)
const full=fresh(259,0,7,2,{equipped:'F',points:[3,3,3]},{offers:'024',job:'-',review:'0'})
embark(full,id(25),7)
assert.equal(points(account()),1)
assert(!affordable(account(),[3,3,3],'1'))
const at=replay(code(full)+'C-BBC-BCA-CA-')
assert.equal(bonusFor(at,0),4)
assert.equal(bonusFor(at,1),3)
const reviewed=step(at,'X')
assert.equal(bonusFor(reviewed,0),3)
assert.match(reviewed.recap,/复训.*\+4＝12/)
assert.deepEqual(replay(code(reviewed)),reviewed)
assert.throws(()=>replay('0.3.6/1/0/0/1/F33302530/'))
assert.throws(()=>replay('0.3.6/1/0/0/1/F300024-0/'))
const joint=replay('0.3.6/21/0/1/1/0000024--/A-CB-AAA-BDA-BBC-ACB-AC-BA-AB')
assert.match(ending(joint),/两道签名/)
assert.deepEqual(replay(code(joint)),joint)
console.log('PASS six commissions, completion and settlement, replay isolation, repeat claims, all training, gear and joint letter')
for (const [difficulty,seed,path] of [[0,1,'A-bCCB-AAA-hCBB-ACB-'],[2,7,'A-bCCB-CAA-hAAC-ABBC-CB-C']]) {
  const s=run(30+difficulty,0,path,seed,difficulty)
  assert(has(s,'settled'))
}
