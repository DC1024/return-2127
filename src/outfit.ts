import { echoStatus } from './evidence.ts'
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
  W:['盖章调度牌','遇到无标箱可花 1 点体力现场值守，不留冷库回执。在转运港请值班工头担保，仍需交涉检定。'],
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
      return '<section class="gear-entry">'+gearIcon(id)+'<div><small>已获得</small>'+(kit ? '<button class="secondary" data-nav-skill="'+id+'">'+title+'</button>' : '<b>'+title+'</b>')+'<p>'+gear[id][1]+'</p></div></section>'
    }
    if (id==='E') {
      const clue = has(s,'navEchoUsed')
        ? s.end ? '交出记录后，还要平安抵达地球。' : '记录已经交出。把这趟航程平安带回地球。'
        : has(s,'navEcho') ? echoStatus(s)
        : '换船前留好货运凭据。冷掉的求救灯塔，或许还能留下一份证据。'
      return '<section class="gear-entry">'+gearIcon(id,false)+'<div><small>未发现</small><b>未识别航行物</b><p>'+clue+'</p></div></section>'
    }
    const radio = id==='F'
    const ready = s.plan && !s.end && (radio ? has(s,'rimSignalVerified') && s.station<=5 && !has(s,'station:p') && reachable(s,'rim')
      : has(s,'cargoRelease') && s.station===7 && !has(s,'station:s') && reachable(s,'frt'))
    const clue=radio ? ready ? '到赤苔中继坞找夏岚交接。' : hints&1 ?
      '下次搭维修船，冰环识破假引导后到赤苔中继坞找夏岚。' :
      '夏岚说，有些求救声听起来太干净了。先一起校准接收机。' :
      ready ? '在转运港找周领班完成交接。' : hints&2 ?
      '下次搭货船，凭工票拆账后在转运港找周领班交接。' :
      '周领班只认能签回来的工票。试着把一次转运单据完整交回来。'
    return '<section class="gear-entry">'+gearIcon(id,false)+'<div><small>未发现</small><b>'+(radio?'维修船遗留物':'港务所封存物')+'</b><p>'+clue+'</p></div></section>'
  }).join('')
  const heading='装备图鉴 · 已发现 '+owned.size+'/'+gearIds.length
  if (!kit) return '<h3>'+heading+'</h3>'+row
  return '<details class="loadout-section" id="gear-catalog" open><summary>'+heading+'</summary>'+
    '<button data-nav-skill="" class="secondary">不携带</button>　携带装备 <span id="gear-count"></span>/1'+row+'</details>'
}

// Gear and spanner, duplex radio, and a shield with a pulse trace.
const attributePaths = [
  'M12 4h4l1 3 2 1M8 9 5 8l-2 4 2 2-.5 2L2 17v4l3 1 1 2-1 3 4 2 2-2 2 .5 1 3h4l1-3 2-1 3 1 2-4-2-2 .5-2 3-1v-3M8 9l2-1 2-4 M11 21a5 5 0 0 1 4-8 M17 22a5 5 0 0 0 3-5 M20 9a6 6 0 0 1 7-7l-4 4 3 3 4-4a6 6 0 0 1-7 7L13 22a2.12 2.12 0 0 1-3-3Z',
  'M13 19H9l-5 4v-4H2V7l3-3h13l3 3v4 M7 10h9M7 14h4 M17 13h10l3 3v9h-3v4l-6-4h-7v-9Z M18 19h.4m3.4 0h.4m3.4 0h.4',
  'M4 14V7l12-5 12 5v7M5 21q3 5 11 9 8-4 11-9 M2 17h7l3-6 4 12 4-15 3 9h7',
]
function attributeIcon(i:number) {
  return '<svg class="attribute-icon" aria-hidden="true" viewBox="0 0 32 32"><path d="'+attributePaths[i]+'"/></svg>'
}
export function outfit(s:State,kit:Loadout) {
  const rows=attributes.map((name,i)=>
    '<div class="nav-stat"><b>'+attributeIcon(i)+name+'</b><button class="secondary" data-nav-minus="'+i+
      '" aria-label="'+name+'减一级">−</button><output></output><button class="secondary" data-nav-plus="'+i+'"></button></div>'
  ).join('')
  const review='<div id="review-options" hidden><h3>临行复训 · 2 点</h3><p>本局首次对应检定额外 +1。</p>'+
    ['-','0','1','2'].map(id=>'<button class="secondary" data-review="'+id+'">'+
      (id==='-'?'不复训':attributes[+id])+'</button>').join('')+'</div>'
  const history=Object.entries(account().paid).reverse().map(([id,j])=>
    '<p class="growth-line">'+jobs[j][1]+' · +1<small>航次 '+id.slice(0,8)+'</small></p>').join('')
  return '<details class="loadout-section" id="flight-stats" open><summary>航行属性 · <span>剩余技能点 <span id="points-left"></span></span></summary>'+
    '<p>三级依次花 1、2、3 点。出航时永久训练，每级对应检定 +1。可留点。</p>'+rows+review+'</details>'+catalog(s,kit)+
    '<details class="loadout-section" id="growth-history"><summary>成长记录</summary>'+
    (history || '<p>暂无成长记录。</p>')+'</details>'
}

// Keep the native disclosure elements and active controls mounted while editing.
export function refreshOutfit(panel: HTMLElement, kit: Loadout, plan: Plan) {
  const a=account(), cost=tuition(kit.points), left=points(a)-cost+tuition(a.levels)
  panel.querySelector('#points-left')!.textContent=String(left-Number(plan.review!=='-')*2)
  panel.querySelector('#gear-count')!.textContent=String(Number(!!kit.equipped))
  panel.querySelector<HTMLElement>('#review-options')!.hidden=left<2 || cost!==18
  panel.querySelectorAll<HTMLButtonElement>('[data-review],[data-nav-skill]').forEach(button=>{
    const selected=button.dataset.review!==undefined ? button.dataset.review===plan.review :
      button.dataset.navSkill===kit.equipped
    button.setAttribute('aria-pressed',String(selected))
  })
  panel.querySelectorAll<HTMLElement>('.nav-stat').forEach((row,i)=>{
    const minus=row.querySelector<HTMLButtonElement>('[data-nav-minus]')!
    const plus=row.querySelector<HTMLButtonElement>('[data-nav-plus]')!
    const focused=document.activeElement
    const level=kit.points[i]
    row.querySelector('output')!.value=String(level)
    minus.disabled=level<=a.levels[i]
    plus.disabled=level===3
    plus.textContent=plus.disabled?'满级':'＋'
    plus.setAttribute('aria-label',attributes[i]+(plus.disabled?'已满级':'加一级'))
    if (focused===plus && plus.disabled) minus.focus({preventScroll:true})
    if (focused===minus && minus.disabled) plus.focus({preventScroll:true})
  })
}
export function field(s:State) {
  return '<p>'+status(s)+'</p>'+tasks(s).map(t=>'<button class="secondary offer" data-task="'+t.key+'" '+
    (t.cost>s.stamina!?'disabled':'')+'>'+t.label+(t.cost?' · 体力 −'+t.cost:'')+'</button>').join('')+
    (s.recap?'<p>'+resultHTML(s.recap,s.history.at(-1)?.cause)+'</p>':'')+catalog(s)
}
