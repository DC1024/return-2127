import assert from 'node:assert/strict'
import { unavailableReasons } from '../src/actionAvailability.ts'
import { actionFor, energy, preview, replay, step } from '../src/journey.ts'

const at = (path) => replay('0.3.14/2/0/0/1/0000024--/' + path)
const empty = at('A-B')
const a = actionFor(empty, 'A')
const b = actionFor(empty, 'B')
assert.equal(empty.id, 'RES-03')
assert.equal(preview(empty, a), null)
assert.equal(preview(empty, b), null)
assert.deepEqual(unavailableReasons(empty, a), ['信用点不足（缺 2 点）'])
assert.deepEqual(unavailableReasons(empty, b), ['信用点不足（缺 1 点）'])
assert.deepEqual(unavailableReasons({...empty, stamina: 0}, b), ['体力不足（缺 1 点）', '信用点不足（缺 1 点）'])
assert.deepEqual(unavailableReasons({...empty, fuel: 1}, {...a, fuel: -3}), ['燃料不足（缺 2 格）', '信用点不足（缺 2 点）'])
assert.deepEqual(unavailableReasons({...empty, stamina: 0}, {...a, attribute: 0, miss: {...a, stamina: -2}}),
  ['体力不足（缺 2 点）', '信用点不足（缺 2 点）'])
assert.deepEqual(unavailableReasons(empty, {...a, blocked: '无供应'}), ['无供应'])
assert.deepEqual(unavailableReasons(empty, {...a, redeem: 'box'}), ['缺少可核销的凭证'])

const enough = at('A-A')
assert(preview(enough, actionFor(enough, 'B')))
const failed = step(enough, 'B')
assert.match(failed.recap, /失败。接头堵了/)
assert.equal(failed.credits, enough.credits - 1)
assert.equal(energy(failed), energy(enough) - 1)
assert.equal(failed.fuel, enough.fuel)
console.log('PASS exact resource shortfalls, unmet prerequisites and unchanged check costs')
