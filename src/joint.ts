import { has, reachable } from './model.ts'
import type { State } from './model.ts'

// Attach replies to arrivals already committed by the ordinary scheduler.
export function receiveJoint(s: State) {
  if (!has(s,'joint')) return
  const freight = s.station === 5
  if (!freight && s.station !== 7) return
  const flag = freight ? 'freightSigned' : 'shuttleSigned'
  if (has(s,flag) || !reachable(s,freight ? 'frt' : 'res')) return
  const line = freight
    ? '周领班从赤苔坞的公频回传了半张回执。「那天我先收了吊臂，给后面的小艇留了一截绿灯。」货船一栏盖着他的章。'
    : '最后的转运港收到弥禾的短波。「我们贴着货船的尾灯过闸，最后一个人也赶上了。」她在同一时段的安置艇一栏签了名。'
  s.flags.push(flag)
  s.recap += '\n' + line
  s.history.at(-1)!.result += ' ' + line
}

export function jointLetter(s: State) {
  if (!has(s,'joint') || !has(s,'letterHome')) return ''
  const freight = has(s,'freightSigned'), shuttle = has(s,'shuttleSigned')
  if (freight && shuttle) return '弥禾把两张回执夹进了联名信。叠在窗前，两道签名之间只差了一次绿灯。'
  if (freight) return '联名信里夹着周领班签回的那半张放行单。安置艇那一栏还是空的。'
  if (shuttle) return '联名信里夹着弥禾签回的放行单。货船一栏留着一块方方的空白。'
  return ''
}
