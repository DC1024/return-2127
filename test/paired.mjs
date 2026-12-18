import assert from 'node:assert/strict'
import {replay,code,step,depart,awaitingDeparture,actionFor,preview,legAction} from '../src/journey.ts'
import {tasks,jobs} from '../src/logbook.ts'
import {earned} from '../src/achievements.ts'
import {failureHint,departureHint} from '../src/guidance.ts'
import {supplied} from '../src/chance.ts'
import {port} from '../src/model.ts'

const seeds=[17,28,33,21,3,259,4367,2127001,5,7,9,11]
const kits=['0000','F300','W030']
function run(seed,kit,job,ship){
  let s=replay('0.3.6/'+seed+'/0/0/1/'+kit+(job%2?'135':'024')+job+'-/')
  const misses=[],seen=new Set(),tries=[],dry=new Set()
  let low=false,first='—',alerts=0
  while(!s.end){
    assert(s.sequence.length<100)
    if(s.fuel<=1) low=true
    if(port(s)&&!supplied(s)) dry.add(s.station)
    const task=tasks(s).find(t=>['bht','g','cdij','ek','fmn','fmq'][job].includes(t.key)&&t.cost<=s.stamina)
    let k=task?.key
    if(!k&&awaitingDeparture(s)){
      const forecast=legAction(s,true)
      assert(!departureHint(s,forecast).includes('未知'))
      k='-'
    }
    if(!k){
      const choices=[...'XZVYABCDR'].flatMap(key=>{
        const a=actionFor(s,key),d=a&&preview(s,a)
        if(!d)return []
        return [{key,a,d,score:(d.ending.startsWith('FAIL')?-100:0)+d.fuel*5+d.credits+d.stamina+(a.dc?1:0)}]
      })
      const nav=choices.filter(x=>'XYZV'.includes(x.key))
      if(nav.length)tries.push(s.id+nav.map(x=>x.key).join(''))
      k=!s.sequence?ship:nav[0]?.key??choices.sort((a,b)=>b.score-a.score)[0].key
    }
    const n=k==='-'?depart(s):step(s,k)
    if(n.flags.includes('settled')&&first==='—')first=n.station
    const ids=earned(s,n).filter(i=>!seen.has(i))
    if(ids.length)alerts++
    ids.forEach(i=>seen.add(i))
    if(/^d20 .* · 失败/.test(n.recap))misses.push(s.id+k+' '+failureHint(n))
    s=n
  }
  assert.deepEqual(replay(code(s)),s)
  return {s,first,low,alerts,dry:dry.size,tries,misses}
}
console.log('# v0.3.6 普通难度自动配对\n\n定向样本含已知检定种子。每组固定种子、起船、委托和策略，专长为空。A 货船、B 安置艇、C 维修船。优先办本委托、尝试可用航行选项，再按油×5＋信用＋体力变化、检定加一、中断减百排序。记录未中随机补给的港站数、余油≤1、首次结算站和空白成就档提示幕数。仅自动策略，无真人数据。\n')
console.log('|种子|配置|委托编号|实际路径|可用航行键|缺供站/低油/首点站/提示幕|失败代价及出路|\n|---|---|---|---|---|---|---|')
for(const [i,seed] of seeds.entries())for(const kit of kits){
  const {s,tries,dry,low,first,alerts,misses}=run(seed,kit,i%6,'ABC'[Math.floor(i/2)%3])
  console.log('|'+[seed,kit,i%6,s.sequence,tries.join(' '),[dry,+low,first,alerts].join('/'),misses.join('<br>')].join('|')+'|')
}
console.log('\n## 同一批种子分别试六份委托\n\n零配装，每种子遍历三条起航路线。分母各 36，完成含已结算。')
for(const [j,[,title]] of jobs.entries()){
  const rows=seeds.flatMap(seed=>[...'ABC'].map(ship=>run(seed,'0000',j,ship).s))
  const count=f=>rows.filter(s=>s.flags.includes(f)).length
  console.log('\n- '+j+' '+title+'　完成 '+count('objective')+'，结算 '+count('settled')+'，换船 '+count('changedCarrier'))
}
for(const kit of ['F333','W333'])for(const seed of seeds)run(seed,kit,0,'C')
console.log('\n另跑 24 局满级压力复盘。委托 1 依赖原船凭据与换船，应分起航路线看转化，再用真人盲测核对机会辨识和提示干扰；本表不能推断玩家完成率。')
console.log('\n## 固定前缀补测\n')
for(const [seed,path,key,kit] of [[3,'C-BAC-ABC-BC-B','X','F300'],[17,'A-CCA-CBB-AB-AB','X','F300'],[28,'A-CB-ABC-BCA-CAB-ABC-BA-','Z','W030'],[17,'A-CCA-CBB-AB-ABC-BC-BC-','Z','W030']]){
  const s=replay('0.3.6/'+seed+'/0/0/1/'+kit+'024--/'+path)
  const n=step(s,key)
  console.log('- '+code(n)+' '+n.recap+(/ · 失败/.test(n.recap)?failureHint(n):''))
  assert.deepEqual(replay(code(n)),n)
}
const swapped=replay('0.3.6/33/0/0/1/00001351-/A-CBA-gBAC-C-BBB-C-CB-B-CBB')
assert(swapped.flags.includes('settled'))
console.log('\n有针对性地保留凭据可结算换船委托，如 '+code(swapped)+'。上表零结算也受资源优先策略影响。')
const leg=replay('0.3.6/17/0/0/1/0000024--/A-CB')
leg.flags.push('beacon')
assert.deepEqual(legAction(leg,true),legAction({...leg,seed:18},true))
