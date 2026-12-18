import { account, points, tuition } from './account.ts'
import { jobs, status, tasks } from './logbook.ts'
import type { Plan } from './logbook.ts'
import { attributes } from './progression.ts'
import type { Loadout } from './progression.ts'
import { navigationCatalog } from './save.ts'
import { has, reachable } from './model.ts'
import type { State } from './model.ts'

export const gear = {
  F:['◉ 旧式辨频仪','在冷掉的求救灯塔校验回波，成功后可在转运港交出记录。'],
  W:['▤ 盖章调度牌','在转运港请值班工头担保，仍需交涉检定。'],
}
export const describe = (kit:Loadout) =>
  attributes.map((name,i)=>name+' '+kit.points[i]).join(' · ') + ' / ' +
  (kit.equipped ? gear[kit.equipped][0] : '未携带装备')
export function catalog(s:State,kit?:Loadout) {
  const owned=navigationCatalog(), hints=account().hints
  const row = (['F','W'] as const).map(id=>{
    if (owned.has(id)) {
      const title=gear[id][0]
      return '<section>'+(kit ? '<button class="secondary" data-nav-skill="'+id+'" aria-pressed="'+
        (kit.equipped===id)+'">'+title+'</button>' : '<b>'+title+'</b>')+'<p>'+gear[id][1]+'</p></section>'
    }
    const radio = id==='F'
    const ready = s.plan && !s.end && (radio ? has(s,'rimSignalVerified') && s.station<=5 && reachable(s,'rim')
      : has(s,'cargoRelease') && s.station===7 && reachable(s,'frt'))
    const clue=radio ? ready ? '到赤苔中继坞找夏岚交接。' : hints&1 ?
      '下次搭维修船，冰环识破假引导后到赤苔中继坞找夏岚。' :
      '夏岚说，有些求救声听起来太干净了。先帮她校准接收机。' :
      ready ? '在转运港找周领班完成交接。' : hints&2 ?
      '下次搭货船，凭工票拆账后在转运港找周领班交接。' :
      '周领班只认能签回来的工票。试着把一次转运单据完整交回来。'
    return '<section><b>未发现 · '+(radio?'维修船遗留物':'港务所封存物')+'</b><p>'+clue+'</p></section>'
  }).join('')
  return '<h3>装备图鉴 · 已发现 '+owned.size+'/2</h3>'+(kit?
    '<button data-nav-skill="" class="secondary" aria-pressed="'+!kit.equipped+'">不携带</button>　携带装备 '+Number(!!kit.equipped)+'/1':'')+row
}
export function outfit(s:State,kit:Loadout,plan:Plan) {
  const a=account(), left=points(a)-tuition(kit.points)+tuition(a.levels)
  const choice=(id:string,title:string,hint:string)=>'<button class="secondary offer" data-job="'+id+
    '" aria-pressed="'+(id===plan.job)+'">'+title+'<small>'+hint+'</small></button>'
  const offers=Array.from(plan.offers,id=>{
    const [kind,title,hint]=jobs[+id]
    return choice(id,kind+' · '+title,hint)
  }).join('')
  const rows=attributes.map((name,i)=>{
    const level=kit.points[i]
    return '<div class="nav-stat"><b>'+name+'</b><button class="secondary" data-nav-minus="'+i+'" aria-label="'+name+
      '减一级" '+(level<=a.levels[i]?'disabled':'')+'>−</button><output>'+level+'</output><button class="secondary" data-nav-plus="'+i+
      '" aria-label="'+name+'加一级" '+(level===3||left<level+1?'disabled':'')+'>＋</button></div>'
  }).join('')
  const review=left>=2 && tuition(kit.points)===18 ? '<h3>临行复训 · 2 点</h3><p>本局首次对应检定额外 +1。</p>'+
    ['-','0','1','2'].map(id=>'<button class="secondary" data-review="'+id+'" aria-pressed="'+(id===plan.review)+'">'+
      (id==='-'?'不复训':attributes[+id])+'</button>').join(''):''
  return '<h3>返航日志 · 任选一份</h3><p>达标后在下一处安全港站或抵达地球交账，每局最多 1 点。换船后可在途中港站改选一次。</p>'+
    offers+choice('-','跳过委托','不影响返航')+'<h3>航行属性 · 剩余技能点 '+(left-Number(plan.review!=='-')*2)+'</h3>'+
    '<p>三级依次花 1、2、3 点。出航时永久训练，每级对应检定 +1。可留点。</p>'+rows+review+catalog(s,kit)
}
export function field(s:State) {
  return '<p>'+status(s)+'</p>'+tasks(s).map(t=>'<button class="secondary offer" data-task="'+t.key+'" '+
    (t.cost>s.stamina!?'disabled':'')+'>'+t.label+(t.cost?' · 体力 −'+t.cost:'')+'</button>').join('')+
    (s.recap?'<p>'+s.recap+'</p>':'')+catalog(s)
}
