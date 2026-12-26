import type { Action, State } from './model.ts'
import { awaitingDeparture, actionFor, energy, losses, preview } from './journey.ts'
import { tasks } from './logbook.ts'

function relief(s:State) {
  const remedies = tasks(s).filter(t => (t.key === 'l' || t.key === 'r') && t.cost <= energy(s))
    .map(t => '返航日志可选「' + t.label + '」')
  if (s.simulation?.refill && !s.end && s.fuel < 8) remedies.push('模拟可补满燃料与体力')
  return remedies.length ? '。' + remedies.join('。') : ''
}

export function departureHint(s:State, forecast:Action) {
  const net = forecast.fuel ?? 0
  if (!s.fuel || s.fuel + net < 0) return '下一跳｜燃料不足，暂时无法离港' + relief(s)
  return '下一跳｜' + (net < 0 ? '净耗 ' + -net + ' 格' : net ? '净增 ' + net + ' 格' : '净耗 0 格') +
    ' · 预计余油 ' + (s.fuel + net) + ' 格' + relief(s)
}

export function failureHint(s:State) {
  const paid = losses.get(s.history.at(-1)!)
  const prefix = paid ? '本次' + (paid === '未扣资源' ? paid : '代价为' + paid) + '。' : ''
  if (s.end) return prefix + (s.id === 'FAIL-01' ? '应急接管后仍无燃料' :
    s.id === 'FAIL-02' ? '拦截风险达到封锁线' : s.errors >= 3 ? '航向错误累计达到上限' : '遭遇致命事故') + '，航程结束。'
  if (awaitingDeparture(s)) return prefix + '仍可启程，见下方油量。'
  const exits = [...'ABCDRXYZV'].flatMap(key => {
    const a = actionFor(s,key)
    const d = a && preview(s,a)
    return !d || d.ending.startsWith('FAIL') ? [] : [key + (a?.dc ? '（需检定）' : '')]
  })
  const help = relief(s)
  return prefix + (exits.length ? '当前可选 ' + exits.join('、') : help ? '常规行动无法脱困' :
    s.id === 'SOS' ? '燃料耗尽，没有可用救援，本次接管后航程将结束' : '当前行动均会中断航程') + help + '。'
}
