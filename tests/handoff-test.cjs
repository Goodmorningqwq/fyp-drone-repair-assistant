// Offline state test. No browser, network or gateway required.
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict')
const draft=require('../evaluation/results/v3-browser.json').at(-1)
const store=new Map([
 ['caseHandoff',JSON.stringify({content:'Test case',draft,reuse:true})],
 ['v3-case',JSON.stringify({photo:'data:image/jpeg;base64,/9j/'})]
])
const sessionStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const source=fs.readFileSync(__dirname+'/../web/ui.js','utf8')
const kb={...require('../data/oem.json'),profiles:{},gates:{},times:{}}
async function load(){
 const elements=new Map()
 function get(id){
  if(!elements.has(id))elements.set(id,{hidden:true,checked:false,value:'',parentElement:{},append(){},add(){}})
  return elements.get(id)
 }
 const document={getElementById:get,addEventListener(){},querySelectorAll:()=>[],createElement:()=>({})}
 const fetch=async path=>{assert.equal(path,'/kb');return {json:async()=>kb}}
 await vm.runInNewContext(source,{document,sessionStorage,fetch,Option:class {},location:{hash:'#report'}})
 assert.equal(get('handoff').hidden,false)
 assert.equal(get('model').value,'P100 Pro')
 assert.equal(get('part').value,'arm')
 assert.equal(get('finding').value,'Yes')
 assert.equal(get('confirmed').checked,false)
 assert.equal(get('resolved').checked,false)
 assert.equal(get('reportImage').src,'data:image/jpeg;base64,/9j/')
 assert.equal(store.has('caseHandoff'),false)
 assert.equal(store.has('activeReview'),true)
}
load().then(load).then(()=>console.log('Initial handoff and restored case passed in simulated DOM')).catch(e=>{console.error(e);process.exitCode=1})
