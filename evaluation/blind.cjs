const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const repeats=process.argv.includes('--repeat')
const path=repeats?'evaluation/results/blind-repeat.json':'evaluation/results/blind-results.json'
const files=repeats?['A1-0','B2-1']:['A1-0','B2-1','6173667/8','5033163/4','5033163/9','5590064/4','6174988/5','6173667/2']
if(!process.argv.includes('--live'))throw Error('Requires --live for paid testing')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const results=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):[]
 try{
 for(const file of files){
 if(results.some(x=>x.file===file))continue
 const p=await browser.newPage()
 // Preserve the original baseline endpoint for historical replays.
 await p.route('**/farm.js',async route=>{
  const res=await route.fetch()
  const source=(await res.text()).replace("request('/v4',{detail:image?await regions(image):'',","request('/v3',{")
  await route.fulfill({response:res,body:source})
 })
 await p.goto('http://127.0.0.1:8765/')
 await p.setInputFiles('#file','sources/'+file+'.jpg')
 let sha
 await p.route('**/v3',async r=>{
 const {image,...rest}=r.request().postDataJSON()
 assert.deepEqual(rest,{text:'',state:{},priorSigns:[],batteryAlert:false,consent:true})
 sha=crypto.createHash('sha256').update(Buffer.from(image.split(',')[1],'base64')).digest('hex')
 await r.continue()
 })
 const pending=p.waitForResponse(r=>r.url().endsWith('/v3'),{timeout:360000})
 await p.click('#make')
 const response=await pending
 assert.equal(response.status(),200)
 const data=await response.json()
 await p.waitForSelector('.recommendation',{state:'attached'})
 const answer=await p.textContent('.recommendation')
 const [trace]=await p.evaluate(async()=>await (await fetch('/events',{headers:{'X-Case':sessionStorage.getItem('v3-session')}})).json())
 assert.equal(trace.model,'gpt-6-luna')
 assert.equal(trace.hasText,false)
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
