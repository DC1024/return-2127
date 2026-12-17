import { twinkle } from './art.ts'
import { twinkleHarbor } from './terminal.ts'
// A separate, fixed layout seed keeps decoration independent of the voyage.
export function starlight() {
  const sky = document.createElement('canvas')
  sky.id = 'starlight'
  sky.setAttribute('aria-hidden', 'true')
  const ctx = sky.getContext('2d')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const landing = document.getElementById('landing')!
  const keepClear = document.querySelectorAll(
    '.portview, #mast, #menu button, #hint, #difficultyTitle, #checkpoint, #home, #status, header nav > *',
  )
  const key = 'return2127.starMotion'
  let mode = 'auto'
  try {
    const saved = localStorage.getItem(key)
    if(saved==='on'||saved==='off') mode=saved
  } catch { /* Optional storage */ }
  let next = 0
  function layout() {
    clearTimeout(next)
    if (document.hidden || !sky.isConnected) return
    const frame = sky.getBoundingClientRect()
    if (!frame.width || !frame.height) return
    const scale = Math.min(1, 1920 / frame.width, 1440 / frame.height)
    const w = sky.width = Math.round(frame.width * scale)
    const h = sky.height = Math.round(frame.height * scale)
    const day = document.documentElement.dataset.theme === 'day'
    const colors = day ? ['#304c69','#694731','#2d626e'] : ['#abc8ef','#f5ce9e','#d1ecff']
    const zones = Array.from(keepClear, el => el.getBoundingClientRect()).filter(r => r.width)
    let state = 0x51a72127
    function random() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      return state / 4294967296
    }
    // A handful of loose groups break up the scattered stars.
    const stars: {x:number, y:number, size:number, phase:number, speed:number, color:string}[] = []
    let cx = 0, cy = 0
    for (let i = 0; i < Math.min(1050, w*h/1660); i++) {
      if (i % 18 === 0) { cx = random()*w; cy = random()*h }
      const group = i % 18 < 5
      const x = Math.floor(group ? cx + (random()-0.5)*154 : random()*w)
      const y = Math.floor(group ? cy + (random()-0.5)*115 : random()*h)
      const size = random(), phase = random()*Math.PI*2, speed = 0.0016 + random()*0.0022
      const tone = random(), color = colors[tone < .65 ? 0 : tone < .79 ? 1 : 2]
      const px = frame.left + x/scale, py = frame.top + y/scale
      if (zones.some(r => px > r.left-8 && px < r.right+8 && py > r.top-6 && py < r.bottom+6)) continue
      stars.push({x,y,size,phase,speed,color})
    }
    const draw = () => {
      const active = mode === 'on' || (mode === 'auto' && !reduced.matches)
      const time = active ? performance.now() : 0
      if (!landing.hidden) twinkleHarbor(time)
      else if (!document.querySelector<HTMLElement>('.scene')!.hidden) twinkle(time)
      ctx.clearRect(0,0,w,h)
      for (const {x,y,size,phase,speed,color} of stars) {
        const wave = .5 + .5*Math.sin(time*speed + phase)
        const side = size > .58 && size < .92 ? 2 : 1
        ctx.globalAlpha = (day ? .54 : 1) * (.06 + (.68 + size*.26)*wave*wave)
        ctx.fillStyle = color
        ctx.fillRect(x,y,side,side)
        if (size > .92) {
          ctx.globalAlpha *= .84
          ctx.fillRect(x-2,y,5,1)
          ctx.fillRect(x,y-2,1,5)
        }
      }
      if (active && !document.hidden) next = window.setTimeout(draw, 84)
    }
    draw()
  }
  const resize = new ResizeObserver(layout)
  resize.observe(sky)
  keepClear.forEach(el => resize.observe(el))
  reduced.addEventListener('change', layout)
  document.addEventListener('visibilitychange', layout)
  new MutationObserver(layout).observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']})
  function mount(home: boolean) {
    const parent = home ? landing : document.body
    if (sky.parentElement !== parent) parent.prepend(sky)
  }
  return Object.assign(mount, {
    preference: () => mode,
    setMode(value:string) {
      mode=value
      try { localStorage.setItem(key,value) } catch { /* Session only */ }
      layout()
    },
  })
}
