// Opt-in test. Sends one generated colour chart through the V4 workflow.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
if(!process.argv.includes('--live'))throw Error('Use --live to authorise four model requests')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1100,height:800}})
  await p.goto('http://127.0.0.1:8765/')
  await p.click('#debug')
  const d=p
  await d.waitForSelector('#trace p')
  await p.click('#chat')
  const encoded=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=400;c.height=200
   const g=c.getContext('2d')
   ;['red','green','blue','yellow'].forEach((v,i)=>{g.fillStyle=v;g.fillRect(100*i,0,100,200)})
   return c.toDataURL().split(',')[1]
  })
  await p.setInputFiles('#file',{name:'test.png',mimeType:'image/png',buffer:Buffer.from(encoded,'base64')})
  await p.click('#make')
  await p.click('#debug')
  await d.waitForSelector('.call',{timeout:15000})
  await d.waitForFunction(()=>document.querySelector('#trace').innerText.includes('Completed'),null,{timeout:190000})
  assert.equal(await d.locator('.call').count(),4)
  console.log(await d.locator('#trace').innerText())
  assert.equal(await d.locator('.stats').count(),4)
  await d.locator('#trace summary').first().click()
  await d.screenshot({path:'sources/debug-preview.png',fullPage:true})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
