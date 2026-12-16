import { has, reachable, voucher, levels } from './model.ts'
import type { Action, Card, State, ID, Route } from './model.ts'
const act = (text: string, result: string, change: Partial<Action> = {}): Action => ({
  text,
  result,
  ...change,
})
const wages = (s: State, amount: number) => amount + levels[s.difficulty].job
const numeral = (amount: number) => '零一两三四五'[amount]
const receipt = (leg = false) =>
  act('把双联提油单递进窗口。', '两格燃料入舱。存根和正联一起打了孔。', { redeem: true, leg })
const echo = { id: 'echo', at: 3, rank: 2, beforeSignal: true, contact: 'res', requires: ['help'] } as const
const archive = { id: 'archive', at: 2, rank: 1 } as const
const voices: Record<Route, string> = {
  res: '弥禾用两声短促的颤音回答。译器慢了一拍，才吐出一句「到了报平安」。',
  frt: '周领班照例问我有没有拿齐东西。等我说完，他又问了一遍。',
  rim: '夏岚把航灯连闪了三下。这一回我看懂了。',
}
function goodbye(r: Route): Action {
  const words = {
    res: '「弥禾，往后不用替我留床了。」',
    frt: '「领班，我要下船了。谢谢你捎我。」',
    rim: '「夏岚，我看见引航灯了。」',
  }
  return act(words[r], voices[r], { leg: true })
}
export const cards: Record<ID, (s: State) => Card> = {
  trust: () => ({
    title: '先相信谁',
    who: '港务值班员 · 我',
    face: 'self',
    scene: 'port',
    body: '撤离舱还连着栈桥。隔着舷窗，殖民地的灯一片片熄灭。\n中转站只留了一个对接窗口。乘客举着安置船的回信，货舱有人喊着缺个理货员。终端上还有一串没核过的船号。',
    options: [
      act('「让我听听安置船那边怎么说。」', '我跟着乘客上了安置船。门边挂满了写着住址的布条。', {
        board: 'res',
      }),
      act('挽起袖子，去货舱找领班。', '我登上补给船，周领班把手套抛给我。「先替我看看这批货。」', {
        board: 'frt',
        meet: 'frt',
        connect: 'frt',
      }),
      act(
        '用港务钥匙核对终端上的船号。',
        '只有维修船的呼号对得上。我刚踏进舱门，驾驶员夏岚就给我腾出了副座。',
        {
          board: 'rim',
          meet: 'rim',
          connect: 'rim',
          flags: ['trace'],
          follow: archive,
        },
      ),
    ],
  }),
  beds: () => ({
    title: '名单以外的人',
    face: 'res',
    who: '弥禾 · 安置联络人',
    scene: 'dock',
    body: '弥禾把颈侧的翻译簧拨到人类语频。两片鳍冠贴着高领，腾出地方给身后的人看屏幕。\n「床位照名单发。」队尾那个女人我认得。撤离时，是她替我压住了舱门。表上没有她。',
    options: [
      act('把自己的名字写在空格里。', '我领到了靠窗的上铺。队伍还没动。', { meet: 'res', connect: 'res' }),
      act('「我能作证，她跟我一起上的船。」', '弥禾把我的工号抄在她名字旁边。她分到了一张折叠床。', {
        meet: 'res',
        connect: 'res',
        flags: ['help'],
        follow: echo,
      }),
      act('翻出围栏旁的纸质交接簿。', '那一页被雨泡透了，复写纸上还印着她的签名。', {
        meet: 'res',
        connect: 'res',
        flags: ['paper', 'help'],
        follow: echo,
      }),
      act('核对停泊时刻，给空着的夜班舱开临时铺位。', '铺位合规，连值班室外的两家人也住进来了。', {
        skill: 0,
        meet: 'res',
        connect: 'res',
        flags: ['paper', 'help'],
        follow: echo,
      }),
    ],
  }),
  call: (s) => ({
    title: '下一班船不等人',
    face: 'res',
    who: '弥禾 · 登船廊桥',
    scene: 'dock',
    body: '我的船票已打孔。弥禾伸出一截细长的指节，压住卷起来的名单。「再帮我对一页？」\n接驳桥开始回收。留下就赶不上这班了，码头上只剩一艘还在装货的补给船。两艘船的下一站都是白栈港。',
    options: [
      act('背起行李，回安置船。', '舱门合上，弥禾在玻璃另一边冲我点了点头。', { leg: true }),
      act('「把笔给我。最后一页我来对。」', '名单对完，弥禾领我去见周领班。我用一班夜勤换了货船的铺位。', {
        leg: true,
        board: 'frt',
        meet: 'frt',
        connect: 'frt',
        flags: ['help'],
        follow: echo,
      }),
      has(s, 'paper')
        ? act('把带签名的那一联交给弥禾，再登船。', '「背面有旧港的索引。」弥禾替我约了白栈港的档案席。', {
            leg: true,
            follow: archive,
          })
        : act('报出我记得的工号，赶上接驳。', '我一口气报了六个号。最后一个是在舱门里喊的。', {
            leg: true,
          }),
    ],
  }),
  freight: (s) => ({
    title: '少了一联的货票',
    face: 'frt',
    who: '周领班 · 补给船',
    scene: 'dock',
    body: '一罐油贴着两张船名。领班没让人拆封。「原船和站方都点头，咱们才好动它。」\n隔壁维修船来催货。驾驶员把副座上的包挪开，说能捎一个认得旧港印章的人。交接一完，两艘船就要离港去白栈港了。',
    options: [
      act('把原船和站务接到一条线上，当面重签。', '两头都盖了章。领班给我开了张双联提油单，白栈港通兑。', {
        leg: true,
        flags: ['stub'],
      }),
      act('带上封签，去维修船上认章。', '夏岚把封签收进工具盒。我们随维修船先走。', {
        leg: true,
        board: 'rim',
        meet: 'rim',
        connect: 'rim',
        flags: ['trace'],
        follow: archive,
      }),
      act('「原封退回。我去卸下一批。」', '我卸了半夜的盐，换来' + numeral(wages(s, 3)) + '枚信用点。', {
        leg: true,
        money: wages(s, 3),
      }),
      act('从停泊底单找出原船的代签人，请站方复核。', '双方签字放行。我拿到一张双联提油单，还有一份工钱。', {
        leg: true,
        skill: 0,
        money: wages(s, 2),
        flags: ['stub'],
      }),
    ],
  }),
  rim: (s) => ({
    title: '灯塔背面',
    face: 'rim',
    who: '夏岚 · 边境维修船',
    scene: 'night',
    body: '在边境，灯塔熄灭才准离港。夏岚指着对面一排黑窗。「他们没收到规程，还在等灯亮。」\n公频里传来一阵簧片的颤音。安置船的联络人正在找一个懂港务手势的人。过了灯塔，就是白栈港。',
    options: [
      act('等灯灭，给夏岚报秒。', '黑暗里，夏岚数着我的拍子穿过塔群。', { leg: true, flags: ['lit'] }),
      act('去安置船的前窗，打出离港的手势。', '高领外的翻译簧颤了两下。「我叫弥禾。」他们留我一起走。', {
        leg: true,
        board: 'res',
        meet: 'res',
        connect: 'res',
        flags: ['help'],
        follow: echo,
      }),
      act('替站里重录一次通告，再跟维修船走。', '第二次播报时，等候的船开始有序离港。站里结了工钱。', {
        leg: true,
        money: wages(s, 2),
      }),
      act('按塔背的反光，给整队船领航。', '船队穿过暗区，夏岚把备用油匀给了我。', {
        leg: true,
        skill: 2,
        fuel: 1,
        flags: ['lit'],
      }),
    ],
  }),
  echo: () => ({
    title: '有人还记得',
    face: 'res',
    who: '弥禾 · 短波来电',
    scene: 'night',
    body: '「还记得那一夜吗？这里有人想跟你说话。」弥禾把拾音器递出去。一阵衣料摩擦声。\n「我们如今在浮标值班。维修船就在旁边，要我替你问问有没有空位吗？」',
    options: [
      act('「麻烦引见一下，我带着行李过去。」', '夏岚把我的包挂到副座后。舷窗外，值班员还在挥手。', {
        board: 'rim',
        meet: 'rim',
        connect: 'rim',
      }),
      act('「你们怎么知道我在这儿？」', '「我们每晚都念那批船号。总有一个会回答。」', {
        flags: ['relay'],
      }),
      act('「我这边有位置。替我向大家问好。」', '那边静了一下，接着好几个人一起说了晚安。'),
    ],
  }),
  archive: (s) => ({
    title: '旧名单上的新地址',
    face: 'self',
    who: '白栈港 · 档案席',
    scene: 'dock',
    body:
      '「七号泊位靠墙那盏灯又坏了。你回来，走亮着的那边。」\n我听完父亲的留言，把现行泊位表从头数了一遍。一、二、三、四、五、六。到底了。桌角的读片机还能用。要替全港备份胶片，得借船上的电，烧两格油。' +
      (s.fuel < 2 ? '油只够抢存半批。' : '') +
      '补油窗口就要关了。',
    options: [
      act(
        '把旧撤离名册送进读片机，翻到末页。',
        '六号下面还有一行「七号泊位」。坐标栏被人用尺子比着，划得一点也不剩。',
        { flags: ['old'] },
      ),
      act(
        s.fuel < 2 ? '用最后一格油，先抢存一半胶片。' : '接通船上的发电机，帮档案员抢存整批胶片。',
        '胶片封进了避光箱。档案员抢在关窗前结清了' + numeral(wages(s, s.fuel < 2 ? 2 : 4)) + '枚工钱。',
        { fuel: s.fuel < 2 ? -1 : -2, money: wages(s, s.fuel < 2 ? 2 : 4) },
      ),
      act('合上册子。去栈桥接一班短工。', '离港铃响之前，我把一排空箱搬回了岸上。', {
        money: wages(s, 2),
      }),
    ],
  }),
  supply: (s) => ({
    title: '泵房快打烊了',
    face: 'radio',
    who: '白栈港 · 值班窗口',
    scene: 'dock',
    body:
      '「两枚信用点，换两格油。想省着点就帮我盘管子，工钱' +
      numeral(levels[s.difficulty].coil) +
      '格。」\n柜台下压着一张纸条：旧航港泊位表已更新，现只列一至六号。' +
      (voucher(s) ? ' 窗口还收双联提油单。' : ''),
    options: [
      voucher(s)
        ? receipt()
        : s.credits >= 2
          ? act('数出两枚信用点，接上油管。', '油表往上跳了两格。', { money: -2, fuel: 2 })
          : act('拿一班清洁工时抵油钱。', '洗完泵房，我领了一格油。', { fuel: 1 }),
      act(
        '把散在地上的软管盘好。',
        '我收好最后一卷软管，值班员给了我' + numeral(levels[s.difficulty].coil) + '格油。',
        { fuel: levels[s.difficulty].coil },
      ),
      act('「能替我调一下旧撤离名册吗？」', '值班员指了指身后。档案席的门还开着。', { follow: archive }),
      act(
        '换掉泵上漏气的密封环，按维修工时结。',
        s.difficulty === 1
          ? '泵不再嘶嘶漏气。值班员按双份工时给我结了油。'
          : '泵不再嘶嘶漏气。值班员按工时给我结了' + numeral(levels[s.difficulty].repair) + '格油。',
        {
          skill: 1,
          fuel: levels[s.difficulty].repair,
        },
      ),
    ],
  }),
  cross: (s) => ({
    title: '最后一趟摆渡',
    face: 'self',
    who: '白栈港 · 外环栈桥',
    scene: 'dock',
    body:
      '去长夜浮标要烧一格油。拖着无人认领的行李舱一起走，还要再烧一格。' +
      (voucher(s) ? '栈桥口的窗口能兑提油单。' : '') +
      '\n浮标外没有加油站。要是耗尽燃料，只有换班的拖船能接上我们。',
    options: [
      voucher(s)
        ? receipt(true)
        : act('系好安全带，按原定的班次出港。', '引擎平稳地响了一路。我们贴上了浮标的阴面。', {
            leg: true,
          }),
      s.route === 'frt'
        ? act('替安置船装好行李，搭他们的船走。', '弥禾给我递来一杯热水。行李舱塞得满满当当。', {
            leg: true,
            board: 'res',
            meet: 'res',
            connect: 'res',
          })
        : act(
            '上货船替人值夜，跟船去浮标。',
            '周领班让我在值班表上签了名，先付了' + numeral(wages(s, 2)) + '枚信用点。',
            {
              leg: true,
              board: 'frt',
              meet: 'frt',
              connect: 'frt',
              money: wages(s, 2),
            },
          ),
      s.fuel < 2
        ? act('把行李舱交给站里，随船离港。', '路上只剩最后一格油。到浮标时，引擎停了。', { leg: true })
        : act('多烧一格油，把行李舱拖去浮标。', '行李舱稳稳入轨。拖缆一松，油表也落了下来。', {
            leg: true,
            fuel: -1,
          }),
      act('沿阴影里的旧航标滑行，把行李舱捎上。', '靠旧航标省下了拖带的油。', { leg: true, skill: 2 }),
    ],
  }),
  rescue: (s) =>
    s.station <= 2
      ? {
          title: '补油窗口的卷帘',
          face: 'radio',
          who: s.station === 1 ? '环带中转站 · 末班窗口' : '白栈港 · 末班窗口',
          scene: 'dock',
          body:
            '燃料见底，船还系在栈桥边。值班员拉下半扇卷帘。「要两格就付两枚，或者留下值夜。再晚一点，全港清场，你只能跟我们去留守区了。」' +
            (voucher(s) ? '我口袋里还有双联提油单。' : ''),
          options: [
            voucher(s)
              ? receipt()
              : act('从刚领的工钱里数出两枚，买两格油。', '两格油入舱。卷帘在我身后落了锁。', {
                  money: -2,
                  fuel: 2,
                }),
            act('「我替你守一夜，明早给我加油。」', '天亮时，值班员照约送来两格油。', { fuel: 2 }),
            act('摇摇头，让他把卷帘拉下去。', '卷帘落地，最后一根油管也被收回去了。'),
            act('替站里修好卡住的卷帘，按工时换油。', '值班员从夜班储备里匀给我三格油。', {
              skill: 1,
              fuel: 3,
            }),
          ],
        }
      : {
          title: '拖船只停一次',
          face: 'radio',
          who: '换班拖船 · 近距呼叫',
          scene: 'dark',
          body:
            '油表归零，引擎已经停了。拖船的探照灯正扫过舷窗。\n「可以跟班换油，也可以付两枚。现在就得答复。我们一走，这座浮标就撤岗了，没人再送油过来。」' +
            (voucher(s) ? '对方也认白栈的双联单。' : ''),
          options: [
            voucher(s)
              ? receipt()
              : s.credits >= 2
                ? act('「接管吧。我付两枚。」', '管道里传来两声轻响。两格油到账，引擎重新亮起。', {
                    money: -2,
                    fuel: 2,
                  })
                : act('「我来替你们看一班仪表，换一格油。」', '我接下了仪表班，拖船送来一格油。', {
                    fuel: 1,
                  }),
            act('「我去收拖缆，工钱付油就行。」', '手套磨破了，换来一格油。拖船送完油才走。', {
              fuel: 1,
            }),
            act('关掉通话器，等下一艘船。', '探照灯移开了。换班表的最后一栏，写着今天。'),
            act('替拖船检修绞盘，换一罐燃料。', '绞盘恢复转动，拖船留下了满满三格油。', {
              fuel: 3,
              skill: 1,
            }),
          ],
        },
  signal: (s) => ({
    title: '空白频段',
    face: 'ai',
    who: '未识别终端 · 自动译文',
    scene: 'night',
    body:
      (has(s, 'relay')
        ? '值班员念到我的船号时，有另一个声音答了。'
        : has(s, 'lit')
          ? '三次明灭。跟灯塔背面的节拍一样。'
          : '浮标背后，一串灰青色符号越过了语言选择页。') +
      '\n「我们是维持此地航道的机器智能。已收到人类撤离信标。请确认目的地。」\n屏幕上只有一颗蓝色行星。我从没去过地球。',
    options: [
      act('「是地球。请给我一条能过去的航道。」', '对方送来两格燃料和一枚录音片。引航灯向远处逐盏亮起。', {
        fuel: 2,
        flags: ['gift'],
      }),
      act('把撤离信标里的地球坐标发过去。', '坐标原样返回，多了一条引航线。补给舱里有两格油和一枚录音片。', {
        fuel: 2,
        flags: ['gift'],
      }),
      act(
        '「地球那边，能接住这艘船吗？」',
        '「已经为你接通引航。」一只小舱靠上来，里面有两格油和一枚录音片。',
        { fuel: 2, flags: ['gift'] },
      ),
    ],
  }),
  fare: (s) => {
    // Preserve encounter order. A dead link leaves its original slot neutral.
    const links = s.people.map((r) => (reachable(s, r) ? r : null))
    return {
      title: '离开长夜以前',
      face: 'self',
      who: '返航舱 · 港务值班员',
      scene: 'night',
      body:
        '机器智能送来的返航舱已经接稳。再往前，短波就够不到这里了。\n' +
        (has(s, 'old')
          ? '那页被划去坐标的名册，夹在父亲的录音和外星录音片之间。'
          : '我把父亲的录音和那枚外星录音片分开放好。'),
      options: [
        links[0] ? goodbye(links[0]) : act('在公共频道留一声道别。', '发信灯熄灭。', { leg: true }),
        links[1]
          ? goodbye(links[1])
          : act('把一路的停泊记录整理好。', '纸页按日期排好，第一张还沾着家里的灰。', { leg: true }),
        links[2] ? goodbye(links[2]) : act('提起行李，登舱启程。', '我收起踏板，关好门。', { leg: true }),
      ],
    }
  },
}
