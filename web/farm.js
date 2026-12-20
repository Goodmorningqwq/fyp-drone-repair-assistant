const $=id=>document.getElementById(id)
const messages=$('messages')
let zh=localStorage.getItem('farm-lang')==='zh'
const t=(en,cn)=>zh?cn:en
const refreshers=[]
function translated(fn){refreshers.push(fn);fn()}
function language(){
 document.documentElement.lang=t('en','zh-Hant')
 $('language').textContent=t('繁體中文','English')
 $('language').lang=t('zh-Hant','en')
 $('brand').textContent=t('Drone support','農用無人機支援')
 $('chat').textContent=t('Chat','對話')
 $('debug').textContent=t('Debug','除錯')
 $('reset').textContent=t('New case','新個案')
 document.querySelector('#access label').textContent=t('Enter the access code to use the AI','請輸入存取碼以使用 AI')
 $('unlock').textContent=t('Unlock','解鎖')
 $('photoLabel').textContent=t('Photo','相片')
 $('remove').textContent=t('Remove photo','移除相片')
 $('make').title=t('Send message (Enter)','傳送訊息 (Enter)')
 $('make').setAttribute('aria-label',$('make').title)
 $('notes').placeholder=t('Say it in your own words, e.g. “it fell and a blade broke”','用自己的說話描述，例如「跌落地，斷咗塊槳」')
 document.querySelector('#welcome h1').textContent=t('What happened to your drone?','你的無人機遇到甚麼問題？')
 document.querySelector('#welcome>p').textContent=t('Send a photo or say what happened. You don’t need to know the names of the parts.','上載相片，或說出發生了甚麼事。不用知道零件名稱。')
 document.querySelector('.safety').firstChild.textContent=t('Damaged or swollen P100 battery? Stop using it and contact XAG or after-sales support. ','P100 電池損壞或膨脹？請立即停止使用，並聯絡極飛或售後服務中心。')
 document.querySelector('.safety a').textContent=t('Manual p. 15','手冊第 15 頁')
 privacy()
 refreshers.forEach(fn=>fn())
 window.dispatchEvent(new Event('farm-language'))
}
$('language').onclick=()=>{zh=!zh;localStorage.setItem('farm-lang',zh?'zh':'en');language()}
const fromDisk=location.protocol==='file:'
const session=fromDisk?'':sessionStorage.getItem('v3-session')||crypto.randomUUID()
if(!fromDisk)sessionStorage.setItem('v3-session',session)
if(fromDisk){
 $('launch').hidden=false
 $('tabs').hidden=true
 document.querySelector('footer').hidden=true
 const origin='http://127.0.0.1:8765/'
 let requested=false,attempt=0
 function connect(){
  const probe=new Image()
  probe.onload=()=>location.replace(origin)
  probe.onerror=()=>{
   if(!requested){
    requested=true
    $('launchStatus').textContent='Allow the launcher if prompted. If nothing opens, click Start local server.'
    $('startServer').click()
   }
   if(++attempt<45)setTimeout(connect,650)
   else $('launchStatus').textContent='Run Start-FYP.cmd in this folder if the browser blocked the launcher.'
  }
  probe.src=origin+'ready.gif?'+Date.now()
 }
 $('startServer').onclick=()=>{if(attempt>=45){attempt=0;connect()}}
 connect()
}else{
 $('monitor').dataset.session=session
 $('chat').onclick=()=>switchTab(false)
 $('debug').onclick=()=>switchTab(true)
 $('tabs').onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
   e.preventDefault()
   const tab=e.key==='Home'?'chat':e.key==='End'?'debug':e.target.id==='chat'?'debug':'chat'
   $(tab).click();$(tab).focus()
  }
 }
 privacy()
}
async function switchTab(debug){
 $('scroll').hidden=document.querySelector('footer').hidden=debug
 const monitor=$('monitor')
 monitor.hidden=!debug
 if(debug)window.drawProgress?.()
 if(!debug&&$('scroll').dataset.pending){delete $('scroll').dataset.pending;bottom()}
 for(const id of ['chat','debug']){
  const selected=(id==='debug')===debug
  $(id).setAttribute('aria-selected',String(selected))
  $(id).tabIndex=selected?0:-1
 }
 if(debug&&!monitor.dataset.started){
  monitor.dataset.started='1'
  monitor.textContent='Connecting…'
  try{
   const res=await fetch('/debug')
   const doc=new DOMParser().parseFromString(await res.text(),'text/html')
   monitor.replaceChildren(doc.querySelector('main .width'))
   await import('./debug.js')
   const flow=$('progress'),head=document.createElement('h2'),cross=document.createElement('section'),title=document.createElement('h2'),box=document.createElement('section')
   cross.id='crossCheck';box.id='whyLatest';cross.className=box.className='why'
   flow.after(head,cross,title,box)
   translated(()=>{head.textContent=t('Cross-check','交叉核對');title.textContent=t('Why this decision','決定原因');showWhy()})
   $('tech').onclick=()=>{
    if(working){alert(t('Wait for the current checks to finish.','請等待檢查完成。'));return}
    if(!draft&&!history.length){location.assign('/technician');return}
    try{
     sessionStorage.removeItem('activeReview')
     const reuse=!!(photo&&sessionStorage.getItem('v3-case'))
     sessionStorage.setItem('caseHandoff',JSON.stringify({content:history.join('\n')+'\n'+replyText(draft,lastChecks),image:reuse?null:photo,reuse,draft:draft?{...draft,photoReview:lastChecks}:null}))
     location.assign('/technician#report')
    }catch{alert(t('Storage full. Save a PDF instead.','儲存空間不足，請儲存 PDF。'))}
   }
   $('exportTrace').onclick=async()=>{
    const events=await (await fetch('/events',{headers:{'X-Case':session}})).json()
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify({draft,lastChecks,events},null,2)],{type:'application/json'}))
    link.download='case-trace.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
   }
  }catch{
   delete monitor.dataset.started
   monitor.textContent='Could not load debug information. Click Debug to retry.'
  }
 }
}
let history=[],photo=null,lastChecks=null,working=false,draft=null
function persist(){
 window.drawProgress?.()
 try{
  sessionStorage.setItem('v3-case',JSON.stringify({history,draft,lastChecks,photo}))
 }catch{
  sessionStorage.removeItem('v3-case')
  $('error').textContent='This photo is too large to keep across refreshes. Save the report before leaving.'
 }
}
function node(parent,tag,text='',cls=''){
 const el=document.createElement(tag)
 el.textContent=text
 el.className=cls
 parent.append(el)
 return el
}
function action(parent,text,fn){
 const button=node(parent,'button',text)
 button.onclick=fn
}
function bottom(){
 if($('scroll').hidden){$('scroll').dataset.pending='1';return}
 $('scroll').scrollTop=$('scroll').scrollHeight
}
function privacy(){
 if(fromDisk)return
 const f=$('file').files[0]
 $('privacy').textContent=t((f?'Photo, caption and case details':'Message and case details')+' shared with gpt-6-luna via the configured AI service.',(f?'相片、說明及個案資料':'訊息及個案資料')+'將經已設定的 AI 服務傳送至 gpt-6-luna。')
}
function attach(){
 const f=$('file').files[0]
 if($('preview').src)URL.revokeObjectURL($('preview').src)
 $('attachment').hidden=!f
 if(f)$('preview').src=URL.createObjectURL(f)
 else $('preview').removeAttribute('src')
 $('error').textContent=''
 privacy()
}
$('file').onchange=attach
$('remove').onclick=()=>{$('file').value='';attach()}
$('reset').onclick=()=>{
 for(const key of ['v3-session','v3-case','caseHandoff','activeReview'])sessionStorage.removeItem(key)
 location.reload()
}
$('notes').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('make').click()}
}
async function jpeg(file){
 if(file.size>10000000)throw Error()
 const pic=await createImageBitmap(file),c=document.createElement('canvas')
 const scale=Math.min(1,1400/Math.max(pic.width,pic.height))
 c.width=pic.width*scale;c.height=pic.height*scale
 c.getContext('2d').drawImage(pic,0,0,c.width,c.height)
 pic.close()
 return c.toDataURL('image/jpeg',.88)
}
async function regions(image){
 const pic=new Image()
 pic.src=image
 await pic.decode()
 const c=document.createElement('canvas')
 const w=pic.naturalWidth,h=pic.naturalHeight
 const scale=Math.min(2,1600/Math.max(w,h))
 const a=Math.max(1,Math.round(w*scale/2)),b=Math.max(1,Math.round(h*scale/2))
 c.width=a*2+4;c.height=b*2+4
 const ctx=c.getContext('2d')
 for(const x of [0,1])for(const y of [0,1])
  ctx.drawImage(pic,x*w*.4,y*h*.4,w*.6,h*.6,x*(a+4),y*(b+4),a,b)
 return c.toDataURL('image/jpeg',.88)
}
async function request(path,body){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Case':session},body:JSON.stringify({...body,consent:true})})
 if(r.status===401)access()
 if(!r.ok)throw Object.assign(Error(),{busy:r.status===429})
 return r.json()
}
// Online, the AI needs an access code. The local app is always open.
async function access(){
 let open=true
 try{open=(await (await fetch('/access')).json()).open}catch{}
 $('access').hidden=open
 document.querySelector('.composer').hidden=!open
}
$('access').onsubmit=async e=>{
 e.preventDefault()
 $('unlock').disabled=true
 $('codeError').textContent=''
 try{
  const r=await fetch('/access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:$('code').value})})
  if(r.ok){$('code').value='';await access();$('notes').focus()}
  else if(r.status===429)$('codeError').textContent=t('Too many wrong codes. Please wait 10 minutes.','錯誤次數太多，請等 10 分鐘。')
  else $('codeError').textContent=t('That code is not right. Please try again.','存取碼不正確，請再試一次。')
 }catch{$('codeError').textContent=t('No connection. Please try again.','未能連線，請再試一次。')}
 $('unlock').disabled=false
}
const chineseSigns={skid:'起落架可能彎曲、斷裂或脫落',frame:'機臂或結構管可能斷裂',cover:'外殼或藥箱可能破裂',wires:'可能有鬆脫或外露的電線',blade:'螺旋槳可能破損或缺失',swelling:'電池外殼可能變形',leak:'電池附近可能漏液',motor:'馬達或支架可能移位或破裂',spray:'噴灑裝置可能斷裂或脫落',sensor:'感應器或天線可能移位或破損'}
function observations(c){
 if(!c)return ''
 const list=keys=>keys.map(k=>'• '+t(c.labels[k],chineseSigns[k]||k)).join('\n')
 return [
  c.agreed.length?t('Multiple checks flagged possible damage','多次檢查均發現疑似損壞')+'\n'+list(c.agreed):'',
  c.review.length?t('Needs a closer look','需要進一步檢查')+'\n'+list(c.review):'',
  noDamage(c)?t('The AI found no visible damage in the photo. This does not rule out damage.','AI 在相片中未發現可見損壞，但不能排除有損壞。'):
  !c.agreed.length&&!c.review.length?t('The photo does not establish whether there is damage.','單憑相片無法確定是否有損壞。'):'',
  !c.quality?t('The view is limited.','相片提供的視野有限。'):''
 ].filter(Boolean).join('\n')
}
function replyText(s,checks){
 const rec=s?.recommendation
 if(!rec)return t('Ask a qualified service provider to inspect the drone before flying again. The checks are incomplete.','檢查尚未完成。再次飛行前，請安排合資格的維修服務商檢查無人機。')
 const title={
  support:t('Contact manufacturer support','聯絡原廠支援'),
  inspection:t('Arrange an inspection before flying again','再次飛行前，請先安排檢查'),
  specialist:t('Arrange a specialist inspection before flying again','再次飛行前，請安排專業檢查'),
  field:t('Ask about on-site service','查詢現場維修服務'),
  workshop:t('Ask a specialist workshop to assess the drone','聯絡專業維修中心評估無人機')
 }
 const tasks={
  tube:t('Ask about replacing the affected tubing if chemical deformation is confirmed.','如確認管道因化學品而變形，請查詢更換管道的安排。'),
  fc:t('Ask whether the workshop has the right configuration software and trained staff for this controller.','請確認維修中心具備適用的飛控設定軟件及受訓人員。'),
  hose:t('Ask about replacing the damaged hose connector.','請查詢更換損壞喉管接頭的安排。'),
  sprinkler:t('Ask about checking and cleaning the blocked sprinkler.','請查詢檢查和清潔堵塞噴頭的安排。')
 }
 const reasons={
  battery:t('If the battery is damaged, leaking or swollen, stop using it immediately and contact the manufacturer or after-sales support.','如電池損壞、漏液或膨脹，請立即停止使用，並聯絡原廠或售後服務中心。'),
  dji:t('If parts are damaged, contact DJI Support or an authorised dealer. Do not attempt repairs yourself.','如零件損壞，請聯絡 DJI 技術支援或授權經銷商，切勿自行維修。'),
  damage:t('Ask the service provider to check the areas below and confirm whether an on-site visit is suitable.','請服務商檢查以下位置，並確認能否安排現場檢查。'),
  scope:t('The exact model or part could not be matched to a repair procedure. Share the model label if available.','未能配對機型或零件的維修程序。如有機型標籤，可補充資料。'),
  conflict:t('Some checks failed or the evidence conflicts. Ask the service provider to verify the original report.','部分檢查未能完成或資料不一致，請服務商核實原始資料。'),
  inspection:t('The manual gives an inspection check. The repair method still needs confirmation.','手冊列出檢查項目，實際維修方法仍需確認。'),
  scenario:tasks[rec.task]
 }
 const parts={arm:['airframe arm','機臂'],prop:['propeller','螺旋槳'],blade:['propeller','螺旋槳'],fc:['flight controller','飛行控制器'],tube:['tubing','管道'],mount:['motor mount','馬達支架'],tail:['tail beam','尾樑'],sprinkler:['sprinkler','噴頭'],hose:['hose connector','喉管接頭'],clamp:['blade clamp','槳夾'],rod:['extension rod','延長桿'],pump:['pump housing','泵殼'],disc:['nozzle disc','噴盤'],battery:['battery','電池']}
 const part=parts[rec.task]
 const l=rec.lora
 const levels={L1:t('L1 · On-site service','L1 · 現場服務'),L2:t('L2 · Specialist workshop','L2 · 專業維修中心'),L3:t('L3 · Manufacturer support','L3 · 原廠支援')}
 const routing=l?[
  l.contact?t('First contact — ','先聯絡 — ')+levels[l.contact]:t('First contact — Qualified inspection service','先聯絡 — 合資格檢查服務商'),
  l.repair?t('Provisional repair level — ','初步維修層級 — ')+levels[l.repair]:t('Repair level pending inspection','維修層級待檢查後確定')
 ].join('\n'):''
 const followup=l&&!l.repair&&checks&&rec.reason!=='battery'&&!checks.agreed.length?t('If available, add one close-up of the affected area.','如有相關近照，可補充一張。'):''
 return [title[rec.route],routing,part?t('Reported area · ','待查位置 · ')+t(...part):'',
 reasons[rec.reason]||t('The cause is uncertain. Share the report with your repair provider.','原因尚未確定。請將報告交給維修服務商。'),
 observations(checks),followup,
 rec.hours?t('Example only · '+rec.hours+' hours under assumed conditions. Confirm actual availability and approval with the provider.','僅供示例 · 按假設條件估算需 '+rec.hours+' 小時。實際供應及資格須向服務商確認。'):'',
 t('This preliminary recommendation does not clear the drone for flight.','此為初步建議，並非飛行許可。')].filter(Boolean).join('\n\n')
}
// Short answer first. The full wording stays in the service request.
const partNames={blade:['Propeller','螺旋槳'],frame:['Arm','機臂'],cover:['Body shell','機身外殼'],wires:['Wires','電線'],swelling:['Battery','電池'],leak:['Battery','電池'],motor:['Motor','馬達'],spray:['Spray parts','噴灑零件'],sensor:['Antenna or sensor','天線或感應器'],skid:['Landing legs','起落架']}
function verdict(box,s,checks){
 box.replaceChildren()
 const rec=s?.recommendation,battery=rec?.reason==='battery'||s?.finding==='battery',known=advice(s)
 box.className='verdict'+(battery?' stop':'')
 const clear=!battery&&!known&&!s?.errors?.length&&noDamage(checks),quiet=clear&&!history.length
 if(quiet)box.classList.add('quiet')
 node(box,'h2',battery?t('Stop using the battery','立即停用電池'):quiet?t('The AI found no damage in this photo','AI 在這張相片中未發現損壞'):t('Don’t fly yet','暫時不要飛行'))
 if(clear&&!quiet)node(box,'p',t('The AI found no damage in your photo.','AI 在你的相片中未發現損壞。'))
 if(clear)node(box,'p',t('It can miss small cracks and hidden faults, so check the drone yourself before you fly.','AI 可能看不到細小裂痕或隱藏故障，飛行前請親自檢查無人機。'))
 const names=checks?[...new Set([...checks.agreed,...checks.review].map(k=>t(...(partNames[k]||[k,k]))))]:[]
 if(names.length&&!battery){
  const p=node(box,'p','','maybe');node(p,'span',t('May be damaged:','可能損壞：'))
  names.forEach(n=>node(p,'b',n))
 }
 const line=battery?t('It may be dangerous. Don’t open it.','電池可能有危險，切勿拆開。'):
  known?'':
  !rec||s.errors?.length?t('The AI check didn’t finish, but you can still get advice. ','AI 檢查未能完成，但你仍可獲得建議。')+(s?.guide?t('Answer below.','請回答以下問題。'):t('Please try again.','請再試一次。')):
  names.length?t('Answer below to see who can fix it.','回答以下問題，看看可由誰維修。'):
  clear?t('If something seems wrong, answer below.','如發現有問題，請回答以下問題。'):
  checks?t('Answer below to see what to do. A clearer photo also helps.','回答以下問題，看看如何處理。較清晰的相片亦有幫助。'):
  t('Answer below to see what to do. A photo also helps.','回答以下問題，看看如何處理。上載相片亦有幫助。')
 if(line)node(box,'p',line)
}
const areas=[
 ['propeller',['Propeller (the blades that spin)','螺旋槳（旋轉的槳葉）'],['propeller','clamp']],
 ['arm',['Arm','機臂'],['arm']],
 ['motor',['Motor','馬達'],['motor']],
 ['body',['Body','機身'],['body']],
 ['spray',['Spraying','噴灑'],['flow','nozzle','tube','hose','pump','disc','rod']],
 ['battery',['Battery','電池'],['battery']],
 ['wires',['Wires or electronics','電線或電子零件'],['cable','antenna','controller']],
 ['legs',['Landing legs','起落架'],[]]]
// Repair guide. The farmer confirms what they see, then a fixed manual rule sets the suggested place.
const places={
 care:{title:['You can do this yourself','你可以自行處理'],who:['You, at the farm','你，在農場處理']},
 L1:{title:['Can be fixed at your farm','可在農場維修'],who:['A trained technician. Call XAG or your dealer first.','受訓技術員。請先聯絡極飛或經銷商。']},
 L2:{title:['Take it to a repair workshop','送往維修中心'],who:['A workshop approved by XAG','極飛授權的維修中心']},
 L3:{title:['Call XAG','聯絡極飛'],who:['XAG or its service centre only','只限極飛或其售後服務中心']},
 dji:{title:['Call DJI or its dealer','聯絡 DJI 或其經銷商'],who:['DJI or an approved dealer. Don’t repair it yourself.','DJI 或授權經銷商。切勿自行維修。']},
 maker:{title:['Call the maker of your drone','聯絡無人機製造商'],who:['The maker or its service centre only','只限製造商或其售後服務中心']},
 inspect:{title:['Get it checked first','請先安排檢查'],who:['A workshop or dealer approved by your drone’s brand','你的無人機品牌授權的維修中心或經銷商']}}
const smallShop={
 care:['Not needed','毋須前往'],
 repair:['Only if XAG agrees, staff are trained on this drone, and parts are XAG-approved','必須獲極飛同意、員工受過此機型訓練，並使用極飛認可零件'],
 no:['No','不可以'],
 other:['Ask your drone’s maker first','請先向製造商查詢']}
// With a chosen technician, the place follows that choice: a farm visit (L1) or base maintenance (L2).
function advice(s){
 const a=fixedAdvice(s),d=a&&dispatched(s)
 if(!d?.chosen||!personOf(d.chosen)||!assignable(a))return a
 return {...a,person:d,...(['L1','L2'].includes(a.level)?{level:d.place==='base'?'L2':'L1',sent:true}:{})}
}
const sentPlaces={
 L1:{title:['A technician can come to your farm','技術員可前往你的農場'],who:['A field technician trained on your drone','受過此機型訓練的現場技術員']},
 L2:{title:['Send it to base maintenance','送往基地維修中心'],who:['A base maintenance technician trained on your drone','受過此機型訓練的基地維修技術員']}}
const placeOf=a=>a.sent?sentPlaces[a.level]:places[a.level]
const jobOf=s=>JSON.stringify([s.pickedModel||s.guide.model,s.finding,(s.asked||[]).map(x=>x.a[0])])
const dispatched=s=>(d=>usable(d)?d:null)(s.dispatch?.[jobOf(s)])
const assignable=a=>!!peopleIndex&&!a.other&&!a.unnamed&&a.rule?.level!=='L3'&&(['L1','L2','inspect'].includes(a.level)||a.level==='dji'&&!a.rule)
async function assign(s,done){
 const c=lastChecks,key=jobOf(s),jobs=assigning.get(s)||new Map(),job={}
 assigning.set(s,jobs);jobs.set(key,job)
 let found
 const facts={finding:s.finding,model:s.pickedModel||s.guide.model,messages:history,agreed:c?.agreed||[],review:c?.review||[],
  notes:c?.passes?.flatMap(p=>p.inventory||[])||[],answers:(s.asked||[]).map(x=>x.a[0])}
 const sleep=ms=>new Promise(r=>setTimeout(r,ms))
 // The rule checks answer at once and are shown while the AI compares the people who passed.
 const rules=request('/screen',facts).then(r=>{if(r.checked){job.screen=r;job.shown=Date.now()}}).catch(()=>{})
 try{found=await request('/dispatch',facts)}catch{found={chosen:null}}
 await rules
 if(found.chosen&&job.screen){await sleep(Math.max(0,job.shown+stagesTime(job)-Date.now()));job.found=found;await sleep(HOLD)}
 jobs.delete(key)
 s.dispatch={...s.dispatch,[key]:found}
 if(s===draft)persist()
 done()
}
const assigning=new WeakMap()
function fixedAdvice(s){
 const g=s?.guide
 if(!g)return null
 const rule=id=>g.rules.find(r=>r.id===id)
 const model=s.pickedModel||g.model
 if(g.battery||s.finding==='battery'){
  const r=rule('battery')
  const xag=r?.sources[model]
  return xag?{model,level:'L3',rule:r,source:xag}:
   {model,level:g.direct[model]?'dji':'maker',rule:{finding:['Possible battery damage','電池疑似損壞'],do:['Stop using the battery now and don’t open it.','立即停用電池，切勿拆開。']},source:g.direct[model]}
 }
 if(!model)return s.finding==='unsure'?{model,level:'inspect',unnamed:true}:null
 if(!s.finding)return null
 const r=rule(s.finding),last=s.asked?.at(-1)?.a
 const found=r?.finding||(last&&last[0]!=='Not sure'?last:null)
 if(g.direct[model])return {model,level:'dji',found,source:g.direct[model]}
 if(!g.rules.some(r=>r.sources[model]))return {model,level:'inspect',found,other:true}
 if(s.finding==='unsure')return {model,level:'inspect',found}
 return r?.sources[model]?{model,level:r.level,rule:r,source:r.sources[model]}:{model,level:'inspect',found,other:true}
}
function adviceRows(s){
 const a=advice(s)
 if(!a)return []
 const shop=a.level==='care'?'care':a.other||a.unnamed?'other':['L3','dji','maker'].includes(a.level)?'no':'repair'
 return [
  [t('Where','地點'),t(...placeOf(a).title)],
  a.rule||a.found?[t('What you found','你看到的情況'),t(...(a.rule?.finding||a.found))]:null,
  a.rule?[t('What to do','處理方法'),t(...a.rule.do)]:null,
  [t('Who','由誰處理'),t(...placeOf(a).who)],
  a.sent?null:[t('Small local workshop?','可否交予小型維修店？'),t(...smallShop[shop])]
 ].filter(Boolean)
}
// Questions are written once per answer path and kept with the case, so going back never asks again.
// Order: model, then at most two damage questions, then the advice without any typing.
const MAX_QUESTIONS=2
const askedNow=s=>(s.asked?.length||0)-(s.base||0)
const pathOf=s=>JSON.stringify([s.pickedModel||s.guide.model,...(s.asked||[]).map(x=>x.a[0])])
const waiting=new WeakMap()
async function nextQuestion(s,done){
 const c=lastChecks,path=pathOf(s),jobs=waiting.get(s)||new Set()
 waiting.set(s,jobs);jobs.add(path)
 let found
 try{
  found=await request('/ask',{messages:history,asked:(s.asked||[]).map(x=>({q:x.q[0],a:x.a[0]})),
   notes:c?.passes?.flatMap(p=>p.inventory||[])||[],gaps:c?.critique?.gaps||[],
   suspected:s.guide.rules.filter(r=>r.suspected).map(r=>r.finding[0]),model:s.pickedModel||s.guide.model,left:MAX_QUESTIONS-askedNow(s)})
 }catch{found='failed'}
 jobs.delete(path)
 s.questions={...s.questions,[path]:found}
 if(s===draft)persist()
 done()
}
function guideCard(parent,s,after){
 if(!s?.guide)return
 const box=node(parent,'section','','guide')
 const draw=()=>{
  box.replaceChildren()
  const g=s.guide,a=advice(s),model=s.pickedModel||g.model
  const FIELDS=['asked','finding','area','pickedModel','list','showAll']
  const apply=fields=>{Object.assign(s,fields);persist();draw();after()}
  const choose=fields=>apply({past:[...(s.past||[]),Object.fromEntries(FIELDS.map(k=>[k,s[k]??null]))],...fields})
  const back=()=>apply({...s.past.at(-1),past:s.past.slice(0,-1)})
  const backButton=label=>{if(s.past?.length)node(node(box,'div','','actions'),'button',label).onclick=back}
  const options=(question,items)=>{
   node(box,'h2',question)
   const row=node(box,'div','','options')
   items.forEach(([label,fields,suspected])=>{
    const b=node(row,'button',label,suspected?'suspected':'')
    b.onclick=()=>choose(fields)
   })
   backButton(t('← Back','← 返回'))
  }
  if(!a&&!model&&s.finding!=='unsure')return options(t('Which drone is it?','是哪一款無人機？'),
   [['XAG P100 Pro','P100 Pro'],['XAG P100','P100'],['DJI T40','T40'],['DJI T50','T50'],[t('Another model or not sure','其他型號或不確定'),'other']].map(([l,m])=>[l,{pickedModel:m}]))
  // A question written for this case. Its answers map to fixed findings, never to advice.
  const ready=s.questions?.[pathOf(s)]
  if(!a&&!s.finding&&!s.area&&!s.list&&ready!=='failed'&&askedNow(s)<MAX_QUESTIONS&&(s===draft||ready)){
   if(!ready){
    if(!waiting.get(s)?.has(pathOf(s)))nextQuestion(s,()=>{if(box.isConnected){draw();after()}})
    const c=lastChecks,seen=c?[...new Set([...c.agreed,...c.review].map(k=>t(...(partNames[k]||[k,k]))))]:[]
    const said=history.at(-1)||'',quote=said.length>40?said.slice(0,40)+'…':said
    const last=s.asked?.at(-1)
    node(box,'h2',t('Working out what to ask you','正在決定要問你甚麼'))
    const ol=node(box,'ol','','plan inner');ol.setAttribute('role','status')
    if(quote)node(ol,'li',t('Read your message: ','已閱讀你的訊息：')+'“'+quote+'”','done')
    if(c)node(ol,'li',seen.length?t('Photo check found: ','相片檢查發現：')+seen.join(t(', ','、')):t('Photo check found no clear damage','相片檢查未發現明顯損壞'),'done')
    if(last)node(ol,'li',t('You answered: ','你的回答：')+t(...last.a),'done')
    node(ol,'li',t('Writing a question to narrow it down (about 5–10 seconds)','正在撰寫問題以縮小範圍（約 5 至 10 秒）'),'active')
    node(box,'button',t('Show a list instead','直接顯示清單')).onclick=()=>choose({list:true})
    return
   }
   const reply=(text,finding)=>({asked:[...(s.asked||[]),{q:ready.question,a:text}],finding:finding==='inspect'||!finding&&askedNow(s)+1>=MAX_QUESTIONS?'unsure':finding||null})
   const unsure=['Not sure','不確定']
   return options(t(...ready.question),[
    ...ready.options.map(o=>[t(...o.text),reply(o.text,o.finding)]),
    [t(...unsure),reply(unsure)],
    [t('Something else','其他情況'),{list:true,showAll:true}]])
  }
  // Without rules for this model, the findings still describe the damage.
  const covered=g.rules.some(r=>r.sources[model]),rows=g.rules.filter(r=>!covered||r.sources[model])
  const likely=rows.filter(r=>r.suspected)
  // Nothing recognisable was said or seen, so start with the part in plain words.
  if(!a&&!s.area&&!s.finding&&(!likely.length||s.showAll))return options(t('Which part has the problem?','哪個部分有問題？'),[
   ...areas.map(([id,name])=>[t(...name),id==='legs'?{area:id,finding:'unsure'}:{area:id},g.hints?.includes(id)]),
   [t('I don’t know','不知道'),{area:'unknown',finding:'unsure'}]])
  if(!a){
   const picked=areas.find(x=>x[0]===s.area)
   const all=picked?rows.filter(r=>picked[2].includes(r.id)):likely
   options(t('What do you see?','你看到甚麼？'),[
    ...all.map(r=>[t(...r.finding),{finding:r.id},r.suspected]),
    [t('Something else','其他情況'),{showAll:true,area:null}],
    [t('Not sure','不確定'),{finding:'unsure'}]])
   if(!picked)node(box,'p',t('These are guesses from your photo or message.','以上是根據相片或訊息的推測。'),'meta')
   return
  }
  // Find the person before naming the place, so the answer does not change while it is being read.
  if(s===draft&&assignable(a)&&!dispatched(s)){
   if(!assigning.get(s)?.has(jobOf(s)))assign(s,()=>{if(box.isConnected){draw();after()}})
   delete box.dataset.level
   node(box,'h2',t('Finding the right person for the job','正在尋找合適的人員'))
   const what=a.rule?.finding||a.found
   if(what)node(box,'p',t('Damage: ','損壞：')+t(...what),'meta')
   choosing(box,assigning.get(s).get(jobOf(s)),t,node)
   backButton(t('← Change my last answer','← 更改上一個答案'))
   return
  }
  box.dataset.level=a.level
  const [first,...rest]=adviceRows(s)
  node(box,'h2',first[1])
  const dl=node(box,'dl')
  const main=[t('What to do','處理方法'),t('Who','由誰處理')]
  rest.forEach(([k,v])=>{node(dl,'dt',k);node(dl,'dd',v,main.includes(k)?'key':'')})
  personCard(box,a.person,t,node)
  const cites=[[t('Manual','手冊'),a.source]]
  if(['L1','L2'].includes(a.level)){
   const own=g.support[a.model]||{}
   cites.push([t('Who may repair','維修限制'),own.independent],[t('Parts','零件'),own.parts])
  }
  const proof=node(box,'details','')
  node(proof,'summary',t('What the manual says','手冊內容'))
  if(!cites.some(c=>c[1]))proof.remove()
  cites.filter(c=>c[1]).forEach(([label,c])=>{
   const p=node(proof,'p','','cite')
   p.append(label+' · “'+c.quote+'” ')
   const link=node(p,'a',t('p. '+c.printed,'第 '+c.printed+' 頁'))
   link.href='/'+c.doc+'.pdf#page='+c.page;link.target='_blank';link.title=c.document
  })
  if(['L1','L2'].includes(a.level))node(box,'p',t('Where to repair is our suggestion. Check with XAG.','維修地點屬本項目的建議，請向極飛確認。'),'meta')
  if(a.level==='care')node(box,'p',t('If anything else may be damaged, get it checked before you fly.','如有其他疑似損壞，請先檢查才飛行。'),'meta')
  if(a.other)node(box,'p',t('We have no repair guide for this drone yet.','暫時未有此機型的維修指引。'),'meta')
  if(!g.battery)backButton(t('← Change my last answer','← 更改上一個答案'))
 }
 translated(draw)
}
function fold(parent,title,hint){
 const details=node(parent,'details','','fold'),summary=node(details,'summary')
 const text=node(summary,'span'),main=node(text,'b'),sub=node(text,'small')
 node(summary,'span','','chevron').setAttribute('aria-hidden','true')
 translated(()=>{main.textContent=t(...title);sub.textContent=t(...hint)})
 return details
}
function report(parent,s,checks){
 const date=new Date().toLocaleString(), image=photo,notes=history.join('\n')
 const details=fold(parent,['Message for the repair shop','給維修商的訊息'],['Copy it or save it as a PDF','可複製或儲存為 PDF']),body=node(details,'p','','recommendation')
 const levels=node(details,'p','','meta')
 const tools=node(details,'div','','actions'),status=node(details,'p','','meta')
 action(tools,'',async()=>{
  try{await navigator.clipboard.writeText(body.textContent);status.textContent=t('Copied. Attach the photo separately if needed.','已複製，如有需要請另附相片。')}
  catch{status.textContent=t('Select the text to copy it.','請選取文字複製。')}
 })
 action(tools,'',()=>{
  $('paper').textContent=body.textContent
  if(image)node($('paper'),'img').src=image
  window.print()
 })
 const fill=()=>{
  levels.textContent=t('Service contacts · L1 mobile team · L2 specialist workshop · L3 manufacturer support. The inspection may change where repairs take place.','服務聯絡層級 · L1 現場服務 · L2 專業維修中心 · L3 原廠支援。實際維修地點視乎檢查結果。')
  body.textContent=[t('Service request','維修申請')+' · '+date,notes,(s?.asked||[]).map(x=>t(...x.q)+' — '+t(...x.a)).join('\n'),[...adviceRows(s),...(advice(s)?.person?[[t('Person (demo, not real)','人員（示範，非真實）'),personName(advice(s).person,t)]]:[])].map(r=>r.join(' — ')).join('\n'),replyText(s,checks),[advice(s)?.source].filter(Boolean).map(c=>c.document+' · '+t('p. '+c.printed,'第 '+c.printed+' 頁')).join(''),s?.sources?.map(r=>r.rule+' · '+r.document+' · '+t('p. '+r.printed,'第 '+r.printed+' 頁')).join('\n')].filter(Boolean).join('\n\n')
  tools.firstChild.textContent=t('Copy message','複製訊息')
  tools.lastChild.textContent=t('Print / Save PDF','列印或儲存 PDF')
  status.textContent=t('Nothing has been sent to a repair provider.','尚未向服務商發送資料。')
 }
 translated(fill)
 return fill
}
function present(parent,s,checks){
 const top=node(parent,'section')
 const headline=()=>verdict(top,s,checks)
 translated(headline)
 let refresh=()=>{}
 guideCard(parent,s,()=>{headline();refresh()})
 if(s?.recommendation){
  const box=node(fold(parent,['Why this answer?','為何有此建議？'],['What the AI saw and the manual pages used','AI 看到的情況及使用的手冊頁面']),'div','','why')
  translated(()=>plainWhy(box,explain(s,checks,t,chineseSigns),t,node,partNames))
 }
 refresh=report(parent,s,checks)
 showWhy()
}
// The same explanation for the latest answer, at the top of Debug.
function showWhy(){
 const box=$('whyLatest')
 if(!box)return
 const e=explain(draft,lastChecks,t,chineseSigns)
 crossView($('crossCheck'),e,t,node,partNames)
 whyView(box,e,t,node)
}
// What the chat shows right now, for the step list in Debug.
let stopped=null,sending=null,liveRows=[]
window.drawProgress=(rows=liveRows)=>{
 liveRows=rows
 const box=$('progress')
 if(!box)return
 const run=rows.filter(r=>r.kind==='Photo'||r.kind==='Text').at(-1),last=rows.at(-1),s=draft,g=s?.guide
 const a=advice(s),checks=photo?lastChecks:null,path=g&&pathOf(s),ready=s?.questions?.[path]
 const gate=last?.kind==='Technician'&&(last.steps?.['Regulatory check']?.issues?.[0]||last.result?.find(x=>x.stage==='Applicability')?.issues?.[0])
 const task=last?.kind==='Technician'&&last.result?.find(x=>x.stage==='Task')?.value
 const state={
  photo:!!photo||!!stopped,said:history.at(-1)||'',working:!!sending,stop:stopped,draft:s,
  run:sending?(run?.start*1000>=sending-2000?run:null):run,
  names:checks?[...new Set([...checks.agreed,...checks.review].map(k=>t(...(partNames[k]||[k,k]))))]:[],
  subject:checks?.subject,clear:noDamage(checks),failed:!!s?.errors?.length,battery:s?.recommendation?.reason==='battery'||s?.finding==='battery',
  model:(m=>!m||m==='Unknown'?'':m==='other'?t('Another model','其他型號'):(g?.direct[m]?'DJI ':/^P\d/.test(m)?'XAG ':'')+m)(s?.pickedModel||g?.model),picked:!!s?.pickedModel,
  asked:(s?.asked||[]).map(x=>[t(...x.q),t(...x.a)]),question:ready?.question?t(...ready.question):'',writing:!!waiting.get(s)?.has(path),
  finding:!!a&&!!assigning.get(s)?.has(jobOf(s)),person:a?.person&&{name:personName(a.person,t),by:a.person.by,able:Object.values(a.person.checked).filter(x=>!x).length},
  advice:a&&{place:t(...placeOf(a).title),who:t(...placeOf(a).who),found:(f=>f&&t(...f))(a.rule?.finding||a.found),
   level:{L1:'L1',L2:'L2',L3:'L3',dji:'L3',maker:'L3'}[a.level]||'',
   page:a.source&&{...a.source,name:a.source.document.replace(/^\[\d+\]\s*/,'').split(' • ')[0]}},
  tech:last?.kind==='Technician'&&{blocked:!!gate||task==='Review required',text:gate||[task,last.result?.at(-1)?.value].filter(Boolean).join(' · ')}
 }
 // Redraw only on a change, so focus and scrolling stay put.
 const key=JSON.stringify([state,document.documentElement.lang])
 if(box.dataset.key===key)return
 box.dataset.key=key

 if($('people'))peopleView($('people'),a?dispatched(s):null,t,node)
 progressView(box,state,t,node,()=>{switchTab(false);$('notes').focus({preventScroll:true})})
}
const manualGap=model=>!model||model==='Unknown'?t('drone model not known yet','未知機型'):
 model==='other'?t('no manual for this model','沒有此機型的手冊'):t('no page for this part','沒有此零件的頁面')
// The photo shows something this app cannot help with. The earlier case stays as it was.
function notDrone(parent,kind,again){
 const box=node(parent,'section','','verdict stopped')
 translated(()=>{
  box.replaceChildren()
  if(kind==='aircraft'){
   node(box,'h2',t('This looks like a plane or helicopter, not a farm drone','這似乎是飛機或直升機，不是農用無人機'))
   node(box,'p',t('Keep away from it. If anyone may be hurt, call the emergency services now.','請勿靠近。如可能有人受傷，請立即致電緊急服務。'),'urgent')
   node(box,'p',t('This app only covers farm drones, so it did not check the damage.','本系統只適用於農用無人機，因此沒有檢查損壞情況。'))
  }else{
   node(box,'h2',t('This doesn’t look like a farm drone','這似乎不是農用無人機'))
   node(box,'p',t('Send a photo of the drone or the broken part.','請傳送無人機或損壞零件的相片。'))
  }
  node(node(box,'div','','actions'),'button',t('It is a farm drone. Check it anyway','這是農用無人機，繼續檢查')).onclick=e=>{if(!working){e.target.disabled=true;again()}}
 })
}
async function send(again){
 if(working||fromDisk)return
 const text=again?again.text:$('notes').value.trim(),file=again?null:$('file').files[0]
 if(!again&&!text&&!file){$('notes').focus();return}
 working=true;sending=Date.now();stopped=null
 $('error').textContent=''
 const controls=document.querySelectorAll('.composer input,.composer textarea,.composer button')
 controls.forEach(x=>x.disabled=true)
 try{
  const image=again?again.image:file?await jpeg(file):null
  $('welcome').hidden=true
  const previousPhoto=photo,previousChecks=lastChecks
  const user=node(messages,'div',again?t('It is a farm drone. Check it anyway','這是農用無人機，繼續檢查'):text,'user')
  if(again){photo=image;lastChecks=null}
  else if(image){
   const img=node(user,'img')
   img.src=image;img.alt='Your attached photo'
   photo=image;lastChecks=null
   $('attachment').hidden=true
   await img.decode()
  }
  if(text)history.push(text)
  $('notes').value=''
  const parent=node(messages,'section','','reply')
  const by=node(parent,'div','','by')
  translated(()=>by.textContent=t('Drone support','農用無人機支援'))
  const pair=Boolean(image)
  const work=[[null,'Read your message'+(pair?' and photo':''),pair?'閱讀訊息及相片':'閱讀訊息'],
   ...(pair&&!again?[['Photo subject','Check that this is a farm drone','確認是否農用無人機']]:[]),
   ...(pair?[['Whole image','Check the whole photo','檢查整張相片'],['Regional inspection','Zoom in on each area','放大檢查各個區域'],['Independent inspection','Check the parts one by one','逐一檢查零件']]:[]),
   ...(text?[['Text extraction','Work out what you described','理解你描述的情況']]:[]),
   ['manual','Look for matching manual pages','尋找適用的手冊頁面'],
   ['Evidence critique',pair?'Cross-check: a final review compares all findings with the photo':'Cross-check: a final review compares your message with the manual',pair?'交叉核對：最後覆核所有發現與相片':'交叉核對：最後覆核訊息與手冊'],
   ['answer','Prepare your answer','準備建議']]
  const intro=pair?'I’ll check the whole photo and close-ups and flag anything that needs a closer look.':
   'I’ll check what you described and suggest a next step.'
  const heading=node(parent,'p')
  const steps=node(parent,'ol','','plan')
  const items=work.map(()=>node(steps,'li')),states=work.map((w,i)=>[i?'queued':'done',''])
  const drawSteps=()=>{
   heading.textContent=t(intro,pair?'我會檢查整張相片和局部細節，再提出下一步建議。':'我會核對描述，並提出下一步建議。')
   items.forEach((el,i)=>{
    el.className=states[i][0]
    el.textContent=t(work[i][1],work[i][2])+(typeof states[i][1]==='function'?states[i][1]():states[i][1])
    el.setAttribute('aria-label',el.textContent+' · '+states[i][0])
   })
  }
  const step=(name,state,note)=>{
   const i=work.findIndex(w=>w[0]===name)
   if(i>=0){states[i]=[state,note??states[i][1]];drawSteps()}
  }
  const gate=pair&&!again
  for(const w of work)if(w[0]&&(gate?w[0]==='Photo subject':!['manual','Evidence critique','answer'].includes(w[0])))step(w[0],'active')
  translated(drawSteps)
  bottom()
  $('notes').placeholder=t('Working on your report…','正在處理…')
  const follow=r=>{
   for(const c of r?.calls||[])step(c.name,c.status==='Received'?'done':c.status==='Failed'?'fail':'active',c.elapsed?' · '+c.elapsed.toFixed(0)+' s':'')
   const pages=r?.steps?.['OEM retrieval']
   if(pages)step('manual','done',()=>' · '+(pages.length?pages.length+t(pages.length===1?' page':' pages',' 頁'):manualGap(r.steps['Reported fields']?.model)))
  }
  const latest=async()=>(await (await fetch('/events',{headers:{'X-Case':session}})).json()).filter(r=>!['Question','Dispatch'].includes(r.kind)).at(-1)
  const pending=window.setInterval(async()=>{
   try{const r=await latest();if(working&&r?.status==='Running')follow(r)}catch{}
  },1000)
  try{
   const state=draft?.state||{}
   const before=draft
   const priorSigns=lastChecks?[...lastChecks.agreed,...lastChecks.review]:[]
   const result=await request('/v4',{confirmed:Boolean(again),detail:image?await regions(image):'',image:image||'',text,state,priorSigns,priorHints:draft?.guide?.hints||[],batteryAlert:draft?.recommendation?.reason==='battery'||draft?.finding==='battery'})
   if(result.subject?.stop){
    stopped=result.subject
    photo=previousPhoto;lastChecks=previousChecks
    if(text)history.pop()
    heading.remove();steps.remove()
    notDrone(parent,result.subject.kind,()=>send({text,image}))
    $('file').value='';attach();bottom();return
   }
   draft=result
   if(before?.asked&&!before.finding){draft.asked=before.asked;draft.base=before.asked.length}
   if(before?.pickedModel&&!draft.guide.model)draft.pickedModel=before.pickedModel
   if(image)lastChecks=draft
   try{follow(await latest())}catch{}
   for(const w of work)if(w[0]&&w[0]!=='answer')step(w[0],draft.errors.includes(w[0])?'fail':'done')
  }catch(e){
   for(const w of work)if(w[0])step(w[0],'fail')
   // Retain the previous case on transport failure.
   present(parent,null,null)
   photo=previousPhoto;lastChecks=previousChecks
   if(text)history.pop()
   $('notes').value=text;attach()
   $('error').textContent=e.busy?t('The site has reached its AI limit for now. Please wait 10 minutes, then try again.','網站的 AI 使用次數已達上限，請等 10 分鐘後再試。'):t('The request failed. Your message is ready to retry.','傳送失敗，請重試。')
   bottom();return
  }finally{window.clearInterval(pending)}
  persist()
  present(parent,draft,lastChecks)
  step('answer','done')
  heading.hidden=true
  // Keep the finished steps, folded away under the answer.
  fold(parent,['Steps completed','已完成的步驟'],[pair?'Three photo checks, then a cross-check':'Your message was read, then cross-checked',pair?'三項相片檢查，再作交叉核對':'閱讀訊息後再作交叉核對']).append(steps)
  $('file').value='';attach()
  bottom()
 }catch{$('error').textContent=t('Try a readable photo under 10 MB or send text only.','請上載小於 10 MB 的清晰相片，或只傳送文字。')}
 finally{
  working=false;sending=null
  window.drawProgress()
  $('notes').placeholder=t('Add a detail or attach another photo…','補充資料或再加一張相片…')
  controls.forEach(x=>x.disabled=false)
  if(!$('scroll').hidden)$('notes').focus({preventScroll:true})
 }
}
$('make').onclick=()=>send()


// The index loads first, so a restored case can show its technician.
async function restore(){
 try{peopleIndex=await (await fetch('/technicians')).json()}catch{}
 if(sessionStorage.getItem('v3-case')){
  const saved=JSON.parse(sessionStorage.getItem('v3-case'))
  history=saved.history;draft=saved.draft;photo=saved.photo;lastChecks=saved.lastChecks
  $('welcome').hidden=true
  const user=node(messages,'div',history.join('\n'),'user')
  if(photo)node(user,'img').src=photo
  const reply=node(messages,'section','','reply')
  const by=node(reply,'div','','by')
  translated(()=>by.textContent=t('Restored case','已恢復個案'))
  present(reply,draft,lastChecks)
  bottom()
 }
 window.drawProgress()
}
if(!fromDisk){access();restore()}
if(!fromDisk&&location.hash==='#debug'){window.history.replaceState(null,'','/');switchTab(true)}
if(!fromDisk)language()
