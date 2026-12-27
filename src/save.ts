import { restoreView, type StationView } from './stationScenes.ts'
import type { NavSkill } from './progression.ts'
import { replay as decodeOld } from './legacy/rules.ts'
import { code, fresh, replay, version, echoRelease, contactRelease, miheLateRelease, miheTrialRelease, stationRelease, stationPreview, iceVersion, feedbackVersion, mobileVersion, firstStoryVersion, manualVersion, difficultyVersion, fixedDCVersion, rimVersion, cargoVersion, miheVersion, previous as diceVersion, rulesVersion } from './journey.ts'
import { version as classic, priorVersion, getSkills, price } from './model.ts'
import type { State } from './model.ts'

export type Save = {
  // Presentation cursor only. Never part of the journey or replay.
  stationView?: StationView
  runId?: string
  awards?: number[]
  game: State
  intro: boolean
  mute: boolean
  day: boolean
  last: string
  owned: number
  migrated: number | null
  imported?: string
  started?: boolean
}
const name = 'return2127.' + version
const previous = 'return2126.0.1.1'
const empty = (): Save => ({
  game: fresh(2127001),
  intro: true,
  started: false,
  mute: false,
  day: false,
  last: '',
  owned: 0,
  migrated: null,
})
// Keep the legacy trace deduction only on historic voyages.
export const balance = (s: Save) => s.game.plan ? s.game.traces : s.game.traces - price * getSkills(s.owned).length
// Starting a voyage freezes its mask even before the first decision.
export const active = (s: Save) => !s.game.end && (!!s.started || s.game.history.length > 0)
const oldMask = (n: number) => (n >= 1 ? 1 : 0) | (n >= 2 ? 2 : 0) | (n >= 4 ? 4 : 0)

export function migrate(text: string, owned?: number): Save {
  const fields = text.trim().split('/')
  const imported = fields[0]
  if (imported === '0.1.1' && fields.length === 4) {
    fields.splice(3, 0, String(oldMask(+fields[2])), '1')
    fields[0] = '0.1.4'
  } else if (!['0.1.2', '0.1.3', '0.1.4'].includes(imported)) throw Error('旧版本不匹配')
  const old = decodeOld(fields.join('/'))
  const mask = owned ?? (imported === '0.1.1' ? oldMask(old.traces) : old.mask)
  if (
    !Number.isInteger(mask) ||
    mask < 0 ||
    mask > 7 ||
    (mask & old.mask) !== old.mask ||
    old.traces < getSkills(mask).length ||
    old.traces > 9999999999
  )
    throw Error('旧档不一致')
  return { ...empty(), imported, migrated: old.traces, owned: mask, game: fresh(2127001, old.traces, mask) }
}
export function canImport(s: Save) {
  return !active(s) && s.migrated === null && s.game.traces === 0 && !s.owned && !s.game.history.length
}
export function importOnce(s: Save, text: string) {
  if (!canImport(s)) throw Error('只能在新版首次选择前迁移一次')
  const legacy = migrate(text)
  Object.assign(s, legacy, { day: s.day, mute: s.mute })
}

function restore(raw: Record<string, unknown>): Save {
  if ((raw.version !== version && raw.version !== echoRelease && raw.version !== contactRelease && raw.version !== miheLateRelease && raw.version !== miheTrialRelease && raw.version !== stationRelease && raw.version !== stationPreview && raw.version !== iceVersion && raw.version !== feedbackVersion && raw.version !== mobileVersion && raw.version !== firstStoryVersion && raw.version !== manualVersion && raw.version !== difficultyVersion && raw.version !== fixedDCVersion && raw.version !== rimVersion && raw.version !== cargoVersion && raw.version !== miheVersion && raw.version !== diceVersion && raw.version !== classic && raw.version !== priorVersion) ||
      typeof raw.code !== 'string' || !raw.code.startsWith(raw.version + '/')) throw Error()
  const game = replay(raw.code)
  const owned = raw.owned
  if (
    typeof owned !== 'number' ||
    !Number.isInteger(owned) ||
    owned < 0 ||
    owned > 7 ||
    (owned & game.mask) !== game.mask ||
    (!game.plan && getSkills(owned).length > game.traces)
  )
    throw Error()
  const imported = ['0.1.1', '0.1.2', '0.1.3', '0.1.4'].find((x) => x === raw.imported)
  return {
    game,
    stationView: restoreView(raw.stationView,game) ??
      (raw.pumpDeferred===true && game.id==='EXL-04' && game.station===3 ? {station:3,hidden:['i0','i1']} : undefined),
    runId: typeof raw.runId === 'string' && /^[a-f0-9]{32}$/.test(raw.runId) ? raw.runId : undefined,
    awards: Array.isArray(raw.awards) ? raw.awards.filter(i => Number.isInteger(i) && i >= 0 && i < 7) : [],
    owned,
    // Old files opened on the intro automatically. A dismissed intro or any
    // settled event signals an existing run; untouched intros had no lock.
    started: raw.started === true || (raw.started === undefined && (raw.intro === false || raw.fixed === true)),
    intro: !!raw.intro && !game.history.length,
    mute: !!raw.mute,
    day: !!raw.day,
    imported,
    migrated: imported && typeof raw.migrated === 'number' ? raw.migrated : null,
    last: typeof raw.last === 'string' ? raw.last : '',
  }
}
export type SaveIssue = '' | 'conflict' | 'damaged' | 'read' | 'write'
let lastWritten: string | null = null
let protectedBy: 'damaged' | 'read' | '' = ''

// A failed initial read must never become permission to write an empty slot.
// Only a fresh read (normally a reload) can release this protection.
export function slotIssue(): SaveIssue {
  if (protectedBy) return protectedBy
  let value: string | null
  try { value = localStorage.getItem(name) } catch { return 'read' }
  if (value === lastWritten) return ''
  if (value !== null) {
    try { restore(JSON.parse(value)) } catch { return 'damaged' }
  }
  return 'conflict'
}
export const currentSlot = () => !slotIssue()
export const temporarySession = () => protectedBy === 'read'
function loadSlot(key:string) {
  try { return localStorage.getItem(key) }
  catch (error) { protectedBy = 'read'; throw error }
}
export function read(): Save {
  protectedBy = ''
  lastWritten = null
  try {
    lastWritten = loadSlot(name)
    if (lastWritten !== null) return restore(JSON.parse(lastWritten))
    for (const v of [echoRelease, contactRelease, miheLateRelease, miheTrialRelease, stationRelease, stationPreview, iceVersion, feedbackVersion, mobileVersion, firstStoryVersion, manualVersion, difficultyVersion, fixedDCVersion, rimVersion, cargoVersion, miheVersion, diceVersion, classic, priorVersion]) {
      const value = loadSlot('return2127.' + v)
      if (value === null) continue
      const restored = restore(JSON.parse(value))
      const g = restored.game
      if (!g.sequence && !active(restored)) restored.game = fresh(g.seed, g.start, restored.owned, g.difficulty)
      return restored
    }
    for (const key of ['return2127.0.1.4', 'return2127.0.1.3', 'return2126.0.1.2', previous]) {
      const value = loadSlot(key)
      if (value === null) continue
      const old = JSON.parse(value)
      if (!key.endsWith(old.version) || !old.code.startsWith(old.version + '/')) throw Error()
      const grant = migrate(old.code, old.owned)
      if (old.version === '0.1.1' && grant.migrated !== old.traces) throw Error()
      if (grant.migrated) return { ...grant, day: !!old.day, mute: !!old.mute }
    }
  } catch {
    if (!protectedBy) protectedBy = 'damaged'
  }
  return empty()
}
export function save(s: Save) {
  return !s.game.simulation && !trySave(s)
}
export function trySave(s: Save): SaveIssue {
  if (s.game.simulation) return 'write'
  const issue = slotIssue()
  if (issue) return issue
  try {
    const text = JSON.stringify({
      stationView: s.stationView,
      runId: s.runId,
      awards: s.awards,
      version: rulesVersion(s.game),
      code: code(s.game),
      intro: s.intro,
      mute: s.mute,
      day: s.day,
      last: s.last,
      owned: s.owned,
      migrated: s.migrated,
      imported: s.imported,
      started: active(s),
    })
    localStorage.setItem(name, text)
    lastWritten = text
    return ''
  } catch {
    return 'write'
  }
}

// Meta-progression is not in the voyage save or replay. Union writes avoid
// dropping an unlock made by the other tab; malformed data grants nothing.
const catalogKey = 'return2127.navigation.v1'
const sessionCatalog = new Set<NavSkill>()
export function navigationCatalog(): Set<NavSkill> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(catalogKey) ?? '[]')
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === 'F' || item === 'W' || item === 'E') sessionCatalog.add(item)
      }
    }
  } catch { /* Storage optional, and local unlocks remain usable in this tab. */ }
  return new Set(sessionCatalog)
}
export function unlockNavigation(skill: NavSkill): { isNew: boolean; stored: boolean } {
  const current = navigationCatalog()
  if (current.has(skill)) return { isNew: false, stored: true }
  sessionCatalog.add(skill)
  current.add(skill)
  try {
    localStorage.setItem(catalogKey, JSON.stringify([...current].sort()))
    return { isNew: true, stored: true }
  } catch { return { isNew: true, stored: false } }
}
