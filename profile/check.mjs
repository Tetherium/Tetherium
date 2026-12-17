import {XMLValidator} from 'fast-xml-parser'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {languageSquares} from './language-grid.mjs'

assert.deepEqual(languageSquares([337,337,326]),[34,34,32])
assert.deepEqual(languageSquares([1,1,1]),[34,33,33])
assert.deepEqual(languageSquares([40,30,20,10]),[40,30,20,10])
assert.deepEqual(languageSquares([]),[])

const md=fs.readFileSync('README.md','utf8')
const files=Array.from(md.matchAll(/(?:src|srcset)="(profile\/cards\/[^"]+)"/g),m=>m[1])
assert.equal(new Set(files).size,28)
for(const file of files){
  const svg=fs.readFileSync(file,'utf8')
  assert.equal(XMLValidator.validate(svg),true,file)
  assert.match(svg,/prefers-reduced-motion/)
  assert.doesNotMatch(svg,/<script|<image|url\(https?:/i)
  assert.match(svg,/font\/woff2/)
}
const pairs=files.filter(f=>f.endsWith('-dark.svg'))
for(const file of pairs)assert.ok(files.includes(file.replace('-dark','-light')))
assert.equal((md.match(/<a href=/g)||[]).length,7)
assert.equal((md.match(/ alt="/g)||[]).length,15)
console.log(files.length,'valid standalone SVGs, 7 links, 15 alt texts.')
