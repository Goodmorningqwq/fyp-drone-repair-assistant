const session=document.getElementById('monitor')?.dataset.session||location.hash.slice(1),trace=document.getElementById('trace'),statusEl=document.getElementById('connection')
function add(parent,tag,value,cls=''){
 const el=document.createElement(tag);el.textContent=value;el.className=cls;parent.append(el);return el
}
const duration=item=>(item.elapsed??Math.max(0,(Date.now()/1000-item.start)).toFixed(1))+' s'
const fmt=value=>value??'—'
let previous=''
const byId=id=>document.getElementById(id)
function render(rows){
 window.drawProgress?.(rows)
 const data=JSON.stringify(rows)
 if(previous===data&&!rows.some(r=>r.status==='Running'))return
 previous=data
 const expanded=new Set([...trace.querySelectorAll('details[open]')].map(e=>e.id))
 trace.replaceChildren()
 if(!rows.length)add(trace,'p','No live call records. They last 30 minutes, or until the app restarts. The steps above come from the saved case.','plan')
 for(const r of rows.reverse()){
  const panel=add(trace,'section','','plan')
  add(panel,'div',new Date(r.start*1000).toLocaleTimeString()+' · '+r.kind+' · '+r.status+' · '+duration(r),'by')
  add(panel,'p',r.effort?r.model+'  /  '+r.effort+' reasoning  /  Responses API':r.model)
  for(const [name,value] of Object.entries(r.steps||{})){
   const section=add(panel,'details','')
   section.id=String(r.start)+name
   section.open=expanded.has(section.id)
   add(section,'summary',name)
   add(section,'pre',JSON.stringify(value,null,2))
   if(name==='OEM retrieval')for(const ref of value){
    const link=add(section,'a',ref.rule+' · PDF page '+ref.page)
    link.href='/'+ref.doc+'.pdf#page='+ref.page;link.target='_blank'
   }
  }
  for(const c of r.calls){
   const section=add(panel,'div','','call')
   add(section,'strong',c.name+' · '+c.status+' · '+duration(c))
   const line=add(section,'div','','stats')
   for(const [title,v] of Object.entries({Input:c.input,Cached:c.cached,Output:c.output,Reasoning:c.reasoning,Total:c.total})){
    const cell=add(line,'div','')
    add(cell,'small',title);add(cell,'b',fmt(v))
   }
   add(section,'p','HTTP '+fmt(c.http)+' · '+(c.returned||r.model)+' · '+(c.error||c.finish||c.status),'meta')
   if(c.answer){
    const d=add(section,'details','')
    d.id=String(c.start)+c.name
    d.open=expanded.has(d.id)
    add(d,'summary','Model output')
    add(d,'pre',c.answer)
   }
  }
  if(r.result)add(panel,'pre',JSON.stringify(r.result,null,2))
  if(r.error)add(panel,'p','Workflow error · '+r.error,'fail')
 }
}
async function poll(){
 if(!session){statusEl.textContent='No chat linked';trace.textContent='Open Debug from the chat you want to inspect.';return}
 try{
  const r=await fetch('/events',{headers:{'X-Case':session}})
  if(!r.ok)throw Error()
  render(await r.json());if(statusEl)statusEl.textContent='● Live'
 }catch{if(statusEl)statusEl.textContent='Reconnecting…'}
 setTimeout(poll,800)
}
poll()


const captions=[['.width h1','除錯'],['#tech','開啟技術審查'],['#exportTrace','匯出研究 JSON'],['#providerInfo summary','示例服務商資料'],['.width h2:last-of-type','模型活動']]
const labels=captions.map(([sel,cn])=>{const el=(byId('monitor')||document).querySelector(sel);return [el,cn,el.textContent]})
function localise(){for(const [el,cn,en] of labels)el.textContent=document.documentElement.lang==='zh-Hant'?cn:en}
window.addEventListener('farm-language',localise)
localise()
fetch('/profiles').then(r=>r.json()).then(data=>{
 const target=byId('profileList')
 add(target,'p',data.basis)
 for(const v of Object.values(data.profiles)){
  const d=add(target,'details','')
  add(d,'summary',v.provider)
  add(d,'pre',JSON.stringify(v,null,2))
 }
}).catch(()=>byId('profileList').textContent='Provider data unavailable.')
