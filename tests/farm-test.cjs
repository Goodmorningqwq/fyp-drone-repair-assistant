const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1100,height:800}})
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(String(e))})
 let calls=0
 let texts=0
 let reviewed=false
 const start=Date.now()/1000
 await p.route('**/events',async r=>{
  const records=calls?[{kind:'Photo',model:'gpt-6-luna',status:'Running',start,effort:'medium',
    calls:['Whole image','Edges and wiring'].map(name=>({name,start,status:'Running'}))}]:[]
  if(reviewed){
   const v=require('../evaluation/results/v3-browser.json')[0]
   Object.assign(records[0],{status:'Completed',elapsed:15.4,result:v,version:3,hasText:true,
    steps:{'Preliminary recommendation':require('../evaluation/results/profiles-live-results.json')[2].recommendation,'OEM retrieval':v.sources,'Blind observations':{passes:v.passes,shared:['wires']},'Evidence critique':v.critique},
    calls:records[0].calls.map(c=>({...c,status:'Received',elapsed:9}))})
  }
  await r.fulfill({json:records})
 })
 await p.route('**/ask',r=>r.fulfill({status:400,json:{}}))
 await p.route('**/v4',async r=>{
  const data=r.request().postDataJSON()
  const response={...require('../evaluation/results/v3-browser.json')[0],component:'unknown',recommendation:{route:'inspection',reason:'scope'}}
  if(!data.image){
   texts++
   assert.equal(data.text,'One side looks bent.')
   assert.equal(data.state.model,'P100 Pro')
   await r.fulfill({json:{...response,passes:[],observation:'Bent side reported.'}})
   return
  }
  calls++
  assert.equal(data.text,'My drone came down in a field. Can you check it?')
  assert.equal(await p.locator('.active').count(),1)
  assert.equal(await p.locator('.queued').count(),7)
  await p.screenshot({path:'sources/chat-running.png'})
  await p.click('#debug')
  await p.locator('#step-drone.wait').waitFor()
  assert.match(await p.innerText('.progressTop'),/AI is working/)
  await p.screenshot({path:'sources/workflow-live.png'})
  reviewed=true
  await r.fulfill({json:response})
 })
 const local=require('node:url').pathToFileURL(require('node:path').resolve('web/index.html')).href
 for(const url of [local,'http://127.0.0.1:8765/index.html','http://127.0.0.1:8765/']){
  await p.goto(url,{waitUntil:'commit'})
  if(url===local)await p.waitForURL('http://127.0.0.1:8765/')
  await p.waitForSelector('#notes')
  await p.waitForLoadState()
  assert.equal(await p.title(),'AAE21 · Drone support chat')
  assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(20, 26, 23)')
  assert.equal(await p.locator('input[type=checkbox]').count(),0)
  assert.equal(await p.locator('.plan').count(),0)
 }
 await p.screenshot({path:'sources/chat-start.png'})
 await p.fill('#notes','My drone came down in a field. Can you check it?')
 await p.setInputFiles('#file','sources/6173667/7.jpg')
 await p.click('#debug')
 await p.waitForSelector('#trace p')
 assert.equal(p.context().pages().length,1)
 await p.click('#returnChat')
 assert.equal(await p.inputValue('#notes'),'My drone came down in a field. Can you check it?')
 assert(await p.isVisible('#preview'))
 assert.equal(await p.locator('input[type=checkbox]').count(),0)
 await p.press('#notes','Enter')
 await p.waitForSelector('.reply details',{state:'attached'})
 await p.locator('#step-check.done').waitFor()
 assert.equal(await p.locator('#profileList details').count(),3)
 assert.equal(await p.locator('#messages #tech,header #tech').count(),0)
 assert.equal(await p.locator('.steps>li').count(),8)
 await p.locator('#progress').screenshot({path:'sources/case-loop.png'})
 await p.setViewportSize({width:375,height:800})
 assert(await p.evaluate(()=>document.querySelector('#monitor').scrollWidth<=innerWidth))
 await p.click('#returnChat')
 await p.setViewportSize({width:1100,height:800})
 assert.equal(calls,1)
 assert.equal(await p.locator('.reply .fold .done').count(),9)
 assert.match(await p.innerText('.reply'),/May be damaged:\s*Wires/)
 assert.equal(await p.locator('details[open]').count(),0)
 await p.fill('#notes','One side looks bent.')
 await p.press('#notes','Shift+Enter')
 assert.equal(await p.locator('.reply').count(),1)
 await p.click('#make')
 assert.equal(await p.locator('.reply').count(),2)
 await p.locator('#messages .fold .plan').nth(1).waitFor({state:'attached'})
 assert.equal(await p.locator('#messages .fold .plan').count(),2)
 await p.locator('.reply details').last().waitFor({state:'attached'})
 await p.click('#language');assert.match(await p.innerText('#messages'),/暫時不要飛行/);await p.click('#language')
 assert.equal(texts,1)
 assert.equal(calls,1)
 const message=p.locator('#messages .fold',{hasText:'Message for the repair shop'}).last()
 await message.locator('summary').click()
 const report=await message.innerText()
 assert.match(report,/One side looks bent/)
 assert.match(report,/came down/)
 await p.setViewportSize({width:375,height:800})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.click('#debug');await p.click('#tech')
 await p.waitForSelector('#handoff')
 assert.match(await p.innerText('#reportText'),/One side looks bent/)
 assert(await p.isVisible('#reportImage'))
 assert.equal(await p.inputValue('#part'),'')
 assert.equal(await p.evaluate(()=>sessionStorage.getItem('caseHandoff')),null)
 assert.deepEqual(errors,[])
 console.log('Farmer chat, progress and handoff passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
