// Pilot only. Obtain the original upload locally without submitting to /v4.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),crypto=require('crypto')
const {spawn}=require('node:child_process')
const baseline=require('./results/blind-v4-results.json')
if(!process.argv.includes('--live'))throw Error('Paid test requires --live')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:8765/')
 for(const file of ['A1-0','B2-1','6174988/5','6173667/8']){
  await p.setInputFiles('#file','sources/'+file+'.jpg')
  const photos=await p.evaluate(async()=>{
   const original=await jpeg(document.querySelector('#file').files[0])
   const pic=new Image();pic.src=original;await pic.decode()
   const out=[original],w=pic.naturalWidth,h=pic.naturalHeight
   for(const y of [0,.4])for(const x of [0,.4]){
    const c=document.createElement('canvas')
    c.width=800*w/Math.max(w,h);c.height=800*h/Math.max(w,h)
    c.getContext('2d').drawImage(pic,w*x,h*y,.6*w,.6*h,0,0,c.width,c.height)
    out.push(c.toDataURL('image/jpeg',.93))
   }
   return out
  })
  const sha=crypto.createHash('sha256').update(Buffer.from(photos[0].split(',')[1],'base64')).digest('hex')
  assert.equal(sha,baseline.find(x=>x.file===file).sha)
  const child=spawn('python',['evaluation/geometry_probe.py','--live'],{stdio:['pipe','inherit','inherit']})
  child.stdin.end(JSON.stringify({file,sha,photos}))
  assert.equal(await new Promise(resolve=>child.once('exit',resolve)),0)
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
