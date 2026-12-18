import { achievements } from './achievements.ts'

// One shared pixel-art badge until the other six illustrations are ready.
export const earthLight = `<svg class="earth-light" aria-hidden="true" viewBox="0 0 48 48" shape-rendering="crispEdges">
<rect width="48" height="48" rx="6" fill="#101933"/>
<path fill="#344b78" d="M0 19h7v-4h9v-3h8V9h10V6h9v5h-6v4h-9v2H17v4H7v3H0z"/>
<path fill="#bcdff5" d="M6 7h2v2H6zm15 1h1v1h-1zm17 8h2v2h-2zM14 19h1v1h-1zM30 4h1v1h-1zM9 13h1v1H9z"/>
<path fill="#5ea2ca" d="M0 39h4v-4h5v-3h6v-3h7v-2h14v2h7v2h5v14H0z"/>
<path fill="#25446d" d="M0 43h4v-5h6v-3h6v-3h7v-2h13v2h7v2h5v9l-5 5H5z"/>
<path fill="#90cad6" d="M5 40h7v-2h9v2h-5v2H5zm21 3h7v-2h9v2h-6v2H26z"/>
<path fill="#f08a46" d="M26 25h3v-4h4v4h3v5H26zm3 7h4v2h-4z"/>
<path fill="#ffe3a2" d="M29 25h4v5h-4zm1-8h2v3h-2zm-7 4h2v2h-2zm14 0h2v2h-2z"/>
</svg>`

const queue:number[]=[]
let timer=0
const bar=document.getElementById('award-notice')!
let remaining=0,started=0
function resume() {
  if (bar.hidden || document.hidden || timer) return
  started=performance.now()
  timer=window.setTimeout(()=>{timer=0;next()},remaining)
}
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden) resume()
  else if (timer) {
    clearTimeout(timer)
    remaining=Math.max(0,remaining-(performance.now()-started))
    timer=0
  }
})
function next() {
  const id=queue.shift()
  if (id===undefined) return clearAwards()
  bar.hidden=false
  bar.innerHTML=earthLight+'<div>成就解锁<strong>'+achievements[id][0]+'</strong></div>'
  remaining=5000
  resume()
}
export function announce(ids:number[]) {
  queue.push(...ids)
  if (bar.hidden && queue.length) next()
}
export function clearAwards() {
  window.clearTimeout(timer)
  timer=0
  queue.length=0
  bar.hidden=true
  bar.replaceChildren()
}
