import { has, reachable, signalTrial } from './model.ts'
import type { State } from './model.ts'
import { cargoEvidence } from './cargo.ts'
import type { Task } from './logbook.ts'

// Offers share the current scene. Once accepted, follow-ups depend on the
// stop and the work actually done, never on drawing another particular card.
export function conversations(s:State) {
  const list:Task[]=[]
  const n=s.station, h=(f:string)=>has(s,f)
  const add=(key:string,label:string,result:string,flags:string[],cost=0)=>{
    if (!h(flags[0])) list.push({key,label,result,flags,cost,switchShip:false})
  }
  const freight=s.route==='frt' && reachable(s,'frt')
  const rim=s.route==='rim' && reachable(s,'rim')
  // The gate copy (EXL-02) is not an agreement with the foreman.
  const freightJob = h(s.explicitContracts ? 'cargoExam' : 'manifest')
  const accepted=freightJob || h('fault')
  if (!accepted && freight && n<=2 && (n===2 || s.seed%2===1))
    add('a','周领班问「替我核一笔交接？」答应核对原单。','周领班把交接簿递给我。「留好工票或底联。没带单子也能在矿站逐箱核对，换了船也算数。」',s.explicitContracts ? ['cargoExam'] : ['manifest','cargoExam'])
  if (n===2 && rim) {
    add('c','夏岚招手「循环泵漏了，搭把手？」接下检修。','我找出裂开的止回阀。夏岚把备件交给我，约好在外环矿站试机。',['repairExam','fault'])
    add('f','和夏岚用白栈港基准灯校准导航零点。','我记下校准值。到了冰环，可以拿它实测潮窗。',['zeroed'])
  }
  if (!accepted && !rim && !freight && n===2 && s.seed%2===0)
    add('d','安置艇送来故障泵。答应替船员找出漏点。','阀座裂了。我收好替换件，准备到外环矿站试机。',['fault'])
  if (!accepted && (n===3 || n===5))
    add('u','修理坞在征人救急。接过故障泵，检查阀座。','阀座开裂了。师傅找来备件，招手让我现在就换上试机。',['fault'])
  if (n===3 || n===5) {
    if (freightJob && !h('signed'))
      add('h',cargoEvidence(s)?'向货站出示原单，核清货号并签收。':'跟货站逐箱复核封签，补齐交接记录后签收。',
        '最后一箱的封签也对上了。收货人签下名字，我把盖章的交接联送回货站。',['delivered'])
    if (h('fault')) {
      add('i','拆下旧阀，亲手换件试机。','压力表升到绿线。水流重新涌进管道，值班员签下试机记录。',['restoredPump'],1)
      add('j','替修理坞值工，请师傅帮忙换阀试机。','我洗完三套滤芯，师傅帮我压稳阀座。我拧紧接头，循环泵重新运转。',['restoredPump','dockShift'])
    }
  }
  if (n===4) {
    if (h('zeroed')) add('m','按校准零点实测冰环潮窗。','我记下北侧能过船的九十秒。现在可以亲自领航。',['measured'])
    if (h('measured') && signalTrial(s)) add('n','完成实测领航考核。','我按实测窗口把船带出窄缝，通过领航考核。接下来仍须选择信号。',['crossed'],1)
    else if (h('measured')) add('n','按实测窗口领航穿过盲区。','我赶在阴影收拢前把船带出窄缝。',['crossed'],1)
    if (!signalTrial(s) && rim && h('calibrated')) add('o','和夏岚比对底噪，辨认冰环假引导。','两次底噪完全重合，满格信号只是录音。夏岚约我在赤苔坞碰面。',['rimSignalVerified'])
  }
  if (n===5 && h('rimSignalVerified') && reachable(s,'rim'))
    add('p','到中继坞找夏岚交接。','夏岚把旧式辨频仪交给我。「下次遇到求救信号，用它校验回波。」',['instrument'])
  if (n===7 && h('cargoRelease') && reachable(s,'frt'))
    add('s','与周领班复核工号，交回承运联。','周领班清点承运联，签发盖章调度牌。',['dispatchBadge'])
  return list
}
