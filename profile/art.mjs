import fs from 'node:fs'
import subsetFont from 'subset-font'
import * as icons from 'simple-icons'

export const config = JSON.parse(fs.readFileSync('profile/config.json'))
export const range = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export const rect = (x,y,w,h,color,r=0,extra='') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" rx="${r}" ${extra}/>`
export const group = (content,attrs='')=>`<g ${attrs}>${content}</g>`
export const motion = (content,delay=0,type='pop') => group(content,`class="${type}" style="animation-delay:${Math.round(delay)}ms"`)
export const line = (d,color,width=3,attr='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${attr}/>`
export const icon = (id,x,y,size,color) => {
  const shape = icons['si'+id]
  if(!shape) throw Error('Unknown icon '+id)
  return `<path fill="${color}" transform="translate(${x} ${y}) scale(${size/24})" d="${shape.path}"/>`
}
export const label = (x,y,str,size,color,anchor='start',face='mono',attr='') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${face}" font-size="${size}" fill="${color}" ${attr}>${esc(str)}</text>`
export const title = (x,y,str,size,color,anchor='start')=> label(x,y,str,size,color,anchor,'sans')
export const palettes = {
  dark:{bg:'#080f1b',border:'#233244',tile:'#101d2c',grid:'#19293b',text:'#f0f6ff',muted:'#a3b7ce',blue:'#45d9ff',red:'#ff5469',cold:'#103552',warm:'#451d31',levels:['#19293b','#174460','#187298','#28a8d8','#50dfff']},
  light:{bg:'#f9fbff',border:'#d0dbe7',tile:'#edf3fb',grid:'#dfe8f3',text:'#0c1a30',muted:'#475e78',blue:'#006d99',red:'#cc2143',cold:'#d8f5ff',warm:'#ffe4ea',levels:['#dfe8f3','#a5def4','#59b9db','#1685b5','#005e8d']}
}

const fontCache = new Map()
async function fonts(content) {
  let css=''
  for(const [face,family,weight] of [['mono','jetbrains-mono',500],['sans','space-grotesk',700]]) {
    const chars = [...content.matchAll(new RegExp('class="'+face+'"[^>]*>([^<]+)<','g'))].map(v=>v[1]).join('').replaceAll('&amp;','&').replaceAll('&gt;','>').replaceAll('&lt;','<')
    if (!chars) continue
    for(const set of ['latin','latin-ext']) {
      const part=[...new Set(Array.from(chars).filter(ch=>(set==='latin-ext') === /[İıŞşĞğ]/.test(ch)))].sort().join('')
      if (!part) continue
      const key=face+set+part
      if(!fontCache.has(key)){
        const file=fs.readFileSync(`node_modules/@fontsource/${family}/files/${family}-${set}-${weight}-normal.woff2`)
        const font=await subsetFont(file,part,{targetFormat:'woff2'})
        fontCache.set(key,font.toString('base64'))
      }
      css+=`@font-face{font-family:${face};src:url(data:font/woff2;base64,${fontCache.get(key)}) format('woff2');unicode-range:${set==='latin'?'U+0000-00FF,U+2000-20FF':'U+0100-01FF'}}`
    }
  }
  return css
}
const animation = `
.mono{font-family:mono,monospace}.sans{font-family:sans,Arial,sans-serif}
.pop,.drop,.flip,.shine,.run,.draw{transform-origin:center;transform-box:fill-box;animation:pop 12s cubic-bezier(.22,.68,.28,1) infinite both}
@keyframes pop{0%,94%,100%{opacity:0;transform:scale(.35)}4%,87%{opacity:1;transform:scale(1)}}
.drop{animation-name:drop}
@keyframes drop{0%,95%,100%{opacity:0;transform:translateY(-20px)}5%,87%{opacity:1;transform:translateY(0)}}
.flip{animation-name:flip}
@keyframes flip{0%,94%,100%{opacity:0;transform:scaleX(0)}5%,87%{opacity:1;transform:scaleX(1)}}
.shine{animation-name:shine}
@keyframes shine{0%,93%,100%{opacity:.08;transform:scale(.6)}4%,88%{opacity:1;transform:scale(1)}18%,27%{filter:brightness(1)}21%{filter:brightness(1.55)}}
.run{animation-name:run}
@keyframes run{0%,93%,100%{opacity:0}3%,88%{opacity:1}}
.draw{animation-name:draw;transform-origin:top}
@keyframes draw{0%,94%,100%{transform:scaleY(0)}10%,87%{transform:scaleY(1)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
`
export async function save(theme,id,w,h,body) {
  const p=palettes[theme]
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<style>${await fonts(body)}${animation}</style>
${rect(1,1,w-2,h-2,p.bg,24,`stroke="${p.border}" stroke-width="2"`)}
${body}</svg>`
  fs.writeFileSync('profile/cards/'+id+'-'+theme+'.svg',svg)
}
