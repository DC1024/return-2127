import assert from 'node:assert/strict'
import { actionFor, code, encounter, ending, preview, replay, step, version } from '../src/journey.ts'
import { has, reachable } from '../src/model.ts'
import { contactDock, contactRecordMarkup } from '../src/firstContact.ts'

const low = '/42/0/0/0/0000024--/B-BCBC-CBB-ACC-BCB-BC-AB-BBC-'
const clear = '/15/0/0/0/0000024--/A-CCC-ABB-AB-BCB-BA-AC-BBA-A'
const markers = '/30/3/7/0/0000024--/B-BDAC-ACC-ABB-ACCB-CCA-BB-CBA-'
const oldVersion = '0.3.14'
// On the isolated feature branch this uses the unchanged 0.3.14 entry path.
// On the integration branch these fixtures are genuine 0.3.15 replay prefixes.
const next = path => version === oldVersion
  ? {...replay(oldVersion + path), nextPreview: true}
  : replay(version + path)

for (const [path, first] of [[low, next(low)], [clear, next(clear)]]) {
  assert.equal(first.id, 'MAIN-02')
  assert.match(encounter(first).body, /本船撤离信标.*可在原位核验/s)
  assert.doesNotMatch(encounter(first).body, /七号泊位|本人已确认|照护方已确认/)
  const prior = replay(oldVersion + path)
  for (const key of 'ABC') {
    const dock = step(first,key)
    assert.equal(dock.id, contactDock)
    assert.equal(dock.station, 8)
    assert(!has(dock, 'signal'))
    assert.match(dock.recap, /校验结果|核.{0,6}偏移量|核过坐标/)
    assert.equal(dock.fuel, first.fuel - Number(key==='C'))
    assert.equal(dock.credits, first.credits)
    assert.equal(dock.stamina, first.stamina)
    assert.equal(dock.traces, first.traces)
    const card = encounter(dock)
    assert.match(card.body, /安全索.*红拉柄.*等待本人确认/s)
    assert.equal(card.options.length, 1)
    assert.equal(actionFor(dock, 'A').text, '确认目的地：地球。')
    assert.equal(preview(dock, actionFor(dock, 'A')).fuel, 2)
    assert.throws(() => step(dock,'B'))
    if (version !== oldVersion) assert.deepEqual(replay(code(dock)), dock)
    const shuttle = step(dock,'A')
    assert.equal(shuttle.id, 'MAIN-03')
    assert(has(shuttle, 'signal'))
    assert.match(shuttle.recap, /本人已确认/)
    assert.equal(shuttle.fuel, dock.fuel+2)
    assert.equal(shuttle.count, dock.count)
    assert.equal(shuttle.history.filter(h=>h.id===contactDock && h.side).length,1)
    const oldShuttle = step(prior,key)
    assert.equal(oldShuttle.id, 'MAIN-03')
    assert.equal(oldShuttle.fuel, shuttle.fuel)
    assert.deepEqual(encounter(shuttle).options, encounter(oldShuttle).options)
    assert.match(encounter(shuttle).body, /没有铭文的录音片.*没有替我拆封/s)
    const earth = step(shuttle,'A')
    assert.equal(earth.end,'earth')
    assert.equal(earth.fuel, shuttle.fuel-1)
    assert.match(ending(earth), /封条还在/)
    if (version !== oldVersion) assert.deepEqual(replay(code(earth)), earth)
  }
}
const edge = next(low)
assert.equal(edge.fuel,1)
assert.equal(step(edge,'C').fuel,0)
assert(!has(edge,'wave') && has(edge,'shape'))
assert.match(encounter(edge).body,/弥禾把纸折了两折/)
const both = next(markers)
assert(has(both,'wave') && has(both,'shape'))
assert.match(encounter(both).body,/间隔一模一样/)
assert.doesNotMatch(encounter(both).body,/弥禾把纸折了两折/)
assert(reachable(edge,'res'))
assert.match(step(edge,'B').recap,/弥禾轻敲翻译簧/)
const isolated = {...next(clear), contacts: [], people: [], flags: []}
const solo = step(isolated,'B')
assert.match(solo.recap,/我把偏移量算了两遍/)
assert.doesNotMatch(solo.recap,/弥禾|周领班|夏岚/)
assert.equal(step(step(solo,'A'),'A').end,'earth')
assert.match(contactRecordMarkup,/照护方已确认/)
assert.doesNotMatch(contactRecordMarkup,/宠物|圈养|七号泊位|弥禾|创造者/)
console.log('PASS first contact: order, A/B/C, costs, solo, last fuel, sole supply, original farewell and old replay')
