// Orthographic icosahedron. Depth sort twenty triangles, with the light
// fixed above the table. Orientation only affects presentation.
export function rollingDie(svg: SVGSVGElement, travel: number) {
  const points = [[0,-1,0],[0,1,0]]
  for(let i=0;i<10;i++) {
    const a = Math.PI*i/5
    points.push([2*Math.sin(a)/Math.sqrt(5), (i%2 ? -1 : 1)/Math.sqrt(5), 2*Math.cos(a)/Math.sqrt(5)])
  }
  const faces: number[][] = []
  for(let i=0;i<10;i++) {
    faces.push([i%2 ? 0 : 1, i+2, (i+2)%10+2], [i+2,(i+1)%10+2,(i+2)%10+2])
  }
  svg.setAttribute('viewBox','-50 -50 100 100')
  const tiles = faces.map(() => svg.appendChild(document.createElementNS(svg.namespaceURI,'polygon')))
  const rotate = (x:number,y:number,a:number) => [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
  return (t:number) => {
    const f = Math.min(1,t/.88)
    const u = 1-(1-f)**1.65
    const arc = (u-1)*travel/34
    const vertices = points.map(([x,y,z]) => {
      ;[y,z]=rotate(y,z,-.918 + .55*Math.sin(arc))
      ;[z,x]=rotate(z,x,arc*.53)
      ;[x,y]=rotate(x,y,arc + .075*Math.sin(14*f)*(1-f))
      return [x*44,y*44,z*44]
    })
    const height = Math.max(...vertices.map(v=>v[1]))
    const hop = 13*(1-f)*Math.abs(Math.sin(u*3*Math.PI))
    svg.style.transform = 'translate('+Math.round((u-.90)*travel)+'px,'+Math.round(38-height-hop)+'px)'
    const meshes = faces.map(ids => {
      const pts=ids.map(i=>vertices[i])
      const sum=(k:number)=>pts.reduce((n,v)=>n+v[k],0)
      const light=Math.max(0,(-.45*sum(0)-.68*sum(1)+.56*sum(2))/105)
      return {pts,z:sum(2),light}
    }).sort((a,b)=>a.z-b.z)
    meshes.forEach(({pts,light},i)=>{
      tiles[i].setAttribute('points',pts.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' '))
      tiles[i].setAttribute('fill','hsl('+Math.round(219-32*light)+',52%,'+ Math.round(18+47*light)+'%)')
    })
  }
}
