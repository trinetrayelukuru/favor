// DOM adapter for the static demo. Places, bookmarks and trips never leave this browser.
(() => {
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const point=i=>({index:i,osm:!!s.pins?.[i-basePlaces]?.osm,city:!!s.pins?.[i-basePlaces]?.city,directory:places[i][0],lat:places[i][1],lng:places[i][2]})
const label=p=>(p.index>=basePlaces&&s.pins?.[p.index-basePlaces]?.geo?p.directory.split(',')[0]:p.directory)||p.geo?.split(',')[0]||'Dropped pin'
const coords=p=>p.lat.toFixed(5)+', '+p.lng.toFixed(5)
const metric=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
const gap=(a,b)=>meters(a,b)
const ETA=d=>(d<1?0:Math.max(1,Math.round(d/75)))+' min'
const filterNames=['All','Nearby','Errands','Pickup','Urgent','My pins']
const indexFor=p=>p.index??rememberPin(p)
function modal(title){
 const d=document.createElement('dialog')
 d.innerHTML='<div class="dialogtop"><h2 id="mapTitle">'+title+'</h2><button aria-label="Close">×</button></div>'
 d.setAttribute('aria-labelledby','mapTitle')
 d.querySelector('button').onclick=()=>d.close()
 d.onclose=()=>d.remove()
 root.append(d)
 return d
}
function action(parent,html,fn,cls=''){
 const b=document.createElement('button')
 b.type='button';b.innerHTML=html;b.className=cls;b.onclick=fn;parent.append(b)
 return b
}
function stopControls(){
 if(s.online)return '<button class="deviceHere" onclick="favorAccount.locate()">'+icon('Center')+(currentFix(s)?' Update GPS':' Use my location')+'</button><button class="showFriends" onclick="favorLive.directory()" aria-label="Friends on the map">'+favorLive.positions().length+' live</button>'
 const fix=currentFix(s)
 if(fix)return '<button class="deviceHere" onclick="openUpdates(true)">'+icon('Center')+' Device · ±'+fix.accuracy+' m</button><button class="searchpin" onclick="stopDevice()">Stop GPS</button>'
 return '<label class="location">'+icon('Nearby')+'<select autocomplete="off" aria-label="Simulated stop" onchange="move(+this.value)">'+placeOptions(s.pos[s.me])+'</select></label><button class="searchpin" onclick="pickLocation()">Demo stop</button><button class="useGPS" aria-label="Use my location" title="Use my location" onclick="openUpdates(true)">'+icon('Nearby')+'GPS</button>'
}
window.mapScreen=()=>`
 <h1 class="sr">World map · ${s.online?'Group favors':'Simulated tasks'}</h1>

 <div class="hud">
  <div class="command"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M9 3C-2 4 1 20 11 17 21 15 17 1 9 3ZM15 15l6 6"/></svg><input id="find" type="search" enterkeyhint="search" autocomplete="off" placeholder="Find a place or favor…" aria-label="Search places or tasks" aria-controls="hits"><button class="bookmarks" aria-label="Saved places">${icon('Bookmark')}</button></div>
  <div id="hits" hidden><div class="matches"></div><small role="status"></small></div>
  <div class="filters" aria-label="Task filters">${filterNames.map((f,i)=>'<button aria-pressed="'+(!i)+'">'+f+'</button>').join('')}</div>
 </div>
 <div class="map"><small>Map unavailable · ${s.online?'Try Tasks':'Change the demo stop'}</small></div>
 <div class="sheet" aria-label="Map details" role="region">
  <button class="grip" aria-label="Expand map details" aria-expanded="false"><i></i></button>
  <div class="sheetBody"></div>
 </div>
 <div class="locBar">${stopControls()}</div>`
window.connectExplorer=({frame,view,layer,markers,select,jump,origin,setTiles,visible})=>{
 const q=sel=>root.querySelector(sel),sheet=q('.sheet'),body=q('.sheetBody'),grip=q('.grip')
 const originPoint=()=>currentFix(s)?{...currentFix(s),directory:'Device location'}:point(s.pos[s.me])
 let here=originPoint()
 const stopBar=q('.locBar')
 sheet.insertBefore(stopBar,body)
 const mapSection=sheet.parentElement
 const drawFriends=s.online?favorLive.bind(mapSection,layer,jump):null
 const legend=document.createElement('div')
 legend.className='legend'
 legend.innerHTML='<span>Friends</span><span>Urgent</span><span>My pins</span>'
 frame.append(legend)
 const camera=document.createElement('div')
 camera.className='mapReadout'
 frame.append(camera)
 let filter=0,chosen,task,project,expanded=false,routeOpen=false,updatingPosition=false
 const trip=(s.trips??={})[s.me]??=[]
 const saves=(s.savedPlaces??={})[s.me]??=[]
 const persist=()=>{if(s.online)return;try{localStorage.setItem(key,JSON.stringify(s))}catch{notify('Changes are session only')}}
 const notice=q('section>aside')
 let timer
 function notify(msg){
  clearTimeout(timer)
  notice.textContent=msg
  timer=setTimeout(()=>notice.textContent='',3500)
 }
 if(notice.textContent)notify(notice.textContent)
 mapSection.mapNotify=notify
 const modes=frame.querySelector('.mapModes')
 const controls=frame.querySelector('.geoControls')
 const home=controls.lastElementChild
 const zoomBar=document.createElement('div')
 zoomBar.className='zoomBar'
 zoomBar.append(...Array.from(controls.children).slice(0,2))
 frame.append(zoomBar)
 home.innerHTML=icon('Center')
 home.setAttribute('aria-label',currentFix(s)?'Recenter on my device location':s.online?'Recenter on map origin':'Recenter on my simulated stop')
 const layerButton=action(controls,icon('Layers'),layers,'layerToggle')
 layerButton.setAttribute('aria-label','Map layers')
 controls.prepend(layerButton)
 const routeBtn=action(controls,icon('Route'),showRoute,'tripBtn')
 routeBtn.setAttribute('aria-label','Preview trip')
 function updateTrip(){
  routeBtn.innerHTML=icon('Route')+(trip.length?'<b>'+trip.length+'</b>':'')
 }
 updateTrip()
 let currentLayer=frame.classList.contains('emberMap')?'Ember':frame.classList.contains('nightMap')?'Standard dark':'Paper'
 const categoryNames=['All','Food','Shops','Transit',...(!geoEnabled()?['VIT demo']:[])]
 modes.querySelectorAll('button')[0].textContent='All'
 modes.setAttribute('role','group')
 function layers(){
  const d=modal('Map layers')
  d.insertAdjacentHTML('beforeend','<h3>Places to show</h3><div class="layerModes"></div>')
  categoryNames.forEach((name,i)=>{
   const btn=action(d.querySelector('.layerModes'),name,()=>{modes.children[i].click();d.close()})
   btn.setAttribute('aria-pressed',modes.children[i].getAttribute('aria-pressed'))
  })
  d.insertAdjacentHTML('beforeend','<h3>Map style</h3>')
  for(const name of ['Paper','Street','Minimal CLI','Standard dark','Ember','Satellite','Terrain']){
   const unavailable=['Satellite','Terrain'].includes(name)||(!geoEnabled()&&name!=='Minimal CLI')
   const b=action(d,esc(name)+(unavailable?' · '+(name==='Satellite'||name==='Terrain'?'Source unavailable':'Map unavailable'):''),()=>{
    frame.classList.toggle('emberMap',name==='Ember'||name==='Minimal CLI'&&window.favorPhone?.ember())
    frame.classList.toggle('minimal',name==='Minimal CLI')
    frame.classList.toggle('lightMap',name==='Street')
    frame.classList.toggle('nightMap',name==='Standard dark')
    setTiles()
    currentLayer=name
    d.close()
   },'layerOption')
   b.disabled=unavailable
   b.setAttribute('aria-pressed',String(currentLayer===name&&!unavailable))
  }
  d.insertAdjacentHTML('beforeend','<p>Minimal CLI hides place markers. Coverage varies. Task distances use '+(s.online?'the map origin or your last GPS reading':'your demo stop or enabled device location')+'. Worldwide search sends the submitted place name to Photon.</p>')
  d.showModal()
 }
 function setHeight(open,delta=0){
  const before=sheet.getBoundingClientRect().top
  expanded=open
  sheet.classList.toggle('tall',open)
  sheet.classList.remove('folded')
  body.inert=false
  stopBar.inert=false
  grip.setAttribute('aria-expanded',String(open))
  grip.setAttribute('aria-label',(open?'Collapse':'Expand')+' map details')
  sheet.style.transform=''
  const dy=before-sheet.getBoundingClientRect().top
  if(dy||delta)window.bitsSheet?.(sheet,dy||delta)
 }
 grip.onclick=e=>{if(!moved||e.detail===0)setHeight(!expanded)}
 const resize=()=>{
  if(!frame.isConnected){sheetWatch.disconnect();return}
  if(!grip.offsetWidth&&(sheet.classList.contains('folded')||expanded))setHeight(false)
 }
 const sheetWatch=new ResizeObserver(resize)
 sheetWatch.observe(grip)
 let start,moved=false
 grip.onpointerdown=e=>{if(e.button!==0)return;start=e.clientY;moved=false;grip.setPointerCapture(e.pointerId)}
 grip.onpointermove=e=>{
  if(start==null)return
  const dy=e.clientY-start
  if(Math.abs(dy)>5)moved=true
  if(moved)sheet.style.transform='translateY('+Math.max(-40,Math.min(dy,sheet.offsetHeight-30))+'px)'
 }
 grip.onpointerup=e=>{
  if(start==null)return
  const dy=e.clientY-start;start=null
  if(moved){
   if(dy>65&&!expanded){sheet.style.transform='';sheet.classList.add('folded');body.inert=true;stopBar.inert=true}
   else setHeight(dy<-22||dy<22&&expanded)
   setTimeout(()=>moved=false,0)
  }
 }
 grip.onpointercancel=()=>{sheet.style.transform='';start=null;moved=false}
 const allowed=t=>!t.done&&canViewFavor(s,t)
 function matches(t){
  if(!allowed(t))return false
  return [true,nearby(s).includes(t),[1,2].includes(t.job),[0,3].includes(t.job),!!t.urgent,t.owner===s.me][filter]
 }
 const tasks=()=>s.tasks.filter(matches).sort((a,b)=>Number(a.owner===s.me)-Number(b.owner===s.me)||distance(s,a)-distance(s,b))
 const symbols=new Map()
 for(const m of markers)m.el.remove()
 const user=document.createElement('span')
 user.className='youDot';user.dataset.mapLabel=currentFix(s)?'Device location':(s.online?'Map origin · ':'Simulated stop · ')+label(here);layer.append(user)
 const focusPin=document.createElement('span')
 focusPin.className='targetPin';focusPin.hidden=true;layer.append(focusPin)
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('class','tripOverlay');svg.setAttribute('aria-hidden','true');layer.prepend(svg)
 const anchors=svg.cloneNode()
 anchors.setAttribute('class','pinLeaders')
 layer.prepend(anchors)
 function position(el,p){
  const [x,y]=project(p)
  el.style.left=x+'px';el.style.top=y+'px'
 }
 function plot(xy,w,h){
  project=xy
  const center=origin()
  camera.textContent=coords(center)+' / Z'+center.zoom
  position(user,here)
  // Leaders keep overlapping task buttons separate while preserving each geographic anchor.
  const obstacles=drawFriends?drawFriends(xy,w,h):[],stems=[],captions=[]
  const overlaps=(x,y,half,high)=>x<half||y<high||x>w-half||y>h-high||
   obstacles.some(([cx,cy,rx,ry])=>Math.abs(cx-x)<half+rx&&Math.abs(cy-y)<high+ry)
  for(const el of [controls,zoomBar,modes,legend,camera,frame.querySelector(".mapSource")]){
   if(!el?.offsetWidth)continue
   const l=el.offsetLeft,t=el.offsetTop,a=el.offsetWidth/2,b=el.offsetHeight/2
   obstacles.push([l+a,t+b,a+3,b+3])
  }
  for(const el of layer.querySelectorAll('.pinCaption'))el.remove()
  const [hx,hy]=xy(here)
  obstacles.push([hx,hy,12,12])
  if(chosen&&!task){
   const [px,py]=xy(chosen)
   obstacles.push([px,py-16,17,18])
  }
  for(const [t,b] of symbols){
   const [x,y]=xy(point(t.place))
   b.hidden=true
   if(x<0||y<0||x>w||y>h)continue
   const spot=[[0,-42],[-42,-28],[42,-28],[0,42],[-42,24],[42,24],[-75,-7],[75,-7],[0,-94],[0,94]]
    .map(([dx,dy])=>[x+dx,y+dy]).find(([cx,cy])=>!overlaps(cx,cy,24,24))
   if(!spot)continue
   const [cx,cy]=spot
   b.hidden=false
   b.style.left=cx+'px';b.style.top=cy+'px'
   obstacles.push([cx,cy,23,23])
   const color=document.documentElement.dataset.theme==='obsidian'?(t.urgent?'#fb7185':t.owner===s.me?'#a7a9ff':'#22d3ee'):window.favorPhone?.ember()?(t.urgent?'#ff9685':t.owner===s.me?'#d2b4ff':'#ffb566'):(t.urgent?'#91371e':t.owner===s.me?'#594469':'#134f3b')
   stems.push('<path d="M'+x+' '+y+' L'+cx+' '+cy+'" stroke="'+color+'" stroke-width="2.5"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="'+color+'"/>')
   obstacles.push([x,y,6,6])
   if(!routeOpen)captions.push([cx,cy,places[t.place][0],26,color,b])
  }
  anchors.innerHTML=stems.join('')
  focusPin.hidden=!chosen||!!task
  if(!focusPin.hidden)position(focusPin,chosen)
  const pts=[here,...trip.map(point)].map(xy)
  svg.innerHTML=trip.length?'<polyline points="'+pts.map(pair=>pair.join(',')).join(' ')+'" fill="none" stroke="#18573f" stroke-width="3" stroke-dasharray="6 6"/>'+pts.slice(1).map(([x,y],i)=>'<g transform="translate('+x+' '+y+')"><circle r="12" fill="#18573f"/><text text-anchor="middle" y="4" fill="#fffdf5" font-size="13">'+(i+1)+'</text></g>').join(''):''
  for(const tag of layer.querySelectorAll('.placeTag')){
   tag.hidden=false
   const x=parseFloat(tag.style.left),y=parseFloat(tag.style.top)
   const compact=tag.classList.contains('compactPin')
   const cy=compact?y:y-tag.offsetHeight/2
   const a=tag.offsetWidth/2,b=tag.offsetHeight/2
   tag.hidden=overlaps(x,cy,a,b)
   if(!tag.hidden){
    obstacles.push([x,cy,a,b])
    if(compact&&!routeOpen)captions.push([x,cy,tag.title,25,getComputedStyle(tag).color,tag])
   }
  }
  if(!frame.classList.contains('minimal')&&window.favorSettings?.enabled('labels')!==false){
   for(const [x,y,name,r,color,source] of captions){
    const tag=document.createElement('button')
    tag.type='button'
    tag.tabIndex=-1
    tag.dataset.mapLabel=source.dataset.mapLabel||name
    tag.onclick=()=>source.click()
    const caption=document.createElement('span')
    caption.textContent=name.split(',')[0]
    tag.append(caption)
    tag.className='pinCaption'+(source.classList.contains('poi')?' poiLabel':'')
    tag.style.color=color
    tag.setAttribute('aria-label',tag.dataset.mapLabel)
    layer.append(tag)
    const a=tag.offsetWidth/2+2
    const pos=[[x+r+a,y],[x-r-a,y],[x,y-r-22],[x,y+r+22]].find(([cx,cy])=>!overlaps(cx,cy,a,22))
    if(!pos){tag.remove();continue}
    tag.style.left=pos[0]+'px';tag.style.top=pos[1]+'px'
    obstacles.push([...pos,a,22])
   }
  }
 }
 function pins(){
  for(const b of symbols.values())b.remove()
  symbols.clear()

  for(const t of tasks()){

   const b=action(layer,icon(t.job)+'<i></i>',()=>open(point(t.place),t),'taskMarker'+(t.urgent?' urgent':t.owner===s.me?' mine':''))
   b.dataset.mapLabel=jobs[t.job]+' · '+places[t.place][0]+' · '+people[t.owner]+(t.groupId==null?'':' · '+groupFor(s,t.groupId).name)
   b.setAttribute('aria-label',b.dataset.mapLabel)

   symbols.set(t,b)
  }
  if(project)jump()
 }
 function refresh(){
  window.wireBits?.(body)
  body.scrollTop=0
  window.bitsSheet?.(sheet,16)
 }
 function list(){
  chosen=task=null;routeOpen=false
  sheet.dataset.state='list'
  frame.classList.remove('inspecting')
  const ts=tasks()
  body.innerHTML='<div class="sheetTop" ><h2>'+['Favors','Nearby favors','Errands','Pickups','Urgent favors','My pins'][filter]+' <em>'+ts.length+'</em></h2><button class="newTask" onclick="go(\'New favor\')">+ Pin a favor</button></div><div class="taskRows"></div>'
  const rows=body.querySelector('.taskRows')
  for(const t of ts){
   const b=action(rows,'<span class="taskGlyph">'+icon(t.job)+'</span><span><strong>'+jobs[t.job]+'</strong><small>'+esc(places[t.place][0])+' · '+(t.owner===s.me?'You':people[t.owner])+'</small>'+groupTag(t)+'</span><b>'+(s.online&&!currentFix(s)?'View':metric(distance(s,t)))+'<small>'+(t.urgent?'Urgent':t.owner===s.me?'Mine':t.helper===s.me?'Helping':'+1 pt')+'</small></b>',()=>open(point(t.place),t),'taskRow'+(t.urgent?' urgent':t.owner===s.me?' mine':''))
   b.dataset.bitItem=''
  }
  if(s.online&&filter===1&&!currentFix(s))rows.innerHTML='<p>Choose Use my location to find group favors within 1.5 km.</p>'
  else if(!ts.length)rows.innerHTML=(window.favorPaper?.art('Empty')||'')+'<p>No matching favors. Try another filter or pin a favor.</p>'
  if(ts.length)rows.insertAdjacentHTML('afterend',window.favorPaper?.trail||'')
  setHeight(false)
  if(project)jump()
  if(!updatingPosition)refresh()
  else window.wireBits?.(body)
 }
 const filters=[...root.querySelectorAll('.filters button')]
 filters.forEach((b,i)=>b.onclick=()=>{
  filter=i
  filters.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  pins();list()
 })
 function focusSheet(){(grip.offsetWidth?grip:body.querySelector('button'))?.focus({preventScroll:true})}
 function back(){
  const b=action(body,'×',()=>{list();focusSheet()},'sheetClose')
  b.setAttribute('aria-label','Close details')
 }
 function createAt(p){
  const index=indexFor(p)
  if(index<0)return
  go('New favor',index)
 }
 function saved(){
  const d=modal('Saved places')
  if(!saves.length)d.insertAdjacentHTML('beforeend','<p>Select a point on the map, then choose Save.</p>')
  for(const i of saves)action(d,esc(places[i][0]),()=>{d.close();select(point(i))},'layerOption')
  d.showModal()
 }
 q('.bookmarks').onclick=saved
 function share(p,t){
  const d=modal('Share place')
  const text=(t?jobs[t.job]+' · ':'')+label(p)+' · '+coords(p)
  d.insertAdjacentHTML('beforeend','<p>Only this preview will be copied. No handover details are included.</p><input readonly aria-label="Place to copy"><small role="status"></small>')
  const field=d.querySelector('input')
  field.value=text
  action(d,'Copy place',async()=>{
   try{await navigator.clipboard.writeText(text);d.querySelector('small').textContent='Copied'}
   catch{field.select();d.querySelector('small').textContent='Select and copy the preview manually.'}
  },'primary')
  d.showModal()
 }
 function open(p,t=null){
  clearTimeout(timer);notice.textContent=''
  chosen=p;task=t;routeOpen=false
  sheet.dataset.state='details'
  frame.classList.add('inspecting')
  if(!updatingPosition)jump(p,p.city?15:p.index!=null&&p.osm?16:Math.max(16,origin().zoom))
  const source=p.osm?'Mapped · '+(p.kind||'Place').replaceAll('_',' '):p.index<basePlaces||p.directory&&p.index==null?'Demo · Approximate':p.index!=null?'Saved · Local pin':'Selected point'
  const d=gap(here,p),eligible=t&&canAccept(s,t)
  body.innerHTML='<div class="kicker">'+(t?(t.urgent?'Urgent · ':'')+(t.helper===s.me?'Helping':t.owner===s.me?'My pin':eligible?'Open':'Shared')+' · +1 help point':esc(source))+'</div><h2 class="itemTitle">'+esc(t?jobs[t.job]:label(p))+'</h2><div class="where">'+(t?esc(label(p))+' · '+people[t.owner]+' · ':'')+(d<1?(s.online?'At map origin':'At your stop'):metric(d)+(currentFix(s)?' from you':s.online?' from map origin':' from demo stop')+(d<30000?' · ~'+ETA(d)+' walk':''))+'</div><div class="coords">'+coords(p)+'</div><div class="actions"></div>'
  if(t?.groupId!=null)body.querySelector('.itemTitle').insertAdjacentHTML('afterend',groupTag(t))
  back()
  const row=body.querySelector('.actions')
  if(t)action(row,!s.online&&eligible?'Accept':'Details',()=>{
   if(!s.online&&eligible&&canAccept(s,t))accept(s,t)
   go('Handover',s.tasks.indexOf(t),eligible&&t.helper===s.me?'Accepted · Ready for handover':'')
  },'hotAction')
  else action(row,'Pin favor',()=>createAt(p),'hotAction')
  const inTrip=()=>trip.some(i=>coords(point(i))===coords(p))
  action(row,icon('Route')+'<span>Directions</span>',()=>{
   if(!inTrip())trip.push(indexFor(p))
   persist();showRoute()
  })
  const isSaved=()=>saves.findIndex(i=>coords(point(i))===coords(p))
  const save=action(row,icon('Bookmark')+'<span>'+(isSaved()>=0?'Saved':'Save')+'</span>',()=>{
   const i=isSaved()
   if(i<0)saves.push(indexFor(p));else saves.splice(i,1)
   save.querySelector('span').textContent=i<0?'Saved':'Save';save.setAttribute('aria-pressed',String(i<0));persist()
  })
  save.setAttribute('aria-pressed',String(isSaved()>=0))
  action(row,icon('Share')+'<span>Share</span>',()=>share(p,t))
  const more=document.createElement('div')
  more.className='moreActions';body.append(more)
  action(more,inTrip()?'View trip':'+ Add stop',()=>{if(inTrip())showRoute();else{trip.push(indexFor(p));updateTrip();persist();jump();list();notify('Stop added · Select another pin or preview your trip')}})
  if(!s.online)action(more,currentFix(s)?'Use as demo stop & stop GPS':'Move demo stop',()=>move(indexFor(p)))
  more.insertAdjacentHTML('beforeend',window.favorPhone?.directions(p.lat,p.lng)||'')
  if(t){
   if(t.owner===s.me)action(more,'Delete favor',()=>confirmDelete(s.tasks.indexOf(t)),'deleteFavor')
   action(more,'Pin here',()=>createAt(p))
   const needs=[t.receipt?(s.online?'Receipt confirmation':'Sample receipt'):'',t.form?'Handover form':'',t.code?'Sample tag':''].filter(Boolean).join(' · ')||'No paperwork'
   body.insertAdjacentHTML('beforeend','<details><summary>Handover preview</summary><p>'+needs+' · '+((t.owner===s.me||t.helper===s.me)?details[t.detail]:'Notes unlock after acceptance.')+'</p></details>')
   const preview=body.querySelector('details')
   preview.ontoggle=()=>{if(preview.open)body.scrollTop=body.scrollHeight}
  }
  if(updatingPosition)return
  setHeight(false);refresh()
  body.querySelector('.itemTitle').tabIndex=-1
  body.querySelector('.itemTitle').focus({preventScroll:true})
 }
 function showRoute(){
  clearTimeout(timer);notice.textContent=''
  chosen=task=null;routeOpen=true
  sheet.dataset.state='trip'
  frame.classList.add('inspecting')
  updateTrip();persist()
  const points=[here,...trip.map(point)]
  const total=points.slice(1).reduce((n,p,i)=>n+gap(points[i],p),0)
  body.innerHTML='<div class="kicker">Trip · '+trip.length+' stops</div><h2>'+metric(total)+(total<30000?' · ~'+ETA(total):'')+'</h2><small>Straight-line preview at 4.5 km/h. No street directions.</small><p>Start · '+esc(label(here))+'</p>'
  back()
  trip.forEach((i,j)=>{
   const row=document.createElement('div')
   row.className='leg'
   action(row,(j+1)+'. '+esc(places[i][0])+' · '+metric(gap(points[j],points[j+1])),()=>select(point(i)))
   action(row,'×',()=>{trip.splice(j,1);showRoute()}).setAttribute('aria-label','Remove stop '+(j+1))
   body.append(row)
  })
  action(body,'+ Select another stop',list,'secondary')
  if(trip.length===1)body.insertAdjacentHTML('beforeend',window.favorPhone?.directions(points[1].lat,points[1].lng)||'')
  if(trip.length)action(body,'Clear trip',()=>{trip.length=0;updateTrip();persist();list();home.click()},'clearTrip')
  // Fit the shortest wrapped longitude interval and the actual Mercator y range.
  const xs=points.map(p=>(p.lng+360)%360).sort((a,b)=>a-b)
  const gaps=xs.map((x,i)=>(xs[i+1]??xs[0]+360)-x)
  const start=xs[(gaps.indexOf(Math.max(...gaps))+1)%xs.length]
  const dx=360-Math.max(...gaps)
  const ys=points.map(p=>(1-Math.asinh(Math.tan(p.lat*Math.PI/180))/Math.PI)/2)
  if(updatingPosition)return
  const mid=unprojectPin((start+dx/2+180)/360,(Math.min(...ys)+Math.max(...ys))/2)
  setHeight(false);refresh()
  const scale=Math.min(Math.max(60,view.clientWidth-125)/Math.max(.000001,dx/360),Math.max(60,view.clientHeight-118)/Math.max(.000001,Math.max(...ys)-Math.min(...ys)))
  const z=Math.floor(Math.log2(scale/256))
  jump(mid,Math.min(z,17))
  if(z<1)notify('Select a stop below to see it in detail.')
  focusSheet()
 }
 const input=q('#find'),hits=q('#hits'),results=q('#hits .matches'),info=q('#hits small')
 const provider=geoEnabled()?geoSearch({get open(){return hits.isConnected&&!hits.hidden},querySelector:sel=>sel==='.matches'?results:info},s.pos[s.me],i=>{close();select(point(i))}):null
 function close(){hits.hidden=true;provider?.cancel();input.value='';input.blur()}
 function find(){
  const query=input.value.trim(),needle=query.toLowerCase()
  results.replaceChildren()
  hits.hidden=!needle
  if(!needle){provider?.cancel();return}
  const pos=parsePoint(query)
  function add(name,tag,fn){
   action(results,esc(name)+'<small>'+esc(tag)+'</small>',()=>{close();fn()})
  }
  provider?.update(query,pos)
  if(pos){
   if(inArea(pos.lat,pos.lng))add(coords(pos),'Pin',()=>select(pos))
   info.textContent=results.children.length?'Preview coordinates':'Map limits · Latitude ±85.05, longitude ±180'
   return
  }
  for(const t of s.tasks)if(allowed(t)){
   const team=groupFor(s,t.groupId)
   const by=people[t.owner]+(team?' · '+team.name:'')
   if((jobs[t.job]+' '+by).toLowerCase().includes(needle))add(jobs[t.job],by,()=>open(point(t.place),t))
  }
  const category=/^(shops?|stores?)$/.test(needle)?'Shops':/^(food|restaurants?|caf[eé]s?)$/.test(needle)?'Food':/^(transit|stations?)$/.test(needle)?'Transit':''
  if(category)add('Show '+category.toLowerCase()+' here','In view',()=>modes.querySelector('[data-mode="'+category+'"]').click())
  if(provider&&query.length>=2){
   action(results,'Search worldwide <small>Photon ↵</small>',()=>provider.submit(),'searchWorld')
  }
  const area=visible().filter(p=>p.osm&&(category?FavorWorld.isCategory(p,category):localMatch([p.geo,p.lat,p.lng,p.kind+' '+p.category],query)))
  for(const p of area.slice(0,10))add(p.geo,'In view · '+p.category,()=>select(p))
  places.forEach((p,i)=>{if(visiblePlace(i)&&localMatch(p,query))add(p[0],i<basePlaces?'VIT demo':'Saved pin',()=>select(point(i)))})
  for(const p of eateries)if(foodMatch(p,query)&&(!geoEnabled()||/vit|vellore|katpadi/i.test(query)||label(p).toLowerCase().includes(needle)))add(label(p),'VIT demo',()=>select(p))
  info.textContent=provider?(query.length<2?'Type at least two characters':'Local suggestions · Submit to search with Photon'):'World search unavailable · Local and demo results only'
 }
 input.oninput=find
 input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();results.firstChild?.click()}
  if(e.key==='ArrowDown'){e.preventDefault();results.firstChild?.focus()}
 }
 q('.hud').onkeydown=e=>{
  if(e.key==='Escape'){close();input.focus()}
  if(e.target.closest('.matches')&&e.key==='Enter'){
   e.preventDefault()
   e.target.closest('button')?.click()
   return
  }
  if(e.target.closest('.matches')&&['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault()
   const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||input
   next?.focus()
  }
 }
 root.querySelector('section').addEventListener('pointerdown',e=>{if(!e.target.closest('.hud')&&!hits.hidden)close()})
 sheet.onkeydown=e=>{if(e.key==='Escape'){list();focusSheet()}}
 // Keep the provider result list reachable when adjacent labels overlap.
 const poi=action(controls,icon('Tasks'),()=>{
  const d=modal('Places on the map')
  const status=frame.querySelector('.placeTray [role=status]')
  if(status)d.insertAdjacentHTML('beforeend','<p>'+esc(status.textContent)+'</p>')
  const directory=document.createElement('div')
  directory.className='placeDirectory'
  d.append(directory)
  const fill=()=>{
   const active=directory.contains(document.activeElement)?document.activeElement.dataset.name:null
   const nodes=frame.querySelectorAll('.placeRow button')
   directory.replaceChildren()
   if(status)d.querySelector('p').textContent=frame.querySelector('.placeTray [role=status]').textContent
   for(const b of nodes){
    const option=action(directory,FavorWorld.glyph(b.dataset.category)+'<span>'+esc(b.textContent)+'<small>'+esc(b.dataset.subtitle)+'</small></span>',()=>{d.close();b.click()},'layerOption')
    option.dataset.category=b.dataset.category
    option.dataset.name=b.textContent
    if(active===b.textContent)option.focus({preventScroll:true})
   }
  }
  fill()
  const updates=new MutationObserver(fill)
  updates.observe(frame.querySelector('.placeTray'),{childList:true})
  d.addEventListener('close',()=>updates.disconnect(),{once:true})
  d.showModal()
 })
 poi.setAttribute('aria-label','Browse map places')
 poi.className='listToggle'
 for(const b of [...controls.children,...zoomBar.children])b.title=b.getAttribute('aria-label')
 modes.setAttribute('aria-label','Place categories')
 mapSection.updatePosition=recenter=>{
  here=originPoint()
  user.dataset.mapLabel=currentFix(s)?'Device location':(s.online?'Map origin · ':'Simulated stop · ')+label(here)
  home.setAttribute('aria-label',currentFix(s)?'Recenter on my device location':s.online?'Recenter on map origin':'Recenter on my simulated stop')
  home.title=home.getAttribute('aria-label')
  const active=document.activeElement
  const before=body.scrollTop,wasOpen=expanded
  const targets='button,summary,.itemTitle'
  const index=[...body.querySelectorAll(targets)].indexOf(active)
  const title=active?.textContent
  const details=body.querySelector('details')?.open
  const inBar=stopBar.contains(active)
  const pin=[...symbols].find(([,b])=>b===active)?.[0]
  // Sensor updates must not move the camera, close previews or steal focus.
  updatingPosition=true
  try{
   stopBar.innerHTML=stopControls()
   pins()
   if(routeOpen)showRoute()
   else if(chosen&&(!task||allowed(task))){
    open(chosen,task)
    if(details&&body.querySelector('details'))body.querySelector('details').open=true
   }else{
    list()
    if(recenter)home.click()
    if(wasOpen)setHeight(true)
   }
   if(inBar)stopBar.querySelector('.deviceHere,.useGPS')?.focus({preventScroll:true})
   if(pin)(symbols.get(pin)||view).focus({preventScroll:true})
   if(index>=0){
    const next=body.querySelectorAll(targets)[index]
    const target=next?.textContent===title?next:grip
    target.focus({preventScroll:true})
   }
   body.scrollTop=before
  }finally{updatingPosition=false}
 }
 pins();list()
 return {plot,notify,select:p=>open(p)}
}
})()
