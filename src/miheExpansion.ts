import { has, learned, reachable, reached, skills } from './model.ts'
import type { Action, Card, State } from './model.ts'

const ids = ['MIHE-01', 'MIHE-02', 'MIHE-03'] as const
const lateId = 'MIHE-LATE'
const titles: Record<string, string> = {
  'MIHE-01': '人到了，名单没到',
  [lateId]: '迟到的副页',
  'MIHE-02': '冷栈桥',
  'MIHE-03': '最后一行',
}
export const miheTitle = (id: string) => titles[id]
const prefix = (act: number) => 'miheV2:' + act + ':'
const choice = (s: State, act: number) => ['A', 'B', 'C', 'D', 'L', 'Q'].find(k => has(s, prefix(act) + k))
const active = (k?: string) => !!k && k !== 'Q'

// The act-one response arranges a real watch steward, not a remote inference
// from a lamp or callsign. The steward can testify only if B-12 makes the trip.
const arrangedSteward = (one: string) => ['A', 'D', 'L'].includes(one)
const identityCopy = (s: State) => has(s,'escortCopy') || has(s,'stampCheck')
const caseState = (s: State, one: string, two: string) => ({
  peopleArrived: ['A', 'B', 'D'].includes(two),
  paperArrived: ['B', 'D'].includes(two),
  stewardArrived: ['A', 'D'].includes(two) && arrangedSteward(one),
  validCopy: identityCopy(s),
})

export function miheCaseResult(s: State) {
  if (!('nextPreview' in s && s.nextPreview)) return
  switch (choice(s,3)) {
    case 'A': return {mode:'paper', cause:choice(s,2) === 'D' ? '你在冷栈桥修阀后赶上了送件。' : '你在冷栈桥先送出了更正联。', effect:'联运窗用到港的有效抄件核对了六户身份，将去向登记在册。'}
    case 'B': return {mode:'witness', cause:'你在冷栈桥修好了 B-12 的阀，让船带着当班护航员赶上了接驳。', effect:'联运窗对上了到场者报的姓名和交班簿，按现场证词给六户登记。'}
    case 'C': return {mode:'pending', cause:'你在联运窗只办了自己的离港手续。', effect:'B-12 的身份核验留给了下一班。'}
    case 'D': return {mode:'pending', cause:'你给窗口补了 B-12 的靠泊依据。', effect:'船号有了记录，乘客身份仍待核验。'}
  }
}

export function miheDue(s: State) {
  if (!s.miheExpansion) return
  const first = choice(s, 1)
  if (!first && ['escortCopy', 'radioCheck', 'stampCheck', 'lampCheck'].some(k => has(s,k))) {
    const checkedAt = reached(s, 'EXL-03')
    if (s.station === 4 && checkedAt === 3) return ids[0]
    // A late verification gets a separate local decision, not a repeat of the call in the ice ring.
    if (s.miheLateEntry && s.station === 5 && checkedAt === 5) return lateId
  }
  if (s.station === 5 && active(choice(s, 1)) && !choice(s, 2)) return ids[1]
  if (s.station === 7 && active(choice(s, 2)) && !choice(s, 3)) return ids[2]
}

export const shiftNote = '接班的：\n翻译簧一受潮就响，开口前拨低半格。靠尾那艘 B-12，泵一冷就像水壶叫，不是要炸。船尾盖蓝格被子的那家人夜里会递姜水，喝完把杯子放回门槛边。\n——弥禾'
const departText = [
  '我没回报，继续赶路。',
  '我没在栈桥停留，接着走原来的航程。',
  '我没动联运窗的那份纸。',
]
export function mihePass(s: State): Action | undefined {
  if (s.miheLateEntry && s.id === lateId)
    return {text:'循原航路前行',result:'我把副页交还值班员，回去赶船。',side:true,flags:[prefix(1)+'Q']}
  const i = ids.findIndex(id => id === s.id)
  if (!s.miheExpansion || i < 0) return
  return {text:'循原航路前行', result:departText[i], side:true, flags:[prefix(i+1)+'Q']}
}

export function miheExpansionCard(s: State): Card | undefined {
  if (s.miheLateEntry && s.id === lateId) {
    return {
      title:titles[lateId], face:'radio', who:'赤苔中继坞 · 值班窗口', scene:'dock',
      body:'改港的旧令刚撤下来，值班员又递来一张副页。「B-12 已靠稳，六户都下来了。随船名单还没到。要查名单，去冷栈桥，卷帘还开着。」',
      options:[{text:'去冷栈桥，问问 B-12 的名单。',result:'我记下 B-12 的船号，往冷栈桥走。',side:true,flags:[prefix(1)+'L']}],
    }
  }
  const i = ids.findIndex(id => id === s.id)
  if (!s.miheExpansion || i < 0) return
  const h = (k: string) => has(s,k)
  const one = choice(s, 1) ?? ''
  const two = choice(s, 2) ?? ''
  const radio = reachable(s,'res')
  const c: Card = {
    title:titles[s.id], body:'', face: i === 2 || !radio ? 'radio' : 'res',
    who:['冰环暗区 · 途中通报','赤苔中继坞 · 冷栈桥','最后的转运港 · 联运窗'][i],
    scene:i === 0 ? 'night' : 'dock', options:[],
  }
  const op = (text: string, result: string, effects: Partial<Action> = {}) => {
    const k = 'ABCD'[c.options.length]
    c.options.push({text,result,...effects,side:true,flags:[prefix(i+1)+k,...(effects.flags ?? [])]})
  }
  const skilled = (skill: number, text: string, result: string, stamina: number) => {
    if (learned(s.mask, skill)) op(text.replace(/。$/, '') + '（' + skills[skill] + '解锁）', result, {stamina,skill})
  }

  if (i === 0) {
    const proof = h('escortCopy') ? '我摊开纸。折痕压着最后一行，B-12 的船号是后来补的。'
      : h('radioCheck') ? '我翻过短波机。机背那组尾码还在，昨天的通告从这儿认得出来。'
      : h('stampCheck') ? '我隔着手套摸了摸纸角。两道压印都在。'
      : '我记得自己在栈桥打出的灯语，也记得驳船回闪了两下。至于名单，我没见过。'
    const reply = radio
      ? '耳机里传来两声轻敲。「' + (h('callSign') ? '苔灯四。' : '这里是安置台。') + '船靠稳了，人也下来了。那边问，这六户算不算随船到的。」'
      : '公共频道念到 B-12 时顿了一下。「六户已报到。名单未收到。请能核对的人回报。」'
    c.body = ['二号的引灯已经看不见了。下一站退回一张副页，红线划在最后一行：B-12 已报到，随船名单未到。',reply,proof,
      '通报又念了一遍：下一班交接前，得报个去向。'].join('\n')
    op('报上自己的呼号，替 B-12 转报核验结果。',
      '我回报了呼号，只把自己核过的那一项念给对面。六户人的名字先补进临时交接单。我的呼号也抄了上去，后面留着一栏：待复核。')
    op('付一枚信用点，让六户人改排散客候补。',
      '候补台回了一条收据。六户人各得了一个候补号，B-12 的船号没抄过去。我的名字没写上，那六个号排在队尾。',{money:-1})
    op('替 B-12 守一班短波，等下一班把名单对上。',
      '我把耳机换到另一侧，守到换班。对面只回了两个字：「收到。」名单还没核完，B-12 也没赶上这班转运。',{stamina:-1})
    skilled(0,'分开旧令和现行名单，转报两份核对编号。',
      '我把旧令和今晚的名单分开报。对面各回了一个编号。二号的旧令没有重新启用，B-12 也没从随船名单上划掉。',-1)
  } else if (i === 1) {
    const prior:Record<string,string> = {
      A:'B-12 先靠上了栈桥。进坞时，它抖掉了散热阀的一圈垫片。',
      B:'冷泊位排在最外侧。轮到 B-12 接暖气时，阀口已经冻裂。',
      C:s.miheLateEntry
        ? '我守到换班，名单还是没对上。早一班接驳艇把预留的六个座让给了下一队。B-12 迟了一班才靠上来，泵响得像一只快烧干的壶。'
        : '它晚了一班。泵响得像一只快烧干的壶。',
      D:'两份编号都到了。船靠稳后，船员指给我看阀口那道新裂缝。',
      L:'B-12 就拴在栈桥尽头。六户人站在暖气管边等接驳，船上的阀还在漏。',
    }
    c.body = ['赤苔坞的卷帘窗只剩半个钟头。更正联还没归档，后面两班船收到的仍是旧页。',prior[one],radio
      ? '弥禾正在短波里借艇：「六户。坐得下人就行，箱子先放着。」过了一会儿，她才转回我的频道。「还没答应。窗口要关了，你不能两头都等。」'
      : '栈桥的值班板上多了一行字：接驳艇在问。六户。先留人位。值班员把最后一张更正联推过来：「关窗前要签。阀也等不了。」'].join('\n')
    op('去栈桥修阀，拨一格油给冷舱起炉。',
      '管里咕咚一声，回温灯亮了。B-12 跟上了接驳队。等我回到窗口，卷帘已经落到底。值班板上还夹着没递进去的更正联。',{fuel:-1,stamina:-1})
    op('把更正联送进窗口，让后船收到新一页。',
      '主管划掉旧页。新的靠泊指示发了出去。\n' +
      (radio ? '弥禾回了四个字：「一个不少。」' : '值班板换了新行：六户已接走。') +
      '\n小艇带走了人，没带走箱子。B-12 还拴在冷栈桥，舷梯上挂着一张欠泊单。',{stamina:-1})
    op('付两枚信用点请人箍住漏口，把更正联送去排队。',
      '值班工给裂口套了道外夹，说低压能撑一程。窗口收了更正联，只回了一个排队号。船暂时能走，名单还没核。',{money:-2})
    skilled(1,'用备件干修，再赶去递更正联。',
      '我从旧件箱里挑出一只没裂的垫圈。阀压稳时，指头已经不听使唤。我把更正联塞进卷帘下面，里面伸出一只手，把纸接了过去。',-2)
    if ('nextPreview' in s && s.nextPreview) {
      const steward = arrangedSteward(one)
      c.body += steward
        ? '\nB-12 的当班护航员把交班簿压好。「我跟船走。到了联运窗，让他们查我的工号，再叫人自己报名。」'
        : '\n值班员翻了翻当班簿。「原护航员留在这儿交班。若要让末站认人，只能先把能对上的纸送出去。」'
      c.options[0].result += steward
        ? '\n当班护航员抱着交班簿上了 B-12。'
        : '\n交班簿没跟船走。原护航员还在栈桥。'
      if (c.options[3] && steward) c.options[3].result += '\n当班护航员抱着交班簿上了 B-12。'
    }
  } else {
    const prior:Record<string,string> = {
      A:'「人是跟 B-12 走的。更正联没跟上，后面还在用旧那页。」',
      B:'nextPreview' in s && s.nextPreview
        ? '「更正联先送到了。六户人刚下小艇，B-12 没跟来。箱子还得另记去向。」'
        : '「六户人先到了。B-12 没来。落在船上的箱子，得另记去向。」',
      C:'「临时维修和接收编号都在。缺的是这六户最后跟哪条船走。」',
      D: 'nextPreview' in s && s.nextPreview ? '「修船和更正的收件记录都在。人名还没核。」' : '「修船和更正的记录都齐了。把人接到哪儿写上，这页就能归档。」',
    }
    const recall:Record<string,string> = {
      A:'我在纸角找到了那道圈。圈里是我的呼号。',
      C:'早班封条底下夹着一行小字：「热水壶已洗净，谢了。」',
      D:'两份编号已经并在一起，旧令夹在下面，没有再被抄到新页上。',
    }
    c.body = ['联运窗前，纸上有两栏：随船走的人，转接驳艇的人。值班员把纸转了半圈。',prior[two],recall[one]].filter(Boolean).join('\n')
    if ('nextPreview' in s && s.nextPreview) {
      const facts = caseState(s, one, two)
      const paper = facts.peopleArrived && facts.paperArrived && facts.validCopy
      const person = facts.peopleArrived && facts.stewardArrived
      c.body += '\n' + (facts.paperArrived
        ? facts.validCopy ? '窗口压着冷栈桥发来的更正联，旁边放好了等核对的抄件。' : '更正联到了，夹在一起的材料却还对不上六户姓名。'
        : '冷栈桥的更正联还没到联运窗。')
      c.body += '\n' + (facts.stewardArrived
        ? 'B-12 的当班护航员把交班簿摊开，报了自己的工号。六户人就等在窗外。'
        : '值班员又叫了一次当班护航员的工号。没人到窗口答应。')
      op('递上更正联和有效抄件，按书面记录核对。',
        '值班员把印记和随船名单一项项对上，再看窗外已到的六户。更正联留档，原抄件还给了我。乘客去向登记完毕，箱子和船账仍在另册。',
        paper ? {} : {blocked: !facts.paperArrived ? '更正联未到' : !facts.validCopy ? '缺少可核对身份的抄件' : '乘客尚未到场'})
      op('请护航员报工号，让到场的人逐一报姓名。',
        '值班员先按工号调出当班记录。人们逐一报名，护航员把每个人在交班簿里的位置指给他看。六户人的去向按临场核验登记，更正联不代签。箱子和船账仍在另册。',
        person ? {stamina:-1} : {blocked:'当班护航员未到场',stamina:-1})
      op('只办自己的离港手续，把纸留给下一班。',
        '我只递了自己的离港联。值班员给它盖章，把 B-12 的一行留在待核簿上。')
      skilled(2,'用实测航道和靠泊记录，补写一份航安说明。',
        '值班员照着实测图核准了船号和靠泊时刻。说明只夹进船的那一栏；乘客姓名仍待核实。',-1)
      return c
    }
    const free = h('escortCopy') || h('stampCheck') || one === 'D'
    const result:Record<string,string> = {
      A:'新页传了出去。后两班收到的，不再是改靠西港的那一页。',
      B:'六户人的去向和空船分开记。落在船上的箱子有了转送地址；欠泊账仍挂在船壳名下。',
      C:'两边的记录第一次对上。没确认的箱子留空，不往乘客名下补。',
      D:'值班员抄完最后一行，把手里两份更正记录夹回原处。',
    }
    op(free ? '按已经核对的记录补名单。' : '请值班员调阅外站留存件，补名单。',
      (free ? '我让值班员核对手里那份记录。对上了，就在窗口另留一张抄件。原本我收回去。'
        : '值班员调来外站的留存页。我付了一枚信用点。回来的纸上有乘客姓名，也有他们最后报到的地方。') +
      '\n' + result[two] + (one !== 'A' ? '' : free ? '\n值班员在红圈上划了一道。这一笔撤了，别的记录没动。'
        : '\n名单补上了，红圈还在，等外环回电。'), free ? {} : {money:-1})
    op('用自己的工号担保已对上的去向，未核的留空。',
      '我和窗口对完能对上的人名，在末尾签了工号。没确认的箱子和船账仍留在原栏。值班员把乘客名单先发出去了。调档簿上又多了一次我的工号。',{stamina:-1})
    op('只办自己的离港手续，把纸留给下一班。',
      '我把自己的离港联递过去。值班员只盖了这一联，袋里的纸放回待转筐。' +
      (one === 'A' ? '\n「那个呼号还挂着。等外环回电。」' : ''))
    skilled(2,'用实测航道和靠泊记录，补写一份航安说明。',
      (h('lampCheck') ? '我把那晚二号引灯的时刻标在图边，再把 B-12 报到的位置点给值班员看。'
        : '我请值班员调出当班靠泊记录，把 B-12 的位置和那段航道的实测图对在一起。') +
      '\n值班员用这份说明补上船号和靠泊依据，把已核的乘客去向另发出去。空着的人名仍然空着。' +
      (one === 'A' ? '\n窗口收下说明，才把我呼号上的红圈划掉。' : ''),-1)
  }
  return c
}

export function miheExpansionLandfall(s: State) {
  if (!s.miheExpansion) return ''
  if ('nextPreview' in s && s.nextPreview) {
    switch (miheCaseResult(s)?.mode) {
      case 'paper': return '那张更正联赶到了。值班员沿着印记查到了原名单。'
      case 'witness': return '这次没靠更正联核对身份。值班员叫出名字时，人就在窗外。'
      case 'pending': return 'B-12 的那一栏还夹在待核簿里。我离开时，没有收到回电。'
      default: return ''
    }
  }
  switch (choice(s,3)) {
    case 'A': return has(s,'escortCopy') || has(s,'stampCheck') ? '' : 'B-12 那一行后面，总算有了地址。'
    case 'B': return '名单已经发走。那一栏还写着我的工号。'
    case 'C': return '待转筐还有一张压着绳结的名单。我没等到回电。'
    default: return ''
  }
}
