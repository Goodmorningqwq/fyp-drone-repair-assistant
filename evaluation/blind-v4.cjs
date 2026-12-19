const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const repeats=process.argv.includes('--repeat')
const path=repeats?'evaluation/results/blind-v4-repeat.json':'evaluation/results/blind-v4-results.json'
const files=repeats?['A1-0','B2-1']:['A1-0','B2-1','6173667/8','5033163/4','5033163/9','5590064/4','6174988/5','6173667/2']
if(!process.argv.includes('--live'))throw Error('Requires --live for paid testing')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const results=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):[]
 try{
 for(const file of files){
 if(results.some(x=>x.file===file))continue
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:8765/')
 await p.setInputFiles('#file','sources/'+file+'.jpg')
 let sha
 await p.route('**/ask',r=>r.fulfill({status:400,json:{}}))
 await p.route('**/v4',async r=>{
 const {image,detail,...rest}=r.request().postDataJSON()
 assert.deepEqual(rest,{text:'',state:{},priorSigns:[],batteryAlert:false,consent:true})
 sha=crypto.createHash('sha256').update(Buffer.from(image.split(',')[1],'base64')).digest('hex')
 assert(detail.startsWith('data:image/jpeg;base64,'))
 assert.equal(sha,require('./results/blind-results.json').find(x=>x.file===file).sha)
 await r.continue()
 })
 const pending=p.waitForResponse(r=>r.url().endsWith('/v4'),{timeout:360000})
 await p.click('#make')
 const response=await pending
 assert.equal(response.status(),200)
 const data=await response.json()
 await p.waitForSelector('.recommendation',{state:'attached'})
 const answer=await p.textContent('.recommendation')
 const [trace]=await p.evaluate(async()=>await (await fetch('/events',{headers:{'X-Case':sessionStorage.getItem('v3-session')}})).json())
 assert.equal(trace.model,'gpt-6-luna')
 assert.equal(trace.hasText,false)
 assert.equal(data.version,4)
 assert.equal(data.recommendation.lora.repair,null)
 assert.match(answer,/Repair level pending inspection/)
 assert.equal(data.state.model,undefined)
 assert.equal(data.recommendation.authorised,false)
 const {model,effort,calls}=trace
 results.push({file,sha,model,effort,calls,answer,data})
 fs.writeFileSync(path,JSON.stringify(results,null,2))
 console.log(file,data.agreed,data.review,data.errors,data.recommendation.route)
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
