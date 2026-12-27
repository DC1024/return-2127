import { contactConfirmed, contactDock, contactDockBody, contactDockTitle, contactPreview, contactSignal, contactVerification } from './firstContact.ts'
import { signalTrial } from './model.ts'
import { book } from './text.ts'
import {
  levels,
  has,
  done,
  reachable,
  places,
  silentRoute,
  stationName,
  people,
  port,
  payable,
  debt,
  debtNames,
  shipment,
  reached,
} from './model.ts'
import type { Action, Card, State, Route, Portrait } from './model.ts'
type Effect = Omit<Action, 'text' | 'result'> & { text?: string }
export function card(s: State, historical = false): Card {
  const id = s.id,
    entry = book[id],
    t = [...(entry?.opts || [])]
  let body = entry?.body || '',
    face: Portrait = 'self',
    who = places[s.station] + ' · 航港值班员'
  const h = (k: string) => has(s, k),
    job = (x: number) => Math.max(1, x + levels[s.difficulty].job)
  const m = s.credits,
    f = s.fuel,
    oil = (n: number) => -Math.min(n, f)
  const opt: Action[] = []
  const a = (result: string, e: Effect = {}) => opt.push({ text: t[opt.length] || '', result, ...e })
  const add = (x: string) => (body += '\n' + x)
  const meet = (r: Route) => {
    face = r
    who = people[r] + ' · ' + { res: '安置联络人', frt: '补给船领班', rim: '维修船驾驶员' }[r]
  }
  const later = (
    id: string,
    delay: number,
    last: number,
    where: number[],
    rank = 2,
    need?: string,
    link?: Route,
  ) => ({ id, at: s.station + delay, until: s.station + last, where, rank, need, link })
  const bill = (need: string) => later('RES-12', 2, 4, [3, 5, 7], 7, need)
  const note = h('notes') && !h('usedNotes')
  const friend = h('help') || h('loanCard') || h('wait')
  const first = h('friendly')
    ? '「上回那张时刻表，我还留着。」'
    : h('avoid')
      ? '「你那天走得急，我没来得及说话。」'
      : '「我们又见面了。」'
  if (id.startsWith('EXL')) meet('res')
  if (id.startsWith('CAR')) meet('frt')
  if (id.startsWith('FRT') && id !== 'FRT-03' && id !== 'FRT-04' && id !== 'FRT-05' && id !== 'FRT-06')
    meet('rim')
  switch (id) {
    case 'MAIN-01':
      a('我顺着箭头上了补给船。周领班指给我看中转站的换船口。', { board: 'frt' })
      a('我跟着乘客登上安置船。短波里，联络人弥禾报出安置廊的地址。', { board: 'res' })
      a('值班日志和维修船尾号对得上。驾驶员夏岚腾出了临时座。', { board: 'rim' })
      break
    case 'RES-01':
      a('值班员冲销了重账。新发票上只有我买的两格油。', { money: -2, fuel: 2 })
      a('油价按余款算。凭条上还压着原船的名字。', {
        money: -1,
        fuel: 3,
        flags: ['quota'],
        follow: bill('quota'),
      })
      a('原船回电同意，站方盖章。后船拿油，我领了撮合费。', { money: job(2) })
      a('两班的数字终于对齐。值班员按工时给我折了油。', { skill: 0, fuel: 1 })
      break
    case 'RES-02':
      a('最后一盏排队灯灭了。港务长在计时器上按了结算。', { money: job(3) })
      a('工资袋底下还压着一张当场兑清的油票。', { money: 1, fuel: job(2) })
      a('我抄下旧索引，现行泊位表到六号就结束了。', { money: 1, flags: ['index'] })
      break
    case 'RES-03':
      a('排气口的火焰稳了下来。', { money: -2, fuel: 4 })
      a('滤芯挡住了大颗粒，细灰仍在接头上积了一层。', { money: -1, fuel: 3, flags: ['dust'] })
      a('站长把密封件塞进柜台，顺手指给我看旧航道的里程碑。', { money: job(2) })
      a('重新配过的滤芯把灰留在了罐底。', { skill: 1, money: -1, fuel: 3 })
      break
    case 'RES-04':
      a('罐口封条完好。船员转身就去排汇款的队。', { money: -1, fuel: 2 })
      a('对方把几张票子摊在桌上，等我点完才收起油罐。', { fuel: -1, money: job(3) })
      a('册子里夹着一张弯折的航图。双星走廊那一页全是铅笔字。', { money: -1, flags: ['notes'] })
      break
    case 'RES-05':
      a('港务行验过箱号，预付了拖运费。', { fuel: -1, money: job(4) })
      a('推进罐还带着余压。扣掉靠拢时的消耗，油表往上走了。', { fuel: job(2) })
      a('最后十秒里，货柜在一处暗礁前突然偏转。我圈住了那个位置。', { fuel: -1, flags: ['wreck'] })
      break
    case 'RES-06':
      a('到了引导灯下，他们把攒下的零钱都塞进我手里。', { fuel: -1, money: 1, flags: ['shuttle'] })
      a('我在流动零件铺赊下工位，付清新阀的钱。孩子们挥手送我。', { money: -1, flags: ['shuttle'] })
      a('安置频道回了一声短铃。救援坐标已经签收。', {
        text: '把求救坐标中继到安置频道，继续赶路。',
        flags: ['relay'],
      })
      a('旧阀重新跳动。船主从维保押金里分给我一笔工钱。', { skill: 1, money: job(2), flags: ['shuttle'] })
      break
    case 'RES-07':
      meet('rim')
      a('开市不到一刻钟，芯片就卖光了。', { money: job(2), meet: 'rim' })
      a('夏岚帮我把油渣滤掉，只留清亮的上层。', { fuel: job(2), meet: 'rim' })
      a('夏岚在图上补了两笔，拍了拍副座。「下一段一起？」我把包搬了过去。', {
        text: '跟夏岚拆解稳压器，记下结构，搭维修船走。',
        board: 'rim',
        flags: ['calibrated'],
      })
      break
    case 'RES-08':
      a('测绘记录里有一条向南缓慢移动的碎石带。', { fuel: -1, flags: ['survey'] })
      a('包里除了燃料芯，还有几枚旧式通用币。浮标熄了。', { fuel: 1, money: 1 })
      a('新电池的指示灯亮了。我把自己的坐标留给后来人。', { money: -1, flags: ['beacon'] })
      break
    case 'RES-09':
      a('半管应急油入舱。临时证上多了枚红印，工时要在分站结清。', {
        fuel: 2,
        flags: ['labor'],
        follow: bill('labor'),
      })
      a('机修工收走校准模块。油压回升，测量仪的指针却不再归零。', { fuel: 2, flags: ['broken'] })
      a('借款刚到账就换成了推进剂，利息从今晚算起。', { fuel: 2, flags: ['loan'], follow: bill('loan') })
      break
    case 'RES-10':
      add('赤苔中继坞负责接收预付箱，也有一间私人提货站。')
      a('三站外的赤苔坞收到投放委托。我把加密坐标收好。', {
        money: -3,
        flags: ['box'],
        follow: later('RES-12', 3, 3, [5], 6, 'box'),
      })
      a('我把口令缝进衣领。商会只替我保留三站。', {
        money: -2,
        flags: ['pin'],
        follow: later('RES-12', 3, 3, [5], 6, 'pin'),
      })
      a('小罐挤满铺底，脚都没处放了。', { money: -1, fuel: 2, flags: ['packed'] })
      break
    case 'RES-11':
      a('浮尘刮过外管。' + (h('broken') ? '残缺的仪表把航向报错了。' : ''), {
        fuel: -1,
        flags: ['damage'],
        error: h('broken'),
      })
      a('远路走得踏实，我把修正值写在图上。', { fuel: -3, flags: ['survey'] })
      a('船里的水结了冰。等我回到电台，外圈播报已经结束。', { fuel: -2, flags: ['cold'] })
      break
    case 'RES-12': {
      const keys = payable(s),
        token = shipment(s)
      if (keys.length) {
        const cost = keys.reduce((n, k) => n + (k === 'loan' ? 3 : 2), 0)
        body =
          '刚停稳，一个穿工装的人递来旧收据。「这笔账转到我们分站了。」\n收据上写着' +
          keys.map((k) => debtNames[k]).join('、') +
          '。印章和底联都对得上。'
        a(m >= cost ? '收据上盖了结清章。' : '双方核完底单，把期限推到了下次见面。', {
          text: m >= cost ? '核验凭证，结清欠款。' : '核验欠款，约定下次交付。',
          money: m >= cost ? -cost : 0,
          remove: m >= cost ? keys : [],
        })
        a('工时折抵了欠款。我亲眼看着红字归零。', { text: '要求重算争议项，留下来以工抵账。', remove: keys })
        a('栈桥那头有人抄走了我的呼号。', { text: '先不处理，走回离港通道。', threat: 1, flags: ['overdue'] })
      } else if (token) {
        body =
          '私人中继窗口亮着灯。' +
          (token === 'box' ? '加密箱的信标和我的坐标吻合。' : '我缝进衣领的提货口令还在有效期内。') +
          '值班员推开了取货窗。'
        a('货签当面注销，补给罐接进油路。', {
          text: '出示凭证，现场收货。',
          redeem: token,
          fuel: token === 'box' ? 5 : 3,
        })
        a('调度行把交接地改到外环最后的转运港。', {
          text: '请调度行把货改送最后的转运港。',
          flags: ['redirect'],
        })
        a('我收好原凭证。过了原定窗口就不能再用。', { text: '先不提货，保留原凭证。', flags: ['held'] })
      } else throw Error('无效账项')
      break
    }
    case 'EXL-01':
      if (s.station === 2) body = body.replace('中转港', '白栈港')
      add('斗篷上别着一块手写名牌，译成了两个字，弥禾。')
      a('弥禾轻敲翻译簧，给了我安置船的通行签。', { board: 'res', flags: ['friendly'] })
      a('「流亡者不需要理由，只需要还能落脚的坐标。」弥禾把短波号留给我。', {
        meet: 'res',
        flags: ['careful'],
      })
      a('我绕过队伍，记住那枚名牌，没留呼号。', { flags: ['avoid'] })
      break
    case 'EXL-06':
      a('我领到了靠窗的上铺。队伍还没动。', { meet: 'res' })
      a('弥禾把我的工号抄在她名字旁边。她分到了一张折叠床。', {
        meet: 'res',
        flags: ['help'],
        follow: later('EXL-08', 2, 4, [3, 5], 4, 'help', 'res'),
      })
      a('复写纸上还印着她的签名。弥禾替她补登了名字。', {
        meet: 'res',
        flags: ['paper', 'help'],
        follow: later('EXL-04', 2, 3, [3], 4, 'help', 'res'),
      })
      a('铺位合规。值班室外的两家人也住进来了。', {
        meet: 'res',
        skill: 0,
        flags: ['paper', 'help'],
        follow: later('EXL-04', 2, 3, [3], 4, 'help', 'res'),
      })
      break
    case 'EXL-07':
      a('舱门合上，弥禾在玻璃另一边冲我点头。', { board: 'res' })
      a('名单对完，弥禾领我去见周领班。我用夜勤换了货船的铺位。', {
        board: 'frt',
        flags: ['help'],
        follow: later('EXL-08', 2, 4, [3, 5], 3, 'help', 'res'),
      })
      a(
        h('paper')
          ? '弥禾把签过字的纸单夹进防水袋。「这回能直接复核了。」'
          : '我报出六个工号，最后一个是在舱门里喊的。',
        {
          text: h('paper') ? '把带签名的那一联交给弥禾，再登船。' : t[2],
          flags: h('paper') ? ['verified'] : [],
        },
      )
      break
    case 'EXL-02': {
      body = first + '\n' + body
      const follow = later('EXL-04', 2, 3, [5], 3, undefined, 'res')
      a('附卡准时送回。最早一班已经开走，我补了张票。', {
        money: -1,
        flags: ['loanCard'],
        meet: 'res',
        follow,
      })
      a('老人跟着货车过了闸。查验台却留下了一份复印件。', {
        flags: ['manifest'],
        threat: 1,
        meet: 'res',
        follow,
      })
      a('弥禾点头，收起老人手里的纸片，转往另一条队。', { flags: ['refused'], meet: 'res', follow })
      break
    }
    case 'EXL-03': {
      const follow = later('EXL-05', 2, 2, [5], 4, undefined, 'res')
      a('驳船靠上了。封锁网已经合拢，我们只能绕行，警备台抄下了船号。', {
        fuel: -1,
        threat: 1,
        flags: ['wait'],
        follow,
      })
      a('字条压在系缆桩下，正对着来船的灯。', { flags: ['letter'], follow })
      a('频道里只剩杂音。弥禾收回了手。', { flags: ['left'], follow })
      break
    }
    case 'EXL-04':
      add(
        h('loanCard')
          ? '「老人还记得你借的附卡。」'
          : h('refused')
            ? '「上次你没借卡。我知道，赶船要紧。」'
            : h('verified')
              ? '「那张签过字的纸单还在。」'
              : h('help')
                ? '「那夜你帮过我们。」'
                : '「上次我们在闸口见过。」',
      )
      a(
        friend
          ? '弥禾把铺位让给我，又在纸上画了个固定的几何符号。「留意这个。」'
          : '空位得留给更赶时间的人。弥禾按平价卖给我一罐油。',
        friend
          ? { board: 'res', fuel: 1, flags: ['shape', 'seat'] }
          : { money: -1, fuel: 1, flags: ['seat'] },
      )
      a('票价照章结清，我登上了安置船。', { money: -1, board: 'res', flags: ['seat'] })
      a(friend ? '弥禾留下了一张写着检查时刻的纸条。' : '弥禾念了一遍公共警告，把舷梯收了回去。', {
        flags: ['seat'],
      })
      break
    case 'EXL-08':
      a('维修船的驾驶员夏岚接过行李，替我把副座清了出来。', { board: 'rim', flags: ['seat'] })
      a('「我们每晚都念那批船号。总有一个会回答。」', { flags: ['seat', 'relay'] })
      a('那边静了一下，接着好几个人一起说了晚安。', { flags: ['seat'] })
      break
    case 'EXL-05':
      body = body.replace('在航程中后段的一处废弃采矿转运站', '在赤苔坞后面废弃的采矿转运站')
      add(
        h('wait')
          ? '「那晚要不是你肯等，这几盏灯就亮不起来。」'
          : h('letter')
            ? '「他们顺着字条找到了这里。」'
            : h('left')
              ? '「你走了以后，他们又等了一夜。」'
              : '「上次那条栈桥，后来又接了两班船。」',
      )
      a(
        '父亲说的七号泊位就在六号下面。坐标被人用尺子比着划去了。' +
          (friend ? '弥禾托我带走幸存者的联名信。' : ''),
        { flags: friend ? ['old', 'letterHome'] : ['old'] },
      )
      a('纸背赫然是七号。新表只列一至六，旧表这一行的坐标已被划去。', { flags: ['old'] })
      a('他们退进矿道。临走弥禾塞给我两枚应急燃料芯。', { fuel: 2 })
      break
    case 'CAR-01':
      a('我的名字只写在临时工票上。领班指了指角落的吊床。', { money: -1, board: 'frt', flags: ['casual'] })
      a('周领班把我的编号录入正式配载表。', { money: -2, board: 'frt', flags: ['contract'] })
      a('三处配载差错全被圈了出来。周领班把工位牌推给我。', { board: 'frt', flags: ['expert'] })
      break
    case 'CAR-02':
      add(
        h('expert')
          ? '「你上回圈过的几行，我都改了。」'
          : h('contract')
            ? '「正式工也得学着看第二份单子。」'
            : '「这一趟算夜班。」',
      )
      a('周领班给我腾出一间暖和的备件舱，在黑单上添了我的工号。', { money: job(2), flags: ['bound'] })
      a('「三号闸今晚抽查。」他说完把杯子挪开了。', { flags: ['warn'] })
      a('他收起黑单，脸色冷了半截。', { flags: ['honest'] })
      break
    case 'CAR-03':
      if (h('warn')) add('扫描艇舷侧正是三号闸的标记。')
      a('箱角渗出低温凝露。周领班结了钱，检查台却留下了我的铺位号。', {
        money: job(3),
        threat: 1,
        flags: ['hidden'],
      })
      a('箱子飘入虚空。货主把违约费挂在我名下。', { flags: ['breach'] })
      a('值班员收了钱。周领班把垫款记在我的工号下。', { money: -2, flags: ['advance'] })
      break
    case 'CAR-04':
      add('周领班说，超载后每段航行还得多烧一格，直到卸货。')
      a('运费先付了。矿箱压得甲板往下沉了两指。', { money: job(4), flags: ['heavy'] })
      a('矿箱离船，定金里扣去一笔退运费。', { money: -1, flags: ['returned'] })
      a('水箱和两张床都留在了岸上。甲板上的人排队领水。', { money: job(3), flags: ['crowded'] })
      break
    case 'CAR-05':
      if (!h('tech') && (h('packed') || h('crowded'))) add('过道挤得转不开身，手工加固还得多开一台辅助泵。')
      a('稳定器抽走了大半储备。货主发来保货奖金。', { fuel: oil(3), money: 1 })
      a('矿箱弹开，船身轻了下来。货主发来索赔单。', { flags: ['breach'], remove: ['heavy'] })
      a('锁扣咬住了，冷液却透过袖口冻伤了手臂。', {
        fuel: oil(h('packed') || h('crowded') ? 2 : 1),
        flags: ['injury'],
      })
      break
    case 'CAR-06':
      a('押运员付了全款。技师合起半张船票，消失在人群里。', { money: job(4) })
      a('技师拿到门卡，夜里把驾驶台上的仪表逐个校准了。', { money: -1, flags: ['tech'], remove: ['broken'] })
      a('天亮时两条腿都冻麻了。押运员把票钱塞进我的手套。', { money: job(2), flags: ['cold'] })
      break
    case 'CAR-07': {
      const list = debt(s)
      const amount = Math.max(0, list.length * 2 + 1 - Number(h('advance') || h('expert')))
      add(
        '本航次工费' +
          (list.length ? '与未结项「' + list.map((k) => debtNames[k]).join('、') + '」' : '') +
          '合计 ' +
          amount +
          ' 枚。' +
          (h('advance') ? '关口垫款已抵扣。' : '') +
          (h('manifest') ? '另附闸口货单复印件，不计入欠款。' : ''),
      )
      a('周领班在账底写下「两清」。', { money: -amount, remove: list, flags: ['clear'] })
      a('工时抵掉了摊派，周领班把核减章交给我。', {
        money: -Math.min(1, amount),
        remove: list,
        flags: ['clear', 'respect'],
      })
      a('旧单改成偏港送货契约。补给罐已经搬上接驳艇。', { fuel: 2, remove: list, flags: ['haul'] })
      break
    }
    case 'CAR-08':
      if (h('haul')) add('我把抵账货交给停在港外的无人转运机，收好回执。')
      a('两桶推进剂进了接驳艇。周领班在票根上写了句「一路稳当」。', {
        money: h('respect') || h('honest') ? -1 : -2,
        fuel: 4,
        remove: ['haul'],
      })
      a('中继许可里夹着半本旧航道账簿。最后一页是我的工号。', { flags: ['ledger'], remove: ['haul'] })
      a('「回来还上船吃饭！」包里装着干粮和备用电池。', { money: 1, remove: ['haul'] })
      break
    case 'FRT-01':
      a('夏岚停下手里的活。「行家。副座归你。」', { board: 'rim', flags: ['mechanic'] })
      a('一摞旧图归好类，夏岚免了这趟的船钱。', { board: 'rim', flags: ['charts'] })
      a('钱货两清。我在副座系好安全带。', { board: 'rim', money: -1 })
      break
    case 'FRT-02':
      a('夏岚指了指尺面磨平的一截。「旧港从这儿开始量。」', { flags: ['brass'] })
      a('误差小了千分之四。两条线终于在同一处相交。', { flags: ['calibrated'] })
      a('夏岚报出了下一段的最低余量，转头望向窗外。')
      break
    case 'FRT-03':
      a('作废的前缀，毫无衰减的信号。果然是近处的诱饵。我们猛然拉起，尾灯仍被人跟着。', {
        fuel: oil(2),
        error: true,
        threat: 1,
      })
      a('防撞钟从冰岩后面传了出来。老站台还有一条能用的油管。', { fuel: 2 })
      a('两段声音都听不见了。绕过冰环要走上很久。', { fuel: oil(2) })
      break
    case 'FRT-04':
      a('散热翼早就冷了。求救声戛然而止，两艘伏击艇从阴影里冲出。', {
        fuel: oil(2),
        error: true,
        flags: ['damage'],
      })
      a('阴影里的快艇突然亮灯，紧跟在我们的尾流后。', { fuel: -1, threat: 1 })
      a('星光又弯了一次。我们悄悄滑过那片阴影。')
      break
    case 'FRT-05':
      a('加密头重复的是禁航警告。警戒灯亮成一片，我们只得掉头。', { fuel: -1, error: true, threat: 1 })
      a('三短两长。裂口后果然是避风点，还留着应急油罐。', { fuel: 2 })
      a('我把素数间隔的脉冲逐个描下来。那枚符号始终没有改变。', { fuel: -1, flags: ['wave'] })
      break
    case 'FRT-06':
      body = body.replace('领航者摸出', '我从公共图柜摸出')
      if (note) add('易货时买来的笔记也写着「等满四小时，走北边」。')
      if (h('survey')) add('测绘记录里的碎石带同样在南移。')
      a('第四小时，北侧露出一条清澈的窄缝。' + (note ? '旧笔记上的标线和星图重合了。' : ''), {
        fuel: -1,
        trace: note,
        flags: note ? ['usedNotes'] : [],
      })
      a('南移的碎石迎面撞上来。正本漏掉的恰是页边那条批注。', {
        fuel: oil(2),
        error: true,
        flags: ['damage'],
      })
      a('绕到最外缘，舷窗里的两颗星终于分开了。', { fuel: oil(2) })
      break
    case 'FRT-07': {
      const box = shipment(s) === 'box'
      if (s.station === 7)
        body = body.replace(
          '一座长满暗红色太空苔藓的旧中继坞旁',
          '最后的转运港。接收改送货物的旧中继柜就在廊桥旁',
        )
      if (h('wave')) add('备份末页也刻着我记录的那组素数间隔。')
      if (box) add('角落的加密箱正闪着我在白栈港登记的号码。')
      a(
        box
          ? '认证灯亮起，货签被注销。我们取出补给，补齐了星图。'
          : '旧机柜里只剩磁带。我们把缺的那几格星图补上了。',
        {
          text: box ? '核验箱号，起出预付箱，再和夏岚补图。' : t[0],
          fuel: box ? 5 : 0,
          redeem: box ? 'box' : undefined,
          flags: ['charts'],
        },
      )
      a('买家的钱到了。夏岚把公用图册合上了。', { money: job(3), flags: ['sold'] })
      a('检查完信标，值守箱里还有一小罐油。', { fuel: 1 })
      break
    }
    case 'FRT-08':
      if (h('sold')) add('夏岚摁住纸角。「这张别卖。」')
      a('半截黄铜尺和手绘草图一起落进包里。夏岚又替我加了点油。', { fuel: 1, flags: ['sketch'] })
      a('「内环我回不去了。」夏岚把最后两箱精炼油交给我。', { fuel: 3 })
      a('两道线在纸边重合。夏岚把最后一张草图折好给我。', {
        text: h('wave') ? t[2] : '把刚才的实测坐标叠在红线旁，核对落点。',
        flags: ['sketch'],
      })
      break
    case 'SPC-01':
      if (h('dust') || h('damage') || h('injury'))
        add(
          h('dust')
            ? '接口积着混合油留下的细灰。'
            : h('injury')
              ? '冻伤的手臂还抬不起来。'
              : '早先擦伤的外管已经结了霜。',
        )
      a('我约到下一座维修台的工位。远程值班员先把漏点封住。', {
        money: -2,
        fuel: -1,
        remove: ['damage', 'dust'],
      })
      a('主引擎一次次点火，船头终于稳住了。', { fuel: oil(3) })
      a('跑单客递来一管胶，在工料单上记下我的名字。', { flags: ['glue'] })
      a('漏气声停了。生活舱的次级循环要停两站，阀上留下了改装印。', {
        skill: 1,
        flags: ['modified'],
        remove: ['damage', 'dust'],
      })
      break
    case 'SPC-02':
      body = '泊位旁拖着一艘待拆的旧驳船。' + body
      a('残骸留在了舷窗背后。')
      a('舱门开了，信标也跟着响了。附近的拾荒船正在转向。', { fuel: 2, threat: 1 })
      a('坐标传完，信息费入账。', { money: job(2) })
      a('燃料芯完好无损。等最后一枚搬完，低价靠港窗口已经关了。', { skill: 1, fuel: 4, flags: ['late'] })
      break
    case 'SPC-03':
      a('紧急通道只够我自己过去。', { money: -2 })
      a('周领班把我拉上甲板。弥禾放下遮阳帘，短波里只剩忙音。', { money: 1, board: 'frt', flags: ['cutRes'] })
      a('安置艇抢到窗口，我也跟船转过去。货船那头关了频道。', { board: 'res', flags: ['cutFrt'] })
      a('两船先后出了闸。实名调度回执上印着我的执业号。', { skill: 0, threat: 1, flags: ['joint'] })
      break
    case 'SPC-04':
      a('核验台数完钱，退还了行李。', { money: -3 })
      a('行李留在了原地。我从偏门搭上无牌接驳艇，名单上多了一笔记录。', { fuel: -1, threat: 1 })
      a('我等到第二天交班，值守员总算找到了旧代码。', m ? { money: -1 } : { fuel: -1 })
      a('旧条款仍然有效。不过下一段必须绕到免税核验点。', { skill: 0, flags: ['tax'] })
      break
    case 'SPC-05':
      a('我们甩开了后面的灯光，油表也掉了一大截。', { fuel: oil(3), threat: -1 })
      a('新图标出了一条安全过境线。', { money: -2, threat: -1 })
      a('我们冲了出去，碎石在外壳上刮出了一道长痕。', { fuel: -1, flags: ['damage'] })
      a('尾灯从雷达上消失了。我们偏离原线，下一站的商业补给窗已经错过。', {
        skill: 2,
        threat: -1,
        flags: ['drift'],
      })
      break
    case 'SPC-06':
      a('测绘点接二连三亮起，灰尘排成的线消散了。')
      a('中继台买下反光参数，传回结算单。', { money: job(2) })
      a('信标照亮暗礁，下一段能省些油。', { money: -1, flags: ['saving'] })
      a('我经静默航路直达' + stationName(silentRoute.destination) + '，略过了' + stationName(silentRoute.skipped) + '。', {
        skill: 2, flags: ['shortcut'],
      })
      break
    case 'MAIN-02': {
      face = 'ai'
      who = '◇　未知终端'
      if (contactPreview(s)) {
        body = contactSignal(s)
        a('「刚才收到的是你的信标？」\n\n「是。我的船还能走。我缺一条出去的路。」\n\n对方回传了同一组坐标，这次带着我刚报的呼号。我拿船载记录核了偏移量，才把船开向接驳口。',
          { text: '报出呼号，说明我在撤离。' })
        a(contactVerification(s), { text: '先拿船载记录核对坐标。' })
        a('我关掉话筒，拿船载记录核过坐标，用掉一格油调整姿态。靠近时，对方没有再呼叫，只把我需要修正的距离从「十米」改成了「七米」。',
          { text: '不开语音，核过坐标再慢慢靠近。', fuel: -1 })
        break
      }
      if (h('shape') || h('wave'))
        add(h('wave') ? '这和我记下的素数波形完全一致。' : '弥禾在纸上画过这个符号。')
      if (h('old')) add('我摊开旧名册。七号泊位的坐标栏仍然空着。')
      const answer = reachable(s, 'res')
        ? '弥禾轻敲翻译簧。「它认得你。」'
        : reachable(s, 'frt')
          ? '周领班小声说：「比海关还干脆。」'
          : reachable(s, 'rim')
            ? '夏岚逐行核过偏移量。「没错。」'
            : '我用本局的航行记录验算了一遍。偏移量吻合。'
      const reply =
        '\n◇「我们是维持此处航道的机器智能。已接收地球撤离信标，为你开启返航窗口。」两格引航燃料接入油路。'
      a('两秒后，校验码传了回来。' + (h('wave') ? '符号旁多了半行确认标识。' : '') + reply, {
        fuel: 2,
        flags: ['signal'],
      })
      a(answer + reply, { fuel: 2, flags: ['signal'] })
      a('我用掉一格油调整姿态。符号闪了一下。' + reply, { fuel: 1, flags: ['signal'] })
      break
    }
    case contactDock: {
      if (!contactPreview(s) || !done(s, 'MAIN-02') || h('signal') || s.station !== 8) break
      face = 'ai'
      who = '接驳口 · 引航员'
      body = contactDockBody
      a(contactConfirmed, { text: '确认目的地：地球。', fuel: 2, flags: ['signal'], side: true })
      break
    }
    case 'MAIN-03': {
      body = contactPreview(s)
        ? '◇　太阳系入口已接通。\n舱门对接时，终端退出一枚没有铭文的录音片。她把它放在交接盘上，没有替我拆封。我把它收进内袋，走到单人渡船的舷梯旁。再往前，短波就够不到这里了。'
        : '◇　太阳系入口已接通。\n终端从接口里退出一枚没有铭文的外星录音片。我收进内袋，站在单人渡船的舷梯旁。再往前，短波就够不到这里了。'
      if (reachable(s, 'frt'))
        a('周领班在那头翻了几页纸。「核对完了。下回记得来吃饭。」', {
          text: h('ledger') ? '接通周领班的短波，核对最后一页账。' : '接通周领班的短波，核对我的登船记录。',
        })
      if (reachable(s, 'res')) {
        const give = (friend || h('joint')) && !h('letterHome')
        a(
          give
            ? '联名信从终端吐了出来。弥禾说：「替我们看看天。」'
            : '弥禾的翻译簧颤了两下。「到了报平安。」',
          {
            text: give ? '请弥禾传来要带去地球的联名信。' : '「弥禾，我要下船了。」',
            flags: give ? ['letterHome'] : [],
          },
        )
      }
      if (reachable(s, 'rim'))
        a('夏岚收到最后一组坐标，用航灯闪了三下。', {
          text: h('sketch') ? '把草图的最后一组坐标回传给夏岚。' : '在公频上向夏岚报出最后一组坐标。',
        })
      for (const [text, result] of [
        ['给还在路上的人留一段讯息。', '发信灯熄灭了。'],
        ['整理本局的航行记录。', '我把停泊单依日期排好。'],
        ['收起录音片，直接登船。', '我拉起踏板，关好舱门。'],
      ])
        if (opt.length < 3) a(result, { text })
      break
    }
    case 'SOS': {
      face = 'radio'
      who = port(s) ? '港内值守台' : '巡航拖船'
      body = (port(s) ? '船还系在栈桥。加注窗只剩最后一分钟。' : '船在漂移。巡航拖船只肯等到备用电池耗尽。') +
        '油表归零，不能启程。这次行动后仍没有燃料，航程就会中断。'
      const token = shipment(s)
      if (token)
        a('窗口确认了编号，补给入舱，凭证注销。', {
          text: '出示本站有效的预付凭证。',
          redeem: token,
          fuel: token === 'box' ? 5 : 3,
        })
      else a('两枚信用点换来三格应急油。', { text: '付两枚信用点，接上油管。', fuel: 3, money: -2 })
      // Earlier releases offered work on every SOS. Decode it only inside a completed replay prefix.
      if (!historical) {
        const aid = h('help') && reachable(s, 'res') && !h('aidUsed')
        const pump = [3, 5].includes(s.station) && !s.history.some((x) => x.id === 'SOS' && x.key === 'D') &&
          !(h('drift') && s.station === reached(s, 'SPC-05') + 1)
        if (aid) {
          add('弥禾在短波里认出了我的呼号。「我们匀出了一份油，只够帮这一次。」')
          a('弥禾替我结清了这次加注，船队的应急份额已经用完。', {
            text: '请弥禾把船队留的那份油转给我。', fuel: 2, flags: ['aidUsed'],
          })
        } else {
          add('公共频道里只有自动回执。附近没有能赶来送油的船。')
          a('我守着频道，直到最后一盏指示灯暗下去。没有船能及时赶到。', {
            text: '发出求救信号，守听最后一轮回音。',
          })
        }
        a('我收起接头，交回了通行签。', { text: '放弃补给，结束本次航行。' })
        if (pump) {
          add('栈桥上挂着一张急修单。转运泵卡住了，修好可以领油。')
          a('老泵重新转动。值班员收走急修单，按工时给我结了油。', {
            text: '修好转运泵，用急修单换油。', skill: 1, fuel: 3,
          })
        }
        break
      }
      a('轮值结束，约好的推进剂一格格注入。', {
        text: '「我替班，工钱直接折油。」',
        fuel: h('cold') || (h('modified') && s.station - reached(s, 'SPC-01') <= 2) ? 1 : 2,
      })
      a('我让最后一根油管收了回去。', { text: '放弃这次接管，等下一班。' })
      a('老泵重新转动。值班员照维修价给我结了油。', {
        text: '修复卡住的转运泵，按维修工时换油。',
        skill: 1,
        fuel: 3,
      })
      break
    }
    default:
      throw Error(id)
  }
  if (id === 'EXL-05' && h('shuttle')) add('弥禾低头核对艇号。「先前那艘穿梭艇的乘客已经报了平安。」')
  if (id === 'CAR-05' && h('tech')) add('上回让过铺位的技师调好了辅助泵，手工加固能省一格油。')
  if (id === 'CAR-05' && h('tech')) opt[2].fuel = Math.min(0, (opt[2].fuel || 0) + 1)
  if (!signalTrial(s) && id === 'FRT-03' && h('calibrated')) add('校准过的仪表显示，A 的信号强度完全没有随距离改变。')
  if (id === 'FRT-06' && h('wreck')) {
    add('货柜黑匣子里那次急转也发生在南侧。')
    if (note || h('survey')) {
      add('我把最后十秒的航迹叠在' + (note ? '易货换来的航图' : '碎石带的测绘图') +
        '上。货柜急转的地方，正压在碎石南移的路线上。两份记录对上了。等到第四小时再走北缝，或多花燃料绕外缘，避开这片暗礁。')
    }
  }
  if (id === 'MAIN-02' && h('loanCard') && reachable(s, 'res'))
    add('弥禾通过短波提醒我，附卡上的港务校验码还能用。')
  if (id === 'MAIN-03') for (const op of opt) op.fuel = -1
  if (s.threat >= 2 && s.station < 8)
    add('外环拦截网已两次点到我的呼号。再留下一条可追查的记录，通道就要封死了。')
  if (s.errors >= 2 && s.station < 8) add('航图边缘只剩最后一条校准线。再错一次，姿态控制就会彻底失效。')
  return {
    title: id === contactDock ? contactDockTitle : entry?.title || '油表归零 · 最后一次接管',
    body,
    face,
    who,
    scene: id === 'MAIN-01' ? 'port' : id === 'SOS' ? 'dark' : port(s) ? 'dock' : 'night',
    options: opt,
  }
}
