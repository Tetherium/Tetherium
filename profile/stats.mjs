import fs from 'node:fs'
import {range,rect,line,label,title,motion,palettes,config} from './art.mjs'
const sample = !fs.existsSync('profile/data/github.json')
const data = sample ? {
  days:Array.from({length:365},(_,i)=>[new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),i%4]),
  stats:{Commits:100,PRs:10,Issues:4,Stars:30,Repos:8},languages:{Python:50,C:30,JavaScript:20}
}:JSON.parse(fs.readFileSync('profile/data/github.json'))
if(!sample && data.username!==config.username) throw Error('Fetch fresh data for this account')
const {stats,days,languages}=data
export const note=sample?'Sample data':''
const fmt=(n)=>n.toLocaleString('en-US')
const center='middle'
export function activity(p){
  const max=Math.log1p(Math.max(...Object.values(stats),1))
  return title(36,56,'GitHub activity',34,p.text)+label(594,53,note||'log scale',20,p.muted,'end')+
    Object.entries(stats).map(([key,n],i)=>{
      const x=88+i*113, blocks=Math.ceil(Math.log1p(n)/max*10), color=i<3?p.blue:p.red
      return range(10,j=>rect(x-32,289-j*18,64,13,p.grid,3))+
        range(blocks,j=>motion(rect(x-32,289-j*18,64,13,color,3,`opacity="${.6+j*.043}"`),70*j+90*i,'drop'))+
        title(x,290-blocks*18,fmt(n),30,p.text,center)+label(x,338,key,21,p.text,center)
    }).join('')+line('M40 364H590',p.border,2)+label(36,401,'Commits, PRs, issues · past year',19,p.blue)+label(594,401,'Totals',19,p.red,'end')
}
const sorted=Object.entries(languages).sort((a,b)=>b[1]-a[1])
const total=sorted.reduce((n,[,size])=>n+size,0)
const entries=sorted.filter(([,v],i)=>i<4 && v/total>=.005)
const other=total-entries.reduce((n,[,v])=>n+v,0)
if(other)entries.push(['Other',other])
// Largest remainder rounding gives exactly 100 squares.
const counts=entries.map(([,v])=>Math.floor(v*100/total))
const order=entries.map(([,v],i)=>[i,v*100/total-counts[i]]).sort((a,b)=>b[1]-a[1])
for(let k=0;k<100-counts.reduce((a,b)=>a+b,0);) {counts[order[k][0]]++;k++}
export function langs(p){
  const colors=[p.blue,p.red,p===palettes.dark?'#ae99ff':'#7954c7',p===palettes.dark?'#ffcb69':'#bc7112',p.muted]
  const cells=counts.flatMap((n,i)=>Array(n).fill(colors[i]))
  return title(36,56,'Languages',34,p.text)+label(594,53,note||'by code size',20,p.muted,'end')+
    range(cells.length,i=>motion(rect(37+i%10*28,97+Math.floor(i/10)*28,23,23,cells[i],5),i*12))+
    entries.map(([name,v],i)=>{
      const y=127+i*53
      return rect(350,y-16,16,16,colors[i],4)+label(380,y,name,22,p.text)+
        label(594,y,(v/total*100).toFixed(1)+'%',21,p.muted,'end')
    }).join('')+label(350,367,'1 square ≈ 1%',19,p.muted)
}
let longest=0,end=-1,current=0
days.forEach(([,n],i)=>{
  // Keep the streak through yesterday while today's contribution window is open.
  if(i===days.length-1 && !n && days[i][0]===new Date().toISOString().slice(0,10))return
  current=n?current+1:0
  if(current>longest){longest=current; end=i}
})
const first=end-longest+1
const active=days.filter(([,n])=>n).map(([,n])=>n).sort((a,b)=>a-b)
const shortDate=s=>new Date(s+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const dayOf=s=>new Date(s+'T00:00:00Z').getUTCDay()
const offset=dayOf(days[0][0])
const pitch=1198/Math.ceil((days.length+offset)/7)
export function streak(p) {
  let lastMonth=''
  const graph=days.map(([date,n],i)=>{
    const x=43+Math.floor((i+offset)/7)*pitch,y=125+dayOf(date)*22
    const month=shortDate(date).split(' ')[0]
    let head=''
    if(month!==lastMonth && dayOf(date)===0 && days.length-i>9 && Number(date.slice(-2))<=7){
      head=label(x,107,month,19,p.muted)
      lastMonth=month
    }
    const level=n===0?0:1+[.25,.5,.75].filter(q=>n>active[Math.floor(q*active.length)]).length
    const cell=rect(x,y,18,18,p.levels[level],4)
    const lit=i>=first&&i<=end?motion(rect(x,y,18,18,p.red,4),420+(i-first)*1300/longest,'run'):''
    return head+cell+lit
  }).join('')
  return title(40,59,'Contributions',36,p.text)+label(1237,56,note||days[0][0]+'  /  '+days.at(-1)[0],21,p.muted,'end')+graph+
    line('M43 303H1237',p.border,2)+
    [[fmt(days.reduce((s,[,n])=>s+n,0)),'contributions',p.blue],[current,'day streak',p.text],[longest,'day record',p.red]].map(([v,str,c],i)=>{
      const x=[44,427,740][i]
      return title(x,369,v,46,c)+label(x+String(v).length*27+18,365,str,22,p.muted)
    }).join('')+(longest?label(1237,365,shortDate(days[first][0])+' – '+shortDate(days[end][0]),21,p.red,'end'):'')
}
