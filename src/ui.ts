import { contactDock, contactPreview, contactRecordMarkup } from './firstContact.ts'
import { unavailableReasons } from './actionAvailability.ts'
import { mihePass, shiftNote } from './miheExpansion.ts'
import { choices as stationChoices, letter, locked, localNotes } from './stationChoices.ts'
import { stationScenes } from './stationScenes.ts'
import { resultHTML } from './result.ts'
import { announce, clearAwards, earthLight } from './awardNotice.ts'
import { records, reason } from './evidence.ts'
import { departureHint, failureHint } from './guidance.ts'
import { account, affordable, embark, points, post, tuition } from './account.ts'
import { bonusFor, emptyKit, initialPlan, jobs, selected, status, tasks } from './logbook.ts'
import { describe, field, gear, outfit, refreshOutfit } from './outfit.ts'
import { achievements, achieved, recordAchievements } from './achievements.ts'
import { achievementIcon } from './achievementIcon.ts'
import { disabled, readSimulation, refill, simulationKey, snapshot, titleSequence } from './simulation.ts'
import { rollingDie } from './d20.ts'
import { starlight } from './starlight.ts'
import { report, paintReport } from './report.ts'
import { attributes, formatLoadout, gainNavigation, navigationActions } from './progression.ts'
import type { Loadout, NavSkill, TrialKey } from './progression.ts'
import {
  levels,
  places,
  shortcutFor,
  silentRoute,
  stationName,
  routes,
  getSkills,
  skills,
  learned,
  has,
  done,
  dream,
  port,
  debt,
  debtNames,
  people,
  reachable,
} from './model.ts'
import type { State, Portrait, Scene, Action, Difficulty } from './model.ts'
import {
  step,
  actionFor,
  code,
  replay,
  fresh,
  preview,
  boarded,
  depart,
  firstLeg,
  ending,
  awaitingDeparture,
  legAction,
  energy,
  capacity,
  percent,
  rest,
  encounter,
  version,
  rulesVersion,
} from './journey.ts'
import { book } from './text.ts'
import { rate } from './chance.ts'
import { harbor } from './terminal.ts'
import { active, read, trySave, slotIssue, temporarySession, type SaveIssue, balance, currentSlot, migrate, canImport, importOnce, navigationCatalog, unlockNavigation } from './save.ts'
import { panorama, portrait } from './art.ts'
import { chime, unlock, finish, cancelCue } from './audio.ts'

const $ = (id: string) => document.getElementById(id)!
const panel = $('panel') as HTMLDialogElement
const normal = read()
let data = normal
let preferences = readSimulation()
const secret = titleSequence()
let returnPoint: { frame: number; dream: number; notice: string } | undefined
const sky = starlight()
let s = data.game,
  frame = 0,
  timer = 0
let saveIssue: SaveIssue = slotIssue()
const saveMessage = {
  '': '',
  damaged: '存档损坏或格式不受支持。已保护原数据，请保留浏览器数据，恢复有效存档后刷新。',
  conflict: '其他标签页已更新存档。本页未覆盖新进度，请刷新后核对。',
  read: '无法读取本地存储。请检查浏览器权限，恢复后刷新。刷新会丢失未保存的进度。',
  write: '无法写入本地存储。请检查可用空间和权限，保持本页打开，下一步会重试。',
}
function showSaveIssue() {
  const warning = $('save-warning')
  warning.hidden = !!s.simulation || !saveIssue
  warning.textContent = saveMessage[saveIssue]
  if (onHome && saveIssue) $('hint').textContent = saveMessage[saveIssue]
}
let unlockNotice = ''
let nextKit:Loadout = { ...emptyKit(),points:account().levels }
let nextPlan = initialPlan()
let draftPlan = {...nextPlan}
let draftKit = emptyKit()
const copyKit = (kit: Loadout): Loadout => ({ equipped: kit.equipped, points: [...kit.points] })
const father = '「七号泊位靠墙那盏灯又坏了。你回来，走亮着的那边。」'
const svg = (path: string) => '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + path + '"/></svg>'
const nextIcon = svg('M7 4l6 6-6 6')
const num = (n: number) => String(n).padStart(2, '0')
const btn = (id: string, text: string, primary = false) =>
  '<button id="' + id + '" class="' + (primary ? 'primary' : 'secondary') + '">' + text + '</button>'
const set = (id: string, html: string) => {
  $(id).innerHTML = html
}
function persist() {
  data.game = s
  if (!s.simulation) saveIssue = trySave(data)
  showSaveIssue()
}
function sound() {
  if (!$('sound')) return
  const label = data.mute ? '开启声音' : '静音'
  $('sound').title = label + ' · 背景音乐《2127: Return Flight》'
  $('sound').setAttribute('aria-label', label)
  set(
    'sound',
    svg('M2 7h4l5-4v14l-5-4H2Z ' + (data.mute ? 'M14 8l5 5m0-5-5 5' : 'M13.5 7q3 3 0 6m2-9q6 6 0 12')) +
      label,
  )
}
const message = (g: State) =>
  g.end === 'earth' ? '抵达地球' : g.end === 'lost' ? '航程中断' : places[g.station]
function theme() {
  const mode = data.day ? '夜间' : '日间'
  const themeName = data.day ? 'day' : 'night'
  if (document.documentElement.dataset.theme !== themeName) document.documentElement.dataset.theme = themeName
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', data.day ? '#f4eddf' : '#171B29')
  if (!$('theme')) return
  $('theme').title = '切换到' + mode + '模式'
  $('theme').setAttribute('aria-label', $('theme').title)
  const icon = data.day
    ? 'M16.8 12.5A7.4 7.4 0 0 1 7.5 3.2 7.4 7.4 0 1 0 16.8 12.5Z'
    : 'M14 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0M10 1v3m0 12v3M1 10h3m12 0h3M3.5 3.5l2 2m9 9 2 2m0-13-2 2m-9 9-2 2'
  set('theme', svg(icon) + '<span>' + mode + '模式</span>')
}
const whitePier = (g:State) => g.storyGrowth && g.station===2 && g.route==='rim' && reachable(g,'rim') && g.fuel>0
function departureChoices(a: Action) {
  if (whitePier(s)) a={...a,text:'登船，准备离港。'}
  return '<aside class="forecast">' + departureHint(s,a) + '</aside><div id="choices">' + renderAction(a,-1) + '</div>'
}
function renderAction(a: Action, i: number | TrialKey) {
  const delta = preview(s, a)
  const item = (label: string, n: number) =>
    n
      ? '<em class="' +
        (n > 0 ? 'gain' : 'cost') +
        '">' +
        label +
        ' ' +
        (n > 0 ? '+' : '−') +
        Math.abs(n) +
        '</em>'
      : ''
  const guaranteed = !!(s.simulation?.pass && delta && a.dc && a.miss)
  const fail = !guaranteed && a.miss && preview(s, a.miss)
  const key = typeof i === 'string' ? i : i === -1 ? '↗' : 'ABCDR'[i]
  const check = a.attribute === undefined ? '' : attributes[a.attribute] + ' +' + (bonusFor(s,a.attribute))
  const why = reason(s,key)
  const control = i === -1 ? 'id="depart"' : 'data-key="' + key + '"'
  const warn = (d: NonNullable<typeof delta>) =>
    d.ending.startsWith('FAIL') ? '航程中断' : s.fuel + d.fuel === 0
      ? contactPreview(s) && s.id === 'MAIN-02' && i === 2 ? '到接驳口时燃油归零' : '燃油即将归零'
      : ''
  const mark = (text: string, kind = 'cost') => (text ? '<em class="' + kind + '">' + text + '</em>' : '')
  const cost = (d: NonNullable<typeof delta>, label: string) => mark(warn(d) ? label + warn(d) : '')
  const shortcut = shortcutFor(a)
  const routePreview = shortcut
    ? '<span class="route-preview">成功：直达' + stationName(shortcut.destination) + '</span>'
    : ''
  const badges = !delta
    ? unavailableReasons(s, a).map(reason => mark(reason)).join('')
    : mark(
        guaranteed ? '模拟必过' : a.dc
          ? check
            ? '成功率 ' + Math.min(20, 21 - a.dc + bonusFor(s,a.attribute!)) * 5 + '% · ' + check
            : '成功率 ' + percent(a) + '%'
          : s.id === 'SOS' && i === 1 && !a.fuel
            ? '救援 0%'
            : '',
        'chance',
      ) +
      (key === 'R' ? mark(a.stamina ? '跳过本回合' : '撤离并结束本回合', 'chance') : '') +
      item('体力', delta.stamina) +
      (i === -1 ? '' : item(fail && delta.fuel !== fail.fuel ? '成功燃料' : '燃料', delta.fuel)) +
      item(fail && delta.credits !== fail.credits ? '成功信用点' : '信用点', delta.credits) +
      item(fail && delta.traces !== fail.traces ? '成功航迹' : '航迹', delta.traces) +
      cost(delta, fail ? '成功后' : i === -1 ? '若无其他补给，' : '') +
      (fail
        ? item('失败体力', fail.stamina !== delta.stamina ? fail.stamina : 0) +
          item('失败燃料', fail.fuel !== delta.fuel ? fail.fuel : 0) +
          item('失败信用点', fail.credits !== delta.credits ? fail.credits : 0) +
          item('失败航迹', fail.traces !== delta.traces ? fail.traces : 0) +
          cost(fail, '失败即') +
          (!warn(fail) && fail.fuel === delta.fuel ? mark(a.miss?.error ? '失败损伤仪表' : '') : '')
        : '')
  return (
    '<button class="choice' +
    (i === 3 || typeof i === 'string' ? ' special' : '') +
    '" ' +
    control +
    (delta ? '' : ' disabled') +
    '><b>' +
    key +
    '</b><span class="action-text">' +
    a.text +
    (key==='R' && (a.stamina ?? 0)>0 ? '<small class="reason">错过这一班，也就错过了由它开启的后续。</small>' : '') +
    (why ? '<small class="reason">'+why+'</small>' : '') +
    '</span>' +
    (badges ? '<small class="changes">' + badges + routePreview + '</small>' : '') +
    nextIcon +
    '</button>'
  )
}
const difficultyNames = ['简单', '普通', '困难']
let draftDifficulty: Difficulty = 1
function previewDifficulty(mode:Difficulty) {
  draftDifficulty=mode
  panel.querySelectorAll<HTMLElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===String(mode))))
  set('difficulty-detail','随机补给机会：'+[75,50,25][mode]+'%<br>航行属性检定：≥ '+(10+mode))
}
let nextDifficulty: Difficulty = 1
try {
  const saved = localStorage.getItem('return2127.difficulty')
  if (saved && /^[012]$/.test(saved)) nextDifficulty = Number(saved) as Difficulty
} catch {}
let onHome = true
let drawn = false
function menu() {
  clearAwards()
  pendingAwards=[]
  resetReading()
  window.clearTimeout(timer)
  onHome = true
  sky(true)
  $('flight').hidden = true
  $('landing').hidden = false
  theme()
  if (!drawn) {
    harbor($('hangar') as HTMLCanvasElement)
    drawn = true
  }
  $('simulation').hidden = !preferences
  $('begin').textContent = snapshot(preferences) ? '新模拟航程' : '开始游戏'
  const inProgress = active(data)
  const resume = $('resume') as HTMLButtonElement
  resume.disabled = !inProgress
  set('checkpoint', inProgress
    ? '<span>第 ' + s.station + ' 站</span><i aria-hidden="true"></i><span>' + difficultyNames[s.difficulty] + '</span>'
    : '<small>暂无进行中的航程</small>')
  $('hint').textContent =
    (nextKit.equipped ? gear[nextKit.equipped][0] : '未携带装备') + ' · 技能点 ' + points(account())
  saveIssue = slotIssue() || (saveIssue === 'write' ? 'write' : '')
  showSaveIssue()
  $('difficulty').textContent = '难度：' + difficultyNames[nextDifficulty]
}
function enter() {
  resetReading()
  secret('')
  onHome = false
  sky(false)
  $('landing').hidden = true
  $('flight').hidden = false
  if (panel.open) panel.close()
  show()
  window.scrollTo(0, 0)
}
function home() {
  if (returnPoint) {
    cancelCue()
    data = normal
    s = data.game
    frame = returnPoint.frame
    dreamFrame = returnPoint.dream
    unlockNotice = returnPoint.notice
    returnPoint = undefined
  }
  if (panel.open) panel.close()
  menu()
  window.scrollTo(0, 0)
  $(active(data) ? 'resume' : 'begin').focus({preventScroll:true})
}
const compact=$('compact')
const fullPanel=document.querySelector('header nav')!
function resourceVisibility() {
  const edge=fullPanel.getBoundingClientRect().bottom
  compact.hidden=onHome || edge>0
  $('award-notice').style.top=Math.max(0,edge,compact.getBoundingClientRect().bottom)+6+'px'
}
window.addEventListener('scroll',resourceVisibility,{passive:true})
window.addEventListener('resize',resourceVisibility)
function hud() {
  const fuelIcon=svg('M3 17h10M5 17V3h8v14M6 8h6m1 3h2v3q3 3 3-1V7l-3-3')
  const energyIcon=svg('M11 2 4 11h5l-1 7 8-10h-6z')
  const creditIcon=svg('M6 2h8l4 4v8l-4 4H6l-4-4V6Zm7 5H8v6h5')
  set('compact','<span>'+fuelIcon+'燃油 '+s.fuel+'</span><span>'+energyIcon+'体力 '+energy(s)+
    '</span><span>'+creditIcon+'信用点 '+s.credits+'</span>')
  resourceVisibility()
  $('field').hidden = !s.plan || !!s.storyGrowth || data.intro || dreamFrame>=0 || !!s.end
  if (s.plan && !s.storyGrowth) {
    const count=tasks(s).filter(t=>energy(s)>=t.cost).length
    $('field').textContent='返航日志' + (count?' · '+count+' 项可办':'') +
      (has(s,'settled')?' · 已结算':has(s,'objective')?' · 待结算':selected(s)==='-'?'':' · '+jobs[+selected(s)][0])
  }
  $('sim-bar').hidden = !s.simulation
  $('refill').hidden = !s.simulation?.refill || !!s.end || data.intro || dreamFrame >= 0
  $('level').textContent = difficultyNames[s.difficulty]
  theme()
  sound()
  set('skills', svg('M10 2l2 5 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1Z') + '专长 · ' + getSkills(s.mask).length)
  $('skills').title = '航迹余额 ' + balance(data)
  $('energy').setAttribute('aria-label', '体力 ' + energy(s))
  set('energy', energyIcon + '体力<b>' + energy(s) + '</b>')
  $('energy').title = '体力 ' + energy(s) + ' / ' + capacity + ' · 低至 2 点可放弃普通事件休息'
  $('energy').classList.toggle('low', energy(s) <= 2)
  $('fuel').classList.toggle('low', s.fuel < 2)
  set(
    'fuel',
    fuelIcon +
      '燃油<b>' +
      s.fuel +
      '</b><div class="tank">' +
      Array.from({ length: 8 }, (_, i) => '<i class="' + (i < s.fuel ? 'on' : '') + '"></i>').join('') +
      '</div>',
  )
  set('money', creditIcon + '信用点<b>' + s.credits + '</b>')
  $('fuel').setAttribute('aria-label', '燃油 ' + s.fuel)
  $('money').setAttribute('aria-label', '信用点 ' + s.credits)
  const shuttle = s.miheArc && s.route === 'res' && !done(s, 'EXL-01')
  const independent = s.miheArc && !s.route && done(s, 'EXL-07') && !done(s, 'CAR-08') && !done(s, 'FRT-08')
  const ship = shuttle ? '撤离接驳艇' : s.route ? routes[s.route] : independent ? '散客船位' : ''
  $('location').textContent = places[s.station] + (ship && !s.end ? '  /  ' + ship : '')
  const skipped = has(s, 'skipped') ? silentRoute.skipped : undefined
  set(
    'stations',
    places
      .map((_, i) => i === skipped
        ? '<i class="skipped">' + i + ' 略过</i>'
        : '<i class="' + (i < s.station ? 'on' : i === s.station ? 'here' : '') + '"></i>')
      .join('<span></span>'),
  )
  $('stations').setAttribute('aria-label', '第 ' + s.station + ' 站' +
    (skipped === undefined ? '' : '，' + stationName(skipped) + '已略过'))
  $('status').textContent =
    '第 ' +
    num(s.station) +
    ' 站 · ' +
    num(s.history.filter(h => !h.side).length) +
    ' 回合 · ' +
    (s.simulation ? '模拟航程' : !saveIssue ? '已自动保存' : '仅本页保存')
}
const intro = [
  {
    title: '最后一班岗',
    who: '2127 年 · 殖民地航港',
    face: 'self' as Portrait,
    body: '冲击波撞碎了候船厅的玻璃。我把最后一批人送过廊桥，转身去拉闸。\n脚下的桥断了。有人一把拽住我的外套，把我拖进了栈桥尽头的撤离舱。舱门外，还能听见系缆绷紧的声音。',
  },
  {
    title: '未听留言',
    who: '私人频道 · 父亲',
    face: 'radio' as Portrait,
    body: father + '\n录音里，锅盖轻轻响了一下。我把这一段倒回去，又听了一遍。',
  },
]
const station=()=>stationScenes(s,data.stationView)
// Only describe the immediate local outcome. The following voyage is separate.
const stationEffects:Record<string,string>={
  a:'接单待核货', ':aB':'急药先走，不接整单', ':aC':'保留匿名底稿，不接单',
  c:'接下检修，待试机', ':cB':'临时供水，不接检修', ':cC':'停泵，交下一班',
  d:'带走备件，待试机', ':dB':'旧泵拆件，不再试机', ':dC':'整泵留样，不再试机',
  u:'接下检修，接着试机', ':uB':'师傅负责试机', ':uC':'氧气阀优先，不接修泵',
  f:'记下导航零点', ':fB':'完成校零，兼顾后船', ':fC':'照亮栈桥，错过校零',
  h:'完成签收', ':hB':'由收货组复点，不签收', ':hC':'留箱待验，不签收', ':hD':'匿名公示，完成签收',
  i:'完成试机', j:'以值工换试机', ':iC':'让出替换阀，试机未完成', ':iD':'完成试机，备件留坞',
  m:'记下领航窗口', ':mB':'记下窗口，兼顾后船', ':mC':'只留录音，无领航数据',
  n:'完成领航考核', ':nB':'考核记在见习员名下', ':nC':'警示后船，撤下考核', ':nD':'完成领航考核',
  o:'核验信号', ':oB':'只发提醒，不作核验', ':oC':'留样送检，不作核验',
  p:'个人领用器材', ':pB':'留作公用，个人不领', ':pC':'转交搜救组，个人不领',
  s:'个人领牌', ':sB':'转给替班工，个人不领', ':sC':'夜班共用，个人不领',
}
function stationPreview(g:State,t:ReturnType<typeof tasks>[number]) {
  const tags:string[]=[]
  if (t.cost) tags.push('<em class="cost">体力 −'+t.cost+'</em>')
  if (t.credit) tags.push('<em class="cost">信用点 −'+t.credit+'</em>')
  if (locked(g,t)) {
    tags.push('<em class="cost">'+(t.cost>energy(g)?'体力不足':'信用点不足')+'</em>')
  } else {
    const id=data.runId ?? ''
    // Station steps are pure and deterministic. Never post the preview to the account.
    if (g.storyGrowth && !g.simulation && !has(g,'settled') && /^[a-f0-9]{32}$/.test(id)
        && currentSlot() && !(id in account().paid) && has(step(g,t.key),'settled'))
      tags.push('<em class="gain">技能点 +1</em>')
    tags.push('<span>'+stationEffects[t.key]+'</span>')
  }
  return '<small class="changes station-preview">'+tags.join('')+'</small>'
}
function taskButton(t:ReturnType<typeof tasks>[number],g:State) {
  const short=t.cost>energy(g)
  if (g.stationChoices) {
    const k=letter(t.key)
    const blocked=locked(g,t)
    // Keep the stored action label and replay history unchanged.
    const method=k==='D' && t.group ? stationChoices[t.group].d : undefined
    const title=method?.skill===undefined ? t.label :
      method.label.replace(/。$/,'')+'<span class="station-skill">（'+skills[method.skill]+'）</span>'
    return '<button class="choice" data-task="'+t.key+'" data-local="'+k+'" '+(blocked?'disabled':'')+
      '><b>'+k+'</b><span class="action-text">'+title+'</span>'+
      stationPreview(g,t)+nextIcon+'</button>'
  }
  return '<button class="secondary conversation" data-task="'+t.key+'" '+
    (short?'disabled':'')+'>'+t.label+(short?' · 体力不足，需 '+t.cost+' 点，当前 '+energy(g)+' 点':
    t.cost?' · 体力 −'+t.cost:'')+'</button>'
}
function showStation(prev:string) {
  const {groups,active}=station()
  if (!active) return false
  const pump=active.key==='i'
  const next=groups[(groups.indexOf(active)+1)%groups.length]
  $('content').dataset.event=pump?'pump-test':'station-'+active.key
  const controls=active.rows.map(t=>taskButton(t,s)).join('')+
    (groups.length>1?btn('next-work','查看下一项 · '+next.title):'')+
    btn('defer-work',pump && s.id==='EXL-04' && s.station===3?'暂不试机，先去接驳口。仍可跟船。':'循原航路前行')
  scene(port(s)?'dock':'night',active.face,active.title,places[s.station]+(pump?' · 修理坞':' · 途中停留')+(s.stationChoices?' · <span class="optional-task">可选任务</span>':''),
    active.body,'<div class="workshop">'+controls+'</div>',prev,true)
  return true
}
const mobile=matchMedia('(max-width:760px),(max-height:500px)')
// Only an intentional scroll changes reading mode. Alignment, dice,
// card height changes and panel focus must not change it.
const banner=document.querySelector<HTMLElement>('.scene')!
const restoreBanner=$('banner-back')
let readingMode=false
let intent=0, finger=0
function resetReading() {
  readingMode=false
  $('content').classList.remove('reading-end')
  intent=0
  restoreBanner.hidden=true
  banner.classList.remove('folded')
}
function scrollIntent(direction:number) {
  if (panel.open || onHome || !mobile.matches || rolling) return
  intent=Math.sign(direction)
}
window.addEventListener('touchstart',e=>{finger=e.touches[0].clientY;intent=0},{passive:true})
window.addEventListener('touchmove',e=>{
  const y=e.touches[0].clientY
  scrollIntent(finger-y)
  finger=y
},{passive:true})
window.addEventListener('wheel',e=>scrollIntent(e.deltaY),{passive:true})
window.addEventListener('keydown',e=>{
  if (['ArrowDown','PageDown','End'].includes(e.key)) scrollIntent(1)
  if (['ArrowUp','PageUp','Home'].includes(e.key)) scrollIntent(-1)
})
window.addEventListener('scroll',()=>{
  if (!intent || panel.open || onHome || !mobile.matches || rolling || s.end) return
  const edge=banner.getBoundingClientRect().bottom
  if (intent>0 && !banner.classList.contains('folded') &&
      edge<=compact.getBoundingClientRect().bottom+8) readingMode=true
  if (intent<0 && (edge>compact.getBoundingClientRect().bottom+28 || (scrollY===0 && !restoreBanner.hidden))) resetReading()
},{passive:true})
restoreBanner.onclick=()=>{
  resetReading()
  window.scrollTo(0,0)
  resourceVisibility()
  $('settings').focus({preventScroll:true})
}
mobile.addEventListener('change',()=>{if(!mobile.matches) resetReading()})
function pastBanner() {
  intent=0
  return mobile.matches && readingMode
}
function positionCard(reading:boolean) {
  intent=0
  const content=$('content')
  // The ending has no panorama. Reserve space inside the card so that
  // alignment scrolls both header rows away before the compact bar appears.
  content.classList.toggle('reading-end',reading && !!s.end)
  const offset=s.end ? 0 : 48+($('award-notice').hidden ? 0 : 82)
  const short=reading && !s.end && content.offsetHeight<innerHeight-offset
  banner.classList.toggle('folded',short)
  restoreBanner.hidden=!short
  const anchor=$('nav-notice').hidden?content:$('nav-notice')
  const top=anchor.getBoundingClientRect().top + window.scrollY
  window.scrollTo(0,reading && !short ? Math.max(0,top-offset) : 0)
  resourceVisibility()
}
const recapArrow = svg('M3 4v8h13m-5-5 5 5-5 5')
function scene(
  mode: Scene,
  face: Portrait,
  title: string,
  who: string,
  body: string,
  controls: string,
  recap = '',
  standalone = false,
  lead = '',
) {
  const art = $('art') as HTMLCanvasElement
  art.setAttribute(
    'aria-label',
    {
      port: '夕照下的殖民地航港，一艘船正在离港',
      dock: '外环货港与栈桥',
      night: '星空下的航道和浮标',
      dark: '熄火的泊位',
      earth: '地球的蓝色弧光',
    }[mode],
  )
  panorama(art, mode)
  const content = $('content')
  content.classList.toggle('intro', data.intro)
  content.innerHTML =
    lead + (recap
      ? '<div class="recap">' + recapArrow + '<span>' + recap + '</span></div>'
      : '') +
    '<div class="head"><canvas id="face" width="32" height="32" aria-hidden="true"></canvas><div><div class="label">' +
    who +
    '</div><h1>' +
    title +
    '</h1></div></div><p id="story">' +
    body +
    '</p>' +
    controls + (!standalone && !data.intro && dreamFrame<0 && station().groups.length
      ? btn('return-work','回到本站办理') : '')
  if (!data.intro && !standalone) verdict()
  portrait($('face') as HTMLCanvasElement, face)
}
// Read the committed record only. The presentation never samples a die.
const rollLine = /^d20 掷出 (\d+) · 需 ≥ (\d+) · (成功|失败)(?:〔([^〕]+)〕)?。/
const die = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2 44 13V35L24 46 4 35V13Z M4 13 24 9 44 13 37 33 24 46 11 33 4 13 M11 33 24 9 37 33Z M24 2V9 M4 35 11 33 M44 35 37 33"/></svg>'
let rolling = false
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const sizePref = 'return2127.textSize'
const sizes = { small: '小', medium: '中', large: '大' }
const starModes = { auto: '跟随系统', on: '开启', off: '静止' }
const motions = { auto: '跟随系统', full: '完整动画', instant: '直接揭晓' }
function applySize(value: string) {
  document.documentElement.dataset.size = value === 'large' || value === 'medium' ? value : 'small'
}
try { applySize(localStorage.getItem(sizePref) ?? 'small') } catch { applySize('small') }

const dicePref = 'return2127.diceMotion'
let diceMode = 'auto'
try {
  const pref = localStorage.getItem(dicePref)
  if (pref === 'full' || pref === 'instant') diceMode = pref
} catch { /* Storage is optional in local previews. */ }

// The roll has already been committed. Only advance the presentation on
// visible frames, never spending its duration on loading or a stalled tab.
function animateRoll(dc: number, reveal: () => void, check = '') {
  const gentle = diceMode === 'auto' && reduceMotion.matches
  const shape = '<svg aria-hidden="true"></svg>'
  set('content', '<div class="rolling">' + shape +
    '<div class="pips" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
    '<span>掷骰中　' + (check ? '检定 · ' + check + '　' : '') + '需要 ≥' + dc + '</span></div>')
  const box = $('content').querySelector<HTMLElement>('.rolling')!
  const cube = box.querySelector('svg')!
  const paint = rollingDie(cube, gentle ? 0 : Math.max(0, Math.min(258, (box.clientWidth-96)*.52)))
  paint(0)
  const pips = box.querySelectorAll('i')
  if (!mobile.matches) box.scrollIntoView({ block: 'nearest' })
  let last = 0, elapsed = 0, face = -1
  function frame(now: number) {
    if (!document.hidden) {
      if (last) elapsed += Math.max(0, Math.min(48, now - last))
      last = now
      const t = Math.min(1, elapsed / (gentle ? 760 : 1080))
      const step = Math.floor(t * 48)
      if (step !== face) {
        face = step
        if (!gentle) paint(t)
        else cube.style.opacity = String(.55 + .45*t)
        pips.forEach((pip,i) => pip.classList.toggle('lit', i < 1 + Math.floor(5*t)))
      }
      if (t === 1) {
        requestAnimationFrame(reveal)
        return
      }
    } else last = 0
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
function verdict(target: HTMLElement = $('content')) {
  const roll = s.recap.match(rollLine)
  if (!roll) return
  const box = document.createElement('div')
  box.className = 'verdict recap' + (roll[3] === '失败' ? ' miss' : '')
  box.innerHTML = die + '<div><strong>掷出 ' + roll[1] + '</strong><small>' + (roll[4] ? roll[4] + ' · ' : '加成 +0 · ') + '需要 ≥' + roll[2] + '</small></div><b>' + roll[3] + '</b>'
  target.prepend(box)
  if (roll[3] === '失败') {
    const detail = document.createElement('p')
    detail.textContent = failureHint(s)
    box.after(detail)
  }
}
let dreamFrame = -1
let pendingAwards:number[]=[]
function show() {
  renderCard()
  if (pendingAwards.length && !onHome) {
    announce(pendingAwards)
    pendingAwards=[]
    resourceVisibility()
  }
}
function renderCard() {
  if (onHome) return
  window.clearTimeout(timer)
  persist()
  hud()
  const notice=$('nav-notice')
  const last=s.history.at(-1)
  const stationResult=!!(unlockNotice && s.storyGrowth && last?.id==='LOG' && !last.arrival)
  notice.hidden = !unlockNotice
  notice.classList.toggle('station-result',stationResult)
  if (stationResult) {
    notice.innerHTML='<div class="recap">'+recapArrow+'<span></span></div>'
    notice.querySelector('span')!.innerHTML=unlockNotice
  } else notice.textContent=unlockNotice
  document.querySelector<HTMLElement>('.scene')!.hidden = !!s.end
  $('content').classList.toggle('finished', !!s.end)
  $('content').dataset.event = data.intro
    ? 'intro'
    : dreamFrame >= 0
      ? 'EGG-01'
      : awaitingDeparture(s)
        ? 'leg'
        : s.id
  if (data.intro) {
    const f = intro[frame]
    scene(
      'port',
      f.face,
      f.title,
      f.who,
      f.body,
      '<div class="progress"><div></div></div><div class="actions">' +
        btn('skip', '跳过开场') +
        btn('advance', frame ? '进入航程' : '下一幕', true) +
        '</div>',
    )
    timer = window.setTimeout(advance, 7000)
    return
  }
  const prev = s.storyGrowth && s.history.at(-1)?.id==='LOG' && !s.history.at(-1)?.arrival ? '' : resultHTML(s.recap.replace(rollLine, ''), s.history.at(-1)?.cause)
  if (dreamFrame >= 0) {
    const scenes = [
      '我睡着了。引擎声变成一串齐整的字节。舱壁像一行行能擦掉的代码，剥落下来。连我上过班的航港，也是机器搭出来的吗？',
      '我抓住一道裂缝，拉开舱门。冷风扑面而来。我深吸一口气，终于站到了外面。',
      '我睁开眼。夜灯还亮着，头顶是上铺的床板。父亲的录音停在睡前按下暂停的地方。',
    ]
    scene(
      'night',
      'self',
      book['EGG-01'].title,
      '休息舱 · 夜班之后',
      scenes[dreamFrame],
      '<div class="actions dream-skip">' + btn('wake', '跳过梦境') + '</div>',
    )
    timer = window.setTimeout(() => {
      dreamFrame = dreamFrame === 2 ? -1 : dreamFrame + 1
      show()
      if (readingMode) positionCard(true)
    }, 5000)
    return
  }
  if (!s.end && showStation(prev)) return
  if (s.pendingLeg) {
    scene(
      port(s) ? 'dock' : 'night',
      'self',
      port(s) ? '等待离港' : '准备启程',
      places[s.station],
      prev,
      departureChoices(legAction(s, true)),
    )
    return
  }
  if (boarded(s)) {
    scene(
      'port',
      'self',
      '已登船，尚未离港',
      '殖民地航港 · 等待放行',
      prev + '\n舱门合拢，系缆还没松。等航港放行，我们就往环带中转站去。',
      departureChoices(firstLeg),
    )
    return
  }
  if (s.end) {
    // Keep the narrative ending here and the detailed rewind in the log.
    const body = ending(s).split('\n\n航程回溯')[0]
    if (s.simulation) {
      set('content', '<div class="epilogue"><h2>模拟航程 · ' + book[s.id].title + '</h2>' +
        '<p id="story">' + prev + '\n' + body + '</p>' + btn('new', '返回首页', true) + '</div>')
      return
    }
    set('content', report(s, balance(data), rollLine, difficultyNames[s.difficulty]) +
      '<div class="epilogue"><h2>' + book[s.id].title + '</h2>' +
      '<p id="story">' + (prev ? prev + '\n' : '') + body + '</p>' +
      (localNotes(s).length?'<h3>沿途留下的事</h3><p>'+localNotes(s).join('<br>')+'</p>':'')+
      (s.plan && !s.storyGrowth ? '<p>返航日志 · '+status(s)+'</p>' : '') +
      (data.awards?.length ? '<p>本局解锁 · ' + data.awards.map(i=>achievements[i][0]).join('、') + '</p>' : '') +
      '<div class="actions">' + btn('awards', '成就') + btn('review', '航行日志') +
      btn('new', '返回首页', true) + '</div></div>')
    paintReport($('finale') as HTMLCanvasElement, s.end === 'earth')
    verdict(document.querySelector<HTMLElement>('.epilogue')!)
  } else {
    const card = encounter(s)
    const pause = rest(s)
    const trial = navigationActions(s)
    const choices = card.options.map(renderAction).join('') +
      (['X', 'Y', 'Z', 'V'] as const).flatMap(key => trial[key] ? [renderAction(trial[key], key)] : []).join('') +
      (pause ? renderAction(pause, 4) : '')
    const side = mihePass(s)
    const earlySkip = side && s.miheLateEntry
    const skipButton = side ? '<button class="secondary" data-key="Q">' + side.text + '</button>' : ''
    const lead = earlySkip ? '<div class="story-skip"><span class="optional-task">可选任务</span>' + skipButton + '</div>' : ''
    const note = side && s.id === 'MIHE-02' ? '<details class="forecast"><summary>换班便条</summary><p>' + shiftNote.replaceAll('\n', '<br>') + '</p></details>' : ''
    const contactNote = contactPreview(s) && s.id === contactDock ? contactRecordMarkup : ''
    scene(
      card.scene,
      card.face,
      card.title,
      card.who,
      card.body,
      note + '<div id="choices">' + choices +
        (earlySkip ? '' : skipButton) + '</div>' + contactNote,
      prev, false, lead,
    )
  }
}
function advance() {
  if (frame === 0) frame++
  else data.intro = false
  show()
}
function rewards(prior:State) {
  unlockNotice=''
  if (s.simulation || prior.simulation || !currentSlot()) return
  const notes = post(prior,s,data.runId ?? '')
  if (s.plan && has(s,'rimSignalVerified') && !has(prior,'rimSignalVerified') && s.station<=5)
    notes.push('线索更新 · 到赤苔中继坞找夏岚交接')
  if (s.plan && has(s,'cargoRelease') && !has(prior,'cargoRelease'))
    notes.push(s.storyGrowth?'线索更新 · 离港前找周领班交接':'线索更新 · 在返航日志找周领班交接')
  const skill = s.plan ? (has(s,'instrument') && !has(prior,'instrument') ? 'F' :
    has(s,'dispatchBadge') && !has(prior,'dispatchBadge') ? 'W' : '') : gainNavigation(prior,s)
  const grant = (id: NavSkill) => {
    const saved = unlockNavigation(id)
    if (saved.isNew) notes.push('获得 '+gear[id][0]+' · '+gear[id][1]+'下次出航可携带。'+(saved.stored?'':'仅本页保存。'))
  }
  if (skill) grant(skill)
  if (!prior.end && s.end === 'earth' && has(prior,'navEchoUsed')) grant('E')
  const awards=recordAchievements(prior,s)
  if (awards.length) {
    data.awards=[...(data.awards ?? []),...awards]
    pendingAwards.push(...awards)
  }
  unlockNotice=notes.join('　')
  if (s.end) data.last=code(s)
}
function choose(key: string) {
  if (onHome || rolling || dreamFrame >= 0 || data.intro || s.end || panel.open) return
  if (station().active) return
  const action = actionFor(s, key)
  if (!action || !preview(s, action)) return
  const reading=pastBanner()
  const prior = s
  s = step(s, key)
  if (s.station!==prior.station) delete data.stationView
  rewards(prior)
  const settled = s
  const sounded = !data.mute
  // A short landscape viewport can end above the die. Keep the full
  // feedback visible, including rolls that lead directly to a report.
  const expose = (selector: string) => {
    const el = $('content').querySelector(selector)
    if (el) el.scrollIntoView({ block: 'nearest' })
  }
  const reveal = () => {
    rolling = false
    document.querySelector('header')!.inert = false
    show()
    positionCard(reading)
    if (action.dc && (!mobile.matches || innerHeight<500 && !reading && $('content').getBoundingClientRect().top>innerHeight-86)) expose('.verdict')
    if (s.end && sounded && !data.mute) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (settled === s && !data.mute && !document.hidden) void finish(s.end === 'earth')
      }))
    } else if (!s.end) {
      chime(s.fuel === 0 ? 'low' : s.id === 'MAIN-02' ? 'signal' : 'tap', data.mute)
    }
  }
  if (action.dc && !s.simulation?.pass && diceMode !== 'instant') {
    rolling = true
    persist()
    document.querySelector('header')!.inert = true
    animateRoll(action.dc, reveal, action.attribute === undefined ? '' : attributes[action.attribute])
    if (reading) {
      banner.classList.add('folded')
      restoreBanner.hidden=true
    } else positionCard(false)
    if (innerHeight<500 && !reading) expose('.rolling')
  } else reveal()
}
function modal(title: string, body: string) {
  window.clearTimeout(timer)
  set(
    'inner',
    '<div class="top"><h2 id="panel-title">' +
      title +
      '</h2><button id="close" aria-label="关闭">×</button></div>' +
      body,
  )
  if (!panel.open) panel.showModal()
  $('close').focus({ preventScroll: true })
  panel.scrollTop = 0
  if (!onHome && data.intro) document.querySelector<HTMLElement>('.progress div')!.style.animationPlayState = 'paused'
}
panel.addEventListener('click', e => {
  if (e.target===panel && panel.querySelector('[data-mode]')) {
    const rect=panel.getBoundingClientRect()
    if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) panel.close()
  }
})
panel.onclose = () => {
  if (onHome && !panel.open && panel.querySelector('[data-mode]')) $('difficulty').focus()
  if (!onHome && (data.intro || dreamFrame >= 0)) show()
}
function log(g: State, review = false) {
  const known = g.people
    .filter((p) => reachable(g, p))
    .map((p) => people[p])
    .join('、')
  const gear = [
    has(g, 'transferPass') ? '安置船通行签' : '',
    has(g, 'callSign') ? '短波记录 · 苔灯四' : '',
    has(g, 'dispatchStub') ? '调度联' : '',
    has(g, 'escortCopy') ? '护送名单副本' : '',
    has(g, 'radioCheck') ? '核实的改港令尾码' : '',
    has(g, 'stampCheck') ? '已核对双道压印' : '',
    has(g, 'paper') ? '纸质交接记录' : '',
    has(g, 'box') ? '预付箱坐标' : has(g, 'pin') ? '提货口令' : has(g, 'paid') ? '补给已核销' : '',
    has(g, 'ledger') ? '领班的旧账簿' : '',
    has(g, 'letterHome') ? '幸存者联名信' : '',
    has(g, 'sketch') ? '星图草稿' : '',
    ...debt(g).map((k) => debtNames[k]),
    has(g, 'old') ? '旧名册上的七号泊位，坐标被划去' : '',
    has(g, 'gift') ? '外星录音片' : '',
  ].filter(Boolean)
  const evidence = records(g)
  const rows = g.history
    .map(
      (h, i) =>
        '<div class="entry"><b>' +
        num(i + 1) +
        '　' +
        h.title +
        '</b><p>' +
        (g.stationChoices && h.id==='LOG' || h.id.startsWith('MIHE-') && h.key==='Q'?'':h.key+'　') +
        h.action +
        '<br>' +
        resultHTML(h.result.replace(rollLine, (_, die, dc, outcome, check) => '掷出 ' + die + (check ? ' · ' + check : '') + '　需要 ≥' + dc + '　' + outcome + '。'), h.cause) +
        '</p><div class="row">' +
        places[h.station] +
        (h.arrival ? ' → ' + places[h.arrival] : '') +
        ' · ' +
        (h.station === 9 ? '返航舱' : g.miheArc && h.id === 'MAIN-01' && h.key === 'B' ? '撤离接驳艇' : h.route ? routes[h.route] : '') +
        '<span>燃料 ' +
        h.fuel +
        '　信用点 ' +
        h.credits +
        (h.stamina === undefined ? '' : '　体力 ' + h.stamina) +
        '</span></div></div>',
    )
    .join('')
  modal(
    review ? '航程复盘' : '航行日志',
    '<div class="row"><b>' +
      message(g) +
      '</b>' +
      difficultyNames[g.difficulty] +
      '　·　种子 ' +
      g.seed +
      '　·　' +
      g.history.filter(h => !h.side).length +
      ' 回合</div><p>撤离年份　2127 年</p><h3>父亲的留言</h3><p>' +
      father +
      '</p>' +
      (known ? '<p>短波联系人　' + known + '</p>' : '') +
      (gear.length ? '<p>随身记录　' + gear.join('、') + '</p>' : '') +
      (evidence.length ? '<h3>本局凭据</h3><p>'+evidence.join('<br>')+'</p>' : '') +
      '<p>本局专长　' +
      (getSkills(g.mask).join('、') || '暂无') +
      (g.progression ? '<br>本局航行配置　' + (g.plan ? describe(g.progression)+(g.storyGrowth?'':'<br>返航日志　'+status(g))+'<br>临行复训　'+(g.plan.review==='-'?'无':attributes[+g.plan.review]+(has(g,'reviewSpent')?' · 已用':' · 未用')) : formatLoadout(g.progression)) : '') +
      '</p><h3>复盘码</h3><input id="code" aria-label="复盘码" readonly value="' +
      code(g) +
      '"><p>选中复制，可在航程设置里回放。登船不耗油，离港时按当段航况结算。选项显示本回合的资源净变化。检定使用 20 面骰，掷点加上对应加成，达到目标即成功。</p>' +
      (review ? '<p>本次回放不会改写存档或增加航迹。</p>' : '') +
      rows +
      (g.end ? '<h3>' + book[g.id].title + '</h3><p>' + ending(g).replaceAll('\n', '<br>') + '</p>' : '') +
      '<div class="actions">' +
      btn('back', '返回游戏', true) +
      '</div>',
  )
}
const uses = [
  '在中转站核对停泊时刻，合法增设临时铺位。',
  '用手边材料修补喷口，或替抛锚的穿梭艇修阀。',
  '借引力井滑行，或在星图之外辨认静默捷径。',
]
const icons = [
  'M4 4h12v14H4zM7 2v4m6-4v4M7 9h6m-6 4h4',
  'M14 2a5 5 0 0 0-6 6L2 14l4 4 6-6a5 5 0 0 0 6-6l-4 3-3-3Z',
  'M17 3 12 17 9 11 3 8Z M3 17l3-3',
]
function training() {
  const a=account(), learnedMask=data.owned|a.trained
  const voyage=active(data)
  const next=[
    voyage && has(s,'cargoExam') && (s.station>7 || done(s,'CAR-07'))?'本趟未按原单完成考核，下趟接单后再到转运港对账。':
    voyage && has(s,'cargoExam')?'保留签回的工票、重量底联或冷库回执，转运港按原单对账。':'搭货船，在环带中转站或白栈港接周领班的交接考核。',
    voyage && has(s,'repairExam')?
      has(s,'station:i') || s.station>5?'本趟试机机会已过，下趟再向夏岚接下检修。':
      s.station>3?'到赤苔中继坞换阀试机。':'在外环矿站或赤苔中继坞换阀试机。':'搭维修船，在白栈港答应夏岚协助检修。',
    voyage && (has(s,'station:n') || (has(s,'zeroed') && s.station>4))?'本趟考核机会已过，下趟校准零点后再到冰环实测并亲自领航。':
    voyage && has(s,'measured')?'在冰环按实测潮窗亲自领航。':voyage && has(s,'zeroed')?'在冰环实测潮窗，亲自领航。':'搭维修船，在白栈港校准导航零点，抵达冰环后实测并领航。',
  ]
  const rows=skills.map((name,i)=>{
    const known=learned(learnedMask,i)
    return '<section class="lesson">'+svg(icons[i])+'<div><h3>'+name+'</h3><small>'+
      (known?'已学':'可学 · 待考核')+'</small><p>'+uses[i]+'</p>'+
      (known?'':'<p class="requirement"><b>学习条件</b>'+next[i]+'</p>')+'</div></section>'
  }).join('')
  modal('剧情专长', '<h3>已学专长 '+getSkills(learnedMask).length+'/3</h3><p>每项各占一席，最多掌握三项。</p>'+
    (active(data)?'<p>本局已锁定：'+(getSkills(s.mask).join('、')||'无')+'。仅可查看，新学专长下局生效。</p>':'')+
    rows+'<div class="actions">'+btn('back','返回',true)+'</div>')
}
let trainingTimer=0, trainingFrame=0
function trainingNotice(message:string) {
  const notice=$('training-notice')
  notice.textContent=''
  cancelAnimationFrame(trainingFrame)
  if (!message) return
  trainingFrame=requestAnimationFrame(()=>{
    if (!notice.isConnected) return
    notice.textContent=message
    window.clearTimeout(trainingTimer)
    trainingTimer=window.setTimeout(()=>{ if (notice.textContent===message) notice.textContent='' },4500)
  })
}
function loadoutPanel() {
  modal('新航程配装',outfit(s,draftKit)+
    '<div class="actions">'+btn('nav-save','保存下局配置',true)+btn('back','取消')+'</div>')
  refreshOutfit(panel,draftKit,draftPlan)
  const notice=document.createElement('span')
  notice.id='training-notice'
  notice.setAttribute('role','status')
  notice.setAttribute('aria-atomic','true')
  panel.querySelector('.top')!.append(notice)
}

function transfer() {
  if (!canImport(data)) return
  modal(
    '迁移旧版成长',
    '<p>打开 v0.1.1 至 v0.1.4 当前航程的「航行日志」，复制复盘码并粘贴到这里。请使用最新一局的记录。</p>' +
      '<p>只在新版开航前迁移，只迁移航迹和专长，从 2127 年重新出发。旧版复盘码仅包含当局开航前已学的专长。</p>' +
      '<input id="legacy" aria-label="旧版复盘码" placeholder="0.1.3/…"><div id="estimate"></div>' +
      '<div class="actions">' +
      btn('inspect', '核对旧档', true) +
      btn('back', '取消') +
      '</div>',
  )
}
let transferCode = ''
function inspectLegacy() {
  transferCode = ($('legacy') as HTMLInputElement).value.trim()
  try {
    const old = migrate(transferCode)
    const learnedNames = getSkills(old.owned)
    modal(
      '核对旧档',
      '<p>旧档版本 v' +
        old.imported +
        '</p>' +
        '<p>旧累计 ' +
        old.game.traces +
        ' 点，保留 ' +
        learnedNames.length +
        ' 项专长，剩余可用航迹 ' +
        balance(old) +
        ' 点。</p>' +
        '<p>已学专长　' +
        (learnedNames.join('、') || '无') +
        '</p>' +
        '<p>只保留成长，从新版开场重新出发。只能迁移一次。</p><div class="actions">' +
        btn('import', '确认迁移', true) +
        btn('back', '取消') +
        '</div><p id="import-error" role="alert"></p>',
    )
  } catch {
    set('estimate', '<p id="err" role="alert">无法核对。请复制 v0.1.1 至 v0.1.4 当前航程完整的复盘码。</p>')
  }
}

function simulationPanel() {
  if (!onHome || panel.open) return
  if (!preferences) {
    preferences = disabled()
    storeSimulation()
    menu()
  }
  const toggle = (id: string, label: string, checked: boolean) =>
    '<label class="sim-choice"><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + '>' + label + '</label>'
  modal('模拟航程', '<p>仅对新一轮游戏生效</p>' +
    toggle('sim-enabled', '启用模拟航程', preferences.enabled) +
    toggle('sim-refill', '允许在本局补满燃料与体力', preferences.refill) +
    toggle('sim-pass', '可选的行动检定必过', preferences.pass) +
    '<div class="actions">' + btn('back', '取消') + btn('sim-save', '保存', true) + '</div>')
}
function storeSimulation() {
  try { localStorage.setItem(simulationKey, JSON.stringify(preferences)) }
  catch { /* Preferences remain available in this tab. */ }
}
// Reading and roll presentation are device preferences, never voyage state.
function readingControls() {
  const group = (name: string, title: string, options: Record<string, string>, current: string, hint = '') =>
    '<fieldset class="reading"><legend>' + title + (hint ? '<small>' + hint + '</small>' : '') +
    '</legend><div>' + Object.entries(options).map(([value, label]) =>
      '<label><input type="radio" name="' + name + '" value="' + value + '"' +
      (value === current ? ' checked' : '') + '><span>' + label + '</span></label>'
    ).join('') + '</div></fieldset>'
  return group('text-size', '字号', sizes, document.documentElement.dataset.size!) +
    group('dice-mode', '掷骰动画', motions, diceMode, reduceMotion.matches ? '系统当前为轻柔' : '系统当前为完整') +
    group('star-mode', '星光闪烁', starModes, sky.preference(), reduceMotion.matches ? '系统当前为静止' : '系统当前为开启')
}
panel.addEventListener('change', e => {
  const input = e.target
  if (!(input instanceof HTMLInputElement) || !input.checked) return
  if (input.name === 'star-mode') return sky.setMode(input.value)
  if (input.name === 'text-size') {
    applySize(input.value)
    resourceVisibility()
  } else if (input.name === 'dice-mode') {
    diceMode = input.value
  } else return
  try { localStorage.setItem(input.name === 'text-size' ? sizePref : dicePref, input.value) }
  catch { /* Keep the choice for this session. */ }
})

function settings() {
  if (s.simulation) {
    modal('模拟航程', readingControls() + '<div class="actions">' + btn('sound', '') + btn('theme', '') +
      btn('toMenu', '返回首页', true) + '</div>')
    theme()
    sound()
    return
  }
  modal(
    '航程设置',
    readingControls() + '<div class="voyage-settings"><p>本局难度　'+difficultyNames[s.difficulty]+'<br>可用航迹 '+balance(data)+'</p>'+
    '<h3>航程与成长</h3><div class="voyage-actions">' +
    '<button id="log" class="secondary">'+svg('M4 3h13v14H4zm3 0v14m3-10h4m-4 4h4M2 7h3m-3 6h3')+'航行日志</button>' +
      btn('awards', '成就') +
      '<button class="secondary" id="transfer"' + (canImport(data) && currentSlot() ? '' : ' disabled') + '>迁移旧档</button>' +
      btn('loadout-next', '下局配装') + '</div>' +
      (!onHome || s.end ? '<div class="voyage-return">' + (!onHome ? btn('toMenu', '返回首页') : btn('result', '查看结局')) + '</div>' : '') +
      '<h3>画面与声音</h3><div class="voyage-actions">' +
      '<button id="theme" class="secondary"></button>' +
      '<button id="sound" class="secondary" aria-description="背景音乐《2127: Return Flight》"></button>' +
      '</div>' +
      '<h3>航行提示</h3><ul><li>首页难度只影响新航程。</li>' +
      '<li>部分港口能恢复体力。有休息选项时，可以放弃机会换取体力。撤离不会恢复体力。</li>' +
      '<li>行动前看好成功率和代价，失败也可能有消耗。</li>' +
      '<li>新航程中，完成货物交接或修理救援可获得技能点。</li></ul>' +
      '<h3>回放记录</h3><p class="voyage-meta">版本 '+version+(rulesVersion(s)===version?'':' · 本局沿用 v'+rulesVersion(s))+
      '<br>种子 '+s.seed+'</p></div><input id="replay" aria-label="输入复盘码" placeholder="粘贴 v0.2 或 v0.3 复盘码"><div class="actions">' +
      btn('watch', '读取复盘码') +
      (data.last ? btn('last', '上局记录') : '') +
      '</div>' + (snapshot(preferences) ? '<h3>新模拟航程</h3>' : '<h3>重新出发</h3><p>重开将替换当前进度，已获得的航迹与专长保留。</p>') + '<input id="seed" aria-label="航程种子" inputmode="numeric" maxlength="10" value="' +
      s.seed +
      '"><div class="actions">' +
      btn('restart', '按此种子重开') +
      btn('random', '随机种子重开') +
      '</div><p id="err" role="alert"></p>',
  )
  theme()
  sound()
}
const random = () => crypto.getRandomValues(new Uint32Array(1))[0]
function start(seed: number) {
  cancelCue()
  const simulation = snapshot(preferences)
  const a=account()
  const issue = simulation ? '' : slotIssue()
  if (issue && !temporarySession()) {
    modal(issue === 'damaged' ? '存档已保护' : issue === 'conflict' ? '航程已更新' : '存储不可用',
      '<p>' + saveMessage[issue] + '</p>')
    return
  }
  if (!affordable(a,nextKit.points,nextPlan.review)) {
    modal('配装需要调整','<p>可用技能点或等级已变化，请重新核对配装。</p>')
    return
  }
  const chosen = copyKit(nextKit)
  if (!simulation && chosen.equipped && !navigationCatalog().has(chosen.equipped)) {
    modal('配装已更新','<p>所选装备尚未获得，请重新选择出航装备。</p>')
    return
  }
  if (simulation) {
    returnPoint = { frame, dream: dreamFrame, notice: unlockNotice }
    data = { ...normal, last: '' }
  }
  frame = 0
  dreamFrame = -1
  delete data.stationView
  data.awards = []
  data.started = true
  unlockNotice = ''
  const mask=data.owned|a.trained
  s = fresh(seed, s.traces, mask, nextDifficulty, chosen, nextPlan)
  if (simulation) s.simulation = simulation
  else {
    data.owned=mask
    data.runId=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
    if (temporarySession() || !embark(s,data.runId,mask)) unlockNotice='成长仅保留在本页'
    nextPlan=initialPlan()
    nextKit={...emptyKit(),points:account().levels}
  }
  data.intro = true
  enter()
}
function confirmStart(seed: number) {
  if (snapshot(preferences)) return start(seed)
  modal(
    active(data) ? '替换当前航程？' : '重新出发',
    (active(data) ? '<p>第 ' + s.station + ' 站 · ' + difficultyNames[s.difficulty] + ' 的进度将被覆盖，无法继续。航迹和已学专长保留。</p>' : '') +
    '<p>新航程 · ' + difficultyNames[nextDifficulty] + ' · 种子 ' +
      seed +
      '。开始后难度和配装立即锁定。<br>' + describe(nextKit) + '</p><div class="actions">' +
      btn('back', '取消') +
      btn('confirm', '确认重开', true) +
      '</div>',
  )
  $('confirm').onclick = (event) => {
    if (panel.open && event.detail <= 1) start(seed)
  }
}
// A single double-click may land on two different DOM buttons after repaint.
// Use the browser's click count, not a timer that would swallow distinct actions.
let committedClick = false
document.addEventListener('click', (e) => {
  if (rolling) return
  const t = e.target as HTMLElement
  if (t instanceof HTMLInputElement && t.readOnly) t.select()
  const button = t.closest('button')
  if (!button) {
    if (e.isTrusted && !data.mute) unlock()
    return
  }
  if (e.detail > 1 && committedClick) return
  committedClick =
    !!button.dataset.key || !!button.dataset.task ||
    !!button.dataset.learn ||
    ['defer-work', 'return-work', 'next-work', 'begin', 'resume', 'skip', 'advance', 'depart', 'new', 'confirm', 'import'].includes(button.id)
  if (e.isTrusted && (button.id === 'sound' ? data.mute : !data.mute)) unlock()
  if (button.dataset.key) {
    choose(button.dataset.key)
    return
  }
  if (button.id === 'sound') {
    data.mute = !data.mute
    persist()
    if (!onHome) hud()
    sound()
  }
  chime(button.id === 'advance' ? 'tape' : 'tap', data.mute)
  if (button.dataset.mode !== undefined) {
    const mode = Number(button.dataset.mode) as Difficulty
    if (onHome && panel.open && levels[mode]) {
      previewDifficulty(mode)
    }
    return
  }
  if (['defer-work','return-work','next-work'].includes(button.id) && !onHome && !panel.open && !rolling) {
    const {groups,active}=station()
    if (!groups.length) return
    const reading=pastBanner()
    if (button.id==='defer-work') {
      data.stationView={station:s.station,hidden:groups.map(g=>g.token)}
    } else {
      const next=active?groups[(groups.indexOf(active)+1)%groups.length]:groups[0]
      data.stationView={station:s.station,hidden:data.stationView?.hidden??[],focus:next.key}
    }
    show()
    positionCard(reading)
    return
  }
  if (button.dataset.task && !onHome && !rolling && !data.intro && dreamFrame<0 && (s.storyGrowth ? !panel.open : panel.open) && !button.disabled) {
    const prior=s
    const reading=pastBanner()
    const key=button.dataset.task
    if (s.storyGrowth && !station().active?.rows.some(t=>t.key===key && !locked(s,t))) return
    button.disabled=true
    s=step(s,key)
    if (data.stationView) delete data.stationView.focus
    panel.close()
    rewards(prior)
    if (s.storyGrowth) unlockNotice=s.recap+' '+unlockNotice
    else if (!unlockNotice) unlockNotice=s.recap
    show()
    if (s.storyGrowth) positionCard(reading)
    return
  }
  if (button.dataset.review) {
    draftPlan.review=button.dataset.review
    trainingNotice('')
    refreshOutfit(panel,draftKit,draftPlan)
    return
  }
  if (button.dataset.navSkill !== undefined) {
    const equip = button.dataset.navSkill as NavSkill | ''
    if (!equip || navigationCatalog().has(equip)) draftKit.equipped = equip
    trainingNotice('')
    refreshOutfit(panel,draftKit,draftPlan)
    return
  }
  if (button.dataset.navMinus !== undefined || button.dataset.navPlus !== undefined) {
    const attr = Number(button.dataset.navMinus ?? button.dataset.navPlus)
    if (!Number.isInteger(attr) || attr<0 || attr>=3 || button.disabled) return
    const a=account(), level=draftKit.points[attr]
    if (draftKit.points.some((n,i)=>n<a.levels[i])) {
      trainingNotice('等级已更新，请刷新后重新配装。')
      return
    }
    if (button.dataset.navPlus !== undefined) {
      if (level>=3) return
      const cost=level+1, left=points(a)+tuition(a.levels)-tuition(draftKit.points)
      if (left<0) return trainingNotice('余额已更新，请减少加点后再保存。')
      if (left<cost) return trainingNotice('升级需 '+cost+' 技能点，当前 '+left+' 点，还差 '+(cost-left)+' 点。')
      draftKit.points[attr]++
    } else if (level>a.levels[attr]) draftKit.points[attr]--
    if (tuition(draftKit.points)<18) draftPlan.review='-'
    trainingNotice('')
    refreshOutfit(panel,draftKit,draftPlan)
    return
  }
  switch (button.id) {
    case 'difficulty':
      modal('新航程难度','<div class="levelSelect">'+difficultyNames.map((name,i)=>
        '<button class="secondary" data-mode="'+i+'" aria-pressed="'+(i===nextDifficulty)+'">'+name+'</button>').join('')+
        '</div><p id="difficulty-detail" aria-live="polite"></p><div class="actions">'+btn('save-mode','确定',true)+btn('back','取消')+'</div>')
      previewDifficulty(nextDifficulty)
      break
    case 'save-mode':
      nextDifficulty=draftDifficulty
      try {localStorage.setItem('return2127.difficulty',String(nextDifficulty))} catch {}
      panel.close()
      menu()
      $('difficulty').focus()
      break
    case 'field':
      modal('返航日志 · '+places[s.station],field(s)+btn('back','返回'))
      break
    case 'awards':
      modal('成就 · ' + achievements.filter((_,i)=>achieved(i)).length + '/7',
        achievements.map(([name,hint],i) => {
          const earned=achieved(i)
          return '<section class="badge-entry'+(earned?'':' locked')+'">'+achievementIcon(i,earned)+'<div><h3>'+name+
            '</h3><small>'+(earned?'已解锁':'未解锁')+'</small><p>'+hint+'</p></div></section>'
        }).join('') + btn('back','返回'))
      break
    case 'simulation':
      simulationPanel()
      break
    case 'sim-save': {
      const checked = (id: string) => ($(id) as HTMLInputElement).checked
      preferences = { enabled: checked('sim-enabled'), refill: checked('sim-refill'), pass: checked('sim-pass') }
      storeSimulation()
      panel.close()
      menu()
      break
    }
    case 'refill':
      if (!onHome && !panel.open && !data.intro && dreamFrame < 0 && s.simulation?.refill && !s.end) {
        s = refill(s, capacity)
        show()
      }
      break
    case 'begin':
      if (onHome) {
        if (active(data)) confirmStart(random())
        else start(s.end ? random() : s.seed)
      }
      break
    case 'resume':
      if (onHome && active(data)) enter()
      break
    case 'result':
      if (s.end) enter()
      break
    case 'home':
    case 'toMenu':
      home()
      break
    case 'loadout':
    case 'loadout-next':
      draftPlan = {...nextPlan}
      draftKit = copyKit(nextKit)
      loadoutPanel()
      break
    case 'nav-save':
      if (!affordable(account(),draftKit.points,draftPlan.review)) {
        trainingNotice('余额或等级已更新，请重新核对配装。')
        break
      }
      nextPlan={...draftPlan}
      nextKit = copyKit(draftKit)
      panel.close()
      if (onHome) menu()
      break
    case 'lessons':
      training()
      break
    case 'transfer':
      transfer()
      break
    case 'inspect':
      inspectLegacy()
      break
    case 'import':
      if (canImport(data)) {
        // Keep both the active save and the confirmation intact if another tab won the write.
        const candidate = { ...data }
        importOnce(candidate, transferCode)
        const issue = trySave(candidate)
        if (issue) {
          set('import-error', '迁移未完成。' + (issue === 'write'
            ? '无法写入本地存储，请检查可用空间和权限后重新确认。' : saveMessage[issue]))
          break
        }
        Object.assign(data, candidate)
        saveIssue = ''
        transferCode = ''
        s = data.game
        if (onHome) menu()
        else show()
        modal('迁移完成', '<p>成长已迁入，新版将从头启程。原文件与存档保持不变。</p>' +
          '<div class="actions">' + btn('back', '返回', true) + '</div>')
      }
      break
    case 'theme':
      data.day = !data.day
      persist()
      hud()
      break
    case 'wake':
      dreamFrame = -1
      show()
      if (readingMode) positionCard(true)
      break
    case 'depart':
      if (awaitingDeparture(s) && !panel.open && !station().active) {
        const reading=pastBanner()
        const before = s
        s = depart(s)
        delete data.stationView
        rewards(before)
        if (s.station === 4 && dream(s)) dreamFrame = 0
        show()
        positionCard(reading)
      }
      break
    case 'skip':
      data.intro = false
      show()
      break
    case 'advance':
      advance()
      break
    case 'review':
    case 'log':
      log(s)
      break
    case 'preferences':
    case 'settings':
      settings()
      break
    case 'new':
      home()
      break
    case 'close':
    case 'back':
      panel.close()
      break
    case 'last':
    case 'watch':
      try {
        log(replay(button.id === 'last' ? data.last : ($('replay') as HTMLInputElement).value), true)
      } catch {
        $('err').textContent = ($('replay') as HTMLInputElement).value.trim().startsWith('0.1.0/')
          ? '这是 v0.1.0 的复盘码，请在旧版中查看。'
          : ($('replay') as HTMLInputElement).value.trim().startsWith('0.1.1/')
            ? '这是 v0.1.1 的复盘码。请在原版回看，或在开航前使用「迁移旧档」。'
            : '无法回放。请检查复盘码，旧版航程请用原版回看。'
      }
      break
    case 'random':
      confirmStart(random())
      break
    case 'restart': {
      const input = ($('seed') as HTMLInputElement).value
      if (!/^\d{1,10}$/.test(input) || +input > 4294967295) {
        $('err').textContent = '请输入 0 至 4294967295 的整数。'
        return
      }
      confirmStart(+input)
    }
  }
})
window.addEventListener('blur', () => secret(''))
document.addEventListener('click', () => secret(''), true)
document.addEventListener('keydown', (e) => {
  if (onHome) {
    if (panel.open || e.isComposing || e.ctrlKey || e.altKey || e.metaKey ||
        (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]'))) {
      secret('')
      return
    }
    if (!e.repeat && secret(e.key)) {
      e.preventDefault()
      simulationPanel()
    }
    return
  }
  if (
    !onHome &&
    !e.isComposing &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    /^[a-dqrxyzv]$/i.test(e.key) &&
    !panel.open
  )
    {
      if (e.isTrusted && !data.mute && !rolling) unlock()
      const k=e.key.toUpperCase()
      if (s.stationChoices && station().active && !rolling && !data.intro && dreamFrame<0) {
        e.preventDefault()
        $('content').querySelector<HTMLButtonElement>('[data-local="'+k+'"]')?.click()
        return
      }
      choose(k)
    }
})
menu()
