// Replay recorded V4 observations and synthetic level examples. No remote calls.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:375,height:820}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 const row=require('../evaluation/results/blind-v4-results.json')[2]
 const data=row.data
 let i=0
 const fixtures=[data,...['field','workshop','support'].map((route,n)=>({...data,passes:[],agreed:[],review:[],recommendation:{
 route,task:n===0?'tube':'fc',reason:n===2?'dji':'scenario',lora:{contact:'L'+(n+1),repair:n<2?'L'+(n+1):null}}}))]
 await p.route('**/ask',r=>r.fulfill({status:400,json:{}}))
 await p.route('**/v4',r=>r.fulfill({json:fixtures[i++]}))
 await p.route('**/events',r=>r.fulfill({json:[{kind:'Photo',version:4,status:'Completed',model:row.model,effort:row.effort,start:row.calls[0].start,elapsed:25,calls:row.calls,result:data,steps:{'Preliminary recommendation':data.recommendation,'OEM retrieval':[]}}]}))
 await p.goto('http://127.0.0.1:8765/')
 await p.setInputFiles('#file','sources/'+row.file+'.jpg')
 await p.click('#make')
 await p.waitForSelector('.recommendation',{state:'attached'})
 assert.match(await p.textContent('.recommendation'),/L2.*workshop/)
 await p.click('#debug')
 await p.locator('#step-check.done').waitFor()
 assert.match(await p.innerText('#step-check'),/May be damaged: Propeller/)
 assert.equal(await p.locator('.call').count(),4)
 assert.match(await p.innerText('#step-check'),/Separate part check/)
 assert.match(await p.innerText('#crossCheck'),/Final review/)
 await p.click('#chat')
 await p.click('#language')
 assert.match(await p.textContent('.recommendation'),/維修層級待檢查/)
 assert(await p.evaluate(()=>document.querySelector('#scroll').scrollWidth<=innerWidth))
 await p.click('#language')
 for(const n of [1,2,3]){
  await p.fill('#notes','fixture')
  await p.click('#make')
  const answer=await p.locator('.recommendation').nth(n).textContent()
  assert(answer.includes('First contact — L'+n))
  assert(answer.includes(n===3?'Repair level pending inspection':'Provisional repair level — L'+n))
 }
 assert.deepEqual(errors,[])
 console.log('V4 mobile, bilingual, Debug and L1/L2/L3 fixtures passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
