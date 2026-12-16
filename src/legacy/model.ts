export const version = '0.1.4'
export const levels = [
  { name: '轻松', fuel: 5, credits: 3, job: 1, coil: 2, repair: 3 },
  { name: '标准', fuel: 4, credits: 2, job: 0, coil: 1, repair: 2 },
  { name: '艰难', fuel: 3, credits: 1, job: -1, coil: 1, repair: 1 },
] as const
export type Difficulty = 0 | 1 | 2
export const routes = { res: '流亡船队', frt: '补给货船', rim: '边境维修船' }
export const people = { res: '弥禾', frt: '周领班', rim: '夏岚' }
export type Route = keyof typeof routes
export const places = ['殖民地航港', '环带中转站', '白栈港', '长夜浮标', '地球']
export const skills = ['航港调度', '简易维修', '盲区导航']
export const price = 1
export const learned = (mask: number, index: number) => (mask & (1 << index)) !== 0
export const getSkills = (mask: number) => skills.filter((_, i) => learned(mask, i))
export type ID =
  | 'trust'
  | 'beds'
  | 'call'
  | 'freight'
  | 'rim'
  | 'echo'
  | 'archive'
  | 'supply'
  | 'cross'
  | 'rescue'
  | 'signal'
  | 'fare'
export type Flag = 'paper' | 'help' | 'old' | 'trace' | 'paid' | 'stub' | 'met' | 'lit' | 'relay' | 'gift'
export type RecordLine = {
  id: ID
  title: string
  key: string
  action: string
  result: string
  station: number
  route: Route | null
  fuel: number
  credits: number
}
// Absolute station window, inclusive. Only a designated lead-in precedes signal.
export type Follow = {
  id: Exclude<ID, 'trust' | 'signal' | 'fare' | 'rescue' | 'cross'>
  at: number
  until?: number
  rank: number
  stations?: readonly number[]
  routes?: readonly Route[]
  requires?: readonly Flag[]
  contact?: Route
  beforeSignal?: boolean
}
export type State = {
  difficulty: Difficulty
  seed: number
  rng: number
  // Lifetime earnings at embarkation and the immutable set of skills for this run.
  start: number
  mask: number
  traces: number
  station: number
  route: Route | null
  fuel: number
  credits: number
  people: Route[]
  contacts: Route[]
  pendingLeg?: true
  flags: Flag[]
  queue: Follow[]
  history: RecordLine[]
  id: ID
  end: '' | 'lost' | 'earth'
}
export type Action = {
  text: string
  result: string
  fuel?: number
  money?: number
  leg?: boolean
  board?: Route
  meet?: Route
  connect?: Route
  disconnect?: Route
  flags?: Flag[]
  follow?: Follow | readonly Follow[]
  skill?: number
  redeem?: boolean
}
export type Portrait = Route | 'self' | 'ai' | 'radio'
export type Scene = 'port' | 'dock' | 'night' | 'earth' | 'dark'
export type Card = {
  title: string
  who: string
  face: Portrait
  body: string
  scene: Scene
  options: [Action, Action, Action, Action?]
}
export const has = (s: State, f: Flag) => s.flags.includes(f)
export const voucher = (s: State) => has(s, 'stub') && !has(s, 'paid')

export const reachable = (s: State, r: Route) => s.people.includes(r) && s.contacts.includes(r)
