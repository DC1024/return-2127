import assert from 'node:assert/strict'
import { code, replay } from '../src/journey.ts'
import { report } from '../src/report.ts'
import { reportCargoCause } from '../src/reportCauses.ts'

const path = '0.3.14/2127001/0/0/1/0000024--/'
const port = 'A-BB-ACB-BAA-RCC-C-BB-'
const cases = [
  [port + 'AC-BA', 'earth', /工票/, /只结了自己的床位费/, /回执|货单/],
  [port + 'BC-BA', 'earth', /冷库复检/, /签收和移交次序/, /工票|货损从/],
  [port + 'CC-BA', 'earth', /工票/, /接了偏港转运单抵账，没有用这份凭据/, /放行单|更正联/],
  ['A-CA-CCB-BC-CCB--BC-BB-B', 'lost', /冷库复检/, /签收和移交次序/, /重量底联|货损从/],
  ['A-CA-CBB-AC-CAB-B-BRC-BC-CC', 'earth', /重量底联/, /货损从你的配载工时里划掉/, /冷库|工票/],
  ['A-CB-BBB-C-BCC-A-AB-BC-BCB', 'earth', /重量底联/, /货损从你的配载工时里划掉/, /冷库|工票/],
  ['A-BB-ACB-BAA-BBB-A-ABC-RB-B', 'lost', /工票/, /撤掉了联运预订，这份凭据没有提交/, /放行单|更正联/],
  ['A-BB-ACB-BAA-AAA', 'lost', /工票/, /航程中断前，这份凭据没有用上/, /转运港|放行单/],
]
for (const [moves, end, pick, outcome, hidden] of cases) {
  const s = replay(path + moves)
  assert.equal(s.end,end)
  const cause = reportCargoCause(s)
  assert.match(cause.choice,pick)
  assert.match(cause.consequence,outcome)
  assert.doesNotMatch(cause.choice + cause.consequence,hidden)
  assert.deepEqual(reportCargoCause(replay(code(s))),cause)
  const result = report(s,0,/d20/, '普通')
  assert.equal((result.match(/class="report-cause"/g) ?? []).length,1)
  assert(result.indexOf('</h1>') < result.indexOf('class="report-cause"'))
  assert(result.indexOf('class="report-cause"') < result.indexOf('<dl>'))
}
assert.equal(reportCargoCause(replay(path + port)),undefined) // no previewing a future counter trip
assert.equal(reportCargoCause(replay(path + 'A-AB-ABB-BC-CCB--BC-CB-AA')),undefined)
assert.equal(reportCargoCause(replay('0.3.1/2127001/0/0/1/A-CB-AAA-BA-RBB--CA-CC-AA')),undefined)
const both = replay(path + 'A-CA-CCB-BC-CCB--BC-BB-B')
assert(both.flags.includes('cargoWeights') && both.flags.includes('cargoReceipt'))
assert(both.flags.includes('cargoTransfer') && !both.flags.includes('cargoCorrection'))
const older = replay('0.3.12/2127001/0/0/1/0000024--/' + port + 'AC-BA')
assert.match(reportCargoCause(older).consequence,/只结了自己的床位费/)
assert.match(code(older),/^0.3.12\//)
console.log('PASS cargo report: actual receipt use after ship change, unfulfilled, skipped, failed, no event result leakage and old replay')
