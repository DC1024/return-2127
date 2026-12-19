import { has, learned, skills } from './model.ts'
import type { State } from './model.ts'
import type { Task } from './logbook.ts'

// Local stories leave a record in the end report. Only a completed job
// inherits its original flags. No new task creates a route proof or payout.
type Choice = { label:string; result:string; note:string; full?:true; energy?:number; credit?:number; skill?:number }
type Scene = { title:string; a:string; b?:Choice; c:Choice; d?:Choice }
export const choices:Record<string,Scene>={
  a:{title:'货站的交接簿',a:'接下整笔交接，带原单去核货。',
    b:{label:'只挑出急药箱，整批货留给领班。',result:'我认出药箱侧面那枚褪色的十字。担架队先把它抬走了，整批货另有人接手。',note:'急药箱先上了担架车。我没接下整笔货。'},
    c:{label:'替散客遮住住址，只留匿名底稿，不接单。',result:'我给底稿糊上纸条，只露出箱号。周领班收起原单，自己去核货。',note:'货站留下了一份只有箱号的底稿。'}},
  c:{title:'漏水的循环泵',a:'和夏岚找出漏点，接手换阀试机。',
    b:{label:'接上临时旁路，把检修留给夏岚。',result:'我把软管绕过漏点。夏岚打开小阀，储水桶又开始滴答作响。这班只供饮水。',note:'白栈港的水先接到了饮水桶，检修由夏岚接手。'},
    c:{label:'关泵隔离，拉起警戒绳，交给下一班。',result:'我关了总阀，把湿滑的栈桥围起来。轮班的人拿走了钥匙。',note:'白栈港停了泵，栈桥上没人再踩进那滩水。'}},
  d:{title:'安置艇送来的泵',a:'查清漏点，带上备件去矿站试机。',
    b:{label:'拆出滤芯给安置艇的备用泵，旧泵拆件。',result:'船员抱着滤芯跑回舱里。剩下的泵壳进了拆件筐，没法再装回去。',note:'安置艇用上了旧泵的滤芯。'},
    c:{label:'不拆修，留下整泵给船员查同批故障。',result:'我给泵壳绕上封条，船员抄下批号，把整台泵带去排查。',note:'一台没拆开的故障泵成了安置艇的留样。'}},
  u:{title:'修理坞的急活',a:'接过故障泵，查完阀座就试机。',
    b:{label:'去守手摇泵，腾出师傅修机器。',result:'我摇到交班铃响，师傅得以留在工作台前。试机簿上由他签字。',note:'修理坞的手摇泵撑过了一班。'},
    c:{label:'把工作台让给氧气阀维修组，泵退回待修架。',result:'我把泵挪回待修架，给氧气阀让出螺钳。师傅在排班板上重排了顺序。',note:'氧气阀排在了故障泵前面。'}},
  f:{title:'基准灯亮起时',a:'用基准灯校准自己的导航零点。',
    b:{full:true,energy:1,label:'爬上灯架，校准自己的零点，也给后船报秒。',result:'我一手扣住栏杆，一手调好零点。数到零时，后船的航灯也闪了两次。',note:'白栈港的同一次闪光，替两条船对了时。'},
    c:{label:'调低刺眼的反光板，给栈桥照路，放弃校零。',result:'灯光落到台阶上。最后几个拖箱子的人看清了脚下，仪表错过了对时。',note:'基准灯照亮了栈桥末端的台阶。'}},
  h:{title:'货站的签收联',a:'',
    b:{label:'把整批交给收货组复点，自己不签。',result:'我把封签一枚枚排好，收货组接过了点数的活。我手里原有的凭据还在。',note:'货站改由收货组复点，我没有代签。'},
    c:{label:'单独封存磨损的箱子，留下异议，不签收。',result:'我沿磨破的包角画了条白线，把箱子推到待验区。这一笔没有签成。',note:'待验区多了一只画白线的箱子。'},
    d:{skill:0,full:true,credit:1,label:'租双联机，逐箱核清后签收，不公开姓名。',result:'我核清了每一箱。两张联单分开走纸，货站收到了签字，公示栏上只留下箱号。',note:'双联机隔开了签名和公示的箱号。'}},
  i:{title:'故障泵试机',a:'亲手换阀试压，请值班员签下记录。',
    c:{label:'把替换阀给隔壁的供水机，这台泵交还待修。',result:'隔壁的水龙头响了。这台泵没试成，我把它交回去，试机栏留白。',note:'替换阀装进了隔壁的供水机。自己的试机栏留白。'},
    d:{skill:1,full:true,credit:1,label:'租压床修复旧阀，试机后把备件留给坞里。',result:'我压平旧阀的变形边，重新装好。压力稳住了，师傅在试机簿上签字，备件留在架上。',note:'旧阀又转了起来，坞里还留着一只新阀。'}},
  m:{title:'冰环的潮窗',a:'按校过的零点实测潮窗，记下领航窗口。',
    b:{full:true,credit:1,label:'租副镜实测潮窗，同时替后船盯住冰棱。',result:'我按零点记下九十秒的窗口，又从副镜里看见冰棱，及时报给了后船。',note:'冰棱擦过后船，没有碰到它的船尾。'},
    c:{label:'只录下冰潮声，留作教学，不做领航测量。',result:'我关掉计时器，把近处碎冰与远处冰浪分成两轨。录音没有时间标记，不能拿来领航。',note:'见习员多了一份分轨冰潮录音。'}},
  n:{title:'盲区领航考核',a:'亲自领航完成考核，之后仍须选择航向。',
    b:{label:'把实测窗口交给见习员，自己只做观察员。',result:'见习员接过领航位。我在旁边读秒，这次考核记在他的名下。航向还得另选。',note:'见习员第一次坐上领航位。'},
    c:{label:'撤下考核表，把危险边界标给后船。',result:'我把最窄的两道冰棱画在警示板上。考核没有进行，航向还没定。',note:'冰环的警示板上留下了两道冰棱的位置。'},
    d:{skill:2,full:true,credit:1,label:'租侧视探头，按实测窗口亲自领航。仍须选航向。',result:'我盯着侧屏，按实测间隔带船穿过窄缝。考核通过，航向仍由我来选。',note:'侧视探头录下了通过窄缝的那几秒。'}},
  o:{title:'接收机里的底噪',a:'和夏岚比对两段底噪，核实引导信号。',
    b:{label:'只向邻船发出干扰提醒，不给信号定性。',result:'我发出一段短促的干扰警报，没有把未经核验的信号写成假引导。',note:'邻船收到了提醒，信号没有被我定性。'},
    c:{label:'封存原始噪声，留给维修班查接收机。',result:'我把原带装进防磁袋，交给维修班。两段底噪没有比对，也没有辨伪结论。',note:'维修班收到了一卷未剪过的底噪。'}},
  p:{title:'中继坞的约定',a:'和夏岚核对记录，接过她留给我的器材。',
    b:{label:'请夏岚把器材装在公用监听台，我不带走。',result:'夏岚把螺丝一颗颗拧紧。以后值夜的人都能用这台设备。',note:'夏岚的器材留在了公用监听台。'},
    c:{label:'把这份器材交给出勤的搜救组。',result:'我签下转交单。搜救员收紧背带，带着器材上了小艇。',note:'中继坞的器材跟着搜救艇出勤了。'}},
  s:{title:'最后一张承运联',a:'复核工号，交回承运联，领取个人凭牌。',
    b:{label:'把领牌名额转给替班工，自己不领。',result:'周领班把替班工的名字填进空格。我在转让栏按下手印。',note:'替班工第一次有了自己的工号牌。'},
    c:{label:'放弃个人领牌，把名额留给夜班公用。',result:'周领班把凭牌挂回值班窗。换班的人来时，只要在簿子上签个名。',note:'夜班窗口挂上了一块轮用的凭牌。'}},
}
export const groupKey=(key:string)=>key==='j'?'i':key
export const settledKey=(key:string)=>'station:'+groupKey(key)
export const letter=(key:string)=>key==='j'?'B':key.startsWith(':')?key[2]:'A'
export const locked=(s:State,t:Task)=>t.cost>(s.stamina??0) || (t.credit??0)>s.credits

export function variants(s:State,base:Task[]) {
  return base.flatMap(t=>{
    const id=groupKey(t.key), scene=choices[id]
    if (has(s,settledKey(id))) return []
    const first={...t,label:t.key==='j'?t.label:scene.a||t.label,flags:[...t.flags,settledKey(id)],group:id}
    if(t.key==='j') return [first]
    const rows:Task[]=[first]
    for(const [k,v] of [['B',scene.b],['C',scene.c],['D',scene.d]] as const){
      if(!v || (v.skill!==undefined && !learned(s.mask,v.skill))) continue
      rows.push({key:':'+id+k,group:id,label:(v.skill===undefined?'':skills[v.skill]+' · ')+v.label,
        result:v.result,flags:[settledKey(id),'local:'+id+k,...(v.full?t.flags:[])],cost:v.energy??0,credit:v.credit})
    }
    return rows
  })
}
export function localNotes(s:State){
  if(!s.stationChoices)return []
  return s.history.flatMap(h=>{
    if(h.id!=='LOG' || !h.key.startsWith(':'))return []
    const scene=choices[h.key[1]]
    const note=({B:scene.b,C:scene.c,D:scene.d} as Record<string,Choice|undefined>)[h.key[2]]?.note
    return note?[note]:[]
  })
}
