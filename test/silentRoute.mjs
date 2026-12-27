import assert from 'node:assert/strict'
import { actionFor, code, depart, preview, replay, step } from '../src/journey.ts'
import { has, shortcutFor } from '../src/model.ts'
import { read, save } from '../src/save.ts'

const slots = new Map()
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: key => slots.get(key) ?? null,
  setItem: (key, value) => slots.set(key, value),
} })

// Outcomes captured on the original echo-recorder build. Reading the route
// must not roll the check, change the event bag or consume the choice.
for (const [seed, path, rng, won] of [
  [7, 'A-ABB-BAC-CAA-BBB-B-R', 1135788953, true],
  [42, 'A-ABB-BAC-CAB-RBC-B-A', 3599190471, false],
]) {
  for (const version of ['0.3.15', '0.3.16', '0.3.17']) {
    const raw = version + '/' + seed + '/0/4/1/0000024--/' + path
    slots.clear()
    slots.set('return2127.' + version, JSON.stringify({ version, code: raw, owned: 4, started: true }))
    const data = read()
    const s = data.game
    assert.equal(s.id, 'SPC-06')
    const dropped = s.history.some(h=>h.id==='CAR-05' && h.key==='B')
    assert.equal(dropped,seed===7)
    assert.equal(s.fuel, version==='0.3.17' && dropped ? 5 : 3)
    assert.equal(s.station, 6)
    assert.equal(code(s), raw)
    assert.equal(actionFor(replay(raw.replace('/0/4/', '/0/0/')), 'D'), undefined)
    const original = structuredClone(s)
    const a = actionFor(s, 'D')
    for (const flags of [s.flags, [...s.flags, 'navEcho', 'cargoWeights']]) {
      const option = actionFor({ ...s, flags }, 'D')
      assert.deepEqual(shortcutFor(option), { skipped: 7, destination: 8 })
      assert.equal(shortcutFor(option.miss), undefined)
      assert.equal(option.dc, 5)
      assert.equal(preview(s, option).stamina, -1)
    }
    for (const key of 'ABC') assert.equal(shortcutFor(actionFor(s, key)), undefined)
    assert.deepEqual(s, original)
    assert.equal(a.dc, 5)
    const n = step(s, 'D')
    assert.equal(code(n), raw + 'D')
    assert.equal(n.rng, rng)
    assert.equal(n.station, won ? 8 : 6)
    assert.equal(has(n, 'skipped'), won)
    assert.equal(n.fuel, s.fuel - Number(!won))
    assert.equal(n.stamina, s.stamina - 1)
    assert.equal(n.credits, s.credits)
    assert.equal(n.traces, s.traces)
    assert.match(n.recap, won ? /掷出 12 .*成功。.*静默航路直达第 8 站.*略过了第 7 站/ : /掷出 4 .*失败。.*没走成捷径.*耗掉一格油/)
    assert.deepEqual(replay(code(n)), n)
    assert(save({ ...data, game: n }))
    assert.deepEqual(read().game, n)
    const normal = depart(step(s, 'A'))
    assert.equal(normal.station, 7)
    assert.equal(has(normal, 'skipped'), false)
    assert.equal(normal.id, 'CAR-07')
    if (!won) assert.equal(depart(n).station, 7)
  }
}
console.log('PASS silent route: old saves, replay, navigation, RNG, costs, skipped and normal stops')
