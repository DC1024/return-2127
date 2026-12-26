import assert from 'node:assert/strict'
import { actionFor, code, depart, fresh, preview, replay, step, version } from '../src/journey.ts'
import { has } from '../src/model.ts'
import { emptyKit, initialPlan, packPlan, parsePlan } from '../src/logbook.ts'
import { navigationActions } from '../src/progression.ts'
import { navigationD20 } from '../src/chance.ts'
import { earned } from '../src/achievements.ts'
import { records } from '../src/evidence.ts'

const kit = equipped => ({ ...emptyKit(), equipped })
const play = (s, moves) => {
  for (const key of moves) {
    s = key === '-' ? depart(s) : step(s, key)
    assert.deepEqual(replay(code(s)), s)
  }
  return s
}
const balances = s => [s.fuel, s.stamina, s.credits, s.traces, s.errors, s.threat]
const flag = (s, f) => assert(has(s, f), f + ' missing at ' + s.id)
const old = '0.3.15'
const current = '0.3.17'
assert.equal(version, current)
for (const id of ['', 'F', 'W', 'E']) {
  const raw = packPlan(kit(id), initialPlan())
  assert.equal(raw.length, 9)
  assert.deepEqual(parsePlan(raw), {kit:kit(id), plan:initialPlan()})
  assert.deepEqual(replay(code(fresh(47,0,0,1,kit(id)))).progression, kit(id))
}
for (const bad of ['Q000024--','E400024--','E000024-','E000024---','E000024-0','E0000240-','E0000241-','E000135--'])
  assert.throws(() => replay(current + '/47/0/0/1/' + bad + '/'))
assert.equal(parsePlan('E333024-2').plan.review, '2')
assert.throws(() => fresh(47,0,0,1,kit('E'),initialPlan(),false))
for (let v=6; v<=15; v++) assert.throws(() => replay('0.3.'+v+'/47/0/0/1/E000024--/'))

const startF = fresh(35,0,0,1,kit('F'))
const beaconF = play(startF, 'A-CB-CAB-BAC-B')
assert.equal(beaconF.id, 'FRT-04')
flag(beaconF, 'cargoWeights')
assert.equal(navigationD20(beaconF), 18)
const proofF = play(beaconF, 'X')
flag(proofF, 'navEcho')
assert.equal(proofF.id, 'FRT-04')
assert.throws(() => step(proofF, 'Y'))
const portF = play(proofF, 'CB-BA-AA-')
const usedF = play(portF, 'V')
assert.deepEqual(earned(portF, usedF), [5])
const homeF = play(usedF, 'C-BAAA')
assert.equal(homeF.end, 'earth')
assert.equal(homeF.traces, 1)
const historic = code(homeF).replace(current,old)
assert.equal(code(replay(historic)),historic)
assert(replay(historic).nextPreview && !replay(historic).echoRecorder)
const unfiled = play(portF, 'CC-BAAA')
assert.equal(unfiled.end, 'earth')
assert(!has(unfiled,'navEchoUsed'))
const lost = play(proofF, 'CB-BB-BB-VB-C')
flag(lost, 'navEchoUsed')
assert.equal(lost.end, 'lost')

const route = 'A-CAC-CBC-ABB-'
const approach = 'BC-BA-BA-'
const beacon = id => play(fresh(47,homeF.traces,0,1,kit(id)),route)
const e = beacon('E')
assert.equal(e.id,'FRT-04')
assert.equal(e.route,'rim')
assert.equal(e.stamina,1)
assert.equal(navigationD20(e),16)
assert.deepEqual(Object.keys(navigationActions(e)),['Y'])
assert.throws(() => step(e,'X'))
assert.throws(() => step(e,'V'))
assert.throws(() => step({...e,stamina:0},'Y'))
assert.equal(preview({...e,stamina:0},actionFor(e,'Y')),null)
for (const blocked of [{route:'frt'},{contacts:[]},{pendingLeg:true},{fuel:0}])
  assert(!navigationActions({...e,...blocked}).Y)
const proof = play(e,'Y')
assert.equal(proof.id, 'FRT-03')
for (const f of ['navEcho','navEVA','navDistressTried']) flag(proof, f)
assert.match(records(proof).join(),/有效，可在转运港/)
for (const id of ['', 'F', 'W']) {
  const other = beacon(id)
  assert.equal(navigationD20(other),navigationD20(e))
  assert.equal(actionFor(other,'Y').dc,actionFor(e,'Y').dc)
  assert.deepEqual(actionFor(other,'Y').miss, actionFor(e,'Y').miss)
  const regular = play(other,'Y')
  assert.deepEqual(balances(regular),balances(proof))
  assert.equal(regular.rng, proof.rng)
  flag(regular,'navEVA')
  assert(!has(regular,'navEcho'))
  assert.throws(() => step(play(regular,approach),'V'))
}
const port = play(proof,approach)
assert.equal(port.id,'CAR-07')
assert(!actionFor(port,'V').dc)
const used = play(port,'V')
assert.deepEqual(balances(used),balances(port))
flag(used,'navEchoUsed')
assert.match(records(used).join(),/已核验，记录已交出/)
for (const f of ['navEcho','cargoRelease','cargoTransfer','cargoCorrection','signed','settled']) assert(!has(used,f))
assert.throws(() => step(used,'V'))
assert.throws(() => replay(code(used)+'V'))
assert.throws(() => step({...port, flags:[...port.flags,'navEchoUsed']},'V'))
assert.equal(play(used,'-BAAA').end,'earth')
const low = play(fresh(3,1,0,1,kit('E')),'C-BAC-ABC-BC-B')
assert.equal(navigationD20(low),4)
const failed = play(low,'Y')
assert.equal(failed.id,'FRT-04')
assert.equal(failed.stamina, low.stamina-1)
flag(failed,'navDistressTried')
assert(!has(failed,'navEcho') && !has(failed,'navEVA'))
for (const key of 'XYV') assert.throws(() => step(failed,key))
const sim = step({...e,simulation:{pass:true,refill:false}},'Y')
assert(!has(sim,'navEcho'))
assert.throws(() => code(sim))
for (const v of ['0.3.4','0.3.5']) {
  const raw = v+'/47/0/0/1/E002/'+route+'Y'+approach
  const state = replay(raw)
  assert.equal(code(state),raw)
  assert.equal(state.progression.equipped,'E')
  flag(state,'navEVA')
  assert(!has(state,'navEcho'))
  assert.throws(() => step(state,'V'))
}
console.log('PASS echo recorder: seed 35 X/V, seed 47 Y/V, failure, no handoff, loss, simulation, 4/9-character replay')

// Isolate browser sessions while retaining only their simulated persisted values.
const storage = new Map()
globalThis.localStorage = {
  getItem: k => storage.get(k) ?? null,
  setItem: (k,v) => storage.set(k,v)
}
let session = 0
const open = () => import('../src/save.ts?session=' + (++session))
const catalog = 'return2127.navigation.v1'
storage.set('return2127.achievement.5','1')
for (const malformed of ['bad','{}','["Q",5]','[]']) {
  storage.set(catalog,malformed)
  assert.equal((await open()).navigationCatalog().size,0)
}
storage.set(catalog,'["E","F","E","?"]')
const restored = await open()
assert.deepEqual([...restored.navigationCatalog()].sort(),['E','F'])
restored.unlockNavigation('W')
assert.equal(storage.get(catalog),'["E","F","W"]')
storage.clear()
const slot = 'return2127.'+version
const priorSlot = 'return2127.'+old
const prior = JSON.stringify({version:old,code:code(portF).replace(current,old),owned:0,started:true})
storage.set(priorSlot,prior)
const a = await open()
const data = a.read()
assert.equal(data.game.id,'CAR-07')
assert(a.save(data))
assert.equal(JSON.parse(storage.get(slot)).version,old)
assert.equal(storage.get(priorSlot),prior)
assert.equal(code((await open()).read().game),JSON.parse(prior).code)
for (const game of [e,proof,port,used]) {
  const b = await open()
  const data = b.read()
  data.game = game
  assert(b.save(data))
  assert.deepEqual((await open()).read().game,game)
  assert(!storage.has(catalog))
}
storage.set(slot,'invalid')
const c = await open()
assert(!c.save(c.read()))
assert.equal(storage.get(slot),'invalid')
console.log('PASS echo catalog recovery, migrated active save, E resumes without local unlock, corrupt-slot protection')
