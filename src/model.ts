import type { Loadout } from './progression.ts'

export const version = '0.2.2'
export const priorVersion = '0.2.0' // shared by 0.2.0 and 0.2.1
export const levels = [
  { name: '轻松', fuel: 5, credits: 3, job: 1, coil: 2, repair: 3 },
  { name: '标准', fuel: 4, credits: 2, job: 0, coil: 1, repair: 2 },
  { name: '艰难', fuel: 3, credits: 1, job: -1, coil: 1, repair: 1 },
] as const
export type Difficulty = 0 | 1 | 2
export const routes = { res: '流亡船队', frt: '补给货船', rim: '边境维修船' }
export const people = { res: '弥禾', frt: '周领班', rim: '夏岚' }
export type Route = keyof typeof routes
export const places = [
  '殖民地航港',
  '环带中转站',
  '白栈港',
  '外环矿站',
  '冰环暗区',
  '赤苔中继坞',
  '双星走廊',
  '最后的转运港',
  '星图外缘',
  '地球',
]
export const silentRoute = { skipped: 7, destination: 8 } as const
export const shortcutFor = (a: Action) => a.flags?.includes('shortcut') ? silentRoute : undefined
export const stationName = (i: number) => '第 ' + i + ' 站「' + places[i] + '」'
export const skills = ['航港调度', '简易维修', '盲区导航']
export const price = 1
export const learned = (mask: number, i: number) => !!(mask & (1 << i))
export const getSkills = (mask: number) => skills.filter((_, i) => learned(mask, i))
export type Portrait = Route | 'self' | 'ai' | 'radio'
export type Scene = 'port' | 'dock' | 'night' | 'earth' | 'dark'
export type Follow = {
  id: string
  at: number
  until: number
  rank: number
  where: number[]
  need?: string
  link?: Route
}
export type Action = {
  attribute?: 0 | 1 | 2
  side?: true | boolean
  stay?: true | boolean
  stamina?: number
  dc?: number
  miss?: Action
  blocked?: string
  fatal?: boolean
  text: string
  result: string
  fuel?: number
  money?: number
  board?: Route
  meet?: Route
  flags?: string[]
  remove?: string[]
  skill?: number
  threat?: number
  error?: boolean
  follow?: Follow
  trace?: boolean
  redeem?: string
}
export type Card = {
  title: string
  body: string
  face: Portrait
  who: string
  scene: Scene
  options: Action[]
}
export type State = {
  explicitContracts?: true // 0.3.17 onward. Frozen per voyage, including restored saves.
  echoRecorder?: true // Rules 0.3.16 onward
  nextPreview?: true // Rules 0.3.15 onward
  miheLateEntry?: true // Rules 0.3.14 onward
  miheExpansion?: true // Rules 0.3.13 onward
  miheArc?: true // Rules 0.3.1 onward
  cargoArc?: true // Rules 0.3.2 onward
  rimArc?: true // Rules 0.3.3 onward
  progression?: Loadout // Rules 0.3.4 onward
  mobilePreview?: boolean
  feedbackPreview?: boolean
  icePreview?: boolean
  originalStory?: boolean
  stationChoices?: true
  storyGrowth?: boolean
  plan?: import('./logbook.ts').Plan
  simulation?: import('./simulation.ts').Simulation
  fixedNavigationDC?: true // Keep v0.3.4 rolls on resumed voyages and replays.
  stamina?: number // absent while decoding v0.2
  upgradedAt?: number
  seed: number
  rng: number
  start: number
  mask: number
  difficulty: Difficulty
  traces: number
  station: number
  route: Route | null
  fuel: number
  credits: number
  id: string
  end: '' | 'earth' | 'lost'
  flags: string[]
  people: Route[]
  contacts: Route[]
  queue: Follow[]
  count: number
  sequence: string
  legacySteps?: number // only completed inputs before an upgrade
  threat: number
  errors: number
  pendingLeg: boolean
  recap: string
  overload: number
  history: {
    id: string
    title: string
    key: string
    action: string
    result: string
    station: number
    arrival?: number
    route: Route | null
    fuel: number
    credits: number
    stamina?: number
    side?: true
    cause: string
  }[]
}
export const has = (s: State, f: string) => s.flags.includes(f)
export const done = (s: State, id: string) => s.history.some((h) => !h.side && h.id === id)
export const reached = (s: State, id: string) => s.history.find((h) => !h.side && h.id === id)?.station ?? -100
export const reachable = (s: State, r: Route) => s.people.includes(r) && s.contacts.includes(r)
export const port = (s: State) => [1, 2, 3, 5, 7].includes(s.station)
export const debtNames: Record<string, string> = {
  quota: '未清燃料配额',
  labor: '劳务欠条',
  loan: '高息债单',
  breach: '货主违约账',
  glue: '密封胶工料款',
}
export const debt = (s: State) => Object.keys(debtNames).filter((k) => has(s, k))
export const shipment = (s: State) => {
  const gap = s.station - reached(s, 'RES-10')
  if (has(s, 'drift') && s.station === reached(s, 'SPC-05') + 1) return ''
  if (has(s, 'redirect') && s.station !== 7) return ''
  if (![5, 7].includes(s.station)) return ''
  if (has(s, 'box') && (gap === 3 || (has(s, 'redirect') && s.station === 7))) return 'box'
  if (has(s, 'pin') && (gap <= 3 || (has(s, 'redirect') && s.station === 7))) return 'pin'
  return ''
}
export const payable = (s: State) =>
  debt(s).filter((k) => {
    const n = s.station - reached(s, k === 'quota' ? 'RES-01' : 'RES-09')
    return ['labor', 'loan', 'quota'].includes(k) && n >= 2 && n <= 4
  })
export const dream = (s: State) => (Math.imul(s.seed ^ 0x25a1, 2654435761) >>> 0) % 64 === 0

export const signalTrial = (s: State) => s.storyGrowth && !s.originalStory && !s.mobilePreview &&
  !s.feedbackPreview && (s.id === 'FRT-03' || s.id === 'FRT-05')
