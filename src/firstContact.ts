import { has, reachable } from './model.ts'
import type { State } from './model.ts'

export const contactDock = 'MAIN-DOCK'
export const contactDockTitle = '供油管接上以前'
// This scene belongs to the new voyage rules, never to a restored older voyage.
export const contactPreview = (s: State) => 'nextPreview' in s && s.nextPreview === true

export function contactSignal(s: State) {
  const echo = has(s, 'wave')
    ? '\n我翻出冰环的记录。间隔一模一样。'
    : has(s, 'shape')
      ? '\n弥禾把纸折了两折，符号正好落在折痕中间。我还认得。'
      : ''
  return '民用频段一个接一个沉了下去。最后还能听见的，是本船撤离信标每隔几秒响一声。屏幕清了，正中只剩一枚不动的几何符号。下方开始写坐标，一行比一行短。最后一行离我不到半公里。\n对方没有发登船指令。坐标旁亮着一行字：可在原位核验。' + echo
}

export function contactVerification(s: State) {
  const echo = reachable(s, 'res')
    ? '\n弥禾轻敲翻译簧。「它对上了你的信标。」'
    : reachable(s, 'frt')
      ? '\n周领班小声说：「比海关还干脆。」'
      : reachable(s, 'rim')
        ? '\n夏岚逐行核过偏移量。「没错。」'
        : ''
  return '我把偏移量算了两遍。接驳口始终在同一个地方。对方等到我发回校验结果，才点亮第一盏引灯。' + echo
}

export const contactDockBody = [
  '接驳口外有个人。她一脚踩住船沿，俯身扣上第二道安全索。磁靴吸住甲板时，刚才终端里的声音从她胸前传出来：',
  '「我们维持这一段航道。你的信标还能发，但电池撑不到下一站。我能给你引航，也能补两格油。」',
  '「接上以后，我想走，还能拔掉吗？」',
  '她把断开供油的红拉柄扳到我这边，又试了一次，确保我的手够得着。',
  '「能。你想去哪儿？」',
  '外来旅客／目的地：地球／等待本人确认',
].join('\n')

export const contactConfirmed =
  '我碰了一下地球，航线还没亮。等我按完右下角的确认，她才开阀。油管颤了两下，两格引航燃料接入油路。远处的灯一盏接一盏亮起来。\n外来旅客／目的地：地球／本人已确认'

const earlierRecord = [
  '本地照护对象／目的地：第二盏灯／照护方已确认。',
  '画面里，一位异星老人伸手把值守机松动的腕扣拨回去。卡扣还没响，他就松了手。',
  '「今天能去一趟工坊吗？」',
  '「下午会起风。走到第二盏灯就回来，我把你常坐的那张椅子搬出来了。」',
  '老人往工坊门口看了一眼，把夹在腋下的工具盒轻轻放回架子。',
  '屏幕上的目的地没变。',
]
export const contactRecordMarkup = '<details class="forecast" id="contact-record"><summary>查看旧交接记录</summary>' +
  earlierRecord.map(line => '<p>' + line + '</p>').join('') + '</details>'
