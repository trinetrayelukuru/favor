const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const store=new Map()
function load(){
 const els={},el=()=>({append(){},focus(){},close(){},setAttribute(){},querySelector(k){return els[k]??=el()}})
 const window={addEventListener(){}}
 window.top=window
 vm.runInNewContext(fs.readFileSync('local-test.js','utf8'),{window,location:{origin:'http://127.0.0.1:8000',pathname:'/'},mapsConfig:{provider:'geoapify'},document:{createElement:el,body:el()},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},AbortController,geoJobs:[],go(){},render(){}})
 return {window,els}
}
let a=load()
assert.ok(!a.window.loopLocal)
a.els.input.value='stand-in'
a.els['#keepLocal'].onclick()
assert.ok(!load().window.loopLocal)
a.els['#toggleTest'].onclick()
a=load()
assert.ok(a.window.loopLocal)
a.els['#toggleTest'].onclick()
assert.ok(!load().window.loopLocal)
a.els['#toggleTest'].onclick()
a.els['#removeLocal'].onclick()
assert.ok(!load().window.loopLocal)
assert.equal(store.size,0)
console.log('Map activation, reload, stop and removal passed with memory-only stand-ins')
