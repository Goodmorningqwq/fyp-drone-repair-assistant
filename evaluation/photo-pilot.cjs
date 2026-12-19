// Public N110AG salvage photographs. No user photos. Run with --live only.
const { chromium } = require('playwright')
const fs = require('node:fs'), crypto = require('node:crypto'), assert=require('node:assert/strict')
if(!process.argv.includes('--live')) throw Error('Four real calls require --live')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const dir='sources/N110AG/'
 const records=[]
 try{
  const p=await browser.newPage()
  await p.goto('http://127.0.0.1:8765')
  for(const [prefix,subject] of [['3d2359','Cylindrical assembly with a hose, exact part unresolved'],['11e285','Propeller hub and motor close-up'],['bf8724','Arm and propulsion assembly with exposed wire ends'],['ce65c1','Remote control in a case, outside supported parts']]){
   const file=fs.readdirSync(dir).find(f=>f.startsWith(prefix)&&f.endsWith('.jpg'))
   const url='https://underwriterssalvagecompany.com/Content/listingImages/20261105/'+file
   assert(fs.readFileSync(dir+'links.txt','utf8').includes(file))
   const image=await p.evaluate(async bytes=>{
    const pic=await createImageBitmap(new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:'image/jpeg'}))
    const canvas=document.createElement('canvas'),s=Math.min(1,1400/Math.max(pic.width,pic.height))
    canvas.width=pic.width*s;canvas.height=pic.height*s
    canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/jpeg',.88)
   },fs.readFileSync(dir+file,'base64'))
   const data=await p.evaluate(async image=>{
    const r=await fetch('/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image,consent:true})})
    return r.json()
   },image)
   console.log(prefix,data.component,data.observation||data.error)
   records.push({subject,url,sha256:crypto.createHash('sha256').update(fs.readFileSync(dir+file)).digest('hex'),data})
   fs.writeFileSync('evaluation/results/photo-results.json',JSON.stringify(records,null,2))
   assert(!data.error && Object.keys(data.state).every(k=>k==='component'))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
