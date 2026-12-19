// Replays recorded V4 answers. No model or network calls.
const assert=require('node:assert/strict'),{explain}=require('../web/why.js')
const en=(a,b)=>a,zh=(a,b)=>b
let n=0
for(const row of require('../evaluation/results/blind-v4-results.json')){
 const d=row.data
 for(const t of [en,zh]){
  const e=explain(d,d,t)
  assert(e.because&&e.route,row.file)
  assert.deepEqual(e.signs.map(s=>s.key),[...d.agreed,...d.review])
  for(const s of e.signs)assert.equal(s.accepted,s.blocks.length===0,row.file+' '+s.key)
  assert.equal(e.seen.length,3)
  n++
 }
}
const base=require('../evaluation/results/blind-v4-results.json')[2].data
const pass=(q,signs)=>({quality:q,signs,areas:[],inventory:['note']})
const made=(x)=>({...base,passes:[pass('clear',['blade']),pass('clear',['blade']),pass('clear',[])],agreed:['blade'],review:[],critique:{visible:['blade'],gaps:[],relevant:[],conflict:false},errors:[],...x})
assert(explain(made({}),made({}),en).signs[0].accepted)
const rejected=made({agreed:[],review:['blade'],critique:{visible:[],gaps:[],relevant:[],conflict:false}})
assert.match(explain(rejected,rejected,en).signs[0].status,/final review did not support/)
const broken=made({agreed:[],review:['blade'],errors:['Evidence critique'],critique:{visible:[],gaps:[],relevant:[],conflict:false}})
assert.match(explain(broken,broken,en).signs[0].status,/a check failed/)
assert.doesNotMatch(explain(broken,broken,en).signs[0].status,/did not support/)
for(const reason of ['battery','dji','conflict','damage','uncertain','scope','inspection','unconfirmed','scenario'])
 for(const t of [en,zh])assert(explain({...base,recommendation:{...base.recommendation,reason}},null,t).because,reason)
assert.equal(explain(null,null,en),null)
console.log(n+' recorded explanations and every decision reason passed')
