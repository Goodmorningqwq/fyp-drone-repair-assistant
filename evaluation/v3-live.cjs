// Public image and scripted field notes only. The notes are not accident testimony.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const live=process.argv.includes('--live')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 const out=[]
 try{
 const p=await b.newPage({viewport:{width:1250,height:950}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 if(!live){
  const saved=require('./results/v3-browser.json')
  await p.route('**/v3',r=>r.fulfill({json:saved[out.length]}))
 }
 // Preserve the original baseline endpoint for historical replays.
 await p.route('**/farm.js',async route=>{
  const res=await route.fetch()
  const source=(await res.text()).replace("request('/v4',{detail:image?await regions(image):'',","request('/v3',{")
  await route.fulfill({response:res,body:source})
 })
 await p.goto('http://127.0.0.1:8765/')
 async function send(text){
  await p.fill('#notes',text)
  const pending=p.waitForResponse(r=>r.url().endsWith('/v3'),{timeout:400000})
  await p.click('#make')
  await p.click('#debug')
  const r=await pending
  assert.equal(r.status(),200)
  const data=await r.json()
  out.push(data)
  if(live)fs.writeFileSync('evaluation/results/v3-browser.json',JSON.stringify(out,null,2))
  console.log(data.state,data.errors,data.sources.map(s=>s.rule),data.critique.relevant)
  await p.waitForFunction(()=>document.getElementById('make').disabled===false)
  if(live)await p.waitForFunction(()=>document.querySelectorAll('#trace section').length>=document.querySelectorAll('#messages .reply').length)
  await p.waitForSelector('#now',{state:'attached'})
  await p.waitForFunction(()=>!document.getElementById('now').textContent.includes('Running'))
  await p.click('#chat')
  return data
 }
 const dir='sources/N110AG/'
 await p.setInputFiles('#file',dir+fs.readdirSync(dir).find(f=>f.startsWith('bf8724')))
 const a=await send('This is an XAG P100 Pro. After the impact, the arm looks bent. I have not had it inspected.')
 assert(a.sources.some(s=>s.rule==='ARM-01'))
 assert.equal(a.passes.length,2)
 await p.click('#debug')
 if(live)await p.screenshot({path:'sources/v3-debug.png'})
 await p.click('#chat')
 await p.reload()
 await p.waitForSelector('summary')
 const c=await send('Correction: the technician confirmed that the arm is deformed.')
 assert.equal(c.state.model,'P100 Pro')
 assert.equal(c.component,'arm')
 await p.locator('#messages summary').last().click()
 await p.click('#debug');await p.click('#tech')
 await p.waitForSelector('#handoff')
 await p.reload()
 await p.waitForSelector('#handoff')
 assert.equal(await p.inputValue('#part'),'arm')
 assert.equal(await p.inputValue('#scope'),'Unknown')
 assert.equal(await p.isChecked('#confirmed'),false)
 assert.equal(await p.isChecked('#resolved'),false)
 assert(await p.isVisible('#reportImage'))
 await p.check('#confirmed')
 await p.getByText('Independently check',{exact:false}).first().waitFor()
 await p.click('a[href="/#debug"]')
 await p.waitForSelector('#localPolicy.issue')
 assert.deepEqual(errors,[])
 console.log('Mixed input, correction, reload, technician handoff and local policy trace passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
