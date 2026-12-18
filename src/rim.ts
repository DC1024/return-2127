import { has, reachable } from './model.ts'
import type { Card, State } from './model.ts'

// Only the current maintenance crew has access to its instruments and relay.
// These are field observations, not cargo credentials or permission to enter.
export function rimStory(s: State, c: Card) {
  if (s.route !== 'rim' || !reachable(s, 'rim')) return
  const h = (flag: string) => has(s, flag)
  const [a, b, third] = c.options
  switch (s.id) {
    case 'FRT-02':
      a.text = '在旧尺上记下零点，留给双星走廊的纸表校位。'
      a.result = '我把旧港刻度写到纸表边。夏岚用指甲划过两行铅笔字：「双星那边别信印刷线，拿这条零点对照碎石实测。」'
      b.text = '和夏岚校准接收机，把两次实测留作比对。'
      b.result = '误差小了千分之四。我留了两笔底噪。夏岚把接收机拨回被动档：「遇见强信号，不必靠过去才知道它在说什么。」' +
        (b.fuel ? ' 夏岚从自己的副罐分给我一格油。' : '')
      break
    case 'FRT-03':
    case 'FRT-05':
      if (h('calibrated') && !h('rimSignalVerified')) {
        const ice = s.id === 'FRT-03'
        c.body += '\n我还留着白栈港校准时的两笔底噪。夏岚调暗屏幕：「在这里对，不用靠近。」'
        c.options[0] = {
          text: ice ? '留在原位，用校准记录辨认满格信号。' : '留在原位，用校准记录核对一号信号。',
          result: ice
            ? '两笔记录一叠，满格信号像刻印一样不动。我留在原位标出假引导，省了试探用的油。'
            : '一号信号原样循环，根本不是在指路。我们留在原位划出禁航边缘，没为追它烧油。',
          flags: ['rimSignalVerified'],
        }
      }
      break
    case 'FRT-06':
      if (h('brass')) {
        c.body += '\n我把黄铜尺的旧零点压住页角。北侧眼下那道清缝，只够保持姿态；等它和划痕重合，就能从原位切过去。'
        c.options[0] = {
          ...a,
          text: '用旧零点守住姿态，等碎石偏移后走北侧窄缝。',
          result: '碎石掠过我记下的零点。北侧窄缝刚好够过，我们没用油重新找姿态。' +
            (a.trace ? '旧笔记上的标线也和星图重合了。' : ''),
          fuel: 0,
          stamina: -1,
          flags: [...(a.flags ?? []), 'rimTideVerified'],
        }
      }
      break
    case 'FRT-08': {
      a.text = '带上手绘草图和一格油，去找下一艘接驳艇。'
      b.text = '把原图留给夏岚，接过他匀出的三格精炼油。'
      b.result = '夏岚把原图铺回操纵台，把油划进接驳艇。「这班我送不到底。别在黑里停船。」'
      const observation = h('rimTideVerified') ? '潮窗' : h('rimSignalVerified') ? '信号' : ''
      if (!observation) break
      c.body += '\n返航的公用浮标还亮着。夏岚把我们的' + observation +
        '记录压到控制台上：「油能给你带走。或者，趁泊位没关，把这条记录留给下一艘小船。只写我们亲眼看见的。」'
      third.text = observation === '潮窗' ? '在公用浮标留下实测潮窗，不领额外燃料。' : '在公用浮标留下错引导警告，不领额外燃料。'
      third.result = observation === '潮窗'
        ? '我发了窄缝出现的时刻，也标出这行只在本轮有效。远处一艘维修艇回了个短闪，收到了。夏岚将纸图折好还给我。'
        : '我把假引导的那一段划掉，发上公用频道。远处一艘维修艇回了个短闪，改等下一班引灯。夏岚将纸图折好还给我。'
      third.flags = ['sketch', observation === '潮窗' ? 'rimTideShared' : 'rimSignalShared']
      break
    }
  }
}

export function rimLandfall(s: State) {
  if (has(s, 'rimTideShared')) return '隔离港天快亮了。我想起那艘回闪的维修艇：纸图上的窄缝不宽，够一艘船，也就够了。'
  if (has(s, 'rimSignalShared')) return '隔离港的指示灯亮了一次。我想起回闪的那艘小船。不是每盏灯都可信，但有人肯等正确的那一盏。'
  return ''
}
