// Run with node map-test.cjs. No browser, storage, credentials or network.
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(name,'utf8')
const element=()=>({style:{},children:[],isConnected:true,append(x){this.children.push(x)},prepend(x){this.children.unshift(x)},setAttribute(){},remove(){}})
const layer=element(),view={firstChild:layer,clientWidth:320,clientHeight:260},state={dataset:{},textContent:""},controls=[{},{},{}],images=[]
const frame={...element(),querySelector:q=>q==='.geoViewport'?view:state,querySelectorAll:()=>controls,replaceWith(){this.failed=true}}
const fallback={replaceWith(){},querySelector:()=>state}
const ctx=vm.createContext({
 root:{querySelector:()=>fallback},window:{},document:{createElement:tag=>tag==='div'?frame:element(),createDocumentFragment:()=>({...element(),get childElementCount(){return this.children.length}})},
 Image:class{remove(){} constructor(){this.style={};images.push(this)}},ResizeObserver:class{observe(){} disconnect(){}},
 setTimeout:()=>1,clearTimeout(){},icon:()=>'',URLSearchParams,AbortController
})
const run=code=>vm.runInContext(code,ctx)
run(read('model.js'));run(read('locations.js'));run('let s=fresh()')
assert.match(run('pickerHint(false)'),/Campus directory/)
assert.match(run('pickerHint(true)'),/simulated task/)
run('geoEnabled=()=>true; geoQueue=job=>job(); geoMap()')
assert.match(run('pickerHint(false)'),/Search VIT.*simulated stop/)
assert.doesNotMatch(run('pickerHint(true)'),/sample locations only/i)
assert.ok(images.length>0)
const allow=new RegExp(read('local-test.js').match(/&&\/(\^.*?\$)\/\.test\(endpoint.pathname\)/)[1])
for(const img of images){
 const url=new URL(img.src)
 assert.equal(url.hostname,'maps.geoapify.com')
 assert.match(url.pathname,/^\/v1\/tile\/osm-bright\/15\//)
 assert.ok(allow.test(url.pathname))
 img.onload()
}
assert.ok(!allow.test('/v1/tile/other/13/1/2.png'))
assert.match(state.textContent,/Simulated stop/)
controls[0].onclick()
assert.equal(state.dataset.zoom,16)
controls[2].onclick()
assert.equal(state.dataset.zoom,15)
assert.ok(frame.innerHTML.includes('OpenMapTiles'))
images.at(-1).onerror()
assert.ok(frame.failed)
assert.match(state.textContent,/Demo layout/)
console.log('Offline and online labels, tile path, allowlist, zoom, recenter, attribution and fallback passed')
const matches=element(),status={}
ctx.dialog={open:true,querySelector:q=>q==='.matches'?matches:status}
ctx.setTimeout=(fn,ms)=>{if(ms===350)fn();return 1}
ctx.fetch=async()=>({ok:true,json:async()=>({results:[{formatted:'Synthetic Park',lat:12.97,lon:79.16}]})})
run("geoSearch(dialog,0,i=>s.pos[0]=i).update('Synthetic',null)")
setImmediate(()=>{
 const row=matches.children[0].children[0]
 assert.equal(row.children[1].textContent,'Geoapify')
 assert.equal(status.textContent,'1 Geoapify result')
 row.onclick()
 assert.equal(run('places[s.pos[0]][0]'),'Synthetic Park')
 console.log('Stand-in autocomplete, source badge and simulated stop selection passed')
})




// Synthetic pointer events and workflow with an in-memory form and task store.
const ui={...element(),querySelector:q=>q==='.map'?fallback:null,querySelectorAll:()=>[]}
const sandbox=vm.createContext({
 document:{...ctx.document,querySelector:()=>ui},window:{scrollTo(){}},
 localStorage:{getItem:()=>null,setItem(){}},FormData:Map,
 Image:ctx.Image,ResizeObserver:ctx.ResizeObserver,setTimeout:()=>1,clearTimeout(){}
})
const execute=code=>vm.runInContext(code,sandbox)
for(const file of ['model.js','locations.js','app.js'])execute(read(file))
Object.assign(view,{setAttribute(){},classList:{add(){}},setPointerCapture(){},getBoundingClientRect:()=>({left:20,top:40})})
const select={value:'0',set innerHTML(html){this.value=html.match(/value="(\d+)" selected/)[1]}}
const panel={dataset:{},insertAdjacentHTML(){},contains:()=>false}
sandbox.form={elements:{place:select,job:{value:1}},querySelector:q=>q==='.pinPreview'?panel:{}}
execute("geoEnabled=()=>true;geoQueue=job=>job();draft(form)")
const pointer=(x,y,kind='touch')=>({clientX:x,clientY:y,isPrimary:true,pointerType:kind,button:0,target:{closest:()=>null}})
view.onpointerdown(pointer(180,170))
view.onpointermove(pointer(220,170))
view.onpointerup(pointer(220,170))
assert.equal(select.value,'0','drag must only pan')
controls[2].onclick()
view.onpointerdown(pointer(200,150,'mouse'))
view.onpointerup(pointer(200,150,'mouse'))
assert.equal(select.value,'13')
assert.ok(Math.abs(execute('places[13][2]')-(79.15686+20*360/2**24))<1e-9)
assert.ok(execute('places[13][1]>12.96932'))
view.onpointerdown(pointer(220,170))
view.onpointerup(pointer(220,170))
assert.equal(select.value,'14')
assert.ok(Math.abs(execute('places[14][2]')-(79.15686+60*360/2**24))<1e-9)
assert.equal(execute('s.pos[0]'),0)
view.onkeydown({key:'ArrowRight',preventDefault(){}})
view.onkeydown({key:'Enter',preventDefault(){}})
const chosen=+select.value
assert.equal(chosen,15)
const coords=execute('pinText(15)')
execute("createTask({preventDefault(){},target:[['job',1],['place',form.elements.place.value],['detail',0],['code',true]]})")
assert.equal(execute('s.tasks[0].place'),chosen)
execute("s=JSON.parse(JSON.stringify(s));restorePins();s.me=1;move(4);go('Tasks')")
assert.ok(ui.innerHTML.includes('From friends'))
execute("go('Handover',0);accept(s,s.tasks[0])")
assert.equal(execute('s.tasks[0].helper'),null)
assert.ok(ui.innerHTML.includes(coords)&&!ui.innerHTML.includes('SAMPLE-ONLY')&&!ui.innerHTML.includes('Accept favor'))
execute("s.me=3;go('Tasks')")
assert.ok(!ui.innerHTML.includes('From friends'))
execute("s.me=1;s.tasks[0].sharePin=false;go('Tasks')")
assert.ok(!ui.innerHTML.includes('From friends'))
execute("s.tasks[0].sharePin=true;move(0);go('Handover',0)")
assert.ok(ui.innerHTML.includes('Accept favor'))
execute("accept(s,s.tasks[0]);go('Handover',0)")
assert.ok(ui.innerHTML.includes(coords)&&ui.innerHTML.includes('SAMPLE-ONLY'))
execute("finish({preventDefault(){},target:[]});s.me=0;go('Handover',0)")
assert.ok(ui.innerHTML.includes(coords)&&ui.innerHTML.includes('Completed by Arjun'))
console.log('Map drag, mouse, touch, keyboard, draft, post, reload, visibility, distance gate and completion passed')




assert.ok(execute('places.every(p=>inArea(p[1],p[2]))'))
assert.equal(execute('rememberPin({lat:26.91,lng:75.79})'),-1)
assert.equal(execute('rememberPin({lat:15.8281,lng:78.0373})'),-1)
assert.equal(execute('rememberPin({lat:12.97,lng:77.59})'),-1)
assert.ok(execute("localMatch(places[0],'periyar')&&localMatch(places[4],'kpd')&&localMatch(places[11],'prp')"))
execute("s.me=0;createTask({preventDefault(){},target:[['job',1],['place',0],['detail',0],['landmark','Synthetic Stationery']]});s=JSON.parse(JSON.stringify(s));restorePins();s.me=1;go('Tasks')")
assert.ok(ui.innerHTML.includes('Synthetic Stationery · Unverified'))
assert.ok(execute("localMatch(places[s.tasks[0].place],'stationery')"))
console.log('Local directory aliases, community pin reload, sharing and out-of-area rejection passed')
setImmediate(async()=>{
 const list=element(),feedback={},calls=[]
 ctx.dialog={open:true,querySelector:q=>q==='.matches'?list:feedback}
 ctx.fetch=async url=>{
  const u=new URL(url);calls.push(u)
  const rows=[{formatted:'Sample Stationery',lat:12.969,lon:79.157},{formatted:'Wrong match, Jaipur',lat:26.9,lon:75.79},{formatted:'Wrong match, Kurnool',lat:15.83,lon:78.04}]
  return {ok:true,json:async()=>u.pathname==='/v2/places'?{features:rows.map(properties=>({properties}))}:{results:rows}}
 }
 run("geoSearch(dialog,0,i=>s.pos[0]=i).update('shops',null)")
 await new Promise(r=>setImmediate(r))
 assert.equal(calls[0].searchParams.get('categories'),'commercial')
 assert.equal(calls[0].searchParams.get('filter'),'rect:79.055,12.84,79.205,13.035')
 assert.equal(list.children[0].children.length,1)
 list.children[0].children[0].onclick()
 assert.equal(run('places[s.pos[0]][0]'),'Sample Stationery')
 console.log('Shop lookup stayed in Katpadi/Vellore with mixed-state provider stand-ins')
})
