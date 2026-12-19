import assert from 'node:assert/strict'
import { replay,step } from '../src/journey.ts'
import { earned,recordAchievements } from '../src/achievements.ts'
function check(raw,key,expected) {
  const s = replay(raw)
  const t = step(s,key)
  assert.deepEqual(earned(s,t),expected)
  assert.deepEqual(earned(s,{...t,simulation:{pass:true,refill:true}}),[])
  assert.deepEqual(recordAchievements(s,t),expected)
  assert.deepEqual(recordAchievements(s,t),[])
}
const a = '0.3.2/2127001/0/0/1/'
check(a+'A-CB-BBB-C-BCC-A-AB-','B',[1])
check(a+'A-CA-CBB-AC-CAB-B-BRC-','B',[])
check(a+'A-AB-ABB-BC-CCB--BC-','B',[4])
check('0.3.1/2127001/0/0/1/B-AABA-CAA-B','A',[3])
check('0.3.3/2127001/0/0/1/C-BC-BCA-CB-ABB-BC-AR-C-','C',[2])
check('0.3.4/17/0/0/1/F200/A-CCA-CBB-AB-ABXC-BC-BC-','V',[5])
check('0.3.1/2127001/0/0/2/A-CB-AAC-BC-BCC--RB-CC-A','A',[0,6])
console.log('PASS seven live milestones, single reward and simulation isolation')
