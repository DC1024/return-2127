import type { Portrait, Scene } from './model.ts'
// Each coordinate is one physical pixel on the low-resolution drawing surface.
function pen(el: HTMLCanvasElement) {
  const c = el.getContext('2d')!
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function line(x: number, y: number, X: number, Y: number, color: string, w = 1) {
    const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1)
    for (let i = 0; i <= n; i++) box(x + (i / n) * (X - x), y + (i / n) * (Y - y), w, w, color)
  }
  return { c, box, line }
}
const ink = '#111626',
  deep = '#202539',
  metal = '#394159',
  warm = '#f1bd73',
  lamp = '#ffe2a2',
  ice = '#91d3d9'
export function portrait(el: HTMLCanvasElement, p: Portrait) {
  const { box: b, line: l } = pen(el)
  b(0, 0, 32, 32, '#333c52')
  for (let i = 0; i < 32; i += 3) b(0, i, 32, 1, '#30364b')
  if (p === 'ai') {
    for (const x of [6, 15, 24]) {
      b(x, x === 15 ? 5 : 10, 2, x === 15 ? 22 : 12, ice)
      b(x - 2, 15, 6, 2, ice)
    }
    return
  }
  if (p === 'radio') {
    b(4, 10, 24, 16, ink)
    b(5, 11, 22, 13, metal)
    b(7, 13, 18, 6, deep)
    for (let i = 8; i < 25; i += 2) b(i, 14, 1, 2 + (i % 3), ice)
    b(8, 21, 4, 2, warm)
    b(22, 21, 2, 2, ice)
    l(8, 10, 15, 3, warm)
    return
  }
  b(6, 25, 21, 7, ink)
  b(3, 28, 27, 5, ink)
  b(10, 21, 13, 6, ink)
  if (p === 'res') {
    for (let j = 0; j < 10; j++) {
      b(4 + j, 3 + j * 1.6, 2, 11 - j / 2, '#72b5bd')
      b(25 - j, 1 + j * 1.5, 2, 10 - j / 2, '#b2d9cf')
      b(6 + j, 5 + j * 1.6, 1, 9 - j / 2, '#426675')
    }
    b(12, 11, 10, 11, '#517689')
    b(15, 11, 7, 8, '#91bcb9')
    b(18, 14, 5, 4, '#b1d5bd')
    b(8, 20, 16, 6, '#684656')
    b(7, 19, 10, 2, '#c76d55')
    b(10, 21, 6, 2, warm)
    for (let i = 0; i < 4; i++) b(21 + (i % 2) * 2, 19 + i * 2, 5, 1, lamp)
    l(6, 23, 18, 31, '#b55c49', 3)
    l(25, 24, 19, 31, '#834551', 3)
  } else {
    const rim = p === 'rim',
      boss = p === 'frt'
    const coat = rim ? '#577f99' : boss ? '#b76541' : '#485775'
    b(9, 7, 14, 14, ink)
    b(11, 9, 13, 10, '#915f51')
    b(17, 10, 7, 10, '#e0a16f')
    b(20, 13, 5, 5, '#ffd196')
    b(11, 19, 9, 4, '#93574a')
    b(8, 6, 13, 8, ink)
    b(7, 10, 8, 8, ink)
    b(10, 4, 9, 4, deep)
    b(9, 12, 5, 7, deep)
    b(13, 12, 3, 5, '#a06c5a')
    b(21, 10, 3, 3, ink)
    if (boss) {
      b(6, 8, 19, 3, warm)
      b(8, 4, 14, 5, '#d47d43')
      b(11, 3, 9, 4, warm)
      b(17, 4, 2, 4, deep)
      b(20, 9, 8, 2, ink)
      b(14, 18, 9, 4, '#b5a08a')
      b(15, 21, 6, 2, '#786a67')
    } else if (rim) {
      b(5, 4, 7, 7, ink)
      b(3, 8, 7, 8, ink)
      b(6, 7, 3, 3, warm)
      b(14, 7, 10, 4, '#477081')
      b(15, 7, 8, 1, ice)
      b(9, 12, 6, 6, metal)
      b(10, 13, 3, 4, ice)
    } else {
      b(11, 5, 12, 4, ink)
      b(16, 7, 9, 4, ink)
      b(20, 8, 6, 2, deep)
      b(10, 5, 10, 1, '#61657a')
    }
    b(6, 24, 15, 8, coat)
    b(4, 27, 14, 5, coat)
    b(8, 20, 8, 5, coat)
    b(8, 20, 6, 1, '#b5b5ae')
    b(5, 25, 8, 3, warm)
    b(4, 27, 8, 2, '#df743d')
    b(14, 24, 2, 8, deep)
    if (p === 'self') {
      l(19, 31, 25, 22, ink, 3)
      l(20, 31, 26, 22, ice)
      b(17, 29, 5, 3, '#bd7856')
    }
    if (boss) {
      b(7, 29, 13, 2, lamp)
      b(17, 23, 2, 9, lamp)
    }
  }
}
let redrawSky: ((time:number) => void) | undefined
export function twinkle(time:number) { redrawSky?.(time) }

export function panorama(el: HTMLCanvasElement, mode: Scene) {
  const { box: b, line: l, c } = pen(el)
  const night = mode === 'night' || mode === 'dark',
    earth = mode === 'earth',
    port = mode === 'port',
    dark = mode === 'dark'
  let seed = port ? 160 : night ? 74 : 98
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const r = (max: number) => Math.floor(rand() * max)
  function glow(x: number, y: number, n: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, n)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - n, y - n, n * 2, n * 2)
  }
  const sky = night
    ? ['#101529', '#202944', '#334864', '#466484', '#59829b', '#86b4b6']
    : earth
      ? ['#16233c', '#284766', '#467da0', '#96c4cd', '#f7d2a4', '#fff0c4']
      : ['#242941', '#434261', '#794d65', '#bc6861', '#ef8c58', '#ffd184']
  function blend(a: string, z: string, t: number) {
    return (
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(z.slice(i, i + 2), 16) * t)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    )
  }
  for (let y = 0; y < 128; y++) {
    const k = Math.min(4.999, (Math.floor(y / 2) * 2) / 16)
    b(0, y, 480, 1, blend(sky[Math.floor(k)], sky[Math.ceil(k)], k % 1))
  }
  // Cache the sky and foreground separately so stars stay behind the port.
  const base = document.createElement('canvas')
  base.width = 480
  base.height = 128
  base.getContext('2d')!.drawImage(el,0,0)
  const stars = Array.from({length:310}, (_,i) => ({
    x:r(480), y:r(60), phase:(i*2.39996)%6.283, speed:.0016+(i*37%23)*.000094,
    bright:i%9===0, warm:i%3!==0
  }))
  c.clearRect(0,0,480,128)
  // A distant, backlit world. Latitude bands are clipped to its disc.
  const cx = earth ? 270 : night ? 331 : 349,
    cy = earth ? 202 : night ? 62 : 76,
    R = earth ? 184 : night ? 48 : 66
  glow(cx, cy, R + 30, night ? '#91cfff96' : '#ffbf8677')

  for (let j = -R; j <= R; j++) {
    const dx = Math.floor(Math.sqrt(R * R - j * j)),
      t = (j + R) / (R * 2)
    const color = earth
      ? blend('#62bad8', '#155185', Math.min(1, t * 4))
      : night
        ? blend('#415678', '#202944', t)
        : blend('#835570', '#f69266', t)
    b(cx - dx, cy + j, dx * 2, 1, color)
    b(
      cx - dx,
      cy + j,
      Math.max(1, Math.floor((1 - t) * 3)),
      1,
      earth ? '#e3feff' : night ? '#8cc4cd' : '#ffc48b',
    )
    if (j < -R + 2) b(cx - dx, cy + j, dx * 2, 1, earth ? ice : night ? '#b5e4e9' : lamp)
    for (let i = 0; i < (earth ? 8 : 2); i++) {
      const x = r(dx * 2)
      b(cx - dx + x, cy + j, Math.min(dx * 2 - x, 2 + r(26)), 1, earth ? '#e0f7ee73' : '#ffceac18')
    }
  }
  if (!earth) {
    for (let j = 0; j < 6; j++)
      l(cx - 106, cy + 32 + j, cx + 107, cy - 41 + j, j === 0 || j === 4 ? '#fff4d986' : '#ffedba35')
    glow(night ? 308 : 285, 76, 78, night ? '#b4eeff42' : '#ffd88399')
    if (!night)
      for (let j = -12; j <= 12; j++) {
        const w = Math.floor(Math.sqrt(144 - j * j))
        b(283 - w, 70 + j, 2 * w, 1, '#fff3bc')
      }
  }
  for (let i = 0; i < 54; i++) {
    const x = r(480),
      y = 34 + r(51),
      w = 8 + r(46)
    b(x, y, w, 1, night ? '#9bc3d140' : '#ffd0974f')
    if (i % 2) b(x + w / 4, y - 2, w * 0.6, 2, night ? '#8fa4c326' : '#ffb99238')
  }
  if (port) {
    for (const base of [92, 121, 390]) {
      for (let j = 0; j < 50; j++) {
        const x = base + Math.floor(j * 0.6) + r(10),
          y = 79 - j
        b(x, y, r(12) + 2, 3, '#472e482a')
        if (j < 12) b(x, y, 2, 2, '#ffbf6e99')
      }
    }
  }
  function tower(x: number, y: number, w: number, color: string, lit: boolean) {
    b(x, y, w, 111 - y, color)
    b(x + w * 0.2, y - 3, w * 0.5, 4, color)
    if (r(3) === 0) {
      b(x + w * 0.3, y - 10, 1, 10, color)
      b(x + w * 0.3, y - 11, 1, 1, '#ff9767')
    }
    b(x + w - 1, y, 1, 104 - y, '#ffcb842d')
    for (let j = y + 3; j < 101; j += 3)
      for (let h = x + 1; h < x + w - 2; h += 3) {
        if (r(5) === 0) b(h, j, 2, 1, lit ? (r(2) ? warm : ice) : '#ffceac61')
      }
  }
  if (!earth) {
    for (let layer = 0; layer < 3; layer++) {
      for (let x = 0; x < 480; ) {
        const w = 3 + r(9),
          dist = Math.min(1, Math.abs(x - 269) / 140)
        const y = 82 + layer * 8 - r(11) - Math.floor(r(20) * dist)
        tower(
          x,
          y,
          w,
          (night ? ['#455477', '#303955', '#202941'] : ['#99565b', '#62465c', '#36334b'])[layer],
          layer === 2,
        )
        x += w + r(3)
      }
    }
  } else b(0, 102, 480, 10, deep)
  // Dock cranes and light masts
  function crane(x: number, y: number, d: number) {
    b(x, y, 6, 106 - y, deep)
    b(x + 1, y, 1, 106 - y, metal)
    l(x + 2, y + 21, x + d * 25, y, deep, 2)
    l(x + 1, y - 11, x + d * 34, y, deep)
    b(x - 2, y - 12, 2, 14, deep)
    b(x - 2, y - 13, 2, 1, warm)
    b(x + (d > 0 ? -12 : -39), y, 52, 3, deep)
    b(x - 6, y + 3, 13, 5, ink)
    b(x + 30 * d, y + 2, 1, 16, deep)
    b(x + 30 * d - 1, y + 18, 3, 2, deep)
    b(x - 5, y + 4, 10, 1, warm)
  }
  if (!earth) {
    crane(99, 47, 1)
    crane(416, 41, -1)
  }
  // Long-haul tug with layered hull panels and exhausts.
  function ship(x: number, y: number) {
    const q = (a: number, h: number, w: number, z: number, col: string) => b(x + a, y + h, w, z, col)
    q(7, 6, 80, 17, ink)
    q(29, 1, 30, 6, deep)
    q(32, 0, 22, 2, '#cf8f70')
    q(34, -3, 12, 4, metal)
    q(42, -9, 1, 8, ink)
    q(42, -10, 1, 1, warm)
    q(0, 5, 23, 6, deep)
    q(-2, 15, 20, 6, deep)
    q(13, 3, 12, 21, metal)
    q(14, 3, 10, 2, '#c47b60')
    for (let i = 0; i < 5; i++) {
      q(26 + i * 8, 6, 7, 14, i % 2 ? '#4d4b5d' : '#5d5361')
      q(26 + i * 8, 6, 7, 1, '#d39573')
      q(26 + i * 8, 9, 6, 8, i % 2 ? '#343245' : '#423b50')
      q(28 + i * 8, 11, 1, 6, deep)
      q(26 + i * 8, 19, 6, 1, '#926057')
    }
    q(63, 3, 14, 5, metal)
    q(67, 3, 10, 1, warm)
    q(72, 7, 18, 5, '#925d54')
    q(70, 11, 24, 8, deep)
    q(83, 14, 15, 3, ink)
    q(79, 9, 10, 2, lamp)
    q(67, 15, 23, 1, '#b57255')
    q(32, 22, 47, 3, ink)
    q(40, 25, 17, 2, deep)
    q(2, 7, 14, 2, metal)
    q(0, 17, 14, 2, metal)
    for (let i = 0; i < 17; i++) q(9 + r(68), 20 + r(3), 1 + r(2), 1, r(3) ? warm : ice)
    for (const [a, h] of [
      [0, 6],
      [-2, 16],
    ]) {
      q(a - 28, h + 1, 29, 1, '#a9ffff82')
      q(a - 12, h + 1, 13, 2, ice)
      q(a, h, 2, 4, '#ebffff')
      glow(x + a, y + h + 1, 13, '#66eeff9c')
    }
  }
  if (!earth && !dark) ship(night ? 201 : 182, night ? 38 : 32)
  if (!earth)
    for (let i = 0; i < 4; i++) {
      const x = r(270) + 104,
        y = r(47) + 9
      b(x, y, 7, 2, deep)
      b(x + 2, y - 1, 3, 1, deep)
      b(x - 9, y, 9, 1, '#ffebbcb3')
    }
  // Framing truss, platform and guide lights
  b(0, 103, 480, 25, ink)
  b(0, 105, 480, 4, metal)
  b(0, 110, 480, 3, '#2e3045')
  for (let x = 0; x < 480; x += 19) {
    b(x, 104, 14, 1, warm)
    l(x, 108, x - 12, 112, ink)
    b(x, 119, 17, 1, metal)
  }
  for (let i = 0; i < 65; i++) b(r(480), 113 + r(15), r(21), 1, '#3c415253')
  for (let i = 0; i < 10; i++) {
    const x = i * 55
    b(x, 94, 2, 10, ink)
    b(x, 94, 55, 1, ink)
    b(x, 98, 55, 1, deep)
  }
  function side(d: number) {
    const rect = (x: number, y: number, w: number, h: number, col: string) =>
      b(d > 0 ? x : 480 - x - w, y, w, h, col)
    rect(0, 0, 28, 122, ink)
    rect(0, 0, 96, 6, ink)
    rect(22, 0, 21, 116, deep)
    rect(17, 4, 21, 110, ink)
    rect(26, 24, 13, 58, metal)
    rect(26, 26, 11, 54, deep)
    for (let i = 0; i < 55; i++) rect(40 + i, 50 - i, 10, 1, ink)
    for (let i = 0; i < 5; i++) {
      rect(19, 26 + i * 7, 15, 2, ink)
      rect(25, 27 + i * 7, 3, 1, metal)
    }
    rect(41, 15, 12, 5, deep)
    rect(43, 18, 9, 2, lamp)
    glow(d > 0 ? 48 : 432, 20, 19, '#ffac446e')
    rect(40, 63, 3, 20, warm)
    rect(42, 63, 1, 20, lamp)
    rect(6, 82, 54, 38, deep)
    rect(8, 83, 50, 35, ink)
    rect(13, 85, 41, 3, metal)
    rect(18, 88, 24, 1, ice)
    rect(42, 92, 28, 20, metal)
    rect(43, 94, 26, 18, deep)
    rect(49, 96, 2, 16, ink)
    rect(0, 115, 83, 13, ink)
  }
  side(1)
  side(-1)
  for (const x of [72, 386]) {
    b(x, 86, 3, 23, ink)
    b(x - 1, 84, 5, 4, metal)
    b(x, 84, 3, 3, lamp)
    glow(x + 1, 86, 13, '#ffb74caa')
  }
  // A worker seen from behind in a faded port jacket.
  const px = 147,
    py = 80
  const q = (x: number, y: number, w: number, h: number, color: string) => b(px + x, py + y, w, h, color)
  q(0, 30, 26, 2, '#15192b')
  q(3, 2, 9, 8, ink)
  q(4, 0, 6, 2, ink)
  q(10, 4, 3, 3, '#cb8362')
  q(0, 10, 14, 13, ink)
  q(2, 8, 10, 4, '#9d523f')
  q(3, 8, 9, 1, lamp)
  q(1, 12, 11, 10, '#37394d')
  q(2, 13, 8, 7, deep)
  q(0, 11, 4, 2, '#db7145')
  q(10, 11, 4, 2, warm)
  q(1, 22, 5, 9, ink)
  q(8, 21, 5, 10, ink)
  q(10, 29, 5, 2, ink)
  q(14, 17, 2, 4, '#ba7554')
  q(14, 21, 8, 9, ink)
  q(15, 22, 6, 6, '#5c4650')
  q(17, 22, 1, 6, warm)
  if (dark) b(0, 0, 480, 128, '#0b102659')
  const front = base.cloneNode() as HTMLCanvasElement
  front.getContext('2d')!.drawImage(el,0,0)
  redrawSky = time => {
    c.drawImage(base,0,0)
    for (const star of stars) {
      const {x,y,phase,speed,bright,warm} = star
      const pulse=.5+.5*Math.sin(time*speed+phase)
      c.globalAlpha=.09+.91*pulse
      b(x,y,1,1,warm?'#ffe0c9':'#efffff')
      if (bright) {
        c.globalAlpha=.05+.92*pulse**3
        b(x-2,y,5,1,'#fff7e6')
        b(x,y-2,1,5,'#fff7e6')
      }
    }
    c.globalAlpha=1
    c.drawImage(front,0,0)
  }
  redrawSky(0)
}
