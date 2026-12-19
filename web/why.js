// Explains a decision from recorded observations and the fixed rules that produced it.
// It reads stored results only. It makes no model call and shows no private model reasoning.
const CHECKS=[['Whole image','Whole photo','整張相片'],['Regional inspection','Close-ups','局部放大'],['Independent inspection','Separate part check','獨立零件檢查']]
const QUALITY={clear:['clear view','影像清晰'],limited:['limited view','視野有限'],unusable:['unusable view','影像無法使用']}
// Every check finished, at least two could see the photo, and nobody flagged anything.
// This reports what the AI said. It never means the drone is safe.
const noDamage=c=>c?.passes?.length===3&&!c.errors?.length&&!c.critique?.conflict&&
 !c.agreed.length&&!c.review.length&&c.passes.filter(p=>p.quality!=='unusable').length>=2
function explain(s,checks,t,signNames={}){
 const rec=s?.recommendation
 if(!rec)return null
 const photo=checks?.passes?.length===3?checks:null
 const label=k=>t((checks||s).labels?.[k]||s.labels?.[k]||k,signNames[k]||k)
 const failed=new Set(photo?.errors||[])
 const review=failed.has('Evidence critique')
 const names=i=>t(CHECKS[i][1],CHECKS[i][2])
 const signs=photo?[...photo.agreed,...photo.review].map(key=>{
  const by=photo.passes.map((p,i)=>p.quality!=='unusable'&&p.signs.includes(key)?i:-1).filter(i=>i>=0)
  const clear=by.filter(i=>photo.passes[i].quality==='clear').length
  const supported=photo.critique.visible.includes(key)
  const accepted=photo.agreed.includes(key)
  const blocks=accepted?[]:[
   clear<2?t('fewer than two checks flagged it in a clear view','少於兩項檢查在清晰影像中發現'):'',
   !review&&!supported?t('the final review did not support it','最後覆核不支持'):'',
   photo.critique.conflict?t('the evidence conflicts','資料互相矛盾'):'',
   failed.size?t('a check failed to finish','有檢查未能完成'):''].filter(Boolean)
  return {key,accepted,by,blocks,supported,unclear:by.length>=2&&clear<2,label:label(key),
   votes:!by.length&&supported?t('Only the final review noticed this.','只有最後覆核發現。'):t(by.length+' of 3 checks flagged this','3 項檢查中有 '+by.length+' 項發現')+(by.length?t(': ','：')+by.map(names).join(t(', ','、')):'')+t('. ','。')+
    (review?t('The final review failed.','最後覆核未能完成。'):supported?t('The final review agreed.','最後覆核同意。'):t('The final review did not agree.','最後覆核不同意。')),
   status:accepted?t('Accepted as possible damage','接納為疑似損壞'):t('Not accepted yet, because ','暫未接納，因為')+blocks.join(t('; ','；'))+t('.','。')}
 }):[]
 const route={support:t('contact the manufacturer','聯絡原廠'),specialist:t('get a specialist inspection','安排專業檢查'),inspection:t('get an inspection','安排檢查'),field:t('ask about on-site service','查詢現場服務'),workshop:t('ask a specialist workshop','聯絡專業維修中心')}[rec.route]
 const model=s.state?.model,known=model&&!['Unknown','other'].includes(model)
 const errors=s.errors||[]
 const hours=Object.entries(rec.comparison||{}).map(([k,v])=>({field:t('on-site','現場'),workshop:t('workshop','維修中心')}[k]||k)+' '+(v.hours==null?t('not eligible','不符合要求'):v.hours+t(' h',' 小時'))).join(t(', ','、'))
 const because={
  battery:t('A possible battery problem was reported or seen. The battery rule comes before every other rule.','描述或相片顯示電池可能有問題。電池規則優先於其他規則。'),
  dji:t('You named a DJI T40 or T50. Its manual says not to repair damaged parts yourself.','你提及 DJI T40 或 T50。手冊訂明切勿自行維修損壞零件。'),
  conflict:errors.length?t('Some checks did not finish, so the app does not suggest a repair.','部分檢查未能完成，因此系統不建議維修方案。'):t('The final review found conflicting evidence, so the app does not suggest a repair.','最後覆核發現資料互相矛盾，因此系統不建議維修方案。'),
  damage:t('Possible structural, propeller, motor, wiring, sensor or landing gear damage was flagged. Any one of these sends the case to a specialist, even if it is not accepted yet.','檢查發現機身、螺旋槳、馬達、電線、感應器或起落架疑似損壞。只要出現其中一項，即使尚未接納，亦會轉介專業檢查。'),
  uncertain:t('The evidence is unclear or limited, so the app asks for an inspection instead of guessing.','證據不清晰或有限，因此系統建議檢查，而不作猜測。'),
  scope:known?t('The affected part could not be matched to a manual rule for this model.','未能將受影響零件配對至此機型的手冊規則。'):t('The drone model is not known, so no manual rule could be matched.','機型不明，因此未能配對手冊規則。'),
  inspection:t('The manual asks for this part to be inspected. It does not say how to repair it.','手冊要求檢查此零件，但沒有說明維修方法。'),
  unconfirmed:t('The manual’s conditions for this repair have not all been confirmed.','手冊所列的維修條件尚未全部確認。'),
  scenario:t('The reported facts met the manual’s conditions. The app then picked the shorter example time: ','所報情況符合手冊條件，系統再選擇示例時間較短的方案：')+hours+t('.','。')
 }[rec.reason]||''
 return {reason:rec.reason,none:!!noDamage(photo),reviewFailed:(photo?.errors||s.errors||[]).includes('Evidence critique'),conflict:!!photo?.critique.conflict,because,route,signs,
  earlier:!!photo&&!s.passes?.length,
  seen:photo?photo.passes.map((p,i)=>({name:names(i),failed:failed.has(CHECKS[i][0]),quality:t(...QUALITY[p.quality]),notes:p.inventory||[]})):[],
  gaps:[...new Set([...(photo?.critique.gaps||[]),...(s.critique?.gaps||[])])],
  heard:!s.passes?.length||Object.keys(s.state||{}).length?s.observation||'':'',
  sources:s.sources||[]}
}
function whyView(box,e,t,node){
 box.replaceChildren()
 if(!e){node(box,'p',t('No finished answer yet. Send a message or photo in Chat.','尚未有結果，請先在對話傳送訊息或相片。'),'meta');return}
 const part=(title,parent=box)=>{node(parent,'h3',title)}
 part(t('Why the app said: ','系統為何建議：')+e.route)
 node(box,'p',e.because)
 if(e.signs.length){
  part(e.earlier?t('Possible damage in your earlier photo','先前相片中的疑似損壞'):t('Possible damage in the photo','相片中的疑似損壞'))
  for(const s of e.signs){
   const row=node(box,'div','','sign'+(s.accepted?' accepted':''))
   node(row,'b',s.label);node(row,'p',s.votes);node(row,'p',s.status,'meta')
  }
 }else if(e.seen.length)node(box,'p',t('No check flagged visible damage. That does not prove there is none.','沒有檢查發現可見損壞，但不代表沒有損壞。'))
 if(e.seen.length){
  part(t('What the AI wrote down about the photo','AI 對相片的記錄'))
  for(const c of e.seen){
   const d=node(box,'details','')
   node(d,'summary',c.name+' · '+(c.failed?t('did not finish','未能完成'):c.quality))
   const ul=node(d,'ul')
   c.notes.forEach(n=>node(ul,'li',n))
   if(!c.notes.length)node(d,'p',t('No notes recorded.','沒有記錄。'),'meta')
  }
 }
 if(e.heard){part(t('What the AI understood from your message','AI 對訊息的理解'));node(box,'p',e.heard)}
 if(e.gaps.length){
  part(t('What the AI was unsure about','AI 未能確定的地方'))
  const ul=node(box,'ul');e.gaps.forEach(g=>node(ul,'li',g))
 }
 part(t('Manual pages used','使用的手冊頁面'))
 if(e.sources.length)for(const r of e.sources){
  const a=node(node(box,'p'),'a',r.document+' · '+t('p. '+r.printed,'第 '+r.printed+' 頁'))
  a.href='/'+r.doc+'.pdf#page='+r.page;a.target='_blank'
 }else node(box,'p',t('None matched in this check.','此次檢查沒有配對到手冊頁面。'))
 node(box,'p',t('AI notes can be wrong. The next step is chosen by fixed rules in the app, using these notes and your message.','AI 記錄可能有誤。下一步由系統的固定規則，根據以上記錄及你的訊息決定。')+t('',' AI 記錄以原文顯示。'),'meta')
}
// Short version for farmers. Debug keeps the full version above.
function plainWhy(box,e,t,node,parts){
 box.replaceChildren()
 const names=[...new Set(e.signs.map(s=>t(...(parts[s.key]||[s.label,s.label])).replace(/^[A-Z]/,c=>c.toLowerCase())))]
 const list=names.length>1?names.slice(0,-1).join(t(', ','、'))+t(' and ','及')+names.at(-1):names[0]
 const short={
  battery:t('A bad battery can be dangerous, so it always comes first.','損壞的電池可能有危險，因此必須優先處理。'),
  dji:t('DJI’s manual says not to repair damaged parts yourself.','DJI 手冊訂明切勿自行維修損壞零件。'),
  damage:names.length?t('The photo may show damage to: ','相片顯示以下部分可能損壞：')+list+t('.','。'):t('Something may be broken, so an expert should look first.','可能有零件損壞，應先由專業人員檢查。'),
  conflict:t('The checks didn’t finish or didn’t agree, so we won’t guess.','檢查未能完成或結果不一致，因此系統不作猜測。'),
  scenario:t('What you told us matches a repair in the manual.','你所說的情況符合手冊中的維修項目。'),
  none:t('The three photo checks and the final review all found no damage. A photo can’t show everything, so this doesn’t prove the drone is safe.','三項相片檢查及最後覆核均未發現損壞。相片未能顯示所有情況，因此不代表無人機安全。'),
  scope:t('We need to know which drone and which part first.','需要先知道機型及損壞的部分。')
 }[e.none&&e.reason!=='battery'?'none':e.reason]||t('We can’t tell what is wrong yet, so it’s safer to check first.','暫時未能確定問題，先檢查會較安全。')
 node(box,'p',short,'lead')
 if(e.signs.length){
  node(box,'h3',e.earlier?t('What the AI saw in your earlier photo','AI 在先前相片看到的情況'):t('What the AI saw','AI 看到的情況'))
  for(const s of e.signs){
   const row=node(box,'div','','saw')
   const text=node(row,'div')
   node(text,'b',t(...(parts[s.key]||[s.label,s.label])))
   node(text,'p',s.accepted?t('The checks agree this may be damaged.','多項檢查均認為可能損壞。'):
    s.unclear?t('Seen more than once, but the photo isn’t clear enough to be sure.','多次發現，但相片不夠清晰，未能確定。'):
    t('Not sure. Please look at this part yourself.','未能確定，請親自查看這部分。'))
   const score=node(row,'div','','score')
   const dots=node(score,'span','','dots');dots.setAttribute('aria-hidden','true')
   for(let i=0;i<3;i++)node(dots,'i','',i<s.by.length?'on':'')
   node(score,'small',s.by.length?t(s.by.length+' of 3 checks saw it','3 項檢查中 '+s.by.length+' 項發現'):t('Found in the final check','最後覆核時發現'))
  }
 }
 if(e.sources.length){
  node(box,'h3',t('Manual pages used','使用的手冊頁面'))
  for(const r of e.sources){
   const a=node(box,'a','','page')
   a.href='/'+r.doc+'.pdf#page='+r.page;a.target='_blank'
   const n=node(a,'span','','number');node(n,'small',t('Page','頁'));node(n,'b',r.printed)
   const body=node(a,'span','','quote');node(body,'b',r.document.replace(/^\[\d+\]\s*/,'').split(' • ')[0]+t(' manual',' 手冊'));node(body,'span','“'+r.quote+'”')
   node(a,'span',t('Open','開啟'),'open')
  }
 }
 if(e.gaps.length){
  node(box,'h3',t('What was hard to see','難以看清的地方'))
  const ul=node(box,'ul');e.gaps.forEach(g=>node(ul,'li',g))
 }
 node(box,'p',t('The AI can be wrong. Fixed rules choose the advice, not the AI. Full AI notes are in Debug.','AI 可能出錯。建議由固定規則決定，並非由 AI 決定。完整記錄見「除錯」。'),'meta')
}
// One row per suspected part, one column per check.
function crossView(box,e,t,node,parts){
 box.replaceChildren()
 if(!e){node(box,'p',t('Nothing to cross-check yet. Send a message or photo in Chat.','尚未有資料可核對，請先在對話傳送訊息或相片。'),'meta');return}
 if(!e.seen.length){
  node(box,'p',e.reviewFailed?t('The final review did not finish, so your message has not been cross-checked.','最後覆核未能完成，訊息尚未交叉核對。'):
   t('No photo in this case. One AI call read the message, then a second one reviewed it against any matching manual pages.','此個案沒有相片。一次 AI 檢查閱讀訊息，另一次再與適用的手冊頁面核對。'))
  return
 }
 node(box,'p',t('Three checks looked at the photo separately, without seeing each other’s answers. A fourth check then reviewed their findings against the photo.','三項檢查各自查看相片，互不知道對方的答案。第四項檢查再將所有發現與相片核對。'))
 const wrap=node(box,'div','','tableWrap'),table=node(wrap,'table','','cross'),head=node(node(table,'thead'),'tr')
 for(const h of [t('Possible damage','疑似損壞'),...e.seen.map(c=>c.name),t('Final review','最後覆核'),t('Result','結果')])node(head,'th',h).scope='col'
 const body=node(table,'tbody')
 const mark=(row,state)=>node(row,'td',{yes:t('✓ Found','✓ 發現'),no:t('– Not found','– 未發現'),agree:t('✓ Agreed','✓ 同意'),added:t('+ Only seen here','+ 只在此發現'),disagree:t('✕ Disagreed','✕ 不同意'),failed:t('! Failed','! 未完成')}[state],state)
 for(const s of e.signs){
  const row=node(body,'tr');node(row,'th',t(...(parts[s.key]||[s.label,s.label]))).scope='row'
  e.seen.forEach((c,i)=>mark(row,c.failed?'failed':s.by.includes(i)?'yes':'no'))
  mark(row,e.reviewFailed?'failed':!s.supported?'disagree':s.by.length?'agree':'added')
  const result=node(row,'td',s.accepted?t('Accepted','接納'):t('Needs a closer look','需進一步檢查'),s.accepted?'yes':'')
  if(!s.accepted)node(result,'small',s.unclear?t('Photo not clear enough','相片不夠清晰'):s.by.length<2?t('Fewer than two checks found it','少於兩項檢查發現'):s.blocks[0]||'')
 }
 if(!e.signs.length){
  const row=node(body,'tr');node(row,'th',t('Any visible damage','任何可見損壞')).scope='row'
  e.seen.forEach(c=>mark(row,c.failed?'failed':'no'));node(row,'td',e.reviewFailed?t('! Failed','! 未完成'):t('– None','– 沒有'),e.reviewFailed?'failed':'no');node(row,'td',t('Not proven safe','不代表安全'))
 }
 if(e.conflict)node(box,'p',t('The final review found conflicting evidence, so nothing was accepted.','最後覆核發現資料矛盾，因此沒有接納任何項目。'),'fail')
 node(box,'p',t('To be accepted, at least two checks must find it in a clear photo and the final review must agree. All four use the same AI model, so they can share a mistake.','至少兩項檢查須在清晰相片中發現，並獲最後覆核同意，才會接納。四項檢查使用同一個 AI 模型，因此可能犯同樣錯誤。'),'meta')
}
if(typeof module!=='undefined')module.exports={explain}
