import { has, reachable, places } from './model.ts'
import type { Card, State } from './model.ts'

// Keep the v0.3.0 card definitions intact for saved journeys. Only a new run
// gets these variants. A transfer pass is not the separate relief-oil grant.
export function mihe(s: State, c: Card) {
  const h = (flag: string) => has(s, flag)
  const radio = reachable(s, 'res')
  const [a, b, third] = c.options
  switch (s.id) {
    case 'MAIN-01':
      b.result = '短信指向一艘撤离接驳艇。我跟着乘客上了船。票根上印着「只到环带中转站」。'
      break
    case 'EXL-01':
      c.body = places[s.station] + '的安置廊里，一个异星人正用指节敲着颈侧的翻译簧。胸前的名牌译作「弥禾」。\n「请问，你看得懂港务的班次表吗？这两班船的乘客都排到同一扇门前了。」'
      a.text = '递上转运表，帮忙分队。拿通行签，随安置船走。'
      a.result = '我按开船时间把队伍分开。弥禾在转运表上圈出我的工号，递来一枚通行签。「凭它上船。有事就呼叫值班台，找弥禾。」'
      a.flags = ['transferPass']
      b.text = '交换短波号，保持联络。船位自己安排。'
      b.result = '「呼号，苔灯四。只收港务消息。」我把自己的呼号回给弥禾。船位一栏没动。'
      b.flags = ['callSign']
      third.text = '不留呼号。去调度窗查自己的船位。'
      third.result = '窗口给了我半张盖章的调度联。背面印着验签办法，摸得到一行凸起的小字。'
      third.flags = ['dispatchStub']
      break
    case 'EXL-06':
      // Signing for one's own bunk doesn't exchange private contact details.
      delete a.meet
      if (!radio) {
        b.result += ' 弥禾给了我安置台的联络号，方便补证。'
        third.result += ' 弥禾把安置台的联络号写在交接簿扉页。'
        c.options[3].result += ' 弥禾把安置台的联络号留给我。'
      }
      break
    case 'EXL-07':
      if (!h('transferPass')) {
        c.body = '我在散客窗口取到了去白栈港的船票。隔壁的安置台还亮着灯，弥禾举起一张卷边的名单。「有没有人能帮忙对完最后一页？」\n接驳桥开始回收。留下就得另找船了。'
        a.text = '凭自己的票上船。'
        a.result = '检票员撕下副券，指给我一张靠过道的座位。'
        delete a.board
      }
      b.text = '留下核名单，跟弥禾交换工号，再搭货船。'
      b.meet = 'res'
      b.result = '最后一个人领到了床号。弥禾记下我的工号，给了我值班台的频率，又领我去见周领班。我用夜勤换了货船的铺位。'
      if (s.explicitContracts && !reachable(s,'frt')) b.result += '我只拿到临时铺号，没拿到周领班的联络频率。'
      if (!h('paper')) {
        third.text = '把检票口刚核准的班次写上公示板，再登船。'
        third.result = '我把开船时间写得足够大。队尾的人抬起头，朝正确的闸口走去。'
      }
      break
    case 'EXL-02':
      c.body = (h('transferPass') && radio ? '弥禾从闸口探出头，手里还攥着我给的转运表。'
        : h('callSign') && radio ? '「苔灯四呼叫。请报工号。」弥禾核过呼号才开口。'
        : '安检台的公用喇叭响了。弥禾在向排队的旅客求助。') +
        '\n「这位老人走不了远路，纸证又丢了。有人愿意出借航港附卡，帮他过闸吗？半小时就还。」'
      delete third.meet
      delete third.follow
      third.result = '我赶去检票，值班员给老人搬来一把椅子，继续向后面的人询问。'
      if (!radio) {
        a.result += ' 弥禾在还卡时把安置台的联络号写给了我。'
        b.result += ' 弥禾把安置台的联络号留给我，以便复核。'
      }
      break
    case 'EXL-03': {
      // One public bulletin. A closed channel can never originate a message.
      const escort = radio && h('transferPass')
      const confirm = radio && h('callSign')
      c.face = escort || confirm ? 'res' : 'radio'
      c.who = escort ? '弥禾 · 护送值班台' : confirm ? '苔灯四 · 港务短波' : '泊位调度台 · 公共广播'
      c.body = places[s.station] + '的屏幕忽然跳出一行红字。「二号泊位封闭，全部改靠西港。」窗外，二号引灯却还亮着。一艘带伤的驳船正在等人指路。'
      if (escort) c.body += '\n「你给的那张转运表，我还夹在登记板里。」弥禾翻到背面。「把通行签贴上来，我能替你查护送名单。」'
      else if (confirm) c.body += '\n短波里响起两声敲击。「苔灯四。收到请回报呼号和公告尾码。」'
      else if (h('dispatchStub')) c.body += '\n我摸到调度联背面的凸字。换港令须有两道压印，值班室留着底联。'
      else c.body += '\n值班室的灯还亮着，窗口前排满了人。'
      c.options = [
        escort ? {
          text: '刷通行签，申请把驳船列入护送名单。',
          result: '名单上写着「二号照常接驳」。弥禾把驳船补了进去。领航艇掉头去接它，我收好盖过章的护送名单副本。',
          flags: ['escortCopy'],
        } : {
          text: '留在公频上守听，等领航艇来接驳船。',
          fuel: -1, threat: 1, flags: ['publicWatch'],
          result: '领航艇终于来了。那是昨天的改港令。驳船在二号靠稳，巡查台也记下了我长时间占用的频道。',
        },
        confirm ? {
          text: '用约好的呼号回电，核对改港令尾码。',
          result: '「苔灯四。尾码是昨天的。二号正常。」我把更正转给驳船，在短波机背面记下这组尾码。',
          flags: ['radioCheck'],
        } : {
          text: '去值班室查原件，把核对结果转给驳船。',
          result: '原件落款是昨天。我赶回栈桥打出靠泊灯语，驳船回闪了两下。',
          flags: ['lampCheck'],
        },
        h('dispatchStub') ? {
          text: '拿调度联比对窗口的压印，就地更正指示牌。',
          result: '换港令只有一道压印。我请值班员翻出底联，果然是过期的副本。二号的指示牌重新亮起，我收好两道压印的调度联。',
          flags: ['stampCheck'],
        } : {
          text: '按原票等闸口放行，把核验交给值班员。',
          result: '值班员撤下误发的旧公告。二号闸门重新打开，驳船贴上了栈桥。',
        },
      ]
      break
    }
    case 'EXL-05':
      if (!h('wait') && !h('letter') && !h('left')) {
        c.body = c.body.replace('「上次那条栈桥，后来又接了两班船。」',
          h('escortCopy') ? '「名单上最后一艘船的人也都到了。」'
          : h('radioCheck') ? '「这里是苔灯四。尾码更正已收到。」' : '「这里有一份旧港的存档。」')
      }
      break
    case 'MAIN-03':
      if (h('callSign') && radio && !h('help') && !h('loanCard') && !h('joint')) {
        const op = c.options.find(x => x.text.includes('弥禾'))
        if (op) {
          op.text = '用短波向苔灯四报最后一次船号。'
          op.result = '「苔灯四收到。船号已销，频道关闭。」翻译簧轻响了两下。'
        }
      }
      break
  }
}

export function landfall(s: State) {
  if (has(s, 'escortCopy')) return '护送名单的折痕正好穿过最后一行。我沿着那艘驳船的名字，慢慢把纸展平。'
  if (has(s, 'radioCheck')) return '短波已经收不到苔灯四了。机背上，弥禾替我核过的尾码还在。'
  if (has(s, 'stampCheck')) return '登记员把调度联递还给我。隔着手套，我又摸到了那两道压印。'
  if (has(s, 'lampCheck')) return '隔离港的引灯闪了两下。我想起那艘驳船回的灯语。'
  if (has(s, 'transferPass')) return '我把安置船的通行签从衣领上摘下来，夹回证件里。'
  if (has(s, 'callSign')) return '我把短波机调回苔灯四的频率。这里已经太远了。'
  if (has(s, 'dispatchStub')) return '调度联还在口袋里，凸起的小字已经磨平了。'
  return ''
}
