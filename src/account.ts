import { has, skills } from './model.ts'
import type { State } from './model.ts'
import { jobs, selected } from './logbook.ts'
import type { Loadout } from './progression.ts'

export type Levels = Loadout['points']
export type Account = {
  levels: Levels
  trained: number
  hints: number
  offers: string
  paid: Record<string,number>
  reviews: string[]
  last: number
}
const key = 'return2127.account.v1'
let memory:Account = { levels:[0,0,0], trained:0, hints:0, offers:'', paid:{}, reviews:[], last:-1 }
export function account(): Account {
  try {
    const a = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (a && Array.isArray(a.levels) && /^[0-3]{3}$/.test(a.levels.join('')) &&
        Array.isArray(a.reviews) && a.paid && typeof a.paid==='object' &&
        Object.keys(a.paid).every(id=>/^[a-f0-9]{32}$/.test(id)) &&
        Object.values(a.paid).every(i=>typeof i==='number' && Number.isInteger(i) && jobs[i]) &&
        /^(?:[01][23][45])?$/.test(a.offers)) memory=a
  } catch { /* Optional storage. */ }
  return {...memory, paid:{...memory.paid}, reviews:[...memory.reviews], levels:[...memory.levels]}
}
function write(a: Account) {
  memory=a
  try { localStorage.setItem(key,JSON.stringify(a)); return true } catch { return false }
}
export const tuition = (levels:Levels) => levels.reduce((v,n)=>v+n*(n+1)/2,0)
export const points = (a:Account) => Object.keys(a.paid).length - tuition(a.levels) - 2*a.reviews.length
export function rotation(a:Account) {
  return [0,2,4].map((base,i)=>{
    const next = a.offers[i] === String(base) ? base+1 : base
    return next===a.last ? base+Number(next===base) : next
  }).join('')
}
export function affordable(a:Account,levels:Levels,review:string) {
  return levels.every((n,i)=>Number.isInteger(n)&&n>=a.levels[i]&&n<=3) &&
    (review==='-' || (levels.every(n=>n===3) && /^[012]$/.test(review))) &&
    tuition(levels)-tuition(a.levels)+(review==='-'?0:2)<=points(a)
}
export function embark(s: State,id:string,owned:number) {
  if (!s.plan || !s.progression || s.simulation) return
  const a=account()
  if (!affordable(a,s.progression.points,s.plan.review)) throw Error('技能点不足')
  a.trained |= owned
  a.levels=[...s.progression.points]
  a.offers=s.plan.offers
  if (s.plan.review!=='-' && !a.reviews.includes(id)) a.reviews.push(id)
  return write(a)
}

export function post(before:State,s:State,id:string) {
  const notes:string[]=[]
  if (!s.plan || s.simulation || !/^[a-f0-9]{32}$/.test(id)) return notes
  const a=account()
  const gained = (f:string)=>has(s,f)&&!has(before,f)
  if (gained('rimSignalVerified')) a.hints|=1
  if (gained('cargoRelease')) a.hints|=2
  skills.forEach((name,i)=>{
    if (gained('trained'+i) && !(a.trained & (1<<i))) {
      a.trained |= 1<<i
      notes.push('通过考核 · '+name+'，下次出航可用')
    }
  })
  if (gained('objective') && !has(s,'settled')) notes.push('委托已完成，待结算')
  if (gained('settled') && !(id in a.paid) && selected(s)!=='-') {
    a.last=+selected(s)
    a.paid[id]=a.last
    notes.push(s.storyGrowth?'剧情完成　<span class=\"gain\">成长点 +1</span>':'委托交账 · 技能点 +1')
  }
  if (notes.length || gained('rimSignalVerified') || gained('cargoRelease')) {
    if (!write(a)) notes.push('成长仅保留在本页')
  }
  return notes
}
