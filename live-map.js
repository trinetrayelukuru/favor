// Exact friend locations stay in memory and never become saved map pins.
// Group ACLs and the 60 second maximum lifetime are enforced again by the Worker.
window.favorLive=(()=>{
 const interval=15000,ttl=60000
 let settings,stream='',watch=null,fix=null,sent=0,epoch=0,pending=false
 let timer,expiry,initialized=false,peers=[],before=new Map(),near=new Set(),unread=0,history=[],remote=false
 const status=()=>stream?(sent?'Live':'Starting…'):remote?'Other tab live':'Hidden'
 const active=()=>!!stream||remote
 const api=(...args)=>favorAccount.request(...args)
 const control=()=>'<button class="liveStatus" onclick="favorSettings.open(\'privacy\')" aria-label="Location privacy, '+status()+'" data-active="'+active()+'">'+status()+'</button>'
 const bell=()=>'<button class="liveBell" aria-label="Notifications, '+unread+' unread" onclick="favorLive.inbox()">'+icon('Bell')+(unread?'<b>'+unread+'</b>':'')+'</button>'
 function repaint(){
  for(const el of document.querySelectorAll('.liveStatus,[data-live-status]')){
   el.textContent=status();el.dataset.active=active()
   if(el.matches('button'))el.setAttribute('aria-label','Location privacy, '+status())
  }
  const toggle=document.querySelector('.toggleLive')
  if(toggle)toggle.textContent=active()?'Stop sharing':'Start live sharing'
  const el=root.querySelector('.liveBell')
  if(el){
   el.setAttribute('aria-label','Notifications, '+unread+' unread')
   el.querySelector('b')?.remove()
   if(unread)el.insertAdjacentHTML('beforeend','<b>'+unread+'</b>')
  }
 }
 function inbox(){
  unread=0;repaint()
  const d=phoneDialog('Notifications','liveInbox','<div data-animated-list>'+
   (history.map(x=>'<p>'+groupText(x)+'</p>').join('')||'<p>No alerts this session.</p>')+
   '</div><small>Alerts run while Favor is visible.</small><button class="secondary">Notification settings</button>')
  d.querySelector('.secondary').onclick=()=>{d.close();favorSettings.open('notifications')}
 }
 async function notify(message,tag){
  history.unshift(message);history.length=Math.min(history.length,20)
  unread++;repaint()
  tell(message)
  if(!favorSettings.enabled('notices')||window.Notification?.permission!=='granted')return
  try{
   const options={body:'Open Favor to check your group activity.',tag:'favor-'+tag,icon:'./favor-192.png',data:{connected:true}}
   if(navigator.serviceWorker){
    await navigator.serviceWorker.register('./alerts-worker.js')
    const registration=await navigator.serviceWorker.ready
    await registration.showNotification('Favor · '+(tag==='near'?'Nearby activity':'Group update'),options)
   }else new Notification('Favor',options)
  }catch{ /* The in-app entry remains available even without OS support. */ }
 }
 function tell(text){
  const section=root.querySelector('section')
  if(section?.mapNotify){section.mapNotify(text);return}
  const slot=section?.querySelector('aside')
  if(slot){slot.textContent=text;window.bitsDrop?.(slot)}
 }
 const section=()=>root.querySelector('[data-screen=Nearby]')
 function updatePins(changed=false){
  section()?.updateFriends?.(changed)
  const dialog=root.querySelector('.friendCard')
  if(dialog?.open)paintFriend(dialog)
  const directory=root.querySelector('.friendList[open]')
  if(directory){
   const list=positions()
   const rows=[...directory.querySelectorAll('[data-user]')]
   if(list.length!==rows.length||rows.some(row=>!list.some(p=>p.id===+row.dataset.user)))directory.close()
   else for(const row of rows){
    const p=list.find(x=>x.id===+row.dataset.user)
    row.querySelector('small').textContent=favorSettings.tag(p)+' · '+measure(p)
   }
  }
 }
 function positions(){
  return peers.filter(p=>Date.now()<p.until)
 }
 function measure(p){
  const reading=currentFix(s)
  if(!reading)return 'Use GPS to see distance'
  const d=meters(reading,p)
  return d<1000?Math.round(d)+' m away':(d/1000).toFixed(1)+' km away'
 }
 function paintFriend(d){
  const p=positions().find(p=>p.id===Number(d.dataset.person))
  if(!p){d.close();return}
  const area=d.querySelector('.friendDetail')
  const matches=s.tasks.filter(t=>!t.done&&p.teams.includes(t.team)&&t.owner!==s.me&&favorAccount.id(t.owner)===p.id&&
   canViewFavor(s,t)&&meters(p,{lat:t.lat,lng:t.lng})<=1500)
  const signature=[p.photo_rev,p.name,p.handle,...matches.map(t=>t.id)].join('/')
  if(area.dataset.key!==signature){
   area.dataset.key=signature
   area.innerHTML='<div class="whoLine">'+favorSettings.avatar(p)+'<div><strong>'+groupText(p.name)+'</strong><small class="userTag">'+favorSettings.tag(p)+'</small><small class="friendDistance"></small></div></div>'+
    '<h3>Open favors within 1.5 km</h3>'+(matches.map(card).join('')||'<small>No nearby requests.</small>')+
    '<button class="secondary friendCenter">Center on map</button>'
   area.querySelector('.friendCenter').onclick=()=>{d.close();section()?.centerFriend?.(p.id)}
  }
  area.querySelector('.friendDistance').textContent=measure(p)
 }
 function friend(id){
  const d=phoneDialog('Live location','friendCard','<div class="friendDetail"></div>')
  d.dataset.person=id
  paintFriend(d)
 }
 function bind(section,layer,jump){
  const markers=new Map()
  let project,width,height
  function draw(xy,w,h,moving=false){
   project=xy;width=w;height=h
   const list=positions()
   for(const [id,el] of markers)if(!list.some(p=>p.id===id)){el.remove();markers.delete(id)}
   const placed=[]
   for(const p of list){
    let el=markers.get(p.id)
    if(!el){
     el=document.createElement('button')
     el.className='friendPin';el.type='button';el.hidden=true
     el.onclick=()=>friend(p.id)
     layer.append(el);markers.set(p.id,el)
    }
    const label=p.name+' '+favorSettings.tag(p)
    if(el.dataset.key!==label+p.photo_rev){
     el.dataset.key=label+p.photo_rev
     el.innerHTML=favorSettings.avatar(p)
     el.setAttribute('aria-label','Live friend '+label)
    }
    const [x,y]=xy(p)
    if(x<0||x>w||y<0||y>h){el.hidden=true;continue}
    let dx=0
    while(placed.some(([a,b])=>Math.abs(a-x-dx)<50&&Math.abs(b-y)<48))dx=dx<=0?50-dx:-dx
    const left=Math.max(24,Math.min(w-24,x+dx))
    const top=Math.max(24,Math.min(h-24,y-26))
    placed.push([left,y])
    const oldX=parseFloat(el.style.left),oldY=parseFloat(el.style.top)
    const animate=moving&&!el.hidden&&!favorReduce()&&Number.isFinite(oldX)
    el.hidden=false;el.style.left=left+'px';el.style.top=top+'px'
    el.getAnimations().forEach(a=>a.cancel())
    if(animate&&(oldX!==left||oldY!==top))el.animate({translate:[(oldX-left)+'px '+(oldY-top)+'px','0 0']},{duration:440,easing:'cubic-bezier(.22,1,.36,1)'})
   }
   return placed.map(([x,y])=>[x,y-26,25,25])
  }
  section.updateFriends=moving=>{
   if(project)draw(project,width,height,moving)
   const count=section.querySelector('.showFriends')
   if(count)count.textContent=positions().length+' live'
  }
  section.centerFriend=id=>{
   const p=positions().find(p=>p.id===id)
   if(p)jump(p,16)
  }
  return draw
 }
 function directory(){
  const list=positions()
  const d=phoneDialog('Friends on the map','friendList',list.map(p=>'<button class="settingRow" data-user="'+p.id+'">'+favorSettings.avatar(p)+'<span>'+groupText(p.name)+'<small>'+favorSettings.tag(p)+' · '+measure(p)+'</small></span>›</button>').join('')||
   '<p>No one is sharing with you right now.</p>')
  for(const b of d.querySelectorAll('[data-user]'))b.onclick=()=>{
   d.close();section()?.centerFriend?.(+b.dataset.user);friend(+b.dataset.user)
  }
 }
 function alerts(tasks){
  if(!settings.proximity||!fix||Date.now()-fix.at>ttl)return
  const next=new Set()
  let favors=0,friends=0
  for(const task of tasks){
   if(task.helper!=null||task.completed||task.owner===settings.id)continue
   const key='t'+task.id
   if(meters(fix,task)>settings.radius+(near.has(key)?40:0))continue
   next.add(key);if(!near.has(key))favors++
  }
  for(const p of positions()){
   const key='p'+p.id
   if(meters(fix,p)>settings.radius+(near.has(key)?40:0))continue
   next.add(key);if(!near.has(key))friends++
  }
  near=next
  if(friends||favors)notify([favors?groupCount(favors,'favor'):'',friends?groupCount(friends,'friend'):''].filter(Boolean).join(' and ')+' within '+settings.radius+' m','near')
 }
 function requests(tasks){
  const current=new Map(tasks.map(t=>[t.id,t]))
  if(settings.requests){
   const fresh=tasks.filter(t=>!before.has(t.id)&&!t.completed&&t.helper===null&&t.owner!==settings.id)
   if(fresh.length)notify(groupCount(fresh.length,'new group favor'),'requests')
   for(const t of tasks){
    const old=before.get(t.id)
    if(!old||t.owner!==settings.id)continue
    if(!old.completed&&t.completed)notify('A helper completed your favor','completed')
    else if(old.helper==null&&t.helper!=null)notify('A helper accepted your favor','accepted')
   }
  }
  before=current
 }
 function updateFix(p){
  if(!p||Date.now()-p.at>ttl)return
  devicePositions.set(s,{...p,user:0})
  section()?.updatePosition?.(false)
 }
 function stopWatch(){
  if(watch!=null)navigator.geolocation?.clearWatch(watch)
  watch=null
  if(fix&&currentFix(s)?.at===fix.at)devicePositions.delete(s)
  fix=null
 }
 function configure(){
  if(document.hidden||!settings||(!settings.proximity&&!stream)){
   stopWatch();near.clear();return
  }
  if(watch!=null)return
  if(!navigator.geolocation){tell('GPS unavailable in this browser.');return}
  const token=epoch
  watch=navigator.geolocation.watchPosition(pos=>{
   if(token!==epoch||document.hidden||watch==null)return
   const {latitude:lat,longitude:lng,accuracy}=pos.coords
   if(!inArea(lat,lng)||accuracy>500||Date.now()-pos.timestamp>ttl){
    if(stream&&!sent)tell('Waiting for a more accurate location.')
    return
   }
   const prev=fix
   fix={lat,lng,accuracy,at:pos.timestamp||Date.now()}
   if(!prev||meters(prev,fix)>10||Date.now()-(currentFix(s)?.at||0)>10000)updateFix(fix)
   alerts(before.values())
   if(stream&&!sent)publish()
  },()=>{
   if(token!==epoch)return
   const old=stream
   if(old)api('live/stop',{stream:old},true).catch(()=>{})
   stream='';sent=0;stopWatch();repaint()
   const msg='Location unavailable. Check GPS permission and retry.'
   tell(msg)
   const slot=root.querySelector('.settingsNote')
   if(slot)slot.textContent=msg
  },{enableHighAccuracy:true,timeout:20000,maximumAge:5000})
 }
 function paused(){
  epoch++;stream='';sent=0;remote=false;stopWatch();repaint()
  if(!document.hidden&&settings?.proximity)configure()
  if(!document.hidden)section()?.updatePosition?.(false)
 }
 async function stop(){
  const prev=stream
  paused()
  try{await api('live/stop',prev?{stream:prev}:{},true)}
  catch{throw Error('Stop not confirmed. Your last shared fix expires within 60 seconds.')}
 }
 async function start(){
  if(!navigator.geolocation)throw Error('GPS unavailable.')
  if(!s.groups.some(g=>g.members.length>1&&(g.visibility==='everyone'||g.visibility==='custom'&&g.viewers.length)))throw Error('Select people in a group before starting.')
  const token=++epoch
  stopWatch()
  let data
  try{data=await api('live/start',{})}
  catch(error){configure();throw error}
  if(token!==epoch||document.hidden){await api('live/stop',data,true);return}
  stream=data.stream;sent=0;configure();repaint()
 }
 let sending=false
 async function publish(){
  if(sending||!stream||!fix||document.hidden||Date.now()-fix.at>35000)return
  const id=stream
  sending=true
  try{
   await api('live/update',{stream:id,lat:fix.lat,lng:fix.lng,accuracy:fix.accuracy})
   if(stream===id){
    sent=Date.now();remote=false;repaint()
    const slot=root.querySelector('.settingsNote')
    if(slot?.textContent==='Starting…')slot.textContent='Live location is on'
   }
  }catch{
   if(stream===id){stop().catch(()=>{});tell('Sharing paused. Check your connection and audience.')}
  }finally{sending=false}
 }
 function expire(){
  peers=positions()
  updatePins()
  clearTimeout(expiry)
  if(peers.length)expiry=setTimeout(expire,Math.max(5,Math.min(...peers.map(p=>p.until))-Date.now()+5))
 }
 async function poll(){
  if(pending||!initialized||document.hidden||!s.online)return
  pending=true
  try{
   if((stream||settings.proximity)&&watch!=null&&fix&&Date.now()-fix.at>26000){
    const token=epoch
    navigator.geolocation.getCurrentPosition(pos=>{
     const {latitude:lat,longitude:lng,accuracy}=pos.coords
     if(watch==null||document.hidden||token!==epoch||!inArea(lat,lng)||accuracy>500||Date.now()-pos.timestamp>ttl)return
     fix={lat,lng,accuracy,at:pos.timestamp||Date.now()};updateFix(fix);alerts(before.values())
     if(stream)publish()
    },()=>{}, {timeout:10000,maximumAge:0,enableHighAccuracy:true})
   }
   if(fix&&Date.now()-fix.at>ttl){stopWatch();configure();section()?.updatePosition?.(false)}
   if(stream&&sent&&Date.now()-sent>ttl)await stop()
   if(stream&&(!sent||Date.now()-sent>10000))await publish()
   const ts=Date.now()
   const data=await api('live')
   if(document.hidden||!initialized)return
   const visible=new Map()
   for(const p of data.peers){
    const item=visible.get(p.id)||{...p,until:ts+(p.expires-data.now),teams:[]}
    item.teams.push(p.team);visible.set(p.id,item)
   }
   peers=[...visible.values()]
   remote=data.active&&!stream
   clearTimeout(expiry)
   if(peers.length)expiry=setTimeout(expire,Math.max(5,Math.min(...peers.map(p=>p.until))-Date.now()+5))
   repaint();updatePins(true)
   requests(data.tasks);alerts(data.tasks)
   const changed =data.tasks.some(t=>{
    const old=s.tasks.find(x=>t.id===x.id)
    return !old||old.completed!==t.completed||favorAccount.id(old.helper)!==t.helper&&!(old.helper==null&&t.helper==null)
   })||s.tasks.some(t=>!t.completed&&!data.tasks.some(x=>x.id===t.id))
   if(changed&&!favorAccount.busy&&!root.querySelector('dialog[open]')){
    if(page==='Nearby'&&section()?.querySelector('.sheet[data-state=list]')&&!section().querySelector('#find:focus')){
     const screen=section()
     await favorAccount.onResume(screen)
    }else await favorAccount.onResume()
   }
  }catch{if(stream&&sent&&Date.now()-sent>ttl)paused()}
  finally{pending=false}
 }
 function initialize(me){
  const disabled=settings?.proximity&&!me.proximity
  settings=me
  if(initialized){if(disabled)configure();return}
  initialized=true
  before=new Map(s.tasks.map(t=>[t.id,{...t,owner:favorAccount.id(t.owner),helper:t.helper===null?null:favorAccount.id(t.helper)}]))
  timer=setInterval(poll,interval)
  setTimeout(()=>{configure();poll()},0)
 }
 function suspend(){
  if(!initialized)return
  if(stream)stop().catch(()=>{})
  else{epoch++;stopWatch()}
  peers=[];updatePins()
 }
 function reset(){
  settings=null;initialized=false;clearInterval(timer);clearTimeout(expiry)
  epoch++;stream='';stopWatch();peers=[];near.clear()
  before.clear();unread=0;history=[];sent=0;remote=false
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)suspend()
  else if(initialized){configure();poll()}
 })
 window.addEventListener('pagehide',suspend)
 navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='group-alerts'&&initialized&&!root.querySelector('dialog[open]'))inbox()})
 return {bind,initialize,reset,control,active,paused,configure,status,stop,start,bell,inbox,directory,positions,poll}
})()
