// The port is drawn on its own low-resolution layer. No UI or text in the scene.
let drawHarborSky: ((time: number) => void) | undefined
export function twinkleHarbor(time: number) { drawHarborSky?.(time) }
export function harbor(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const ink='#111625', steel='#353e56', edge='#657992', light='#94afc5', glow='#ffcb7c'
  const b=(x:number,y:number,w:number,h:number,col:string)=>{
    c.fillStyle=col
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  const l=(x:number,y:number,x2:number,y2:number,col:string,w=1)=>{
    const steps=Math.max(Math.abs(x-x2),Math.abs(y-y2),1)
    for(let i=0;i<=steps;i++) b(x+(x2-x)*i/steps,y+(y2-y)*i/steps,w,w,col)
  }
  let seed=57
  const rand=(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  const halo=(x:number,y:number,r:number,col:string)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Wide margins allow the viewport to crop without losing the dock or lamp.
  const sky=c.createLinearGradient(0,0,0,240)
  sky.addColorStop(0,'#101728');sky.addColorStop(.52,'#1d2c44');sky.addColorStop(1,'#455878')
  c.fillStyle=sky;c.fillRect(0,0,364,240)
  const snapshot = () => {
    const layer = canvas.cloneNode() as HTMLCanvasElement
    layer.getContext('2d')!.drawImage(canvas, 0, 0)
    return layer
  }
  const base = snapshot()
  const stars = Array.from({length:280}, (_,i) => ({
    x:rand(364),y:rand(208),tone:rand(4),
    bright:i%8===0,phase:i*2.39996,speed:.0016+i%17*.00017,
  }))
  c.clearRect(0,0,364,240)
  // Orbital dock: distant vertical arc, shadowed sections and the near rail.
  for(let y=0;y<178;y++){
    const x=245-Math.sqrt(105**2-(y-80)**2)
    b(x,y,20,1,'#192439');b(x,y,13,1,'#273650')
    b(x+1,y,6,1,y%17<2?'#121b2c':'#354866')
    b(x,y,1,1,y%19>1?'#586e8e':ink)
    if(y%11===0)b(x-2,y,18,2,'#263248')
    if(rand(8)===0)b(x+rand(12),y,1,3,edge)
  }
  const orbit=(x:number)=>143-5*Math.sqrt(Math.max(0,x-76))-0.18*(x-76)
  for(let x=76;x<364;x++){
    const y=orbit(x),h=3+(x-76)*.107
    b(x,y,1,h+4,'#131e31'); b(x,y,1,h,'#273650')
    b(x,y,1,h*.68,x%17===0?'#26364d':x%29<2?'#455877':'#394b69')
    b(x,y,1,2,'#637a99')
    if(x%21<2)b(x,y-1,1,h+3,'#253047')
    if(rand(6)===0)b(x,y+rand(7),1,1,edge)
    if(x%13===0) b(x,y-2-rand(7),1,10,'#4b5d78')
    if(x%25===2) b(x,y+h,1,rand(11),steel)
    if(x%14===0)l(x,y-3,x+14,orbit(x+14)-3,edge)
  }
  for(const x of [111,177,240,302]){
    const y=orbit(x)
    b(x,y-3,17,14,'#233049');b(x+1,y-4,15,2,edge)
    b(x+3,y+1,12,9,ink)
    for(const dx of [5,9])for(const dy of [3,6])b(x+dx,y+dy,3,2,x===240?glow:'#425572')
    if(x===240)halo(x+8,y+5,18,'#ffb35d66')
  }
  // Planet limb, layered ice and long wind-streaked cloud banks.
  for(let x=0;x<364;x++){
    const y=110+((x-362)**2)/560
    if(y>240)continue
    b(x,y-6,1,7,'#2e4767');b(x,y-3,1,6,'#4e799a')
    b(x,y,1,140,'#87b6cd');b(x,y+3,1,140,'#567fa1');b(x,y+11,1,140,'#3a5a80')
    for(let j=1;j+y<218;j++){
      const wave=Math.sin(x/19+j/5)+Math.sin(x/7-j/4)+.5*Math.cos(x/4+j/1.6)+.3*Math.sin(x+j/2)
      if(wave>1.1)b(x,y+j,1,1,j<9?'#acc6d5':j<35?'#769cba':'#6383a5')
      if(wave>1.8)b(x,y+j,1,1,'#b2c4d2')
    }
  }
  // Window frame and amber inspection lamp.
  b(0,0,49,224,'#22283c');b(32,0,6,217,ink);b(45,0,5,228,ink)
  b(0,0,364,16,ink);b(0,0,364,11,'#292f43');b(48,12,316,1,'#526581')
  for(let x=56;x<364;x+=45){b(x,0,3,14,ink);b(x+3,0,1,12,steel)}
  for(let j=0;j<7;j++)l(49+j,46,82+j,13,j<5?ink:edge)
  b(51,45,2,119,'#506782');l(51,163,91,203,'#5d7189',2)
  for(let i=0;i<66;i++)b(rand(30),rand(175),1+rand(3),rand(9),'#151a292f')
  b(8,0,7,180,'#181d30');b(23,0,2,119,steel)
  for(let i=0;i<3;i++){
    l(30,130+11*i,37,123+11*i,'#ae6833',5)
    l(64+i*13,8,69+i*13,3,'#c37b37',5)
  }
  for(let i=0;i<2;i++)for(let x=44;x<100;x++)
    b(x,14+Math.sin((x-44)*Math.PI/56)*(32+i*12),2,2,ink)
  b(20,0,2,52,ink);b(14,46,14,20,ink);b(17,43,8,25,ink)
  halo(21,56,38,'#ff9953aa');halo(21,56,16,'#ffae57bb')
  b(16,49,10,14,'#ffb155');b(18,51,6,10,'#ffe59d');b(19,53,4,6,'#fff7c8')
  for(const x of [17,24])b(x,48,1,16,'#744232')
  for(const y of [52,60])b(15,y,12,1,'#794533')
  // Steel rail, cargo boxes, foreground traveller.
  b(0,207,364,33,ink)
  for(let x=1;x<364;x+=31){b(x,211,29,17,'#23293c');b(x,209,29,1,steel)}
  for(let x=48;x<364;x+=54){b(x,181,6,46,ink);b(x,181,1,26,'#333e55')}
  b(0,179,364,8,ink);b(0,179,364,2,edge);b(0,182,364,1,steel)
  for(let x=0;x<364;x+=48)b(x,179,18,1,x===96?glow:light)
  for(const [x,y,w] of [[0,199,65],[263,200,66],[235,223,43],[324,192,54]]){
    b(x,y,w,45,ink);b(x+2,y+1,w-4,42,'#292e42');b(x+2,y,w-6,1,'#a57651')
    b(x+5,y+7,w-10,10,ink);b(x+8,y+9,w-16,6,steel);b(x+11,y,3,43,ink)
    for(let i=0;i<3;i++)l(x+18+i*10,y+25,x+23+i*10,y+20,'#935d35',3)
  }
  c.save();c.translate(116,133)
  b(-11,78,22,38,ink);b(-2,90,4,21,'#282d41')
  for(let y=0;y<89;y++){
    const w=y<19?Math.round(Math.sqrt(105-(y-10)**2)):y<25?8:y<43?12+(y-25)*.44:y<50?20:y<56?12:12+(y-56)*.16
    b(-w,y,2*w,1,ink)
    if(y>=24){b(-w+2,y,2*w-4,1,'#22283b');b(w-4,y,2,1,'#35394f')}
    if(y<16||y>=25&&y<42)b(-w,y,1,1,y%6===0?ink:'#aa7756')
    if(y<45)b(w-1,y,1,1,'#566079')
  }
  l(-10,12,-12,16,ink,2);l(8,9,12,14,ink,2)
  b(-10,19,22,6,'#161c2e');b(-9,20,19,1,steel);b(-7,25,15,2,ink)
  for(const y of [33,37])b(-6,y,11,2,'#775c53')
  l(-10,29,-13,49,ink,2);l(9,28,12,49,ink,2)
  b(-13,51,27,5,ink);b(7,53,9,11,'#14192b');b(8,54,7,4,steel)
  l(0,54,-9,87,ink,2);l(6,55,10,86,'#34374b',2)
  c.restore()
  const front = snapshot()
  drawHarborSky = time => {
    c.drawImage(base,0,0)
    for (const {x,y,tone,bright,phase,speed} of stars) {
      const pulse = .5 + .5 * Math.sin(time*speed+phase)
      if (bright && pulse > .23) {
        c.globalAlpha = .90 * pulse**3
        b(x-3,y-3,7,7,'#a3c9e744')
        b(x-2,y-2,5,5,'#b5e8ff96')
        b(x-3,y,7,1,'#e5f6ff')
        b(x,y-3,1,7,'#e5f6ff')
      }
      c.globalAlpha = .15 + .85*pulse
      b(x,y,bright ? 2 : 1,bright ? 2 : 1,
        ['#edf1fb','#a8c6e3','#7894af','#6b83a2'][tone])
    }
    c.globalAlpha=1
    c.drawImage(front,0,0)
  }
  drawHarborSky(0)
}
