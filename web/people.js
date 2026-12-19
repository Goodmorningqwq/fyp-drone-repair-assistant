// Fictional technician index. Rules remove anyone unqualified, then the AI picks from the rest.
let peopleIndex=null
const REASONS={
 skill:['Trained for this job on your drone model','受過此機型及此類工作的訓練'],
 part:['Already has the part','已備有所需零件'],
 soonest:['Can start soonest','可最快開始'],
 experience:['Most experienced of the suitable people','合適人員中經驗最豐富'],
 software:['Has the right setup software','備有所需的設定軟件'],
 several:['More than one part may be damaged, and base can check them all','可能有多個零件損壞，基地可一併檢查'],
 severe:['The AI thinks the damage may be too big to fix at the farm','AI 認為損壞可能太嚴重，不宜在農場維修']}
const EXCLUDED={
 authorised:['Still training, not authorised','仍在受訓，未獲授權'],
 current:['Training has expired','訓練已過期'],
 model:['Not trained on this drone','未受此機型訓練'],
 skill:['Not trained for this job','未受此類工作訓練'],
 software:['No setup software','沒有設定軟件'],
 base:['This job needs base maintenance','此工作須在基地進行']}
const personOf=id=>peopleIndex?.people.find(p=>p.id===id)
const waitText=(p,t)=>p.hours<24?t('about '+p.hours+(p.hours===1?' hour':' hours'),'約 '+p.hours+' 小時'):t('about '+Math.round(p.hours/24)+(p.hours<36?' day':' days'),'約 '+Math.round(p.hours/24)+' 日')
const personName=(d,t)=>{const p=personOf(d?.chosen);return p?p.name+' · '+p.id+t(', ','，')+t(...p.role):''}
function personCard(parent,d,t,node){
 const p=personOf(d?.chosen)
 if(!p)return
 const box=node(parent,'section','','person')
 node(box,'small',d.task==='inspection'?t('Who should check it','由誰檢查'):p.base?t('Who should repair it','由誰維修'):t('Who to send','派出人員'),'label')
 const head=node(box,'div','','personHead')
 node(head,'span',p.name[0],'face').setAttribute('aria-hidden','true')
 const text=node(head,'div');node(text,'b',p.name+' · '+p.id);node(text,'span',t(...p.role))
 const when=node(head,'div','','when');node(when,'small',p.base?t('Work can start in','可開始時間'):t('Can arrive in','可到達時間'));node(when,'b',waitText(p,t))
 const ul=node(box,'ul')
 d.reasons.forEach(r=>node(ul,'li',t(...REASONS[r])))
 const able=Object.values(d.checked).filter(x=>!x).length
 node(box,'p',d.by==='ai'?t('Picked by AI from '+able+' qualified people.','由 AI 從 '+able+' 名合資格人員中選出。'):t('Picked by fixed rules from '+able+' qualified people.','由固定規則從 '+able+' 名合資格人員中選出。'),'meta')
 const more=node(box,'details');node(more,'summary',t('See everyone','查看所有人員'))
 peopleTable(more,d,t,node)
 node(box,'p',t('Demo only. These people are made up and nobody has been booked.','僅供示範。以上人員均為虛構，並未作出任何預約。'),'demo')
}
function peopleTable(parent,d,t,node){
 if(!peopleIndex)return
 const wrap=node(parent,'div','','tableWrap'),table=node(wrap,'table','','cross people'),hr=node(node(table,'thead'),'tr')
 ;[t('Person','人員'),t('Skills','技能'),t('Experience','經驗'),t('Ready in','可開始時間'),...(d?[t('This job','是次工作')]:[])].forEach(x=>node(hr,'th',x).scope='col')
 const body=node(table,'tbody'),rank=p=>!d?0:p.id===d.chosen?0:d.checked[p.id]?2:1
 ;[...peopleIndex.people].sort((a,b)=>rank(a)-rank(b)).forEach(p=>{
  const tr=node(body,'tr'),th=node(tr,'th',p.name+' · '+p.id);th.scope='row';node(th,'small',t(...p.role))
  const s=node(tr,'td',p.skills.map(k=>t(...peopleIndex.skills[k])).join(t(', ','、')),'wide');node(s,'small',p.models.map(m=>(/^P/.test(m)?'XAG ':'DJI ')+m).join(t(', ','、')))
  node(tr,'td',p.years+t(p.years===1?' year':' years',' 年'));node(tr,'td',waitText(p,t))
  if(d){const why=d.checked[p.id];node(tr,'td',p.id===d.chosen?t('✓ Chosen','✓ 已選'):why?t(...EXCLUDED[why]):t('Qualified','合資格'),p.id===d.chosen?'yes':why?'no':'')}
 })
}
// The whole index, in Debug.
function peopleView(box,d,t,node){
 box.replaceChildren()
 node(box,'h2',t('Technician index (demo)','技術員名冊（示範）'))
 node(box,'p',t('Made-up people for this project. Fixed rules check the training, skills, software and authorisation first. The AI can only pick someone who passes.','本項目虛構的人員。固定規則會先核對訓練、技能、軟件及授權，AI 只能從合資格人員中選擇。'),'meta')
 peopleTable(box,d?.checked?d:null,t,node)
}
