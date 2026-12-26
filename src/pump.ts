import {has, reachable} from './model.ts'
import type {State} from './model.ts'

// Use the committed arrival. No new card, contact, draw or reward.
export function receivePumpNews(s:State) {
  if (!s.explicitContracts || s.id==='SOS' || s.end || ![5,7].includes(s.station)) return
  const entry=s.history.at(-1)
  if (!entry || entry.arrival!==s.station || has(s,'pumpReply') || has(s,'waterReply')) return
  const work=s.history.find(h=>h.id==='LOG' && ['i','j',':iC',':iD'].includes(h.key))
  if (!work || work.station+2!==s.station) return
  const shared=work.key===':iC' && has(s,'local:iC')
  if (!shared && !(work.station===3 && has(s,'repairExam') && has(s,'restoredPump') && reachable(s,'rim'))) return
  const line=shared
    ? '修理坞寄来一张照片。那只替换阀上还留着我的铅笔记号。供水机旁，一排水壶都灌满了。'
    : '夏岚发来一段机房录音。循环泵转得很稳，快放完时，有人拧开了水龙头。'
  s.flags.push(shared?'waterReply':'pumpReply')
  s.recap+='\n'+line
  entry.result+=' '+line
}
