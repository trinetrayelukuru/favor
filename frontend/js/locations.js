const basePlaces=places.length
function directoryName(name){
 return eateries.find(p=>p.directory===name)?.directory||geoLabel(name)
}
function restorePins(){
 places.length=basePlaces
 for(const [n,p] of (s.pins||[]).entries()){
  const label=p.directory?directoryName(p.directory):p.local?geoLabel(p.local)+' · Unverified':p.geo?geoLabel(p.geo):p.id?'Google pin '+(n+1):p.lat.toFixed(4)+', '+p.lng.toFixed(4)
  places.push([label,p.id?NaN:p.lat,p.id?NaN:p.lng,50,48])
 }
}

// Keep the shared numeric index stable. Historic pins and the sample directory
// stay available. A new group-only pin must not surface in another profile's
// stop selector, custom shop layer or local search just because it was indexed.
function visiblePlace(index){
 if(!Number.isInteger(index)||!places[index])return false
 const pin=s.pins?.[index-basePlaces]
 if(!pin||pin.addedBy==null||s.me===pin.addedBy||s.pos[s.me]===index)return true
 if(s.savedPlaces?.[s.me]?.includes(index)||s.trips?.[s.me]?.includes(index))return true
 const posts=s.tasks.filter(t=>t.place===index)
 return posts.some(t=>t.groupId!=null?canSeeGroupPost(s,t):canViewFavor(s,t))
}
function placeOptions(current){
 return places.map((p,i)=>visiblePlace(i)?'<option value="'+i+'"'+(current===i?' selected':'')+'>'+groupText(p[0])+'</option>':'').join('')
}
function rememberPin(pin){
 if(!inArea(pin.lat,pin.lng))return -1
 s.pins??=[]
 let n=s.pins.findIndex((p,k)=>visiblePlace(k+basePlaces)&&(pin.id?p.id===pin.id:!p.id&&p.directory===pin.directory&&p.local===pin.local&&!!p.osm===!!pin.osm&&p.lat===pin.lat&&p.lng===pin.lng))
 if(n===-1){
  n=s.pins.length
  s.pins.push(pin.id?{id:pin.id}:{addedBy:s.me,lat:pin.lat,lng:pin.lng,...(pin.directory?{directory:pin.directory}:{}),...(pin.geo?{geo:geoLabel(pin.geo),...(pin.osm?{osm:true}:{}),...(pin.city?{city:true}:{})}:{}),...(pin.local?{local:pin.local}:{})})
  places.push([pin.directory?directoryName(pin.directory):pin.local?geoLabel(pin.local)+' · Unverified':pin.geo?geoLabel(pin.geo):pin.id?'Google pin '+(n+1):pin.lat.toFixed(4)+', '+pin.lng.toFixed(4),pin.lat,pin.lng,50,48])
 }
 const i=basePlaces+n
 places[i][1]=pin.lat;places[i][2]=pin.lng
 return i
}
function parsePoint(text){
 if(!/^[+-]?\d+(?:\.\d+)?\s*,\s*[+-]?\d+(?:\.\d+)?$/.test(text))return
 const [lat,lng]=text.split(',').map(Number)
 return {lat,lng}
}
function sourceBadge(text){
 const tag=document.createElement('span')
 tag.className='resultSource'
 tag.textContent=text
 return tag
}
function pickerHint(form){
 if(s.online)return 'Choose a public meeting point. Your group sees the pin after you post. World search sends the submitted place name to Photon.'
 const purpose=form?'Sets a pin for this simulated task.':'Changes your simulated stop, not your device location.'
 const mode=geoEnabled()?'Search worldwide with Photon or enter coordinates.':'World search unavailable. Demo and saved places only.'
 return mode+' '+purpose+' Selected locations are saved in this browser.'
}
function pickLocation(viewIndex){
 const form=root.querySelector('.compose'),dialog=document.createElement('dialog')
 const current=viewIndex??(form?+form.elements.place.value:s.pos[s.me])

 dialog.setAttribute('aria-labelledby','pickTitle')
 dialog.innerHTML=`<div class="dialogtop"><h2 id="pickTitle">${form?'Pin a favor':'Change demo stop'}</h2><button aria-label="Close location search">×</button></div>
 <div id="provider">${geoEnabled()?geoCredits(false):'Offline preview · Demo and saved places.'}</div>
 <label>Place, city or coordinates<input autofocus type="search" enterkeyhint="search" autocomplete="off" placeholder="Kyoto, a shop or 35.68, 139.76"></label>
 <small>${pickerHint(form)}</small>
 <div class="matches"></div><small role="status"></small>`
 root.append(dialog)
 const input=dialog.querySelector('input'),results=dialog.querySelector('.matches'),status=dialog.querySelector('[role=status]')
 const liveSearch=geoEnabled()?geoSearch(dialog,current,choose):null
 const opener=root.querySelector('.searchpin')||document.activeElement
 let committed=false
 dialog.onclose=()=>{liveSearch?.cancel();dialog.remove();if(!committed&&opener.isConnected)opener.focus()}
 dialog.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();dialog.close();opener.focus()}}
 dialog.querySelector('button').onclick=()=>dialog.close()
 function choose(i){
  committed=true
  dialog.close()
  if(!form){move(i);return}
  const select=form.elements.place
  select.innerHTML=placeOptions(i)
  draft(form)
  select.focus()
 }
 function filter(){
  results.replaceChildren()
  const query=input.value.trim(),point=parsePoint(query)
  function row(label,action,source){
   const button=document.createElement('button')
   button.textContent=label
   if(source)button.append(sourceBadge(source))
   button.onclick=action
   results.append(button)
  }
  liveSearch?.update(query,point)
  if(liveSearch&&!point&&query.length>=2)row('Search worldwide for “'+query+'”',()=>liveSearch.submit(),'Photon')
  if(point){
   if(inArea(point.lat,point.lng))row('Use '+query,()=>choose(rememberPin(point)))
   status.textContent=results.children.length?'Local coordinates':'Use latitude ±85.05 and longitude ±180.'
   return
  }
  for(const p of eateries)if(foodMatch(p,query)&&!places.some(a=>a[0]===p.directory&&localMatch(a,query)))row(p.directory,()=>choose(rememberPin(p)),'Demo')
  places.forEach((p,i)=>{
   if(visiblePlace(i)&&localMatch(p,query))row(p[0]+(current===i?' · Selected':''),()=>choose(i),i<basePlaces?'Demo':'Saved')
  })
  status.textContent=results.children.length?'Approximate locations. Confirm the pin before posting.':'No match. Try a public landmark or local coordinates.'
 }
 input.oninput=filter
 input.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();results.firstChild?.click()}
  if(e.key==='ArrowDown'){e.preventDefault();results.firstChild?.focus()}
 }
 results.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();e.target.click();return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||input
   next?.focus()
  }
 }
 filter()
 dialog.showModal()
}
function googleEnabled(){return false}
function geoEnabled(){return !!window.FavorWorld&&!window.loopOfflineQA}
function geoLabel(value){
 return String(value).replace(/[<>&"\u0000-\u001f]/g,'').slice(0,100)
}
function geoCredits(tiles){
 const link=(href,text)=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+text+'</a>'
 const source=link('https://www.openstreetmap.org/copyright','OpenStreetMap')
 return '<div class="geoCredit">'+(tiles?link('https://www.openmaptiles.org/','© OpenMapTiles'):link('https://github.com/komoot/photon','Photon'))+' Data from '+source+'</div>'
}
// The public Photon demo is for occasional searches. Never send keystrokes, coordinates,
// handover data, or an implicit location bias. Suggestions come from the current view.
const searchCache=new Map()
let searchAfter=0
function geoSearch(dialog,current,choose){
 const results=dialog.querySelector('.matches'),status=dialog.querySelector('[role=status]')
 let controller,seq=0,query=''
 function cancel(){seq++;controller?.abort()}
 function update(text,point){
  cancel()
  query=point||/^[+., 0-9-]+$/.test(text)?'':text.trim().slice(0,120)
 }
 async function submit(){
  if(query.length<2){status.textContent='Type a place name or latitude, longitude.';return}
  cancel()
  const id=seq,word=query,valid=()=>dialog.open&&seq===id
  const ctrl=controller=new AbortController()
  const limit=setTimeout(()=>ctrl.abort(),10000)
  status.textContent='Searching worldwide · Photon…'
  try{
   let data=searchCache.get(word)
   if(!data){
    if(Date.now()<searchAfter)await new Promise(resolve=>setTimeout(resolve,searchAfter-Date.now()))
    if(!valid())return
    searchAfter=Date.now()+1200
    const params=new URLSearchParams({q:word,lang:'en',limit:8})
    const res=await fetch(LoopAssets.search+'?'+params,{signal:ctrl.signal,credentials:'omit',redirect:'error',referrerPolicy:'origin'})
    if(!res.ok)throw Error()
    data=(await res.json()).features
    if(!Array.isArray(data))throw Error()
    if(searchCache.size>=20)searchCache.delete(searchCache.keys().next().value)
    searchCache.set(word,data)
   }
   if(!valid())return
   results.querySelectorAll('.photonResult').forEach(b=>b.remove())
   const found=document.createDocumentFragment(),seen=new Set()
   const order=f=>['country','state','city','county'].includes(f.properties?.type)&&f.properties?.name?.toLowerCase()===word.toLowerCase()?0:1
   for(const f of data.slice().sort((a,b)=>order(a)-order(b))){
    const [lng,lat]=f.geometry?.coordinates||[],a=f.properties||{}
    if(!inArea(lat,lng))continue
    const name=geoLabel(a.name||[a.housenumber,a.street].filter(Boolean).join(' ')||a.city||a.state||'').trim()
    const region=[...new Set([a.district,a.city,a.state,a.country].filter(t=>t&&t!==name))].join(', ')
    const geo=[name,geoLabel(region)].filter(Boolean).join(', ')
    const id=geo+'|'+a.osm_value
    if(!name||seen.has(id))continue
    seen.add(id)
    const b=document.createElement('button')
    b.type='button';b.className='photonResult'
    const main=document.createElement('span'),detail=document.createElement('small')
    main.textContent=name;detail.textContent=[a.osm_value?.replaceAll('_',' '),region].filter(Boolean).join(' · ')
    main.append(detail);b.append(main,sourceBadge('OSM'))
    b.onclick=()=>choose(rememberPin({geo,lat,lng,osm:true,city:['country','state','city','locality','county'].includes(a.type)}))
    found.append(b)
   }
   results.prepend(found)
   results.scrollTop=0
   status.textContent=seen.size?'Worldwide results':'No worldwide match · Try another spelling or coordinates.'
  }catch{if(valid())status.textContent='World search unavailable · Use the map, saved places or coordinates.'}
  finally{clearTimeout(limit)}
 }
 return {update,cancel,submit}
}
function unprojectPin(x,y){
 return {lat:Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI,lng:((x%1+1)%1)*360-180}
}
function mapHints(view,pointAt,nearest){
 const tip=document.createElement('div')
 tip.className='mapTip'
 tip.setAttribute('aria-hidden','true')
 tip.hidden=true
 view.append(tip)
 function hide(){
  tip.hidden=true
 }
 function show(text,x,y){
  tip.textContent=text
  tip.hidden=false
  const left=Math.max(6,Math.min(view.clientWidth-tip.offsetWidth-6,x+14))
  const top=y>tip.offsetHeight+20?y-tip.offsetHeight-14:y+18
  tip.style.left=left+'px'
  tip.style.top=Math.max(6,Math.min(view.clientHeight-tip.offsetHeight-6,top))+'px'
 }
 function describe(e,keyboard=false){
  hide()
  if(!keyboard&&(e.pointerType==='touch'||e.buttons))return
  const hit=e.target.closest('[data-map-label], .placeTag, .geoPoint')
  if(keyboard&&!hit)return
  const rect=view.getBoundingClientRect()
  const marker=hit?.getBoundingClientRect()
  const x=marker?marker.left-rect.left+marker.width/2:e.clientX-rect.left
  const y=marker?marker.top-rect.top:e.clientY-rect.top
  const label=hit?.dataset.mapLabel||hit?.getAttribute('aria-label')||hit?.title
  if(label){show(label,x,y);return}
  const p=pointAt(x-view.clientWidth/2,y-view.clientHeight/2)
  if(!inArea(p.lat,p.lng)){show('Outside map limits',x,y);return}
  const coords=p.lat.toFixed(5)+', '+p.lng.toFixed(5)
  const nearbyLabel=nearest(p)
  const update=name=>show((name||nearbyLabel)?(name||nearbyLabel)+' · '+coords:coords,x,y)
  update(nearbyLabel)
 }
 view.addEventListener('pointermove',e=>describe(e))
 view.addEventListener('focusin',e=>describe(e,true))
 view.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
 for(const event of ['pointerdown','pointerleave','focusout','pointercancel'])view.addEventListener(event,hide)
 return hide
}

function geoMap(taskPlace=null,onPick=null,keepZoom=null,preview=null){
 const fallback=(preview?.host||root).querySelector('.map')
 if(preview)taskPlace=-1 // isolated map with a single in-memory member position
 const stop=taskPlace??s.pos[s.me]
 const device=()=>taskPlace===null?currentFix(s):null
 if(!fallback||!preview&&!device()&&(!Number.isFinite(places[stop][1])||Math.abs(places[stop][1])>service.north))return
 const streets=geoEnabled()
 let explorer,controller,hideHint
 const frame=document.createElement('div')
 frame.className='map geoFrame'+(streets?'':' gridOnly')+(window.favorPhone?.ember()?' emberMap':document.documentElement?.dataset?.theme==='obsidian'?' nightMap':'')
 frame.innerHTML=`<div class="geoViewport" tabindex="0" role="region" aria-label="World map. Arrow keys to pan, plus and minus to zoom."><div class="geoLayer"></div></div>
 <div class="geoControls"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="Recenter map">◎</button></div>
 <div class="geoState" role="status">Loading map…</div>${streets?geoCredits(true):'<div class="geoCredit">Demo grid · Map unavailable</div>'}`
 fallback.replaceWith(frame)
 const view=frame.querySelector('.geoViewport'),layer=view.firstChild,state=frame.querySelector('.geoState')
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
 function project(i){
  if(preview)return projectCoords(preview.point)
  if(i===stop&&device())return projectCoords(device())
  const [,lat,lon]=places[i]
  return projectCoords({lat,lng:lon})
 }
 function projectCoords({lat,lng:lon}){
  return [(lon+180)/360,(1-Math.asinh(Math.tan(clamp(lat,-85.05112878,85.05112878)*Math.PI/180))/Math.PI)/2]
 }
 const tasks=taskPlace===null?nearby(s):[]
 const initialZoom=keepZoom??(taskPlace===null&&(!window.connectExplorer||window.innerWidth<475)?15:16)
 const label=preview?.label||places[stop][0]
 const caption=(preview?'Member':taskPlace===null?(s.online?'Map origin':'Simulated stop'):'Favor pin')+' · '+(/^[+-]?\d/.test(label)?label:label.split(',')[0])
 let center=project(stop),zoom=initialZoom,drag,observer
 const previous=taskPlace===null&&geoEnabled()&&geoMap.camera
 if(previous&&previous.me===s.me&&previous.stop===stop&&previous.gps===!!device()&&previous.state===s){
  center=previous.center;zoom=previous.zoom
 }
 function pointAt(dx,dy){
  const size=256*2**zoom
  return unprojectPin(center[0]+dx/size,clamp(center[1]+dy/size,0.00001,0.99999))
 }
 function selectPixel(dx,dy){
  const point=pointAt(dx,dy)
  if(!inArea(point.lat,point.lng)){
   if(controller?.notify){controller.notify('Outside map limits.');return}
   const warning=frame.querySelector('.placeTray [role=status]')||state
   warning.textContent='Outside map limits.'
   return
  }
  if(explorer)explorer.choose(point)
  else onPick(point,zoom)
 }
 if(onPick){
  view.setAttribute('aria-label','Select a favor pin. Tap the map, or pan with arrows and press Enter to use the center.')
  view.classList.add('pickPoint')
  const use=document.createElement('button')
  use.type='button'
  use.textContent='Use map center'
  use.className='useCenter'
  use.onclick=()=>selectPixel(0,0)
  frame.append(use)
 }
 const markers=[...new Set([stop,...tasks.map(t=>t.place)])].map(i=>{
  const t=tasks.find(t=>t.place===i),el=document.createElement(t?'button':'span')
  el.className='geoPoint'+(i===stop?' here':'')+(taskPlace!==null?' taskPin':'')
  if(t){
   el.innerHTML=icon(t.job)
   el.setAttribute('aria-label',jobs[t.job]+' at '+places[i][0])
   el.onclick=()=>go('Handover',s.tasks.indexOf(t))
  }else if(taskPlace!==null)el.innerHTML='<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 40C13 35 2 25 2 16a14 14 0 0 1 28 0c0 9-11 19-14 24Z" fill="#cd5935" stroke="#302d23" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="white"/></svg>'
  else el.textContent='●'
  layer.append(el)
  el.setAttribute('data-map-label',t?jobs[t.job]+' · '+places[i][0]:label)
  return {el,xy:project(i),i,t}
 })
 const world=streets?FavorWorld.mount(frame,layer,draw):null
 function setTiles(){draw()}
 function draw(){
  if(!frame.isConnected){observer.disconnect();return}
  const w=view.clientWidth,h=view.clientHeight
  if(!w||!h)return
  if(taskPlace===null&&geoEnabled())geoMap.camera={me:s.me,stop,gps:!!device(),state:s,center,zoom}
  const n=2**zoom,scale=n*256
  const left=Math.round(center[0]*scale-w/2),top=Math.round(center[1]*scale-h/2)
  const data=world?.render(w,h,zoom,left,top)||{rows:[],status:'Demo grid · No map',failed:true}
  state.textContent=data.status||(device()?'Device location':caption)
  state.dataset.status=data.status
  for(const {el,xy} of markers){
   const x=w/2+(xy[0]-center[0]-Math.round(xy[0]-center[0]))*scale,y=xy[1]*scale-top
   el.hidden=x<0||x>w||y<0||y>h
   el.style.left=x+'px';el.style.top=y+'px'
  }
  const projectPixel=p=>{
   const [x,y]=projectCoords(p)
   return [(x-Math.round(x-center[0]))*scale-left,y*scale-top]
  }
  explorer?.plot(projectPixel,w,h,data,markers.filter(m=>!m.el.hidden).map(m=>[parseFloat(m.el.style.left),parseFloat(m.el.style.top)]))
  controller?.plot(projectPixel,w,h)
  state.dataset.zoom=zoom
 }
 function pan(x,y){
  hideHint?.()
  const size=256*2**zoom
  center=[(center[0]+x/size+1)%1,clamp(center[1]+y/size,0,1)]
  draw()
 }
 function change(delta,x=0,y=0){
  const next=clamp(zoom+delta,1,18)
  if(next===zoom)return
  const ratio=2**(next-zoom)-1
  zoom=next
  pan(x*ratio,y*ratio)
 }
 const [plus,minus,home]=frame.querySelectorAll('.geoControls button')
 for(const button of [plus,minus,home])button.type='button'
 plus.onclick=()=>change(1);minus.onclick=()=>change(-1)
 home.onclick=()=>{center=project(stop);zoom=initialZoom;draw()}
 view.onkeydown=e=>{
  if(e.target!==view&&e.target)return
  if((onPick||explorer)&&e.key==='Enter'){e.preventDefault();selectPixel(0,0);return}
  const dir={ArrowUp:[0,-75],ArrowDown:[0,75],ArrowLeft:[-75,0],ArrowRight:[75,0]}[e.key]
  if(dir)pan(...dir)
  else if(['+','=','-'].includes(e.key))change(e.key==='-'?-1:1)
  else return
  e.preventDefault()
 }
 const touches=new Map()
 let pinch
 function zoomAt(delta,x,y){
  const rect=view.getBoundingClientRect()
  change(delta,x-rect.left-view.clientWidth/2,y-rect.top-view.clientHeight/2)
 }
 function pinchSpan(){
  const [a,b]=touches.values()
  return {size:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
 }
 function release(e){
  touches.delete(e.pointerId)
  if(touches.size<2)pinch=null
  drag=null
  layer.style.transform=''
 }
 view.onpointerdown=e=>{
  if((controller||onPick)&&e.pointerType==='touch'){
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(touches.size===2){
    view.setPointerCapture(e.pointerId)
    pinch=pinchSpan().size
    drag=null
    layer.style.transform=''
    return
   }
  }
  if(e.target.closest('button')||!e.isPrimary||e.button!==0)return
  drag=[e.clientX,e.clientY];view.setPointerCapture(e.pointerId)
 }
 view.onpointermove=e=>{
  if(touches.has(e.pointerId))touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pinch&&touches.size===2){
   const span=pinchSpan()
   if(span.size>pinch*1.45||span.size<pinch/1.45){
    zoomAt(span.size>pinch?1:-1,span.x,span.y)
    pinch=span.size
   }
   return
  }
  if(!drag||!e.isPrimary)return
  if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>6)drag.moved=true
  layer.style.transform='translate('+(e.clientX-drag[0])+'px,'+(e.clientY-drag[1])+'px)'
 }
 view.onpointerup=e=>{
  if(pinch||!e.isPrimary){release(e);return}
  touches.delete(e.pointerId)
  if(!drag||!e.isPrimary)return
  layer.style.transform=''
  const start=drag
  drag=null
  if((onPick||explorer)&&!start.moved&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<=6){
   const rect=view.getBoundingClientRect()
   selectPixel(e.clientX-rect.left-view.clientWidth/2,e.clientY-rect.top-view.clientHeight/2)
  }else pan(start[0]-e.clientX,start[1]-e.clientY)
 }
 view.onpointercancel=view.onlostpointercapture=release
 observer=new ResizeObserver(draw)
 if(view.ownerDocument&&(taskPlace===null||onPick)){
  view.setAttribute('aria-label','Place map. Drag or use arrows to pan, plus or minus to zoom, Enter to select the center.')
  const jump=(p,z=zoom)=>{
   if(p&&inArea(p.lat,p.lng)){
    hideHint?.()
    center=projectCoords(p)
    zoom=clamp(z,1,18)
   }
   draw()
  }
  const origin=()=>{
   const scale=256*2**zoom
   const dx=view.clientWidth/(2*scale),dy=view.clientHeight/(2*scale)
   const sw=unprojectPin(center[0]-dx,center[1]+dy),ne=unprojectPin(center[0]+dx,center[1]-dy)
   return {...unprojectPin(...center),zoom,bounds:[sw.lng,sw.lat,ne.lng,ne.lat]}
  }
  function choosePoint(p){
   if(!inArea(p.lat,p.lng))return
   hideHint?.()
   if(!p.geo&&!p.directory&&!Number.isInteger(p.index)){
    const hint=explorer.nearest(p)
    if(hint){p.geo=hint;p.osm=true}
   }
   if(onPick){onPick(p,zoom);return}
   if(controller)controller.select(p)
  }
  explorer=placeBrowser(frame,layer,choosePoint,jump,origin)
  hideHint=mapHints(view,pointAt,explorer.nearest)
  if(taskPlace===null){
   controller=window.connectExplorer?.({frame,view,layer,markers,select:explorer.choose,jump,origin,setTiles,visible:explorer.visible})
   if(controller){
    let wheel=0,last=0
    view.addEventListener('wheel',e=>{
     if(e.ctrlKey||e.metaKey||!e.deltaY)return
     e.preventDefault()
     if(e.timeStamp-last>220||wheel*e.deltaY<0)wheel=0
     wheel+=e.deltaMode?e.deltaY*40:e.deltaY
     last=e.timeStamp
     if(Math.abs(wheel)>=70){
      zoomAt(wheel<0?1:-1,e.clientX,e.clientY)
      wheel=0
     }
    },{passive:false})
   }
  }
 }
 observer.observe(view)
 draw()
}
// Directory coordinates are approximate. See CAMPUS.md.
const eateries=[
 {directory:'Zan Cafe',lat:12.96822,lng:79.15361},
 {directory:'Black Star Restaurant',lat:12.96862,lng:79.14725},
 {directory:'Sattyz Kitchen',lat:12.96680,lng:79.15651},
 {directory:'Holiday Hangouts',lat:12.96700,lng:79.15954},
 {directory:'TN23 Food Square',lat:12.96690,lng:79.15560},
 {directory:'Way 2 Eat',lat:12.96805,lng:79.15536},
 {directory:'ma’Cheese',lat:12.96683,lng:79.15560},
 {directory:'Olio Pizzeria',lat:12.96798,lng:79.15498},
 {directory:'Andhra Spice Restaurant',lat:12.96752,lng:79.15573},
 {directory:'Swagath Dine In',lat:12.96712,lng:79.15899},
 {directory:'Grillz & Chillz',lat:12.96775,lng:79.15589},
 {directory:'Limra Students Restaurant',lat:12.96902,lng:79.15384},
 {directory:'Yaseen Dhaba',lat:12.967,lng:79.15657}
]
function foodMatch(p,q){
 const compact=t=>t.toLowerCase().replace(/[^a-z0-9]/g,'')
 const term=compact(q.replace(/\b(?:outside|near|in|vit|katpadi|vellore|restaurants?|food)\b/gi,' '))
 return term?compact(p.directory).includes(term):/\b(food|restaurants?|outside)\b/i.test(q)
}

function placeBrowser(frame,layer,select,jump,origin){
 const bar=document.createElement('div'),panel=document.createElement('div')
 frame.classList.add('exploring')
 bar.className='mapModes'
 panel.className='placeTray'
 frame.prepend(bar)
 frame.append(panel)
 const button=(parent,label,fn)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=label;b.onclick=fn;parent.append(b)
  return b
 }
 let mode='All',items=[],pins=[],all=[],mapped=[],lastView=''
 const title=p=>p.directory||p.geo||'Pin'
 const badge=document.createElement('button')
 badge.type='button';badge.className='mapSource'
 badge.setAttribute('aria-live','polite')
 badge.setAttribute('aria-haspopup','dialog')
 badge.onclick=()=>frame.querySelector('.listToggle')?.click()
 frame.append(badge)
 const isMain=!!frame.closest('section:has(.hud)')
 const source=p=>p.osm?(p.kind||'Place').replaceAll('_',' ')+' · OSM':p.local?'Unverified':'Demo'
 function refresh(data,xy,w,h){
  const center=origin()
  const local=[]
  function add(p){
   const [x,y]=xy(p)
   if(inArea(p.lat,p.lng)&&x>=0&&x<w&&y>=0&&y<h)local.push({...p,distance:Math.hypot(x-w/2,y-h/2)})
  }
  if(center.zoom>=14){
   if(!geoEnabled()||data.failed&&!data.rows.length||mode==='Campus'){
    places.slice(0,basePlaces).forEach(([directory,lat,lng],index)=>add({directory,lat,lng,index,category:'study'}))
    for(const p of eateries)add({...p,category:'food',kind:'restaurant'})
   }
   if(mode!=='Campus')for(const [i,p] of (s.pins||[]).entries())if(p.local&&visiblePlace(i+basePlaces))add({...p,index:i+basePlaces,directory:p.local,category:'shop',kind:'shop'})
  }
  all=[...data.rows,...local].sort((a,b)=>a.distance-b.distance)
  const matches=mapped=all.filter(p=>mode==='Campus'?!p.osm&&!p.local:FavorWorld.isCategory(p,mode))
  items=matches.slice(0,200)
  const count=matches.filter(p=>p.osm).length
  const extra=matches.length-count
  const kind=mode==='All'?'places':mode.toLowerCase()
  const notice=data.status||(mode==='Campus'?'VIT demo':count?count+' OSM '+kind:'No mapped '+kind)
  const message=!geoEnabled()?(extra?extra+' demo / local places':'No local places'):notice+(extra?' · '+extra+(local.some(p=>!p.local)?' demo':' local'):'')
  if(badge.textContent!==message){
   badge.textContent=message
   badge.setAttribute('aria-label','Browse places · '+message)
   badge.title='Browse places on this map'
  }
  frame.style.setProperty('--creditHeight',frame.querySelector('.geoCredit').offsetHeight+'px')
  badge.dataset.issue=String(!!data.failed)
  const key=[mode,message,center.lat,center.lng,center.zoom,w,h,items.length,items[0]?.geo].join('|')
  if(lastView===key)return
  lastView=key
  panel.replaceChildren()
  const msg=document.createElement('div')
  msg.setAttribute('role','status')
  msg.textContent=message+(matches.length>200?' · Nearest 200 to map center':'')+(extra?' · Demo or unverified':'')
  panel.append(msg)
  const row=document.createElement('div')
  row.className='placeRow'
  panel.append(row)
  for(const p of items){
   const el=button(row,title(p),()=>select(p))
   el.dataset.category=p.category
   el.dataset.subtitle=source(p)+' · '+Math.round(meters(center,p))+' m from center'
   el.title=el.dataset.subtitle
   if(!p.osm)el.textContent+=' · '+source(p)
  }
 }
 function browse(next){
  mode=next
  for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  jump()
 }
 for(const name of ['All','Food','Shops','Transit','Campus']){
  const b=button(bar,name==='Campus'?'VIT demo':name,()=>browse(name))
  b.dataset.mode=name;b.setAttribute('aria-pressed',String(name===mode))
  if(name==='Campus'&&geoEnabled())b.hidden=true
 }
 function plot(xy,w,h,data,occupied){
  refresh(data,xy,w,h)
  const active=pins.find(b=>b===document.activeElement)?.dataset.id
  for(const b of pins)b.remove()
  pins=[]
  if(frame.classList.contains('minimal')||window.favorSettings?.enabled('places')===false)return
  const slots=occupied.map(([x,y])=>[x,y,39])
  // Sample screen cells before collision testing. The list's nearest-200 cap
  // must never shrink the map's coverage to a dense cluster around the center.
  const zoom=origin().zoom
  const size=(zoom<16?86:zoom===16?78:66)*(w>=700&&mapped.length>180?1.5:1)
  const spacing=size*.76, cells=new Map()
  const dx=(w%size)/2,dy=(h%size)/2
  for(const p of mapped){
   const [x,y]=xy(p)
   if(x<16||x>w-16||y<16||y>h-16||(!isMain&&x>w-60&&y<157))continue
   const col=Math.round((x-dx)/size),row=Math.round((y-dy)/size)
   const id=row+':'+col
   const weight=['shop','cafe','food'].includes(p.category)?0:p.category==='place'?26:12
   const score=Math.hypot(x-dx-col*size,y-dy-row*size)+weight
   if(!cells.has(id)||cells.get(id).score>score)cells.set(id,{p,x,y,score})
  }
  for(const {p,x,y} of [...cells.values()].sort((a,b)=>a.score-b.score)){
   if(slots.some(([sx,sy,r])=>(sx-x)**2+(sy-y)**2<r*r))continue
   const b=button(layer,'',()=>select(p))
   b.title=title(p)+(p.osm?'':p.local?' · Local':' · Demo')
   b.dataset.mapLabel=title(p)+' · '+source(p)
   b.dataset.id=p.lat+','+p.lng
   b.dataset.category=p.category
   b.setAttribute('aria-label',b.dataset.mapLabel)
   b.className='placeTag compactPin poi'+(p.osm?' onlinePlace':' localPlace')
   b.innerHTML=FavorWorld.glyph(p.category)
   b.style.left=x+'px';b.style.top=y+'px'
   pins.push(b);slots.push([x,y,spacing])
  }
  if(active)(pins.find(b=>b.dataset.id===active)||frame.querySelector('.geoViewport')).focus({preventScroll:true})
 }
 function nearest(p){
  let best=Math.min(60,20*156543*Math.cos(p.lat*Math.PI/180)/2**origin().zoom),description=''
  for(const place of all){
   if(!place.osm)continue
   const d=meters(p,place)
   if(d<best){best=d;description='Near '+title(place)}
  }
  return description
 }
 return {plot,choose:select,nearest,visible:()=>all}
}
