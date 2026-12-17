import fs from 'node:fs'
import sharp from 'sharp'
import {config,range,rect,line,icon,label,title,motion,palettes} from './art.mjs'

const resolution=96
async function sampleAvatar() {
  const file='profile/data/avatar.jpg'
  if (!fs.existsSync(file)) {
    const res=await fetch(config.avatar)
    if(!res.ok) throw Error('Avatar fetch failed '+res.status)
    fs.mkdirSync('profile/data',{recursive:true})
    fs.writeFileSync(file,Buffer.from(await res.arrayBuffer()))
  }
  const input=sharp(file)
  const {width,height}=await input.metadata()
  const side=Math.round(Math.min(width,height)*.815)
  return input.extract({left:Math.floor((width-side)/2),top:Math.floor((height-side)*.42),width:side,height:side})
    .resize(resolution,resolution).removeAlpha().toColourspace('srgb').raw().toBuffer()
}

// A 17 × 23 matrix leaves enough resolution for the bowl of the R and
// the diagonal of the N. Round only the corners, keeping the stems straight.
const W=17, H=23, gap=4
function roundedBox(x,y,w,h,r) {
  const dx=Math.max(0,r-x,x-w+r)
  const dy=Math.max(0,r-y,y-h+r)
  return dx*dx+dy*dy<=r*r
}
const glyphs={
  O:(x,y)=>roundedBox(x,y,W,H,6.5) && !roundedBox(x-3,y-3,W-6,H-6,3.7),
  N:(x,y)=>x<3 || x>W-3 || Math.abs(x-(1.25+y*(W-2.5)/H))<1.75,
  U:(x,y)=>roundedBox(x,y+7,W,H+7,7) && !roundedBox(x-3,y+7,W-6,H+4,4),
  R:(x,y)=>x<3 || (roundedBox(x+6,y,W+6,14,6) && !roundedBox(x+6,y-3,W+3,8,3)) ||
      (y>12 && Math.abs(x-(7.7+(y-12)*.74))<1.85)
}
const avatar=await sampleAvatar()
function portrait() {
  // Group equal shades in a single path to avoid thousands of SVG nodes.
  const paths=new Map()
  for(let i=0;i<resolution**2;i++){
    const rgb=avatar.subarray(i*3,i*3+3)
    if(Math.max(...rgb)<13)continue
    const hex=Array.from(rgb,v=>{
      const value=Math.min(255,Math.round((7+Math.pow(v/255,.88)*302)/5)*5)
      return value.toString(16).padStart(2,'0')
    }).join('')
    const x=i%resolution, y=Math.floor(i/resolution)
    paths.set(hex,(paths.get(hex)??'')+`M${x} ${y}h1v1h-1z`)
  }
  const pixels=Array.from(paths,([hex,d])=>`<path fill="#${hex}" d="${d}"/>`).join('')
  const mesh=range(resolution,i=>`M${i} 0v${resolution}M0 ${i}h${resolution}`)
  return `<g transform="translate(55 30) scale(${360/resolution})">
    <rect width="${resolution}" height="${resolution}" fill="#0c1522" rx="1.5"/>
    <g shape-rendering="crispEdges">${pixels}</g>
    <path d="${mesh}" fill="none" stroke="#030812" opacity=".42" stroke-width=".16"/>
  </g>`
}
function nameGrid(p) {
  const letters=Array.from(config.display,ch=>glyphs[ch])
  const width=(W+gap)*letters.length-gap
  const step=Math.min(7.5,620/width)
  const startX=841-width*step/2
  const startY=205-H*step/2
  const light=p===palettes.light
  const stops=light?[[0,120,166],[57,94,178],[183,51,101],[201,19,48]]:
    [[45,221,255],[111,199,255],[255,144,190],[255,68,87]]
  const size=step*.85
  const square=(x,y)=>`M${x} ${y}h${size}v${size}h-${size}z`
  // Animate short runs of dots together to limit browser compositing cost.
  return range(width,col=>{
    const t=col/(width-1)*2.999
    const k=Math.floor(t)
    const color='rgb('+stops[k].map((n,j)=>Math.round(n+(stops[k+1][j]-n)*(t-k))).join(',')+')'
    const draw=letters[Math.floor(col/(W+gap))]
    const local=col%(W+gap)
    let base='',spark='',lit=['','','']
    for(let row=0;row<H;row++){
      const d=square(startX+col*step,startY+row*step)
      if((row*37+col*59+row*col*73)%101<13)spark+=d
      else base+=d
      if(local<W && draw(local+.5,row+.5))lit[Math.floor(row/8)]+=d
    }
    return `<path fill="${p.grid}" opacity=".56" d="${base}"/><path fill="${color}" opacity=".11" d="${spark}"/>`+
      lit.map((d,j)=>d?motion(`<path d="${d}" fill="${color}"/>`,120+col*14+j*40,'shine'):'').join('')
  })
}
export function hero(p) {
  let out=`<defs>
    <radialGradient id="glow"><stop stop-color="${p.cold}"/><stop offset="1" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
    <radialGradient id="flare"><stop stop-color="${p.warm}"/><stop offset="1" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
  </defs>`
  out+=rect(4,5,460,410,'url(#glow)')+rect(765,4,510,405,'url(#flare)')
  out+=portrait()
  out+=line('M44 51V21H74 M395 21H425V51',p.blue,3)+line('M44 369V399H74 M395 399H425V369',p.red,3)
  out+=nameGrid(p)
  out+=icon('Github',544,43,34,p.text)+label(591,70,'@'+config.username,25,p.text)
  out+=line('M954 57a12 12 0 1 1 24 0q0 8-12 19q-12-11-12-19 M963 57a3 3 0 1 0 6 0a3 3 0 1 0-6 0',p.red,3)
  out+=label(991,69,config.location,23,p.muted)
  out+=title(842,361,config.role,33,p.text,'middle')
  return out
}
