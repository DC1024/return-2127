import { debt, has, reachable } from './model.ts'
import type { Action, Card, State } from './model.ts'

export function cargoEvidence(s: State) {
  return has(s, 'cargoTicket') || has(s, 'cargoWeights') || has(s, 'cargoReceipt')
}

function mark(action: Action, flag: string) {
  action.flags = [...(action.flags ?? []), flag]
}

export function cargoStory(s: State, c: Card) {
  const [a, b, third] = c.options
  const ticket = has(s, 'cargoTicket')
  const weights = has(s, 'cargoWeights')
  const receipt = has(s, 'cargoReceipt')
  const aboard = s.route === 'frt' && reachable(s, 'frt')

  switch (s.id) {
    case 'CAR-01':
      a.text = '签无记名临工票，少付一枚，睡货舱。'
      b.text = '按全价入正式配载表，收好签回的工票。'
      b.result = '周领班把我的执业编号写进配载表，撕给我一联签过字的工票。上面单列了床位和货损的责任。'
      mark(b, 'cargoTicket')
      third.text = '替这趟船复核配载，拿工时换铺位。'
      third.result = '我圈出三处配载差错。周领班把工位牌推过来。我把复核后的重量底联折进口袋。'
      if (s.storyGrowth) third.result += ' 如果到了转运港，可以用它核对封签。'
      mark(third, 'cargoWeights')
      break
    case 'CAR-03':
      third.text = '付查验费，把无标箱交去冷库复检，留一联交接回执。'
      third.result = '冷库收了三只箱。周领班把查验费记作垫款，我把盖过闸口章的冷库回执折进工牌套。'
      mark(third, 'cargoReceipt')
      // The badge identifies an on-site witness. It cannot stand in for
      // a cold-store receipt or a completed freight assignment.
      if (s.explicitContracts && aboard && s.progression?.equipped==='W')
        c.options.push({
          text:'出示盖章调度牌，用自己的工号申请现场开箱，留下值守。不收运费，也拿不到冷库回执。',
          result:'我守到三只箱子逐一开封。查验员把工号记在值守簿上。「箱子可以走了。冷库没接货，不能给你开回执。」',
          stamina:-1, flags:['witnessedBoxes'],
        })
      break
    case 'CAR-07': {
      c.body = '最后的转运港有一班往外走的接驳艇。闸口却把床位费、工费和货损挂在同一张未结单上。号牌滚到我手上。账单关不了，这张联运订位就不能签。'
      if (aboard) c.body += '\n周领班把红笔搁在单子上。「船要回内环了。这个账，你打算怎么关？」'
      else {
        c.face = 'radio'
        c.who = '转运港 · 联运窗口'
        c.body += '\n柜台扫到我带来的旧单据，把它们和港务档案并在一起。盖章和放行都能在这个窗口办。'
        // A separate carrier doesn't collect unrelated personal debts.
        const freightDebt = debt(s).filter(item => item === 'breach')
        a.money = -(1 + freightDebt.length * 2)
        for (const action of c.options) action.remove = freightDebt
      }
      if (ticket) c.body += '\n我翻出签回的工票，反面还有两行小字，分别写着乘客和承运方。'
      if (receipt || weights) c.body += receipt
        ? '\n冷库回执上的箱号还认得清。沿这号码能查到后续移交。'
        : '\n我摸到口袋里的重量底联。有人把后来上的重货记回了原来的装载批次。'
      if (ticket) {
        a.text = '按签回的工票拆账，只结自己的床位费。'
        a.money = -1
        a.remove = []
        a.result = '窗口把我从货损那一栏划出去，承运方的账另开一张。床位费结清，我拿到一联写着「乘客自行离港」的放行单。其他个人欠项仍各自有效。'
        mark(a, 'cargoRelease')
      } else {
        a.text = '按窗口报价付现，结清这一票。'
        a.result = '账上盖了结清章。接驳艇放下舷梯，我收好收据。'
        mark(a, 'cargoPaid')
      }
      if (receipt || weights) {
        b.text = receipt ? '持冷库回执查交接，把错挂的箱子划回货主。' : '拿重量底联对封签，重做货损单。'
        b.result = receipt
          ? '箱子签收在冷库，后来是另一家承运方提走的。柜台把箱号和签收次序写回交接簿，把更正联交还给我。'
          : '底联对上了原封签。我们拆开两批货的登记，重新过秤。窗口把那笔货损从我的配载工时里划掉，给了我一张重开的货单。'
        mark(b, receipt ? 'cargoTransfer' : 'cargoCorrection')
      } else {
        b.text = '到窗口值一班，按原账逐项清点，以工抵款。'
        b.result = '我和值班员清到最后一项。工时抵了摊派，窗口收走旧单并开出核减联。'
        mark(b, 'cargoShift')
      }
      third.text = '接一单偏港转运，用下一程运费和补给结这笔账。'
      third.result = '我接下密封件和可追踪的运单。窗口把原账冲抵，两格船油先随接驳艇走。交货后，这份运单才算完。'
      mark(third, 'cargoWaybill')
      break
    }
    case 'CAR-08':
      if (has(s, 'cargoRelease')) c.body += '\n我把放行单压在桌上。周领班把原先夹在一起的两张账单分开，收回承运的那张。'
      if (has(s, 'cargoCorrection') || has(s, 'cargoTransfer')) c.body += '\n周领班把更正联抄进船账，把原联递回给我。「你带着。以后遇上对单，能看出是哪一班改的。」'
      if (has(s, 'cargoWaybill')) c.body += '\n偏港的回执这时才回来。我看着窗口把运单上的「待收」划掉。'
      break
  }
}

export function cargoLandfall(s: State) {
  if (has(s, 'cargoRelease')) return '登记员问我是随船还是自己来的。我指着放行单上的乘客栏，让她把承运方那一栏留空。'
  if (has(s, 'cargoTransfer')) return '我把冷库回执和更正联夹在一起递进窗口。地球的登记员这才把跟船的人和那三只箱分成两行。'
  if (has(s, 'cargoCorrection')) return '地球登记员把重开的货单贴上扫描板。我等她把两批货分开录完，才把原来的重量底联收回口袋。'
  if (has(s, 'cargoWaybill')) return '我把最后一联运单投进地球港的回执箱。纸上还印着「运费抵扣船位」。这回我终于能只填自己的名字。'
  if (has(s, 'cargoShift') || has(s, 'cargoPaid')) return '我把结清的收据压进证件夹。到了地球，再没有哪张货单能替我填上目的地。'
  return ''
}
