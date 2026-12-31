// Stand-ins only. Run with node cursor-test.cjs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const listeners={},calls=[],timers=new Map(),wait=()=>new Promise(r=>setImmediate(r))
let tip,reply,serial=0
const view={
 clientWidth:320,clientHeight:275,append(el){tip=el},getBoundingClientRect(){return {left:0,top:0}},
 addEventListener(type,fn){listeners[type]=fn}
}
const env=vm.createContext({
 view,frame:{isConnected:true},AbortController,URLSearchParams,
 document:{createElement(){return {offsetWidth:160,offsetHeight:24,setAttribute(){},style:{}}}},
 window:{loopLocal:{request:async url=>{
  calls.push(new URL(url))
  return {ok:true,json:async()=>({results:[reply]})}
 }}},
 setTimeout(fn,ms){timers.set(++serial,{fn,ms});return serial},clearTimeout(id){timers.delete(id)}
})
const evaluate=code=>vm.runInContext(code,env)
for(const file of ['model.js','locations.js'])evaluate(fs.readFileSync(file,'utf8'))
evaluate(`
 geoQueue=job=>job()
 const lookup=pointLookup(frame),point={lat:12.9691,lng:79.155}
 mapHints(view,()=>point,lookup,()=>'Near demo campus')
`)
async function advance(delay){
 for(const [key,timer] of [...timers.entries()])if(timer.ms<=delay){
  timers.delete(key)
  timer.fn()
 }
 await wait()
}
function hover(marker=null){
 listeners.pointermove({clientX:312,clientY:80,pointerType:'mouse',target:{closest(){return marker}}})
}
;(async()=>{
 reply={name:'Synthetic Market',lat:12.9692,lon:79.155,country_code:'in'}
 hover({dataset:{mapLabel:'Synthetic task'},getBoundingClientRect(){return {left:12,top:40,width:22}}})
 assert.equal(tip.textContent,'Synthetic task')
 await advance(500)
 assert.equal(calls.length,0)
 hover()
 assert.match(tip.textContent,/Near demo campus/)
 hover()
 await advance(499)
 assert.equal(calls.length,0)
 await advance(500)
 assert.equal(calls.length,1)
 assert.equal(calls[0].pathname,'/v1/geocode/reverse')
 assert.equal(calls[0].searchParams.get('lat'),'12.9691')
 assert.match(tip.textContent,/Near Synthetic Market/)
 assert.equal(tip.style.left,'154px')
 hover()
 await advance(500)
 assert.equal(calls.length,1)
 listeners.pointerleave()
 assert.ok(tip.hidden)
 evaluate('point.lat=12.97')
 hover()
 listeners.pointerdown()
 await advance(1000)
 assert.equal(calls.length,1)
 evaluate('let tapLabel;lookup.tap.resolve(point,name=>tapLabel=name)')
 await advance(0)
 assert.equal(evaluate('tapLabel'),'Near Synthetic Market')
 assert.equal(evaluate('point.lat'),12.97)
 reply={lat:27,lon:76,name:'Wrong state'}
 evaluate('point.lat=12.971')
 hover()
 await advance(500)
 assert.doesNotMatch(tip.textContent,/Wrong state/)
 evaluate('point.lat=27')
 hover()
 await advance(500)
 assert.equal(calls.length,3)
 assert.match(tip.textContent,/Outside/)
 evaluate('window.loopOfflineQA=true;point.lat=12.969')
 hover()
 await advance(500)
 assert.equal(calls.length,3)
 assert.match(tip.textContent,/Near demo campus/)
 console.log('Map identification passed • marker, pointer, debounce, cache, tap, exact coordinates, bounds and offline fallback')
})().catch(error=>{console.error(error);process.exitCode=1})

// Minimal DOM to exercise the discovery sheet interface and the real gesture handlers.
const node=()=>({
 style:{},classList:{add(){},toggle(){}},dataset:{},children:[],isConnected:true,
 setAttribute(){},append(...children){this.children.push(...children)},replaceWith(){},
 prepend(el){this.children.unshift(el)},replaceChildren(){this.children=[]},remove(){}
})
const layer=node()
const gestures={}
const viewport={...view,...node(),addEventListener(type,fn){gestures[type]=fn},firstChild:layer,ownerDocument:{},setPointerCapture(){}}
const controls=[node(),node(),node()]
const frame={...node(),querySelector:selector=>selector==='.geoViewport'?viewport:node(),querySelectorAll:()=>controls}
let api,picked,resolved,plots=0
const document={
 createElement(type){return type==='div'&&!this.started?(this.started=true,frame):node()}
}
const scope=vm.createContext({
 window:{loopLocal:env.window.loopLocal,connectExplorer(options){
  api=options
  return {plot(){plots++},select(point){picked=point},identify(point,label){resolved={point,label}}}
 }},
 root:{querySelector:()=>node()},icon:()=>'',document,AbortController,URLSearchParams,
 Image:class{remove(){} constructor(){this.style={}}},ResizeObserver:class{observe(){}},
 setTimeout(fn,ms){if(!ms)queueMicrotask(fn);return 0},clearTimeout(){}
})
const run=code=>vm.runInContext(code,scope)
for(const file of ['model.js','locations.js'])run(fs.readFileSync(file,'utf8'))
run('let s=fresh();geoQueue=job=>job();geoEnabled=()=>false;geoMap()')
const pointer=(x,y,id=1)=>({clientX:x,clientY:y,isPrimary:id===1,pointerType:'touch',pointerId:id,button:0,target:{closest:()=>null}})
assert.equal(api.origin().zoom,16)
assert.ok(plots>0)
const before=api.origin()
gestures.wheel({preventDefault(){},deltaY:-90,clientX:160,clientY:137.5,timeStamp:1})
assert.equal(api.origin().zoom,17)
assert.ok(Math.abs(api.origin().lat-before.lat)<1e-8)
viewport.onpointerdown(pointer(100,60))
viewport.onpointerdown(pointer(180,60,2))
viewport.onpointermove(pointer(240,60,2))
assert.equal(api.origin().zoom,18)
viewport.onpointerup(pointer(240,60,2))
viewport.onpointerup(pointer(100,60))
assert.equal(picked,undefined)
viewport.onpointerdown(pointer(145,110))
viewport.onpointerup(pointer(145,110))
assert.ok(picked.lat>api.origin().lat&&picked.lng<api.origin().lng)
console.log('Discovery controller passed • initial zoom, draw, centered wheel, pinch without selection, and tap')
