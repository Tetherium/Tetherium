import {createServer} from 'node:http'
import fs from 'node:fs'

const server=createServer((req,res)=>{
  const file=req.url==='/'?'preview.html':req.url.slice(1)
  if(!/^(preview\.html|profile\/cards\/[a-z0-9-]+\.svg|profile\/data\/dragon\.svg)$/.test(file)||!fs.existsSync(file)){
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type',file.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8')
  res.setHeader('Cache-Control','no-store')
  fs.createReadStream(file).pipe(res)
})
server.listen(4318,'127.0.0.1',()=>console.log('http://127.0.0.1:4318/'))
