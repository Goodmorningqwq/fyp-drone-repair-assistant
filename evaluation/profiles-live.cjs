// Captions are synthetic test inputs, not aircraft identifications or accident testimony.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
if(!process.argv.includes('--live'))throw Error('Use --live to send public test photos to gpt-6-luna')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const out=[],errors=[]
 try{
 for(const [file,text,zh] of [
 ['sources/N110AG/bf8724f4-241f-46bf-adea-fae22a3c5205_largesize.jpg','我的 XAG P100 Pro 撞到障礙物，機臂看起來彎了。',true],
 ['sources/6173667/7.jpg','This is a DJI T40 after a crash.',false],
 [null,'My XAG P100 Pro tubing has elongated due to exposure to potent chemicals. Inspection confirmed this.',false]]){
 const p=await browser.newPage()
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto('http://127.0.0.1:8765/')
 if(zh)await p.click('#language')
 if(file)await p.setInputFiles('#file',file)
 await p.fill('#notes',text)
 let calls=0
 p.on('request',r=>{if(r.url().endsWith('/v4'))calls++})
 const pending=p.waitForResponse(r=>r.url().endsWith('/v4'),{timeout:400000})
 await p.click('#make')
 await p.click('#debug')
 const res=await pending
 assert.equal(res.status(),200)
 const a=await res.json()
 await p.waitForSelector('.recommendation',{state:'attached'})
 await p.click('#chat')
 const answer=await p.textContent('.recommendation')
 await p.click('#language')
 assert.notEqual(await p.textContent('.recommendation'),answer)
 assert.equal(calls,1)
 await p.click('#debug')
 const rows=await p.evaluate(async()=>await (await fetch('/events',{headers:{'X-Case':sessionStorage.getItem('v3-session')}})).json())
 const r=rows.at(-1)
 out.push({file,scriptedCaption:text,answer,model:r.model,effort:r.effort,calls:r.calls.map(({name,status,elapsed,usage})=>({name,status,elapsed,usage})),state:a.state,agreed:a.agreed,review:a.review,errors:a.errors,recommendation:a.recommendation})
 console.log(a.state,a.errors,a.recommendation.route,a.recommendation.reason,r.model,r.calls.map(c=>c.status))
 fs.writeFileSync('evaluation/results/profiles-v4-results.json',JSON.stringify(out,null,2))
 assert.equal(a.passes.length,file?3:0)
 assert.equal(a.recommendation.authorised,false)
 assert.equal(r.model,'gpt-6-luna')
 await p.close()
 }
 assert.deepEqual(errors,[])
 assert(out.every(x=>!x.errors.length&&x.calls.every(c=>c.status==='Received')))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
