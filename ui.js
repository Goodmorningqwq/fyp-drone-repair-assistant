const $=id=>document.getElementById(id), names=['Field','Workshop']
let kb, last, seq=0, suggestion, applied, sample=false,handoff=null
const post=async(path,data)=>{
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Case':sessionStorage.getItem('v3-session')||''},body:JSON.stringify(data)})
 if(!r.ok)throw Error()
 return r.json()
}
const choice=(id,na=false)=>'<select id="'+id+'"><option>Unknown</option><option>Yes</option><option>No</option>'+(na?'<option>N/A</option>':'')+'</select>'
const current=()=>kb.cases[$('part').value]
function build(){
 applied=null
 seq++
 $('decision').hidden=true
 $('checks').hidden=$('record').hidden=!current()
 $('resources').hidden=true
 $('confirmed').checked=false
 $('sample').textContent=sample?'Illustrative assumptions only':''
 if(!current()){progress();return}
 const c=current(), doc=kb.documents[c.doc], guard=c.guard
 $('source').innerHTML='<b>'+c.rule+' · '+doc.title+'</b><blockquote>'+c.quote+'</blockquote>'+c.context+
 ' <a target="_blank" href="/'+c.doc+'.pdf#page='+c.page+'">Page '+c.printed+' ↗</a>'+
 (guard?'<blockquote>'+guard.quote+'</blockquote>'+guard.note+' <a target="_blank" href="/'+c.doc+'.pdf#page='+guard.page+'">Check source ↗</a>':'')
 $('questions').innerHTML=Object.entries({...c.questions,conflict:'Do applicable sources or observations conflict?'}).map(([k,v])=>'<label>'+v+choice(k)+'</label>').join('')
 $('resources').hidden=$('part').value==='battery'||!!c.inspection
 $('policy').hidden=$('resources').hidden
 $('basis').value=''
 $('evidence').value=''
 $('recordId').value=''
 $('verified').checked=$('resolved').checked=false
 $('resolveRow').hidden=!handoff
 const gates={...kb.gates}
 if($('part').value==='fc')gates.software='Target software and configuration access'
 const row=(title,fn)=>'<div class="line"><span>'+title+'</span>'+names.map(fn).join('')+'</div>'
 $('sites').innerHTML=row('Location',n=>'<b>'+n+'</b>')+
 row('Provider',n=>'<input id="'+n+'provider" maxlength="60">')+
 row('Relevant CCAR-145 approval',n=>choice(n+'organisation'))+
 Object.entries(gates).map(([k,v])=>row(v,n=>choice(n+k,k==='supervision'))).join('')+
 row('Basis if supervision N/A',n=>'<input id="'+n+'basis">')+
 Object.entries(kb.times).map(([k,v])=>row(v+' (h)',n=>'<input type="number" min="0" max="100000" step=".01" id="'+n+k+'">')).join('')
 policyText()
 for(const line of document.querySelectorAll('.line')){
   line.querySelectorAll('select,input').forEach((el,i)=>el.setAttribute('aria-label',names[i]+' '+line.firstChild.textContent))
 }
}
function policyText(){
 const v=$('basis').value, entry=kb.profiles[v]
 $('Fieldorganisation').parentElement.hidden=v!=='complex'
 $('policyText').innerHTML=entry?'<a target="_blank" href="'+kb.caac+'">CCAR-92 Art. '+entry[0]+'</a> · '+entry[1]+' Check design scope and the methods, records and release provisions separately.':'The reviewer must establish applicability. A model name alone is insufficient.'
}
function demo(){
 if(!current())$('part').value='tube'
 sample=true
 $('model').value=current().models.at(-1)
 build()
 $('basis').value='external'
 $('evidence').value='Illustrative assumptions only. No real operator approval.'
 $('recordId').value='DEMO-001'
 $('verified').checked=true
 policyText()
 for(const k in current().questions)$(k).value='Yes'
 $('conflict').value='No'
 for(const n of names){
  $(n+'provider').value=n==='Field'?'Mobile service A':'Service centre B'
  for(const k in kb.gates)$(n+k).value='Yes'
  if($(n+'software'))$(n+'software').value=n==='Field'?'No':'Yes'
  Object.keys(kb.times).forEach((k,i)=>$(n+k).value=(n==='Field'?[0,1,0,1]:[2,0,1,1])[i])
 }
 assess()
}
function input(){
 const sites={}
 if(!$('resources').hidden)for(const n of names){
  sites[n]={}
  for(const el of document.querySelectorAll('#sites [id^="'+n+'"]'))sites[n][el.id.slice(n.length)]=el.value
 }
 return {case:$('part').value,model:$('model').value,confirmed:$('confirmed').checked,conflict:$('conflict').value,
  reviewProfile:$('basis').value,reviewEvidence:$('evidence').value,
  handoffReview:Boolean(handoff),verification:{rule:current().rule,revision:kb.version,record:$('recordId').value,
    verified:$('verified').checked,resolved:$('resolved').checked},
  facts:Object.fromEntries(Object.keys(current().questions).map(k=>[k,$(k).value])),sites,sample}
}
async function assess(){
 const i=++seq
 progress()
 if(!current() || (!$('confirmed').checked && !($('part').value==='battery' && $('damage').value==='Yes'))){
  $('decision').hidden=true
  return
 }
 const data=input()
 $('decision').hidden=false
 progress('assessing')
 $('save').disabled=true
 $('out').textContent='Checking…'
 try{
 const answer=await post('/assess',data)
 if(i!==seq)return
 last={time:new Date().toISOString(),data,answer,source:current(),document:kb.documents[current().doc],aiProposal:applied||null,handoff}
 const out=$('out')
 out.textContent=''
 function line(a,b){const tag=document.createElement('b');tag.textContent=a;out.append(tag,document.createTextNode(b))}
 line(answer.rule+' · '+answer.action,answer.reasons.join('\n'))
 line('Functional impact',answer.effect)
 line('Competence',answer.skill)
 for(const [site,s] of Object.entries(answer.sites)){
  line(site+' · '+s.provider,s.status+(s.hours===null?'':' · '+s.hours+' h')+'\n'+s.reasons.join('\n'))
 }
 line('Comparison',answer.ranking)
 $('save').disabled=false
 progress('done',answer)
 }catch{if(i===seq){progress('error');$('out').textContent='Local server unavailable. Restart Start-FYP.cmd.'}}
}
const labels={component:'Part',model:'Aircraft',shape:'Expanded or longer',cause:'Chemical cause confirmed',transfer:'Cross-model transfer',config:'Configuration confirmed',damage:'Damage reported'}

function progress(stage='',answer=null){
 const reviewing=!$('facts').hidden, matched=current()?.models.includes($('model').value)
 const done=stage==='done',error=stage==='error'
 const states=stage==='loading'?['active','queued','waiting','waiting']:
 stage==='failed'?['error','waiting','waiting','waiting']:
 [reviewing?'done':'input',!reviewing?'waiting':matched?'done':done?'skip':'input',
 done||stage==='assessing'||error?($('confirmed').checked?'done':'skip'):matched?'input':'waiting',
 done?'done':stage==='assessing'?'active':error?'error':'waiting']
 const labels=['Read the report','Match the manual','Review the evidence','Show assessment']
 const words={done:'Done',active:'Working',queued:'Queued',input:'Your turn',waiting:'Waiting',error:'Retry',skip:'Urgent alert'}
 $('steps').innerHTML=labels.map((name,i)=>'<li class="'+states[i]+'"><b>'+(i+1)+'</b>'+name+'<small>'+(i===1&&states[i]==='skip'?'Unmatched':words[states[i]])+'</small><i aria-hidden="true">'+(states[i]==='done'?'✓':states[i]==='error'||states[i]==='skip'?'!':'')+'</i></li>').join('')
 $('count').textContent=states.filter(x=>x==='done').length+' / 4'
 $('next').textContent=stage==='loading'?'Checking your report. No reply needed.':
 stage==='failed'?'Check the file or connection, or enter the details manually.':
 error?'Restart the local server to try again.':
 done?answer.action+(answer.reasons.length?' · Check unresolved items.':''):
 stage==='assessing'?'Checking confirmed answers…':
 !reviewing?'Add a photo, describe the issue or enter the details manually.':
 !current()?'Select a component to see the relevant manual.':
 !matched?($('model').value==='Unknown'?'Select your aircraft.':'No match for this aircraft. Check the model before using this source.'):
 'Check the details once. Leave uncertain answers as Unknown.'
}
function manual(){
 $('facts').hidden=false
 build();assess()
 $('model').focus()
}
function detach(){
 if($('preview').src)URL.revokeObjectURL($('preview').src)
 $('preview').removeAttribute('src');$('preview').hidden=true;$('remove').hidden=true;$('photo').value=''
}
function fresh(){
 $('accept').hidden=true
 $('draft').hidden=true
 $('advice').textContent=''
 suggestion=null
 $('consent').checked=false
}
$('remove').onclick=()=>{detach();fresh()}
$('photo').onchange=()=>{
 fresh()
 const f=$('photo').files[0],p=$('preview')
 if(p.src)URL.revokeObjectURL(p.src)
 p.hidden=$('remove').hidden=!f
 if(f)p.src=URL.createObjectURL(f)
}
$('notes').oninput=()=>{
 if(suggestion)fresh()
}
function applyDraft(){
 const state=suggestion.state
 $('part').value=kb.cases[suggestion.component]?suggestion.component:''
 $('model').value=state.model==='other'?'Other':state.model||'Unknown'
 $('facts').hidden=false
 sample=false
 build()
 applied=suggestion
 if(current())for(const k in current().questions){
  if(k!=='scope' && state[k])$(k).value=state[k]
 }
 $('accept').hidden=true
 assess()
}
$('accept').onclick=applyDraft
$('ai').onclick=async()=>{
 const f=$('photo').files[0],text=$('notes').value.trim()
 if(!text&&!f)return $('advice').textContent='Add a message or a photo.'
 if(!$('consent').checked)return $('advice').textContent='Please confirm gateway use first.'
 seq++
 const controls=document.querySelectorAll('main input,main select,main textarea,main button:not(#reset):not(#save)')
 controls.forEach(el=>el.disabled=true)
 $('decision').hidden=true
 $('accept').hidden=$('draft').hidden=true
 $('advice').textContent=''
 progress('loading')
 try{
 let image=''
 if(f){
  if(f.size>10000000)throw Error()
  const pic=await createImageBitmap(f),canvas=document.createElement('canvas')
  const scale=Math.min(1,1400/Math.max(pic.width,pic.height))
  canvas.width=pic.width*scale;canvas.height=pic.height*scale
  canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height)
  image=canvas.toDataURL('image/jpeg',.88);pic.close()
 }
 const s=await post('/suggest',{text,image,consent:true,state:{}})
 suggestion=s
 $('draft').textContent=[s.warning,s.observation,image?'Check the suggested part. The image does not rule out hidden or additional damage.':'',!kb.cases[s.component]?'Choose the component manually.':''].filter(Boolean).join(' ')
 $('draft').hidden=false
 $('mode').textContent='AI suggestion · check before use'
 if($('facts').hidden)applyDraft()
 else{
  $('confirmed').checked=false
  $('accept').hidden=false
  $('advice').textContent='Your previous inputs are still below. Replace them only if you want to start over.'
  progress()
 }
 }catch{
  progress('failed')
  $('advice').textContent='Unable to analyse. Use a JPEG, PNG or WebP under 10 MB or enter details manually.'
 }finally{
  controls.forEach(el=>el.disabled=false)
  $('consent').checked=false
 }
}
$('reset').onclick=()=>{
 for(const k of ['v3-case','activeReview','caseHandoff','v3-session'])sessionStorage.removeItem(k)
 location.replace('/technician')
}
$('save').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'application/json'}))
 link.download=last.answer.rule+'-case.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}

fetch('/kb').then(r=>r.json()).then(data=>{
 kb=data
 $('part').add(new Option('Choose a part',''))
 for(const [k,c] of Object.entries(kb.cases))$('part').add(new Option(c.title,k))
 $('manual').onclick=()=>{if($('facts').hidden)manual();else $('model').focus()}
 $('demo').onclick=demo
 document.addEventListener('input',e=>{
  if(e.target.id==='basis'){$('evidence').value='';$('recordId').value='';policyText()}
  if(['basis','recordId','evidence'].includes(e.target.id))$('verified').checked=false
  if(e.target.closest('#intake'))return
  if(['part','model'].includes(e.target.id)){
   const firstModel=e.target.id==='model'&&applied&&!applied.state.model
   const prior=firstModel?applied:null
   if(['blade','prop'].includes($('part').value))$('part').value=$('model').value==='P100'?'blade':'prop'
   sample=false;build()
   if(prior&&current())for(const k in current().questions)if(prior.state[k])$(k).value=prior.state[k]
  }
  if(e.target.id!=='confirmed')$('confirmed').checked=false
  assess()
 })
 build();progress()
 if(location.hash==='#report'){
  const incoming=sessionStorage.getItem('caseHandoff')||sessionStorage.getItem('activeReview')
  if(incoming&&sessionStorage.getItem('caseHandoff')){
   sessionStorage.removeItem('activeReview')
   sessionStorage.removeItem('caseHandoff')
   try{sessionStorage.setItem('activeReview',incoming)}catch{}
  }
  sessionStorage.removeItem('caseHandoff')
  if(incoming){
   const report=JSON.parse(incoming)
   if(report.reuse)report.image=JSON.parse(sessionStorage.getItem('v3-case')||'{}').photo
   handoff=report.draft||{status:'Legacy handoff'}
   $('reportText').textContent=report.content
   if(report.image?.startsWith('data:image/jpeg;base64,')){
    $('reportImage').src=report.image
    $('reportImage').hidden=false
   }
   $('handoff').hidden=false
   $('demo').hidden=true
   const state=handoff.state||{}
   $('model').value=['P100','P100 Pro'].includes(state.model)?state.model:state.model?'Other':'Unknown'
   $('part').value=kb.cases[handoff.component]?handoff.component:''
   $('facts').hidden=false
   build()
   if(current()){
    for(const k in current().questions)if(k!=='scope'&&state[k])$(k).value=state[k]
    if(handoff.critique?.conflict)$('conflict').value='Yes'
    assess()
   }
   $('reportText').textContent+='\n\n'+(handoff.status||'Review required')+'\n'+[...new Set([...(handoff.critique?.gaps||[]),...(handoff.photoReview?.critique?.gaps||[])])].join('\n')
   for(const s of handoff.sources||[]){
    if(!Object.hasOwn(kb.documents,s.doc)||!Number.isInteger(s.page))continue
    const link=document.createElement('a')
    link.href='/'+s.doc+'.pdf#page='+s.page
    link.textContent=s.rule+' · '+s.document+' · p. '+s.printed
    link.target='_blank'
    $('handoff').append(link,document.createElement('br'))
   }
  }
 }
}).catch(()=>{$('next').textContent='Cannot load the manual register. Restart Start-FYP.cmd.'})
