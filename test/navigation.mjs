import assert from 'node:assert/strict'
import { code, options, preview, replay, step, difficultyVersion as version } from '../src/journey.ts'
import { done, has, reached } from '../src/model.ts'
import { d20 } from '../src/chance.ts'
import { gainNavigation, navigationActions } from '../src/progression.ts'

const run = (seed, kit, moves) => replay([version, seed, 0, 0, 1, kit, moves].join('/'))
const prefix = 'A-CCA-CBB-AB-AB'
const onward = 'C-BC-BC-'
const tech = run(17, 'F200', prefix)
const plain = run(17, '0002', prefix)
assert.deepEqual(options(plain), options(tech))
assert.deepEqual(Object.keys(navigationActions(plain)), ['Y'])
assert.throws(() => step(plain, 'X'))
for (const kit of ['F222','F001','XX11','']) assert.throws(() => run(17, kit, prefix))
for (const v of ['0.3.2','0.3.3']) {
  const raw = v + '/2127001/0/0/1/C-BC-BCA-CB-AB'
  const old = replay(raw)
  assert.equal(code(old), raw)
  assert.deepEqual(navigationActions(old), {})
  assert.throws(() => replay(raw + 'Y'))
}
for (const [seed, path, success] of [[17,prefix,true],[3,'C-BAC-ABC-BC-B',false]]) {
  for (const [key, kit] of [['X','F200'],['Y','0002']]) {
    const s = run(seed, kit, path)
    const action = navigationActions(s)[key]
    assert.equal(action.dc,11)
    assert.equal(preview({...s,stamina:0}, action), null)
    assert.throws(() => step({...s,stamina:0}, key))
    const after = step(s,key)
    assert.deepEqual(replay(code(after)),after)
    assert.equal(after.stamina,s.stamina-Number(!success))
    assert.equal(has(after,'navEcho'),success && key==='X')
    if (!success || key==='X') {
      assert.equal(done(after,s.id),false)
      assert.equal(reached(after,s.id),-100)
      assert.equal(d20(after),d20(s))
      assert.equal(after.count,s.count)
      assert.deepEqual(options(after),options(s))
      for (const k of ['X','Y']) assert.throws(()=>step(after,k))
      assert.equal(step(after,'C').id,step(s,'C').id)
    }
  }
}
const echo = run(17,'F200',prefix+'X'+onward)
const regular = run(17,'F200',prefix+onward)
assert.deepEqual(echo.history.filter(h=>!h.side), regular.history)
assert.equal(echo.rng,regular.rng)
assert.throws(()=>step(regular,'V'))
const used = step(echo,'V')
assert(!has(used,'navEcho') && !has(used,'cargoRelease'))
assert.equal(used.fuel,echo.fuel)
assert.deepEqual(replay(code(used)),used)
assert.throws(()=>step(used,'V'))
const denied = run(17,'W020',prefix+onward)
const fallback = step(denied,'Z')
assert.equal(fallback.id,'CAR-07')
assert.deepEqual(options(fallback),options(denied))
assert.throws(()=>step(fallback,'Z'))
const sponsor = run(28,'W020','A-CB-ABC-BCA-CAB-ABC-BA-')
const cleared = step({...sponsor,fuel:1},'Z')
assert(has(cleared,'navSponsor'))
assert.equal(cleared.fuel,1)
assert.equal(gainNavigation(sponsor,cleared),'')
const noProof = run(2127001,'0002','A-AB-ABB-BC-CCB--BC-')
assert(has(step(noProof,'B'),'cargoShift'))
assert.equal(gainNavigation(noProof,step(noProof,'B')),'')
assert.equal(run(2127001,'0002',noProof.sequence+'CB-AA').end,'earth')
for (const [path,skill] of [['C-BC-BCA-CB-','F'],['A-BB-ACB-BAA-RCC-C-BB-','W']]) {
  const s = run(2127001,'0002',path)
  assert.equal(gainNavigation(s,step(s,'A')),skill)
  assert.equal(gainNavigation(s,step(s,'C')),'')
}
console.log('PASS navigation, shared attempts, isolated side rolls, old saves and natural echo transfer')

// Identical inputs reach the beacon on all three difficulties. The two
// totals straddle the changed thresholds without altering the die stream.
for (const [seed, path, total] of [[259,'C-BBC-BCA-CA-',10],[4367,'C-BBB-CBB-A-',11]]) {
  for (const difficulty of [0,1,2]) {
    const suffix = '/' + seed + '/0/0/' + difficulty + '/F200/' + path
    const old = replay('0.3.4' + suffix)
    const current = replay(version + suffix)
    assert.deepEqual(options(current), options(old))
    assert.deepEqual(current.history, old.history)
    for (const [s, dc] of [[old,11],[current,10 + difficulty]]) {
      const actions = navigationActions(s)
      assert.equal(actions.X.dc, dc)
      assert.equal(actions.Y.dc, dc)
      const next = step(s,'X')
      assert.equal(has(next,'navEcho'), total >= dc)
      assert(next.recap.includes('掷出 ' + (total - 2) + ' · 需 ≥ ' + dc + ' ·'))
      const raw = (s === old ? '0.3.4' : version) + suffix + 'X'
      assert.equal(code(next), raw)
      assert.deepEqual(replay(raw), next)
    }
  }
}
for (const difficulty of [0,1,2]) {
  for (const [v,dc] of [['0.3.4',11],[version,10+difficulty]]) {
    const port = replay(v + '/17/0/0/1/W020/' + prefix + onward)
    assert.equal(navigationActions({...port,difficulty}).Z.dc,dc)
  }
}
console.log('PASS v0.3.4 fixed DC and current thresholds at totals 10 and 11')
