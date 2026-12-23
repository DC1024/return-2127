import { gearIcon } from './gearIcon.ts'
import { resultHTML } from './result.ts'
import { account, points, tuition } from './account.ts'
import { jobs, status, tasks } from './logbook.ts'
import type { Plan } from './logbook.ts'
import { attributes } from './progression.ts'
import type { Loadout } from './progression.ts'
import { navigationCatalog } from './save.ts'
import { has, reachable } from './model.ts'
import type { State } from './model.ts'

const gearIds = ['F','W','E'] as const
export const gear = {
  F:['旧式辨频仪','换船前留好货运凭据。搭维修船到冷掉的求救灯塔校验回波，成功后可在转运港交出记录。'],
  W:['盖章调度牌','在转运港请值班工头担保，仍需交涉检定。'],
  E:['回声记录匣','换船前留好货运凭据。搭维修船到冷掉的求救灯塔，出舱核对航标成功后可留存回波，在转运港提交。'],
}
export const describe = (kit:Loadout) =>
  attributes.map((name,i)=>name+' '+kit.points[i]).join(' · ') + ' / ' +
  (kit.equipped ? gear[kit.equipped][0] : '未携带装备')
export function catalog(s:State,kit?:Loadout) {
  const owned=navigationCatalog(), hints=account().hints
  const row = gearIds.map(id=>{
    if (owned.has(id)) {
      const title=gear[id][0]
      return '<section class="gear-entry">'+gearIcon(id)+'<div><small>已获得</small>'+(kit ? '<button class="secondary" data-nav-skill="'+id+'" aria-pressed="'+
        (kit.equipped===id)+'">'+title+'</button>' : '<b>'+title+'</b>')+'<p>'+gear[id][1]+'</p></div></section>'
    }
    if (id==='E') {
      const clue = has(s,'navEchoUsed')
        ? s.end ? '交出记录后，还要平安抵达地球。' : '记录已经交出。把这趟航程平安带回地球。'
        : has(s,'navEcho') ? '带上货运凭据，到最后的转运港交出回波。'
        : '换船前留好货运凭据。冷掉的求救灯塔，或许还能留下一份证据。'
      return '<section class="gear-entry">'+gearIcon(id,false)+'<div><small>未发现</small><b>未识别航行物</b><p>'+clue+'</p></div></section>'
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
    return '<section class="gear-entry">'+gearIcon(id,false)+'<div><small>未发现</small><b>'+(radio?'维修船遗留物':'港务所封存物')+'</b><p>'+clue+'</p></div></section>'
  }).join('')
  return '<h3>装备图鉴 · 已发现 '+owned.size+'/'+gearIds.length+'</h3>'+(kit?
    '<button data-nav-skill="" class="secondary" aria-pressed="'+!kit.equipped+'">不携带</button>　携带装备 '+Number(!!kit.equipped)+'/1':'')+row
}
export function outfit(s:State,kit:Loadout,plan:Plan,historyOpen=false) {
  const a=account(), left=points(a)-tuition(kit.points)+tuition(a.levels)
  const rows=attributes.map((name,i)=>{
    const level=kit.points[i]
    return '<div class="nav-stat"><b>'+name+'</b><button class="secondary" data-nav-minus="'+i+'" aria-label="'+name+
      '减一级" '+(level<=a.levels[i]?'disabled':'')+'>−</button><output>'+level+'</output><button class="secondary" data-nav-plus="'+i+
      '" aria-label="'+name+(level===3?'已满级" disabled>满级':'加一级">＋')+'</button></div>'
  }).join('')
  const review=left>=2 && tuition(kit.points)===18 ? '<h3>临行复训 · 2 点</h3><p>本局首次对应检定额外 +1。</p>'+
    ['-','0','1','2'].map(id=>'<button class="secondary" data-review="'+id+'" aria-pressed="'+(id===plan.review)+'">'+
      (id==='-'?'不复训':attributes[+id])+'</button>').join(''):''
  const history=Object.entries(a.paid).reverse().map(([id,j])=>
    '<p class="growth-line">'+jobs[j][1]+' · +1<small>航次 '+id.slice(0,8)+'</small></p>').join('')
  return '<h3>航行属性 · 剩余技能点 '+(left-Number(plan.review!=='-')*2)+'</h3>'+
    '<p>三级依次花 1、2、3 点。出航时永久训练，每级对应检定 +1。可留点。</p>'+rows+review+catalog(s,kit)+
    '<details id="growth-history"'+(historyOpen?' open':'')+'><summary>成长记录<small>查看技能点来源</small></summary>'+
    (history || '<p>暂无成长记录。</p>')+'</details>'
}
export function field(s:State) {
  return '<p>'+status(s)+'</p>'+tasks(s).map(t=>'<button class="secondary offer" data-task="'+t.key+'" '+
    (t.cost>s.stamina!?'disabled':'')+'>'+t.label+(t.cost?' · 体力 −'+t.cost:'')+'</button>').join('')+
    (s.recap?'<p>'+resultHTML(s.recap,s.history.at(-1)?.cause)+'</p>':'')+catalog(s)
}
