import fs from 'node:fs'
import sharp from 'sharp'
import {config,range,rect,line,icon,label,title,motion,palettes} from './art.mjs'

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
    .resize(40,40).removeAlpha().toColourspace('srgb').raw().toBuffer()
}
const glyphs={
  O:['01110','10001','10001','10001','10001','10001','01110'],
  N:['10001','11001','11001','10101','10011','10011','10001'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  R:['11110','10001','10001','11110','10100','10010','10001']
}
const avatar=await sampleAvatar()
export function hero(p) {
  const dark=p===palettes.dark
  const columns=Array.from(config.display).map(c=>glyphs[c])
  const step=Math.min(26,620/(columns.length*6-1))
  const startX=841-(columns.length*6-1)*step/2
  let out=`<defs>
    <radialGradient id="glow"><stop stop-color="${p.cold}"/><stop offset="1" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
    <radialGradient id="flare"><stop stop-color="${p.warm}"/><stop offset="1" stop-color="${p.bg}" stop-opacity="0"/></radialGradient>
  </defs>`
  out+=rect(4,5,460,410,'url(#glow)')+rect(765,4,510,405,'url(#flare)')
  if(!dark)out+=rect(51,28,367,367,'#080f1b',6)
  out+=range(40,row=>range(40,col=>{
    const pos=(row*40+col)*3
    const [r,g,b]=avatar.subarray(pos,pos+3)
    const intensity=Math.max(r,g,b)
    const x=55+col*9,y=32+row*9
    if (intensity<13) return rect(x,y,7.6,7.6,dark?p.grid:'#182536',1.6,dark?'opacity=".48"':'')
    const rgb=[r,g,b].map(v=>Math.min(255,Math.round(12+Math.pow(v/255,.8)*286)))
    return rect(x,y,8.35,8.35,'rgb('+rgb.join(',')+')',1.5)
  }))
  out+=line('M44 51V21H74 M395 21H425V51',p.blue,3)+line('M44 369V399H74 M395 399H425V369',p.red,3)
  const spectrum=dark?['#2acadf','#56e6ff','#71dcff','#80cfff','#9bbdff','#c3baff','#e09ed3','#fe819d','#ff5d74','#ff455b']:['#007da6','#0082ac','#1377aa','#406bb2','#655ea7','#80519a','#aa417e','#c53166','#cd2245','#c41330']
  out+=range(7,row=>range(columns.length*6-1,col=>{
    const x=startX+col*step,y=115+row*step
    const on=columns[Math.floor(col/6)][row][col%6]==='1'
    const seed=((row*37+col*59+row*col*73)%101)
    const hue=spectrum[Math.floor(col*10/(columns.length*6-1))]
    const block=rect(x,y,step-4,step-4,hue,4)
    return rect(x,y,step-4,step-4,seed<28?hue:p.grid,4,seed<28?'opacity=".18"':'')+(on?motion(block,180+col*45+row*15,'shine'):'')
  }))
  out+=icon('Github',544,43,34,p.text)+label(591,70,'@'+config.username,25,p.text)
  out+=line('M954 57a12 12 0 1 1 24 0q0 8-12 19q-12-11-12-19 M963 57a3 3 0 1 0 6 0a3 3 0 1 0-6 0',p.red,3)
  out+=label(991,69,config.location,23,p.muted)
  out+=title(842,361,config.role,33,p.text,'middle')
  return out
}
