// Fictional technician index. Rules remove anyone unqualified, then the AI picks from the rest.
let peopleIndex=null
const REASONS={
 skill:['Trained for this job on your drone model','受過此機型及此類工作的訓練'],
 part:['Already has the part','已備有所需零件'],
 soonest:['Can start soonest','可最快開始'],
 experience:['Most experienced of the suitable people','合適人員中經驗最豐富'],
 licence:['Also holds an aircraft maintenance licence','同時持有飛機維修執照'],
 approval:['The workshop is approved for complex repairs (CCAR-145)','維修中心獲批准進行複雜維修（CCAR-145）'],
 software:['Has the right setup software','備有所需的設定軟件'],
 several:['More than one part may be damaged, and base can check them all','可能有多個零件損壞，基地可一併檢查'],
 severe:['The AI thinks the damage may be too big to fix at the farm','AI 認為損壞可能太嚴重，不宜在農場維修']}
const EXCLUDED={
 authorised:['Still training, cannot work alone','仍在受訓，不可單獨工作'],
 current:['Drone training has expired','機型培訓已過期'],
 licence:['Aircraft licence, but no training on this drone','持有飛機執照，但未受此機型培訓'],
 model:['Not trained on this drone','未受此機型培訓'],
 link:['No control-link training','未受控制鏈路培訓'],
 base:['This job cannot be done at the farm','此工作不能在農場進行'],
 approval:['Workshop has no CCAR-145 approval','維修中心未獲 CCAR-145 批准'],
 skill:['Not trained for this type of job','未受此類工作訓練'],
 software:['No setup software','沒有設定軟件']}
const COMPARED={
 travel:['The drone would have to be sent away','無人機須送走維修'],
 visit:['A farm visit may not be enough','到場維修可能不足夠'],
 nopart:['Does not have the part','未備有零件'],
 slower:['Longer wait','等候時間較長'],
 newer:['Less experience','經驗較少']}
// The checks in the order they are applied. Each entry: the question, and the results it can give.
const STAGES=d=>[
 [['Allowed to work alone?','可否單獨工作？'],['authorised']],
 [d.link?['Trained on this drone and its control link?','受過此機型及控制鏈路培訓？']:['Trained on this drone model?','受過此機型培訓？'],['current','licence','model','link']],
 [d.complex?['At a workshop with CCAR-145 approval?','維修中心有 CCAR-145 批准？']:['Can they do it where it is needed?','能否在所需地點進行？'],['base','approval']],
 [['Right skills for this job?','具備此工作所需技能？'],['skill','software']]]
const personOf=id=>peopleIndex?.people.find(p=>p.id===id)
// A result saved with an older index is ignored.
const usable=d=>!!d&&(!d.checked||!!peopleIndex?.people.every(p=>p.id in d.checked))
const waitText=(p,t)=>p.hours<24?t('about '+p.hours+(p.hours===1?' hour':' hours'),'約 '+p.hours+' 小時'):t('about '+Math.round(p.hours/24)+(p.hours<36?' day':' days'),'約 '+Math.round(p.hours/24)+' 日')
const employerText=(p,t)=>{const e=peopleIndex.employers[p.employer];return t(...e.name)+(e.ccar145?t(' · CCAR-145 approved',' · 已獲 CCAR-145 批准'):'')}
const personName=(d,t)=>{const p=personOf(d?.chosen);return p?p.name+' · '+p.id+t(', ','，')+t(...p.role):''}
const ableOf=d=>Object.keys(d.checked).filter(k=>!d.checked[k])
function certList(parent,p,t,node){
 const ul=node(parent,'ul','','certs')
 p.certs.forEach(([en,cn,gap])=>node(ul,'li',t(en,cn),gap||''))
}
// One sentence per reason: "Longer wait: Casey, Jules."
function grouped(pairs,words,t){
 const by=new Map()
 pairs.forEach(([p,code])=>by.set(code,[...(by.get(code)||[]),p.name]))
 return [...by].map(([c,names])=>t(...words[c])+t(': ','：')+names.join(t(', ','、'))+t('.','。')).join(' ')
}
// Who each check removed, then how the AI compared the rest.
function howChosen(parent,d,t,node){
 let left=peopleIndex.people.length
 const ol=node(parent,'ol','','how')
 STAGES(d).forEach(([title,codes])=>{
  const out=peopleIndex.people.filter(p=>codes.includes(d.checked[p.id]));left-=out.length
  const li=node(ol,'li');node(li,'b',t(...title));node(li,'span',t(left+' left','尚餘 '+left+' 人'),'count')
  node(li,'p',out.length?grouped(out.map(p=>[p,d.checked[p.id]]),EXCLUDED,t):t('Everyone left passed.','餘下人員全部通過。'))
 })
 if(!d.chosen)return
 const li=node(ol,'li');node(li,'b',d.by==='ai'?t('AI compares who is left','AI 比較餘下人員'):t('Fixed rule picks from who is left','由固定規則從餘下人員中選出'));node(li,'span','★ '+personOf(d.chosen).name,'count')
 const rest=Object.entries(d.compared||{}).map(([id,c])=>[personOf(id),c])
 node(li,'p',rest.length?grouped(rest,COMPARED,t):t('Only one person was left.','只餘一人。'))
}
function personCard(parent,d,t,node){
 const p=personOf(d?.chosen)
 if(!p)return
 const box=node(parent,'section','','person')
 node(box,'small',d.task==='inspection'?t('Who should check it','由誰檢查'):p.base?t('Who should repair it','由誰維修'):t('Who to send','派出人員'),'label')
 const head=node(box,'div','','personHead')
 node(head,'span',p.name[0],'face').setAttribute('aria-hidden','true')
 const text=node(head,'div');node(text,'b',p.name+' · '+p.id);node(text,'span',t(...p.role)+' · '+employerText(p,t))
 const when=node(head,'div','','when');node(when,'small',p.base?t('Work can start in','可開始時間'):t('Can arrive in','可到達時間'));node(when,'b',waitText(p,t))
 const ul=node(box,'ul','','why')
 d.reasons.forEach(r=>node(ul,'li',t(...REASONS[r])))
 node(box,'small',t('Qualifications','資格'),'label');certList(box,p,t,node)
 const able=ableOf(d).length
 node(box,'p',d.by==='ai'?t('Picked by AI from '+able+' qualified people.','由 AI 從 '+able+' 名合資格人員中選出。'):t('Picked by fixed rules from '+able+' qualified people.','由固定規則從 '+able+' 名合資格人員中選出。'),'meta')
 const how=node(box,'details');node(how,'summary',t('How this person was chosen','如何選出此人'));howChosen(how,d,t,node)
 const more=node(box,'details');node(more,'summary',t('See everyone','查看所有人員'))
 peopleTable(more,d,t,node)
 node(box,'p',t('Demo only. These people are made up and nobody has been booked.','僅供示範。以上人員均為虛構，並未作出任何預約。'),'demo')
}
function peopleTable(parent,d,t,node){
 if(!peopleIndex)return
 const wrap=node(parent,'div','','tableWrap'),table=node(wrap,'table','','cross people'),hr=node(node(table,'thead'),'tr')
 ;[...(d?[t('This job','是次工作')]:[]),t('Person','人員'),t('Qualifications and skills','資格及技能'),t('Experience','經驗'),t('Ready in','可開始時間')].forEach(x=>node(hr,'th',x).scope='col')
 const body=node(table,'tbody'),rank=p=>!d?0:p.id===d.chosen?0:d.checked[p.id]?2:1
 ;[...peopleIndex.people].sort((a,b)=>rank(a)-rank(b)).forEach(p=>{
  const tr=node(body,'tr'),why=d?.checked[p.id]
  if(d){
   tr.className=p.id===d.chosen?'picked':why?'out':'fit'
   const td=node(tr,'td');node(td,'span',p.id===d.chosen?t('★ Chosen','★ 已選'):why?t('✕ Not suitable','✕ 不合適'):t('✓ Suitable','✓ 合適'),'mark2')
   const note=why?EXCLUDED[why]:d.compared?.[p.id]&&COMPARED[d.compared[p.id]];if(note)node(td,'small',t(...note))
  }
  const th=node(tr,'th',p.name+' · '+p.id);th.scope='row';node(th,'small',t(...p.role));node(th,'small',employerText(p,t))
  const q=node(tr,'td','','wide');certList(q,p,t,node);node(q,'small',p.skills.map(k=>t(...peopleIndex.skills[k])).join(t(', ','、')))
  node(tr,'td',p.years+t(p.years===1?' year':' years',' 年'));node(tr,'td',waitText(p,t))
 })
}
// Live view of the choice. The rule results come from the server straight away and are shown one check
// at a time while the AI is really comparing the people who passed.
const STEP=650,HOLD=1500
const stagesTime=job=>STEP*(STAGES(job.screen).length+1)
function choosing(box,job,t,node){
 const view=node(box,'div','','choosing'),list=node(view,'ol','','checks'),grid=node(view,'div','','crowd')
 list.setAttribute('role','status')
 const tiles=new Map(peopleIndex.people.map(p=>{
  const el=node(grid,'div','','tile'),face=node(el,'span',p.name[0],'face');face.setAttribute('aria-hidden','true')
  node(el,'b',p.name);const note=node(el,'small',t(...p.role));return [p.id,{el,note,face}]}))
 let seen=-1
 const tick=()=>{
  if(!view.isConnected)return clearInterval(timer)
  const d=job.screen
  if(!d?.checked)return
  const all=STAGES(d),n=Math.min(all.length,Math.floor((Date.now()-job.shown)/STEP)),end=job.found?.chosen&&n===all.length
  const state=n+(end?100:0);if(state===seen)return
  seen=state;list.replaceChildren()
  let left=tiles.size
  all.slice(0,n+1).forEach(([title,codes],i)=>{
   const li=node(list,'li',t(...title),i<n?'done':'active')
   if(i<n){left-=Object.values(d.checked).filter(w=>codes.includes(w)).length;node(li,'span',t(left+' left','尚餘 '+left+' 人'),'count')}
  })
  if(n===all.length){
   const able=ableOf(d).length
   const li=node(list,'li',end?job.found.by==='ai'?t('AI compared '+able+' suitable people','AI 已比較 '+able+' 名合適人員'):t('Chosen by fixed rules','由固定規則選出'):
    t('AI is comparing '+able+' suitable people: damage, parts, wait, experience','AI 正在比較 '+able+' 名合適人員：損壞、零件、等候時間、經驗'),end?'done':'active')
   if(end)node(li,'span','★ '+personOf(job.found.chosen).name,'count')
  }
  const past=all.slice(0,n).flatMap(x=>x[1])
  tiles.forEach(({el,note,face},id)=>{
   const why=d.checked[id],p=personOf(id)
   el.className='tile'+(past.includes(why)?' out':n===all.length?id===job.found?.chosen&&end?' picked':' fit'+(end?'':' scan'):'')
   if(past.includes(why)){face.textContent='✕';note.textContent=t(...EXCLUDED[why])}
   else if(n===all.length){const won=end&&id===job.found.chosen;face.textContent=won?'★':'✓';note.textContent=won?t('Chosen','已選'):t('Suitable','合適')+' · '+waitText(p,t)}
  })
 }
 const timer=setInterval(tick,120);tick()
}
// The whole index, in Debug.
function peopleView(box,d,t,node){
 box.replaceChildren()
 node(box,'h2',t('Technician index (demo)','技術員名冊（示範）'))
 node(box,'p',t('Made-up people and workshops. Fixed rules check everyone first, and the AI can only pick someone who passes.','虛構的人員及維修中心。固定規則會先核對所有人，AI 只能從通過者中選擇。'),'meta')
 const now=d?.checked?d:null
 if(now)howChosen(box,now,t,node)
 peopleTable(box,now,t,node)
 if(!peopleIndex)return
 const more=node(box,'details','','rules');node(more,'summary',t('Which regulations the checks follow','核對所依據的法規'))
 peopleIndex.rules.forEach(r=>{const p=node(more,'p');const a=node(p,'a',r.id);a.href=r.url;a.target='_blank';a.rel='noopener';p.append(' '+r.used)})
 node(more,'p',peopleIndex.stricter)
}
