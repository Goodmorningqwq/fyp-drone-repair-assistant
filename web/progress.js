// Debug step list. It is drawn from the chat's own state, so the two always match.
// Status: done, now (working or waiting for the farmer), wait, stop.
function progressSteps(c,t){
 const steps=[],add=(id,title,status,text,more={})=>steps.push({id,title,status,text,...more})
 const {photo,said,working,run,stop,draft,names,clear,battery,advice,model,picked,asked,question,writing,failed}=c
 if(!photo&&!said&&!draft)return steps
 add('told',t('You told us','你的描述'),'done',[said&&'“'+said+'”',photo&&t('1 photo','1 張相片')].filter(Boolean).join(' + '))
 const call=n=>run?.calls?.find(x=>x.name===n),bad=n=>!!run?.steps?.[n+' error']||!working&&!!draft?.errors?.includes(n)
 const state=n=>bad(n)?'stop':({Received:'done',Failed:'stop'}[call(n)?.status]||(call(n)?'now':'wait'))
 const checks=[['Whole image','Whole photo','整張相片'],['Regional inspection','Close-ups','局部近照'],['Independent inspection','Separate part check','獨立零件檢查'],['Text extraction','Your message','你的訊息'],['Evidence critique','Final review','最後覆核']]
  .filter(([n])=>call(n)||bad(n)).map(([n,en,cn])=>({label:t(en,cn),status:state(n),time:call(n)?.elapsed}))
 const later=()=>{
  add('drone',t('Which drone?','哪款無人機？'),'wait','')
  add('damage',t('What is damaged?','哪裡損壞？'),'wait','')
  add('manual',t('Manual page','手冊頁面'),'wait','')
  add('person',t('Who to send?','派誰處理？'),'wait','')
  add('answer',t('Answer','建議'),'wait','')
 }
 if(working||stop){
  const gate=photo&&!!(stop||call('Photo subject')||!run)
  if(gate)add('subject',t('Is it a farm drone?','是否農用無人機？'),stop?'stop':state('Photo subject')==='done'?'done':'now',
   stop?t('No. This does not look like one, so the checks stopped.','不是，因此已停止檢查。'):state('Photo subject')==='done'?t('Checked','已確認'):t('Looking at the photo…','正在查看相片…'))
  if(stop)return steps
  const ready=!gate||state('Photo subject')==='done'
  add('check',photo?t('Look for damage','尋找損壞'):t('Understand your message','理解你的訊息'),ready?'now':'wait',ready?t('The AI is checking…','AI 正在檢查…'):'',{checks})
  later();return steps
 }
 if(!draft)return steps
 if(photo)add('subject',t('Is it a farm drone?','是否農用無人機？'),'done',!c.subject?t('Checked anyway','已繼續檢查'):c.subject.kind==='farm_drone'?t('Yes','是'):t('Not sure, so the checks continued','未能確定，因此繼續檢查'))
 add('check',photo?t('Look for damage','尋找損壞'):t('Understand your message','理解你的訊息'),failed?'stop':'done',
  (failed?t('A check gave no usable result. ','有檢查未能提供有效結果。'):'')+(names.length?t('May be damaged: ','可能損壞：')+names.join(t(', ','、')):clear?t('The AI found no damage in the photo','AI 在相片中未發現損壞'):failed?'':photo?t('Nothing clear enough to report','沒有足夠清晰的發現'):t('Read and checked','已閱讀及核對')),{checks})
 const here=t('Waiting for your answer in Chat','等待你在對話中回答')
 if(battery){
  add('drone',t('Which drone?','哪款無人機？'),'done',model||t('Not needed for a battery warning','電池警告毋須確認機型'))
  add('damage',t('What is damaged?','哪裡損壞？'),'done',t('The battery. This warning comes before everything else.','電池。此警告優先於其他項目。'),{asked})
 }else{
  add('drone',t('Which drone?','哪款無人機？'),model||advice?'done':'now',model?model+(picked?t(' · you tapped this',' · 由你選擇'):t(' · from your message',' · 來自你的訊息')):advice?t('Not known','未知'):here)
  add('damage',t('What is damaged?','哪裡損壞？'),advice?'done':model?'now':'wait',
   advice?advice.found||t('Still unclear','仍未確定'):!model?t('Next, after the drone','確認機型後進行'):writing?t('The AI is writing a question for you…','AI 正在為你撰寫問題…'):here+(question?t(': ','：')+question:''),{asked})
 }
 if(!advice)add('manual',t('Manual page','手冊頁面'),'wait',t('Found after you say what is damaged','確認損壞部分後配對'))
 else add('manual',t('Manual page','手冊頁面'),advice.page?'done':'none',advice.page?'“'+advice.page.quote+'”':t('This app has no manual page for this answer','本系統沒有適用的手冊頁面'),{page:advice.page})
 const who=t('Who to send?','派誰處理？')
 if(c.finding)add('person',who,'now',t('Checking qualifications, then the AI compares who is left…','先核對資格，再由 AI 比較餘下人員…'))
 else if(c.person)add('person',who,'done',c.person.name,{note:(c.person.by==='ai'?t('Picked by AI from ','由 AI 從 '):t('Picked by fixed rules from ','由固定規則從 '))+c.person.able+t(' qualified people. Demo, not real.',' 名合資格人員中選出。示範，非真實。')})
 else add('person',who,advice?'none':'wait',advice?t('Nobody from the index is needed for this answer','此建議毋須從名冊派員'):t('Chosen after you say what is damaged','確認損壞部分後挑選'))
 add('answer',t('Answer','建議'),advice&&!c.finding?'done':'wait',advice&&!c.finding?advice.place:t('Shown after your answers','回答後顯示'),advice&&!c.finding?{note:[advice.who,advice.level].filter(Boolean).join(' · ')}:{})
 if(c.tech)add('tech',t('Technician review','技術審查'),c.tech.blocked?'stop':'done',c.tech.text)
 return steps
}
function progressView(box,c,t,node,goChat){
 const steps=progressSteps(c,t)
 box.replaceChildren()
 node(box,'h2',t('Where this case is now','個案目前進度'))
 const chatButton=parent=>{const b=node(parent,'button',t('Go to Chat','前往對話'));b.id='returnChat';b.onclick=goChat}
 if(!steps.length){
  const bar=node(box,'div','','progressTop')
  node(bar,'span',t('Nothing yet. Send a message or photo in Chat.','尚未開始，請先在對話傳送訊息或相片。'));chatButton(bar);return
 }
 const count=steps.filter(s=>['done','none'].includes(s.status)).length,now=steps.find(s=>s.status==='now'),stopped=steps.find(s=>s.status==='stop'&&s.id==='subject')
 const bar=node(box,'div','','progressTop'),text=node(bar,'div')
 text.setAttribute('role','status')
 node(text,'b',stopped?t('Stopped','已停止'):now?t('Step '+(steps.indexOf(now)+1)+' of '+steps.length+': ','第 '+(steps.indexOf(now)+1)+' 步，共 '+steps.length+' 步：')+now.title:t('Finished','已完成'))
 node(text,'span',stopped?stopped.text:c.working?t('The AI is working. You don’t need to do anything.','AI 正在處理，你毋須操作。'):now?(c.clear&&!c.said?t('Answer in Chat only if something seems wrong.','如發現有問題，才需在對話中回答。'):c.writing&&now.id==='damage'?t('A question will appear in Chat soon.','問題即將在對話中顯示。'):t('Your turn. Answer in Chat.','輪到你了，請在對話中回答。')):t('The answer is in Chat.','建議已在對話中顯示。'))
 chatButton(bar)
 const meter=node(box,'div','','meter');meter.setAttribute('aria-hidden','true')
 node(meter,'i').style.width=Math.round(count/steps.length*100)+'%'
 const label={done:t('Done','完成'),now:t('Now','進行中'),wait:t('Not yet','未開始'),stop:t('Problem','有問題'),none:t('None','沒有')}
 const ol=node(box,'ol','','steps')
 steps.forEach((s,i)=>{
  const li=node(ol,'li','',s.status);li.id='step-'+s.id
  if(s.status==='now')li.setAttribute('aria-current','step')
  node(li,'span',s.status==='done'?'✓':s.status==='stop'?'!':s.status==='none'?'–':String(i+1),'dot').setAttribute('aria-hidden','true')
  const body=node(li,'div');node(body,'h3',s.title)
  if(s.text)node(body,'p',s.text,s.id==='manual'&&s.page?'quote':'')
  if(s.note)node(body,'p',s.note,'note')
  if(s.page){const a=node(body,'a',s.page.name+t(', p. '+s.page.printed,'，第 '+s.page.printed+' 頁'));a.href='/'+s.page.doc+'.pdf#page='+s.page.page;a.target='_blank'}
  if(s.asked?.length){const dl=node(body,'dl');s.asked.forEach(([q,a])=>{node(dl,'dt',q);node(dl,'dd',a)})}
  if(s.checks?.length){const row=node(body,'div','','chips');s.checks.forEach(x=>node(row,'small',({done:'✓ ',stop:'! ',now:'… ',wait:''})[x.status]+x.label+(x.time?' '+Math.round(x.time)+t(' s',' 秒'):''),x.status))}
  node(li,'small',label[s.status],'tag')
 })
}
if(typeof module!=='undefined')module.exports={progressSteps}
