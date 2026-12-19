import assert from 'node:assert/strict'
import { code, encounter, ending, fresh, preview, replay, step, rimVersion as version } from '../src/journey.ts'
import { has } from '../src/model.ts'

const paths = [
  {
    prep: 'B', observation: 'FRT-05', proof: 'rimSignalVerified', relay: 'rimSignalShared',
    label: '错引导警告', callback: '有人肯等正确的那一盏',
    sequence: 'C-BC-BCA-CB-ABB-BC-AR-C-CBC',
  },
  {
    prep: 'A', observation: 'FRT-06', proof: 'rimTideVerified', relay: 'rimTideShared',
    label: '实测潮窗', callback: '够一艘船，也就够了',
    sequence: 'C-BB-ACB-AB-CCC-CC-AC-B-CBA',
  },
]
for (const {prep, observation, proof, relay, label, callback, sequence} of paths) {
  const prefix = version + '/2127001/0/0/1/'
  const raw = prefix + sequence
  const result = replay(raw)
  assert.equal(result.end, 'earth')
  assert.equal(code(result), raw)
  assert(result.history.some(h => h.id === 'FRT-02' && h.key === prep))
  assert(has(result, proof) && has(result, relay))
  assert(ending(result).includes(callback) && ending(result).includes('父亲的一段录音') && ending(result).includes('封条还在'))

  const beforeObservation = Array.from({ length: sequence.length }, (_, n) => replay(prefix + sequence.slice(0, n)))
    .find(s => s.id === observation)
  assert(beforeObservation)
  const a = encounter(beforeObservation).options[0]
  const delta = preview(beforeObservation, a)
  assert.equal(delta?.fuel, 0)
  assert.equal(delta?.stamina, prep === 'A' ? -1 : 0)
  assert.equal(a.dc, undefined)
  const verified = step(beforeObservation, 'A')
  assert(has(verified, proof))
  assert(!has(beforeObservation, proof))
  assert(!has(step(beforeObservation, 'C'), proof))
  assert(!encounter({ ...beforeObservation, route: 'frt' }).options[0].flags?.includes(proof))
  assert(!encounter({ ...beforeObservation, contacts: [] }).options[0].flags?.includes(proof))

  const past = replay('0.3.2/' + code(beforeObservation).split('/').slice(1).join('/'))
  assert(!past.rimArc)
  assert.equal(code(past).split('/')[0], '0.3.2')
  assert(!encounter(past).options[0].flags?.includes(proof))
  assert.notEqual(encounter(past).options[0].fuel, 0)

  if (prep === 'B') {
    const ice = { ...beforeObservation, id: 'FRT-03' }
    assert.equal(encounter(ice).options[0].fuel, undefined)
    assert(encounter(ice).options[0].flags?.includes(proof))
    assert(!encounter({ ...ice, flags: [...ice.flags, proof] }).options[0].flags?.includes(proof))
  }

  const split = sequence.length - 3
  const atRelay = replay(prefix + sequence.slice(0, split))
  assert.equal(atRelay.id, 'FRT-08')
  assert(encounter(atRelay).options[2].text.includes(label))
  assert(!encounter({ ...atRelay, flags: atRelay.flags.filter(f => f !== proof) }).options[2].text.includes(label))
  const local = step(atRelay, 'C')
  const reserve = step(atRelay, 'B')
  assert(has(local, relay) && !has(reserve, relay))
  assert.equal(local.fuel, atRelay.fuel)
  assert.equal(reserve.fuel - local.fuel, 3)
  assert(!ending(replay(code(reserve) + sequence.slice(-2))).includes(callback))
  assert(!fresh(2127001, result.traces).flags.some(f => f.startsWith('rim')))
}
console.log('PASS rim calibration branches, crew gating, observation trade-offs, public relay and original 0.3.2 options')
