import { letter, locked } from './stationChoices.ts'
import { cargoEvidence } from './cargo.ts'
import type { Portrait, State } from './model.ts'
import { tasks } from './logbook.ts'

// A presentation bookmark, never an action or a source of eligibility.
export type StationView = { station:number; hidden:string[]; focus?:string }
export function restoreView(raw:unknown,g:State):StationView|undefined {
  const v=raw as Partial<StationView>|null
  if (!g.storyGrowth || !v || v.station!==g.station || !Array.isArray(v.hidden) ||
      v.hidden.length>16 || !v.hidden.every(t=>typeof t==='string' && /^[a-z][01]{1,5}$/.test(t))) return
  return {station:g.station,hidden:v.hidden,focus:typeof v.focus==='string' && /^[a-z]$/.test(v.focus)?v.focus:undefined}
}
const stories:Record<string,[string,Portrait,string]> = {
  a:['货站的交接簿','frt','周领班在货梯边叫住我。他翻开交接簿，指着一栏还没核对的货号。「这笔交接，你能帮我盯到签收吗？」'],
  c:['漏水的循环泵','rim','夏岚蹲在循环泵旁，袖口湿了一截。泵口还在往外渗水。「能帮我扶一下吗？」'],
  d:['安置艇送来的泵','self','码头边，一名船员把故障泵搁在工具箱上。泵壳还在滴水，他想找人帮忙查查漏点。'],
  u:['修理坞的急活','self','修理坞门口挂着一块征人牌。师傅正往工作台上搬一台故障泵，旁边摆着一排备用阀。'],
  f:['基准灯亮起时','rim','白栈港的基准灯扫过驾驶舱。夏岚朝导航仪扬了扬下巴。「这儿的灯最准。趁船还没动，对一次零点？」'],
  h:['货站的签收联','self','货站的收货人把签收联摊到柜台上。「你先前接的那批货到了。核对好货号，我就签字。」'],
  i:['故障泵试机','self','修理坞里还空着一张工作台。我把先前接下的故障泵放上去，取出替换阀。师傅指了指旁边的滤芯：「你帮我洗这几套，我就腾得出手来。」'],
  m:['冰环的潮窗','self','冰屑一阵阵扫过舷窗。导航仪里还留着白栈港校过的零点，正好用来量一量两阵冰潮之间的间隔。'],
  n:['盲区领航考核','self','我把实测的潮窗调到领航台上。这一趟只考核盲区领航，之后仍要自己选定航向。'],
  o:['接收机里的底噪','rim','夏岚接通了频道。「把校过的接收机接进来。咱们各录一段底噪，听听差在哪儿。」'],
  p:['中继坞的约定','rim','夏岚在中继坞等我，把两份信号记录摆在一起，朝我招了招手。「带着上回核过的记录吗？」'],
  s:['最后一张承运联','frt','周领班在货运柜台后翻开工号簿。「你那张承运联，拿来对一下吧。」'],
}
export function stationScenes(g:State,view?:StationView) {
  const list=g.storyGrowth ? tasks(g) : []
  const groups=list.filter(t=>letter(t.key)==='A').map(t=>{
    const key=t.key
    const rows=g.stationChoices?list.filter(r=>r.group===key).sort((a,b)=>letter(a.key).localeCompare(letter(b.key))):key==='i'?list.filter(r=>r.key==='i'||r.key==='j'):[t]
    // Re-offer when a previously unaffordable choice becomes usable,
    // or the cargo handoff gains documentary evidence.
    const variant=key==='h'?cargoEvidence(g):rows.every(r=>!locked(g,r))
    const [title,face,intro]=stories[key]??['沿途交谈','self',t.label]
    const body=g.explicitContracts && key==='i'
      ? intro+' 隔壁供水机也坏了。两台泵等着用我手里这只新阀。'
      : g.stationChoices && key==='m' && g.flags.includes('local:fB')
      ? '后船跟我对过同一盏灯。'+intro
      : g.stationChoices && key==='n' && g.flags.includes('local:mB')
      ? '副镜已经还了，手里还留着九十秒的读数。'+intro
      : intro
    const availability=rows.map(r=>Number(!locked(g,r))).join('')
    return {key,rows,title,face,body,token:key+Number(variant)+(g.stationChoices?availability:'')}
  })
  const cursor=view?.station===g.station?view:undefined
  const active=groups.find(g=>g.key===cursor?.focus)??groups.find(g=>!cursor?.hidden.includes(g.token))
  return {groups,active}
}
