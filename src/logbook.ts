import { variants, locked, letter, choices, groupKey } from './stationChoices.ts'
import { conversations } from './conversations.ts'
import { has, port, reachable } from './model.ts'
import type { State } from './model.ts'
import { transferred } from './achievements.ts'
import { cargoEvidence } from './cargo.ts'
import type { Loadout } from './progression.ts'

export const jobs = [
  ['交接','把一笔货交明白','前两站接货，外环矿站签收；也可在转运港对账或值班。'],
  ['交接','转船不丢货','先搭货船留凭据，换船后在转运港凭原单交接。'],
  ['抢修','让坏掉的设备重新运转','白栈港查故障，外环矿站装件试机。'],
  ['抢修','把备件给谁','白栈港领取备用泵，外环矿站选择交给商船或留作自用。'],
  ['测线','跑通一条可用的航段','白栈港校零，冰环实测后亲自领航。'],
  ['测线','给下一艘船留路','白栈港校零、冰环实测，在赤苔坞公开记录，或随夏岚留在公用浮标。'],
]
export type Plan = { offers: string; job: string; review: string }
export const initialPlan = (): Plan => ({ offers:'024', job:'-', review:'-' })
export const emptyKit = (): Loadout => ({equipped:'',points:[0,0,0]})
export const packPlan = (kit: Loadout,p: Plan) =>
  (kit.equipped || '0') + kit.points.join('') + p.offers + p.job + p.review
export function parsePlan(raw: string, allowE = true) {
  if ((!allowE && raw[0] === 'E') || !/^[0FWE][0-3]{3}[01][23][45][0-5-][0-2-]$/.test(raw)) throw Error('出航记录无效')
  const offers = raw.slice(4,7), job = raw[7], review = raw[8]
  if ((job !== '-' && !offers.includes(job)) || (review !== '-' && raw.slice(1,4) !== '333')) throw Error('委托或复训无效')
  const kit: Loadout = {equipped:raw[0]==='F'?'F':raw[0]==='W'?'W':raw[0]==='E'?'E':'',points:[+raw[1],+raw[2],+raw[3]]}
  return { kit, plan: {offers,job,review} }
}
export const selected = (s:State) => s.storyGrowth ? (has(s,'creditCargo') ? '0' : has(s,'creditRepair') ? '2' : '-') : s.flags.find(f=>f.startsWith('swapJob'))?.slice(7) ?? s.plan?.job ?? '-'
export const bonusFor = (s:State,i:number) => (s.progression?.points[i] ?? 0) +
  Number(s.plan?.review === String(i) && !has(s,'reviewSpent'))
export function status(s:State) {
  const id = selected(s)
  if (id === '-') return '未接委托'
  const h=(f:string)=>has(s,f)
  const late = s.station>2
  const missing = [
    late && !h('parcel') && !cargoEvidence(s) && s.route!=='frt' ? '已错过调拨箱。可在转运港现场复核。' : '',
    s.station>0 && !cargoEvidence(s) && s.route!=='frt' ? '没有原船凭据，无法跨船签收。' :
      late && !h('changedCarrier') ? '尚未换船，请保留原单，留意后续换乘。' : '',
    late && !h('fault') ? '已离开白栈港，未检查故障。' : s.station>3 ? '已错过矿站试机。' : '',
    h('ownPump') ? '泵已自用，无法再交给商船。' : late && !h('sparePump') ? '已离开白栈港，未取得备用泵。' : '',
    late && !h('zeroed') ? '错过了白栈港校零。' : s.station>4 ? '已离开冰环暗区。' : '',
    h('lineOil') ? '已在赤苔坞换油，若与夏岚另有实测，可在边境浮标公开。' : '',
  ][+id]
  const progress = h('settled') ? '已结算' : h('objective') ?
    (s.end ? '已完成，未能安全交账' : '已完成，待结算') :
    s.end ? '未完成' : missing ? missing + (h('swapped') ? '本局已改选过。' :
      h('changedCarrier') && s.station<=5 ? '可到港站改选一次。' : '可继续返航。') : jobs[+id][2]
  return jobs[+id][1] + ' · ' + progress
}

export type Task = { group?:string; credit?:number; key:string; label:string; result:string; flags:string[]; cost:number; switchShip?:boolean }
export function tasks(s:State) {
  const list: Task[] = []
  if (!s.plan || !s.station || s.end || !s.fuel || s.station > 7) return list
  if (s.storyGrowth) return s.stationChoices?variants(s,conversations(s)):conversations(s)
  const h = (name:string)=>has(s,name)
  const add = (key:string,label:string,result:string,flags:string[],cost=0,switchShip=false) => {
    if (!h(flags[0])) list.push({key,label,result,flags,cost,switchShip})
  }
  const n = s.station, job = selected(s), rim = s.route==='rim' && reachable(s,'rim')
  if (n===1 && s.route==='frt' && reachable(s,'frt') && !cargoEvidence(s))
    add('a','接周领班的交接考核','周领班给我一块空夹板。「签回单子，到转运港把账交清。」',['cargoExam'])
  if (n<=2 && job==='0') add('b','承接矿站调拨箱','我核准箱号，把货绑进固定架。',['parcel'])
  if (n===2) {
    if (rim) add('c','答应夏岚协助检修','夏岚带我找到间歇停转的循环泵，交给我一枚替换阀。',['repairExam','fault'])
    if (job==='2' && !rim) add('d','在修理坞检查循环泵','我找出裂开的止回阀，领到替换件。',['fault'])
    if (job==='3') add('e','领一台备用泵','备用泵能在下一站给我回填燃料。商船也在找同型号的泵。',['sparePump'])
    if (rim || job==='4' || job==='5') add('f','用白栈港基准灯校准导航零点','我请值班员复核了零点，留下一份标定表。',['zeroed'])
    if (job==='1' && s.route==='frt' && cargoEvidence(s))
      add('g','带着旧单换乘夏岚的维修船','我交还吊床号，把原船单据装进内袋，坐进维修船副座。',['changedCarrier'],1,true)
  }
  if (n===3) {
    if (h('parcel') && job==='0') add('h','复核调拨箱并卸货签收','我搬完最后一箱。矿站清点无误，收货人在调拨单上签了字。',['delivered'],1)
    if (h('fault') && !h('restoredPump')) {
      add('i','诊断泵路，换阀后试机','我排除了供电问题，装回替换阀。循环泵重新转了起来。',['restoredPump'],1)
      add('j','去修理坞值工换协助','我拆洗了三套滤芯，师傅帮我定位裂口。我装上替换阀，压力表稳稳升起。',['restoredPump','dockShift'])
    }
    if (h('sparePump') && !h('pumpUsed')) {
      add('k','交出备用泵，帮受损商船安装','我放弃了自用的回填机会。新泵接好，商船的冷却液重新流动。',['pumpUsed','donated'])
      add('l','把备用泵装在自己船上，回填 1 格油','我把舱底余油抽回主罐。备用泵已经装死，不能再转交了。',['pumpUsed','ownPump'])
    }
  }
  if (n===4) {
    if (h('zeroed')) add('m','按校准零点实测冰环潮窗','我比过两次遮光，记下北侧能过船的九十秒。',['measured'])
    if (h('measured')) add('n','按实测窗口亲自领航穿过盲区','我盯着秒针，在阴影收拢前把船带出窄缝。',['crossed'],1)
    if (rim && h('calibrated') && !h('rimSignalVerified'))
      add('o','与夏岚比对底噪，辨认冰环假引导','两次底噪完全重合，满格信号只是录音。夏岚约我在赤苔坞碰面。',['rimSignalVerified'])
  }
  if (n===5) {
    if (job==='2' && h('swapped') && !h('fault'))
      add('u','到中继坞诊断备用泵','止回阀已经开裂。我在修理柜领了一枚替换阀。',['fault'])
    if (job==='2' && h('swapped') && h('fault'))
      add('v','替换开裂的阀，重启循环泵','阀座压紧，压力表稳住了。循环泵恢复了运转。',['restoredPump'],1)
    if (h('rimSignalVerified') && reachable(s,'rim'))
      add('p','到中继坞找夏岚交接','夏岚把旧式辨频仪交给我。「下次出航带上它，能在冷掉的灯塔校验回波。」',['instrument'])
    if (job==='5' && h('measured') && !h('lineChoice')) {
      add('q','放弃补给窗口，公开实测安全线','我把有时限的潮窗发到公用浮标。后一艘小艇按时过了冰环。',['lineChoice','published'])
      add('r','保留记录，趁窗口补给 1 格油','补给臂接好。浮标已经退到舷窗外。',['lineChoice','lineOil'])
    }
  }
  if (n===7 && job==='0' && !h('objective') && !cargoEvidence(s) && s.route!=='frt' && s.id!=='CAR-07')
    add('t','在转运港逐箱复核，补办签收','我核对了整班转运号，把最后一箱送进接驳艇。值守员在交接联上签了字。',['delivered'],1)
  if (n===7 && h('cargoRelease') && reachable(s,'frt'))
    add('s','与周领班复核工号，交回承运联','周领班清点承运联，签发盖章调度牌。下次带它去转运港，可以请工头担保。',['dispatchBadge'])
  if (job!=='-' && !h('objective') && !h('swapped') && port(s) && h('changedCarrier') && n<=5) {
    for (const candidate of [0,2,4]) {
      if (String(candidate)===job || (candidate!==0 && n>2 && !(candidate===4 && n===3) && !(candidate===2 && n===5 && !h('restoredPump')))) continue
      add(String(candidate),'改接 · '+jobs[candidate][1]+'（仅一次）',candidate===4 && n===3 ? '交回原委托后，我在矿站借基准灯重新校零。' : '我交回原委托。已经耗掉的物资不退。',['swapped','swapJob'+candidate,...(candidate===4 && n===3 ? ['zeroed'] : [])])
    }
  }
  return list
}

export function perform(s:State,key:string):State {
  const a = tasks(s).find(t=>t.key===key)
  if (!a || locked(s,a)) throw Error('当前不能办理')
  const next: State = {...s, flags:[...new Set([...s.flags,...a.flags])],sequence:s.sequence+key,
    stamina:s.stamina!-a.cost, credits:s.credits-(a.credit??0), fuel:s.fuel+Number(key==='l'||key==='r'), recap:a.result,history:[...s.history]}
  if (a.switchShip) {
    next.route='rim'
    next.contacts=[...new Set([...s.contacts,next.route])]
    next.people=[...new Set([...s.people,next.route])]
    next.flags=next.flags.filter(f=>!['heavy','crowded'].includes(f))
    next.overload=0
  }
  next.history.push({id:'LOG',key,side:true,title:s.stationChoices?'站内 · '+choices[a.group??groupKey(key)].title:s.storyGrowth?'沿途交谈':'返航日志',station:s.station,route:next.route,
    action:s.stationChoices?letter(key)+' · '+a.label:a.label,result:a.result,fuel:next.fuel,credits:next.credits,stamina:next.stamina,cause:''})
  return next
}

// Derive progress from completed outcomes. Account writes live outside replay.
export function advanceBook(old:State,s:State,key:string) {
  if (!s.plan) return s
  const gained = (f:string)=>has(s,f)&&!has(old,f)
  const mark = (f:string)=>{ if(!has(s,f)) s.flags.push(f) }
  if (old.route && s.route && old.route!==s.route) mark('changedCarrier')
  if (old.id==='CAR-07' && ['cargoRelease','cargoTransfer','cargoCorrection'].some(gained)) {
    mark('signed')
    if (transferred(old,s)) mark('carriedOver')
    if (has(old,'cargoExam')) mark('trained0')
  }
  if (gained('restoredPump') && has(old,'repairExam')) mark('trained1')
  if (gained('crossed') && has(old,'zeroed') && has(old,'measured')) mark('trained2')

  if (s.storyGrowth) {
    const cargo = s.explicitContracts
      ? has(old,'cargoExam') && (gained('delivered') || gained('signed'))
      : gained('delivered') || (has(old,'manifest') && gained('signed'))
    if (!has(s,'settled') && (cargo || gained('restoredPump'))) {
      mark(cargo ? 'creditCargo' : 'creditRepair')
      mark('settled')
    }
    return s
  }
  const job=selected(s)
  if (job!=='-' && !has(s,'objective') && [
    gained('delivered') || gained('signed') || gained('cargoShift'),
    gained('carriedOver'), gained('restoredPump'), gained('donated'), gained('crossed'),
    gained('published') || gained('rimTideShared') || gained('rimSignalShared'),
  ][+job]) mark('objective')
  if (has(s,'objective') && (s.end==='earth' || ((key==='-' || old.id==='SOS') && port(s) && s.fuel>0))) mark('settled')
  return s
}
