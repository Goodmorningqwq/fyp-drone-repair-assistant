// The Debug step list for each point in a chat. No browser or AI calls.
const {progressSteps}=require('../web/progress.js'),assert=require('node:assert/strict'),en=(a)=>a
const run={calls:['Photo subject','Whole image','Regional inspection','Independent inspection','Evidence critique'].map(name=>({name,status:'Received',elapsed:5}))}
const base={photo:true,said:'oh no',working:false,run,stop:null,draft:{errors:[]},subject:{kind:'farm_drone'},names:['Arm'],clear:false,battery:false,advice:null,model:'',picked:false,asked:[],question:'',writing:false,failed:false}
const see=change=>Object.fromEntries(progressSteps({...base,...change},en).map(s=>[s.id,s]))
const now=change=>Object.values(see(change)).filter(s=>s.status==='now').map(s=>s.id)
assert.deepEqual(progressSteps({...base,photo:false,said:'',draft:null},en),[])
assert.deepEqual(now({working:true,run:null}),['subject'])
assert.deepEqual(now({working:true}),['check'])
assert.deepEqual(now({}),['drone'])
assert.deepEqual(now({model:'XAG P100'}),['damage'])
assert.deepEqual(now({model:'XAG P100',advice:{place:'x',who:'y',found:'z'}}),[])
assert.deepEqual(Object.keys(see({stop:{kind:'aircraft'}})),['told','subject'])
assert.equal(see({battery:true,advice:{place:'x'}}).damage.text,'The battery. This warning comes before everything else.')
assert.deepEqual(now({model:'XAG P100',finding:true,advice:{place:'x',who:'y',found:'z'}}),['person'])
assert.match(see({model:'XAG P100',person:{name:'Alex',by:'ai',able:3},advice:{place:'x',who:'y',found:'z'}}).person.note,/AI from 3/)
// A reply that arrived but was rejected must not look finished.
const bad=see({failed:true,draft:{errors:['Regional inspection']}}).check
assert.equal(bad.status,'stop');assert.match(bad.text,/no usable result.*Arm/)
assert.deepEqual(bad.checks.map(c=>c.status),['done','stop','done','done'])
console.log('Step list passed at every point in a chat')
