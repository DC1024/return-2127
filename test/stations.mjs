// Optional reference: extract "git archive 823ea14 src" and set R4_ROOT to that directory.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {replay,step,code,depart} from '../src/journey.ts'
import {stationScenes} from '../src/stationScenes.ts'
import {tasks} from '../src/logbook.ts'
const old=process.env.R4_ROOT && await import(pathToFileURL(resolve(process.env.R4_ROOT,'src/journey.ts')))
const cases=[
  [31,'A-CA-AAAf-AAA-AAm'],
  [2127001,'C-BC-cfBCA-jCB-mnBBB-pBC-AR-C-CBC'],
  [2127001,'A-aBB-ACB-BAA-RCC-C-BB-AsC-BA'],
  [4,'B-BCBC-dAAB-AAA-BBCB-'],
  [16,'B-CCBC-dCBC-AAA-BAA-'],
  [20,'C-ABB-BAB-'],
  [1,'B-AABA-ACB-u'],
  [17,'A-aCCA-CBB-'],
  [1,'C-AA-cfBBC-iB-RC','F002024--'],
  [31,'A-CA-AAAf-AAA-ABm'],
]
const keys=new Set()
let states=0,comparisons=0
for(const [seed,path,plan='0000024--'] of cases){
  let g=replay('0.3.11/'+seed+'/0/0/1/'+plan+'/')
  for(const k of path+'!'){
    const prev=old && old.replay(code(g))
    if(old) assert.deepEqual(prev,g)
    const copy=structuredClone(g),groups=stationScenes(g).groups
    assert.deepEqual(groups.flatMap(x=>x.rows),tasks(g))
    const hidden=groups.map(x=>x.token)
    assert(!stationScenes(g,{station:g.station,hidden}).active)
    for(const {key} of groups)
      assert.equal(stationScenes(g,{station:g.station,hidden,focus:key}).active.key,key)
    assert.deepEqual(g,copy)
    states++
    for(const t of tasks(g))if(t.cost<=g.stamina){
      const next=step(g,t.key)
      if(old) assert.deepEqual(next,old.step(prev,t.key))
      assert.deepEqual(next,replay(code(next)))
      assert.equal(next.rng,g.rng)
      assert.equal(next.fuel,g.fuel)
      keys.add(t.key)
      comparisons++
    }
    if(k!=='!')g=k==='-'?depart(g):step(g,k)
  }
}
assert.equal([...keys].sort().join(''),'acdfhijmnopsu')
console.log('PASS station states, executable actions, against r4',states,comparisons,!!old)
