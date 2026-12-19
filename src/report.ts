import { miheCaseResult } from './miheExpansion.ts'
import { reportCargoCause } from './reportCauses.ts'
import { places } from './model.ts'
import type { State } from './model.ts'

// Use the recorded stops, including arrivals with no event. A shortcut can
// advance the station index by more than one. Station zero is the origin.
export function report(s: State, balance: number, rollLine: RegExp, difficulty: string) {
  const stops = new Set<number>()
  let hits = 0, misses = 0
  for (const h of s.history) {
    if (h.station) stops.add(h.station)
    if (h.arrival) stops.add(h.arrival)
    const result = h.result.match(rollLine)?.[3]
    if (result === '成功') hits++
    if (result === '失败') misses++
  }
  const win = s.end === 'earth'
  const last = s.history.at(-1)
  const voluntary = s.id === 'FAIL-01' && last?.id === 'SOS' && last.key === 'C'
  const headline = win ? '欢迎回家' : voluntary ? '主动停航' : '航程中断'
  const reason = win ? '恭喜通关' : voluntary ? '放弃补给' : s.id === 'FAIL-01' ? '燃料耗尽'
    : s.id === 'FAIL-02' ? '遭遇拦截' : s.errors >= 3 ? '航向失控' : '航行事故'
  const stat = (label: string, value: number | string) =>
    '<div><dt>' + label + ' </dt><dd>' + value + '</dd></div>'
  const dice = hits + misses ? '<span>掷骰　成功 ' + hits + '　失败 ' + misses + '</span>' : ''
  const cargo = reportCargoCause(s)
  const caseResult = miheCaseResult(s)
  const cases = [...(caseResult ? [{choice:caseResult.cause,consequence:caseResult.effect}] : []),
    ...(cargo ? [cargo] : [])]
  const explanation = cases.length
    ? '<section class="report-cause" aria-labelledby="report-cause-title"><h2 id="report-cause-title">这趟航程的选择与后果</h2>' +
      cases.map(cause => '<div class="cause-pair"><p><strong>当时</strong> ' + cause.choice +
        '</p><p><strong>后来</strong> ' + cause.consequence + '</p></div>').join('') + '</section>'
    : ''
  return '<section class="report ' + (win ? 'home' : 'adrift') + '" aria-label="航程战报">' +
    '<div class="vista"><canvas id="finale" width="320" height="108" aria-hidden="true"></canvas>' +
    '<div class="dispatch"><div>航程战报　/　2127</div><h1>' + headline +
    '</h1><p>' + places[s.station] + ' · ' + reason + '</p></div></div>' +
    explanation + '<dl>' + stat('难度', difficulty) + stat('到访站数', stops.size) +
    stat('完成事件', s.history.filter(h => !h.side).length) + stat('本局航迹', '+' + (s.traces - s.start)) +
    '</dl><div class="totals">' + dice + '<span>可用航迹 ' + balance + '</span></div></section>'
}

// Fixed pixel scenes. All texture comes from integer coordinates, independent
// of the voyage RNG. Text and statistics remain selectable outside the canvas.
export function paintReport(el: HTMLCanvasElement, home: boolean) {
  const c = el.getContext('2d')!
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const ink = '#10182b', frost = '#9fcad9', gold = '#ffd695'
  const star = (x: number, y: number, color: string) => {
    rect(x-2,y,5,1,color)
    rect(x,y-2,1,5,color)
    rect(x,y,1,1,'#fffbe7')
  }
  const disc = (x: number, y: number, radius: number, color: string) => {
    for (let i=-radius; i<=radius; i++) {
      const n = Math.floor(Math.sqrt(radius*radius-i*i))
      rect(x-n,y+i,n*2+1,1,color)
    }
  }
  rect(0,0,320,108,ink)
  if (home) {
    // Sunrise over the Pacific. Nested bands follow the curvature of Earth.
    const sky = ['#1e2540','#332e4d','#593f5a','#885262','#c46a5f','#f98f58',gold]
    for (let x=0;x<320;x++) {
      const y = 55 + Math.round((x-245)**2/355)
      sky.forEach((v,i)=>rect(x,y-[53,37,26,18,11,6,2][i],1,60,v))
    }
    disc(258,53,29,'#ffad6038')
    disc(258,53,22,'#ffd17955')
    disc(258,53,16,'#fff0b1')
    for (let i=0;i<42;i++) rect(146+(i*53)%171,37+(i*13)%23,i%17+2,1,'#ffe5a544')
    for (let x=0;x<320;x++) {
      const y=55+Math.round((x-245)**2/355)
      rect(x,y,1,55,'#fff4c8')
      rect(x,y+2,1,54,'#95d4d8')
      rect(x,y+4,1,53,'#548ea4')
      rect(x,y+8,1,50,'#336480')
      rect(x,y+15,1,47,'#284463')
      rect(x,y+26,1,40,'#192b48')
      for(let j=4;y+j<108;j++) {
        const v=Math.sin((x+j)/14)+Math.cos(x/8-j/5)+Math.cos(x/3+j/4)*.37+Math.sin(j/1.6+x/4)*.26
        if(v>.65) rect(x,y+j,1,1,j<12?'#689e9b':j<19?'#3c7079':'#1c394d')
        if(j>13 && v>.56 && v<1.05 && (x*13+j*37)%9<3) rect(x,y+j,1,1,(x+j)%3?gold:'#db8956')
        if(Math.cos(j*1.33+Math.sin(x/9)*2+x/7)+Math.sin(x/6-j/3)>1.43)
          rect(x,y+j,1,1,j<9?'#ffedc3':j<19?'#99b7bd':'#465a71')
      }
    }
    rect(221,54,70,1,'#fff2c1')
  } else {
    // A broken debris field crosses a waning, ice-blue moon.
    for (let i=0;i<6;i++) disc(270,36,66-i*8,'#47759414')
    disc(270,36,28,'#51798f')
    disc(271,36,27,frost)
    disc(276,39,28,'#355573')
    disc(278,40,28,'#243954')
    disc(280,41,28,'#19263e')
    for (let x=125;x<320;x++) {
      const y=105-(x-125)*.33
      for (let i=0;i<4;i++)
        rect(x,y+i*4-Math.sin(x*.03)*3,1,1+i,'#58859922')
      if (x%3===0) rect(x,y+(x*31)%23-6,2,1,'#8ebfd487')
    }
    for(let i=0;i<32;i++){
      const x=129+(i*83)%190,y=92-(x-150)*.4+(i*13)%41-10,n=i%5+1
      rect(x,y,n+2,n,'#374a65')
      rect(x-1,y+1,n,n,'#1c293f')
      rect(x,y,n,1,'#7894aa')
    }
  }
  for(let i=0;i<178;i++) {
    const x=(i*59+17)%320, y=(i*i*3+i*47+7)%107
    if(home ? y<30 : Math.hypot(x-270,y-36)>32)
      rect(x,y,1,1,['#5a637c','#869ab3','#dcd5bb'][i%3])
  }
  star(178,17,home?gold:frost)
  star(304,21,frost)
  star(151,home?52:84,'#829ab5')
  // Stepped ferry silhouette, paired nacelles and a lit bridge.
  c.save()
  c.translate(home?194:182,home?25:41)
  // Draw the tilt one pixel column at a time to keep the edges sharp.
  const hullPixel: typeof rect = home ? rect : (x, y, w, h, color) => {
    for (let i=0; i<w; i++) rect(x+i, y+Math.floor((x+i)/6)-5, 1, h, color)
  }
  const rim=home?'#ffdba1':'#83a9be', hull=home?'#8b6060':'#49607b'
  if(home) {
    for(const y of [13,20]){
      hullPixel(-40,y,58,1,'#ffad7b75')
      hullPixel(-14,y-1,31,3,'#ff9b67')
      hullPixel(1,y,15,1,'#fff5c3')
    }
  }
  hullPixel(16,8,29,13,ink)
  hullPixel(7,11,48,7,ink)
  hullPixel(44,12,15,4,ink)
  hullPixel(10,9,7,5,hull)
  hullPixel(17,3,4,9,ink)
  hullPixel(17,3,1,7,rim)
  hullPixel(21,6,8,4,ink)
  hullPixel(29,1,1,10,ink)
  hullPixel(29,1,1,1,'#ff957a')
  hullPixel(33,5,9,6,ink)
  hullPixel(36,4,5,1,rim)
  hullPixel(19,9,27,2,hull)
  hullPixel(27,11,25,2,hull)
  hullPixel(42,13,14,1,rim)
  hullPixel(34,7,7,1,home?gold:frost)
  hullPixel(19,8,26,1,rim)
  hullPixel(12,14,24,1,'#36425a')
  hullPixel(12,18,17,5,ink)
  hullPixel(12,18,18,1,hull)
  hullPixel(9,11,1,5,rim)
  hullPixel(12,19,1,3,rim)
  for(let x=21;x<44;x+=4)hullPixel(x,15,2,1,home?gold:'#5f7992')
  if(!home) {
    hullPixel(47,12,2,1,'#ff9674')
    hullPixel(-9,19,7,2,'#50657d')
    hullPixel(1,12,3,4,'#627389')
    hullPixel(-24,13,3,2,'#a4b9c7')
  }
  c.restore()
}
