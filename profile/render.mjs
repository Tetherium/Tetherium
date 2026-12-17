import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {config as c,range,rect,group,line,icon,label,title,motion,palettes,save} from './art.mjs'
import {hero} from './hero.mjs'
import {activity,langs,streak,note} from './stats.mjs'

fs.mkdirSync('profile/cards',{recursive:true})
const heading=(p,text)=>rect(39,35,13,13,p.blue,3)+rect(55,35,13,13,p.red,3)+rect(39,51,13,13,p.blue,3)+title(85,62,text,36,p.text)
function about(p) {
  return heading(p,'About me')+label(1238,60,'$ git log --graph',22,p.muted,'end')+
    motion(line('M54 119V281',p.border,5),0,'draw')+c.about.map((str,i)=>{
      const y=128+i*54, col=i?p.blue:p.red
      const hash=createHash('sha1').update(str).digest('hex').slice(0,7)
      return motion(rect(44,y-19,20,20,col,5)+label(88,y,hash,23,col)+label(225,y,str,24,p.text)+
        (i?'':label(1238,y,'HEAD → main',22,p.red,'end')),210*i,'run')
    }).join('')
}
function stack(p){
  return heading(p,'Tech stack')+c.stack.map(([name,id],i)=>{
    const x=39+i%8*152,y=96+Math.floor(i/8)*132
    return motion(rect(x,y,138,118,p.tile,13)+icon(id,x+46,y+17,46,i%8<4?p.blue:p.red)+
      label(x+69,y+96,name,19,p.text,'middle'),i*70,'flip')
  }).join('')
}
const pictograms={
  dragon:[
    '#.................#',
    '##....#.....#....##',
    '.##...##...##...##.',
    '.###..#######..###.',
    '..###############..',
    '...#############...',
    '..###..#####..###..',
    '...###..###..###...',
    '....###########....',
    '.....#########.....',
    '......#######......',
    '......#.###.#......',
    '......#######......',
    '.......#...#.......',
    '........###........'
  ],
  chat:[
    '..###############..',
    '.#################.',
    '##...............##',
    '##...............##',
    '##...............##',
    '##..##..##..##...##',
    '##..##..##..##...##',
    '##...............##',
    '##...............##',
    '.#####...#########.',
    '..####..#########..',
    '....##.###.........',
    '....#####..........',
    '....####...........',
    '....##.............'
  ],
  os:[
    '.#################.',
    '###################',
    '##...............##',
    '##..#............##',
    '##...#...........##',
    '##....#..........##',
    '##...#...........##',
    '##..#...#####....##',
    '##...............##',
    '###################',
    '.#################.',
    '........###........',
    '........###........',
    '.....#########.....',
    '.....#########.....'
  ],
  keyboard:[
    '..........#####....',
    '.........##........',
    '.........##........',
    '.#################.',
    '###################',
    '#.................#',
    '#..#..#..#..#..#..#',
    '#.................#',
    '#..#..#..#..#..#..#',
    '#.................#',
    '#..#..#######..#..#',
    '#.................#',
    '###################',
    '.#################.',
    '...................'
  ]
}
const arrow=(x,y,col)=>line(`M${x} ${y}l22 -22m-19 0h19v19`,col,3)
function project(p,[name,desc,lang,tags,symbol],i) {
  const a=i%2?p.red:p.blue
  let text=''
  const rows=[]
  for(const word of desc.split(' ')){
    if(text.length+word.length>38){rows.push(text);text=''}
    text+=(text?' ':'')+word
  }
  rows.push(text)
  let x=38
  return pictograms[symbol].map((row,y)=>range(row.length,j=>row[j]==='#'?motion(rect(38+j*3.5,33+y*3.5,3,3,a,.4),j*18+y*24):'')).join('')+
    title(123,71,name,37,p.text)+arrow(565,67,p.muted)+
    rows.map((str,j)=>label(38,131+34*j,str,23,p.text)).join('')+
    [lang,...tags].map((tag,k)=>{
      const w=tag.length*12+29
      const part=k?rect(x,228,w,40,p.tile,9)+label(x+w/2,255,tag,19,p.muted,'middle'):
        rect(x,240,16,16,a,8)+label(x+26,255,tag,19,p.text)
      x+=w+14
      return motion(part,k*120,'run')
    }).join('')
}
function linkCard(p,i) {
  const a=i?p.red:p.blue
  const logo=i?line('M42 56a21 21 0 1 0 42 0a21 21 0 1 0-42 0 M42 56H84 M63 35Q44 56 63 77Q82 56 63 35',a,3):
    rect(41,34,43,43,a,6)+title(62,68,'in',36,p.bg,'middle')
  return motion(logo,50,'flip')+title(110,67,c.links[i][0],33,p.text)+arrow(564,68,a)
}
function footer(p){
  return label(41,63,'$ git push origin main',24,p.text)+
    range(22,i=>motion(rect(408+i*21,43,16,22,i<11?p.blue:p.red,3),i*53,'flip'))+
    motion(label(1238,63,'Everything up-to-date',23,p.muted,'end'),1240,'run')
}

const cards=[
  ['hero',1280,420,hero,`${c.name} (@${c.username}) · ${c.role} · ${c.location}`],
  ['about',1280,332,about,c.about.join(' ')],
  ['stack',1280,383,stack,c.stack.map(t=>t[0]).join(', ')],
  ['activity',630,438,activity,'GitHub activity'],
  ['languages',630,438,langs,'Languages by code size'],
  ['calendar',1280,414,streak,'Contributions and longest streak'],
  ['projects',1280,99,p=>heading(p,'Selected projects'),'Selected projects'],
  ...c.projects.map((item,i)=>['project'+i,630,300,p=>project(p,item,i),item[0]+' — '+item[1],`https://github.com/${c.username}/${item[0]}`]),
  ...c.links.map(([name,url],i)=>['link'+i,630,112,p=>linkCard(p,i),name,url]),
  ['footer',1280,108,footer,'git push origin main · Everything up-to-date']
]
for(const [theme,p] of Object.entries(palettes)){
  for(const [id,w,h,draw] of cards) await save(theme,id,w,h,draw(p))
}
const dragonUrl=c.dragon+'/api/dragon?username='+c.username
const dragon=`<a href="${c.dragon}"><img src="${dragonUrl}" width="480" alt="GitDragon · Tetherium's GitHub Tamagotchi"></a>`
function picture(id) {
  if(id==='dragon')return dragon
  const [,width,,,alt,href]=cards.find(card=>card[0]===id)
  const base='profile/cards/'+id
  const pic=`<picture><source media="(prefers-color-scheme: dark)" srcset="${base}-dark.svg"><img src="${base}-light.svg" width="${width===630?'49%':'100%'}" alt="${alt.replaceAll('&','&amp;')}"></picture>`
  return href?`<a href="${href}">${pic}</a>`:pic
}
const rows=[['hero'],['about'],['stack'],['activity','languages'],['calendar'],['dragon'],['projects'],['project0','project1'],['project2','project3'],['link0','link1'],['footer']]
const markup=rows.map(row=>`<p align="center">\n  ${row.map(picture).join(' ')}\n</p>`).join('\n\n')
fs.writeFileSync('README.md',markup+'\n')
const cached=fs.existsSync('profile/data/dragon.svg')
const preview=`<!doctype html>
<html lang="tr" data-mode="dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Onur Çinkaya · Tetherium</title>
<style>
*{box-sizing:border-box}
html{--bg:#0d1117;--text:#e6edf3;--border:#30363d;--active:#203446;--accent:#64dfff}
html[data-mode=light]{--bg:#fff;--text:#1f2328;--border:#d1d9e0;--active:#e0eff9;--accent:#056183}
body{margin:0;padding:0 12px 36px;background:var(--bg);color:var(--text);font:14px system-ui}
header,main{max-width:904px;margin:auto}header,nav,p{display:flex;align-items:center}
header{padding:17px 2px;justify-content:space-between;font:13px Consolas,monospace}
nav{border:1px solid var(--border);padding:3px;border-radius:9px}
button{border:none;background:none;color:inherit;cursor:pointer;padding:6px 13px;border-radius:6px}
button[aria-pressed=true]{background:var(--active);color:var(--accent)}
main{border:1px solid var(--border);border-radius:7px;padding:24px}
p{justify-content:center;margin:0 0 16px;gap:1.8%}p:last-child{margin:0}
picture,a,img{display:block;min-width:0;max-width:100%;height:auto}
picture,p>a:has(picture),picture img{width:100%}p>a:only-child{margin:8px 0}
a:hover{filter:brightness(1.09)}
@media(max-width:620px){body{padding:0 5px 16px}main{padding:6px}header{font-size:11px}p{margin-bottom:7px}}
</style>
<header><span>Tetherium / README.md</span><nav><button aria-pressed="true" data-theme="dark">Koyu</button><button aria-pressed="false" data-theme="light">Açık</button></nav></header>
<main>${markup.replaceAll('media="(prefers-color-scheme: dark)"','media="all"').replace(dragonUrl,cached?'profile/data/dragon.svg':dragonUrl)}</main>
<script>
for(const b of document.querySelectorAll('button')) b.onclick=()=>{
  document.documentElement.dataset.mode=b.dataset.theme
  for(const s of document.querySelectorAll('source'))s.media=b.dataset.theme==='dark'?'all':'not all'
  for(const a of document.querySelectorAll('button'))a.setAttribute('aria-pressed',a===b)
}
</script></html>`
fs.writeFileSync('preview.html',preview)
console.log('Rendered',cards.length*2,'cards.',note)
