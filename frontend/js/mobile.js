// Browser-only capabilities for the local Favor demo. Request access only
// from an explicit tap. Keep sensor data separate from the saved demo record.
function persistMobile(){
 if(s.online)return
 try{localStorage.setItem(key,JSON.stringify(s))}catch{volatile=true}
}
function phoneDialog(title,cls,contents){
 const d=document.createElement('dialog')
 d.className='phoneDialog '+cls
 d.setAttribute('aria-labelledby',cls+'Title')
 d.innerHTML='<div class="dialogtop"><h2 id="'+cls+'Title">'+title+'</h2><button aria-label="Close">×</button></div>'+contents
 root.append(d)
 d.querySelector('button').onclick=()=>d.close()
 d.onclose=()=>d.remove()
 d.showModal()
 window.bitsSheet?.(d,14)
 return d
}
function confirmDelete(index){
 if(s.online)return favorAccount.remove(s.tasks[index])
 const t=s.tasks[index]
 if(!t||t.owner!==s.me||!canViewFavor(s,t))return
 const warning=t.done?'The completion log will lose this entry. Help points and streaks stay.':
  t.helper!==null?people[t.helper]+' has accepted. Their handover will close and they’ll see a cancellation alert.':
  'This removes the request from the map and everyone’s task list.'
 const d=phoneDialog('Delete favor?','deleteDialog','<p><strong>'+jobs[t.job]+'</strong><small>'+groupText(places[t.place][0])+'</small></p><p>'+warning+' This can’t be undone.</p><div class="decision"><button class="secondary keep">Keep favor</button><button class="danger confirmDelete">Delete favor</button></div>')
 d.querySelector('.keep').onclick=()=>d.close()
 d.querySelector('.keep').focus()
 d.querySelector('.confirmDelete').onclick=()=>{
  d.close()
  if(!deleteFavor(s,t))return
  if(t.groupId!=null)go('Group',t.groupId,'Favor deleted')
  else go('Tasks',null,'Favor deleted')
 }
}
function activity(){
 const rows=[]
 for(const t of s.tasks){
  const event=t.events?.[s.me]
  if(!event||!canViewFavor(s,t))continue
  if(event.type==='nearby'&&(s.ghost?.[s.me]||!canAccept(s,t)))continue
  rows.push({t,event})
 }
 const cancelled=s.cancellations?.[s.me]
 if(cancelled)rows.push({event:cancelled})
 return rows.sort((a,b)=>b.event.at-a.event.at)
}
function alertBell(){
 const count=activity().filter(r=>!r.event.read).length
 return '<button class="alertBell" aria-label="Alerts and location'+(count?', '+count+' unread':'')+'" onclick="openUpdates()">'+icon('Bell')+(count?'<span>'+Math.min(count,99)+'</span>':'')+'</button>'
}
function refreshBell(){
 const b=root.querySelector?.('.alertBell')
 if(!b)return
 const n=activity().filter(r=>!r.event.read).length
 b.setAttribute('aria-label','Alerts and location'+(n?', '+n+' unread':''))
 b.innerHTML=icon('Bell')+(n?'<span>'+Math.min(n,99)+'</span>':'')
}
function activityRow({event,t}){
 const when=new Date(event.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 if(!t)return '<li>A favor you accepted was cancelled.<small>'+when+'</small></li>'
 const title={posted:people[t.owner]+' posted a favor',nearby:'A favor is nearby',accepted:people[t.helper]+' accepted',completed:people[t.helper]+' completed your favor'}[event.type]
 return '<li><button class="activityRow" onclick="go(\'Handover\','+s.tasks.indexOf(t)+')"><strong>'+title+'</strong><small>'+jobs[t.job]+' · '+groupText(places[t.place][0])+'</small>'+groupTag(t)+'<small>'+when+'</small></button></li>'
}
let notificationWorker
async function showDeviceAlert(body){
 const options={body,tag:'favor-local',icon:'./post.svg'}
 if(navigator.serviceWorker){
  try{
   notificationWorker??=navigator.serviceWorker.register('./alerts-worker.js').then(()=>navigator.serviceWorker.ready)
   const registration=await notificationWorker
   await registration.showNotification('Favor',options)
   return
  }catch{notificationWorker=null}
 }
 const n=new Notification('Favor',options)
 n.onclick=()=>{window.focus();n.close();if(!root.querySelector('dialog[open]'))openUpdates()}
}
function alertsAllowed(){
 return window.isSecureContext&&'Notification' in window&&Notification.permission==='granted'
}
async function deliverAlerts(){
 if(!s.alerts?.[s.me]||!alertsAllowed())return
 const pending=activity().filter(({event})=>!event.notified&&!event.read)
 if(!pending.length)return
 for(const {event} of pending)event.notified=true
 persistMobile()
 try{
  await showDeviceAlert(pending.some(r=>r.event.type==='nearby')?'There’s a favor nearby.':'You have a favor update. Open Favor to view it.')
 }catch{notifyStatus('Device alert unavailable. See the bell for updates.')}
}
function notifyStatus(message){
 const section=root.querySelector('section')
 if(section?.mapNotify)section.mapNotify(message)
 else if(section?.querySelector('aside'))section.querySelector('aside').textContent=message
}
function notificationControl(d){
 const button=d.querySelector('.toggleAlerts'),note=d.querySelector('.alertStatus')
 const supported=window.isSecureContext&&'Notification' in window&&typeof Notification.requestPermission==='function'
 const enabled=!!s.alerts?.[s.me]&&alertsAllowed()
 button.textContent=enabled?'Turn off device alerts':'Enable device alerts'
 button.setAttribute('aria-pressed',String(enabled))
 button.disabled=!supported||Notification.permission==='denied'
 note.textContent=!supported?'Device alerts need a supported browser and HTTPS or localhost. In-app alerts still work.':
  Notification.permission==='denied'?'Notifications are blocked in this browser. Your updates stay here.':
  'For this profile while Favor is open. No push alerts when closed.'
 button.onclick=async()=>{
  const who=s.me
  button.disabled=true
  try{
   if(!enabled&&!alertsAllowed()&&await Notification.requestPermission()!=='granted'){
    notificationControl(d)
    note.textContent='Notifications were not allowed. Your updates stay here.'
    return
   }
   if(who!==s.me||!d.open)return
   if(!enabled)await showDeviceAlert('Device alerts are on while Favor is open.')
   if(who!==s.me)return
   ;(s.alerts??={})[who]=!enabled
   persistMobile()
   notificationControl(d)
   note.textContent=enabled?'Device alerts off. In-app updates stay on.':'Device alerts on for '+people[who]+' while Favor is open.'
  }catch{note.textContent='Couldn’t show a device alert. In-app updates still work.'}
  finally{button.disabled=Notification.permission==='denied'}
 }
}
function openUpdates(locationFirst=false){
 if(s.online)return
 const rows=activity()
 const updates='<div class="phoneBlock"><h3>Notifications</h3><button class="secondary toggleAlerts"></button><small class="alertStatus" role="status"></small></div>'
 const location='<div class="phoneBlock deviceBlock"><h3>My location</h3><p class="sensorStatus" role="status"></p><button class="primary toggleDevice"></button><small class="sensorNote"></small></div>'
 const d=phoneDialog('Location & alerts','updateDialog',
  (locationFirst?location+updates:updates+location)+'<h3>Recent updates · '+people[s.me]+'</h3><ul class="events" data-animated-list>'+(rows.map(activityRow).join('')||'<li>New favors and handover updates will appear here.</li>')+'</ul>')
 for(const {event} of rows)event.read=true
 persistMobile()
 notificationControl(d)
 sensorControl(d)
 d.addEventListener('close',refreshBell,{once:true})
 window.wireBits?.(d)
}
const recentPositions=new Map()
const positionTTL=5*60*1000
let tracking=null
function activeShares(){
 return myGroups(s).filter(g=>groupShares(s,g))
}
function sensorControl(d,message){
 if(!d?.open)return
 const fix=currentFix(s),watching=!!tracking
 const btn=d.querySelector('.toggleDevice')
 const possible=window.isSecureContext&&!!navigator.geolocation
 const ghost=!!s.ghost?.[s.me]
 const groups=activeShares()
 d.querySelector('.sensorStatus').textContent=message||(
  ghost?'Ghost mode is on. Leave Ghost in Profile to use your device.':
  !possible?'Location needs a supported browser and HTTPS or localhost.':
  fix?'Using this device · accuracy ±'+fix.accuracy+' m':
  watching?'Finding your location…':'Demo stop · '+places[s.pos[s.me]][0])
 btn.disabled=!watching&&(!possible||ghost)
 btn.textContent=watching?(fix?'Stop using device location':'Cancel location request'):'Use my location'
 btn.onclick=()=>watching?stopDevice():startDevice()
 const share=groups.length?(fix?'Sharing your exact location with ':'If enabled, your exact location goes to ')+groups.map(g=>g.name).join(', ')+'. Anyone here can switch profiles. ':'No group can see your device location. '
 d.querySelector('.sensorNote').textContent=share+'Updates while the app is visible. Group readings expire in 5 min. Map tiles reveal the area to the provider. No GPS history is saved.'
}
function recentFix(user){
 const fix=recentPositions.get(user)
 if(fix&&Date.now()-fix.at<positionTTL)return fix
 recentPositions.delete(user)
 return null
}
function rememberReading(fix){
 recentPositions.set(fix.user,fix)
 const timeout=setTimeout(()=>{
  if(recentPositions.get(fix.user)===fix)recentPositions.delete(fix.user)
 },positionTTL)
 if(tracking){
  clearTimeout(tracking.expire)
  tracking.expire=timeout
 }
}
function clearWatch(){
 if(tracking?.id!=null)navigator.geolocation.clearWatch(tracking.id)
 if(tracking)tracking.id=null
}
function releaseDevice(handoff=false){
 clearWatch()
 tracking=null
 devicePositions.delete(s)
 if(!handoff||!activeShares().length)recentPositions.delete(s.me)
 geoMap.camera=null
}
function resetDevice(){
 releaseDevice()
 recentPositions.clear()
}
function stopDevice(message='Device location off. Using your demo stop.'){
 releaseDevice()
 refreshPosition(message,true)
}
function refreshPosition(message,recenter=false){
 const d=root.querySelector('.updateDialog[open]')
 if(d){
  sensorControl(d,message)
  if(page!=='Nearby'&&!d.dataset.refresh){
   d.dataset.refresh='yes'
   d.addEventListener('close',()=>{if(page!=='Nearby'&&root.querySelector('section'))refreshPosition(null)},{once:true})
  }
 }
 if(page==='Nearby')root.querySelector('section')?.updatePosition?.(recenter)
 else if(['Tasks','Group','Handover','Profile','Privacy'].includes(page)&&!root.querySelector('dialog[open]')){
  // Never replace a running handover, an open dialog or a draft on a GPS tick.
  if(page!=='Handover'||s.tasks[selected]?.helper===null){
   const section=root.querySelector('section')
   const top=section.scrollTop
   const active=[...section.querySelectorAll('button')].indexOf(document.activeElement)
   render()
   const next=root.querySelector('section')
   next.scrollTop=top
   if(active>=0)next.querySelectorAll('button')[active]?.focus({preventScroll:true})
  }
 }
 if(message&&!d)notifyStatus(message)
 refreshBell()
 deliverAlerts()
}
function watchDevice(){
 if(!tracking||document.hidden||tracking.id!=null)return
 const session=tracking,token=session.token={}
 function valid(){return session===tracking&&session.token===token&&!document.hidden&&s.me===session.user}
 function fail(error){
  if(valid())stopDevice(error?.code===1?'Location permission denied. Using the demo stop.':'Device location unavailable. Using the demo stop.')
 }
 try{
  session.id=navigator.geolocation.watchPosition(position=>{
   if(!valid())return
   const {latitude:lat,longitude:lng,accuracy}=position.coords
   if(!inArea(lat,lng)){fail();return}
   const previous=currentFix(s),old=nearby(s)
   const fix={user:s.me,lat,lng,accuracy:Math.round(accuracy),at:Date.now()}
   devicePositions.set(s,fix)
   rememberReading(fix)
   const n=enterRange(s,old)
   if(n)persistMobile()
   if(!previous||n||meters(previous,fix)>5||Date.now()-session.drawn>15000){
    session.drawn=Date.now()
    refreshPosition(n?n+' new nearby favor'+(n>1?'s':''):null,!previous)
   }
  },fail,{enableHighAccuracy:true,maximumAge:15000,timeout:25000})
 }catch{fail()}
}
function startDevice(){
 if(tracking||s.ghost?.[s.me]||!window.isSecureContext||!navigator.geolocation)return
 tracking={user:s.me,id:null}
 sensorControl(root.querySelector('.updateDialog[open]'))
 watchDevice()
}
document.addEventListener?.('visibilitychange',()=>{
 if(!tracking)return
 if(document.hidden){tracking.token=null;clearWatch()}
 else watchDevice()
})
window.addEventListener?.('pagehide',()=>{if(tracking){tracking.token=null;clearWatch()}})
window.addEventListener?.('pageshow',()=>{if(tracking)watchDevice()})

function groupLocationButton(g){
 const shared=groupShares(s,g)
 const n=g.members.filter(i=>i!==s.me&&groupShares(s,g,i)).length
 return '<button class="groupLocation" data-on="'+shared+'" onclick="groupLocation('+g.id+')" aria-label="Group locations. My location is '+(shared?'visible':'hidden')+'">'+icon('Nearby')+'<span>My location · '+(shared?'Visible':'Hidden')+'</span>'+(n?'<b>'+n+' sharing</b>':'')+' ›</button>'
}
function groupLocation(id){
 const g=groupFor(s,id)
 if(!g)return
 const d=phoneDialog('Group locations','groupLocationDialog',
  '<strong class="groupTitle">'+groupText(g.name)+'</strong><button role="switch" class="shareSwitch"><span>Always visible here</span><b></b></button><small class="shareHint"></small><h3>Member locations</h3><ul class="memberPositions"></ul><small>Local demo · Everyone in this browser can switch profiles. Joining a group alone never shares a location.</small>')
 const toggle=d.querySelector('.shareSwitch')
 const list=d.querySelector('ul')
 function update(){
  const ghost=!!s.ghost?.[s.me],on=groupShares(s,g)
  toggle.disabled=ghost
  toggle.setAttribute('aria-checked',String(on))
  toggle.querySelector('b').textContent=on?'On':'Off'
  d.querySelector('.shareHint').textContent=ghost? 'Ghost is on. Leave Ghost mode in Profile to share.':
   (on?'Sharing your demo stop or exact device location with this group.':'Turn on to share your demo stop or exact device location with this group.')+' Device readings expire in 5 minutes. Proximity or Ghost turns off all group sharing.'
  list.replaceChildren()
  for(const i of g.members){
   const li=document.createElement('li')
   li.innerHTML=portrait(i)+'<div><strong>'+(s.me===i?'You':people[i])+'</strong><small></small></div>'
   const info=li.querySelector('small')
   list.append(li)
   if(!groupShares(s,g,i)){info.textContent='Hidden';continue}
   const fix=recentFix(i)
   const [name,lat,lng]=places[s.pos[i]]
   if(!fix&&!inArea(lat,lng)){info.textContent='Stop unavailable';continue}
   info.textContent=fix?'Device · ±'+fix.accuracy+' m · '+new Date(fix.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'Demo · '+name
   const button=document.createElement('button')
   button.className='vLink'
   button.textContent='Map'
   button.setAttribute('aria-label','Show '+people[i]+' on map')
   button.onclick=()=>{
    if(!groupShares(s,g,i)||fix&&!recentFix(i)){update();return}
    const p=recentFix(i)||{lat,lng}
    const map=phoneDialog(people[i]+' · '+(fix?'Device':'Demo stop'),'memberPreview',
     '<p>'+p.lat.toFixed(5)+', '+p.lng.toFixed(5)+'</p><div class="map"></div>')
    geoMap(null,null,16,{host:map,point:p,label:people[i]})
    if(p.at){
     const expire=setTimeout(()=>{map.close();update()},Math.max(0,positionTTL-Date.now()+p.at))
     map.addEventListener('close',()=>clearTimeout(expire),{once:true})
    }
   }
   li.append(button)
  }
 }
 toggle.onclick=()=>{
  if(!setGroupSharing(s,id,!groupShares(s,g)))return
  if(!activeShares().length&&!currentFix(s))recentPositions.delete(s.me)
  persistMobile()
  update()
  const pill=root.querySelector('.privacyQuick')
  if(pill){
   pill.textContent=pill.dataset.mode=privacyMode()
   pill.setAttribute('aria-label','Privacy mode, '+privacyMode()+'. Change mode')
  }
 }
 update()
 d.addEventListener('close',()=>{
  const previous=root.querySelector('.groupLocation')
  if(previous&&page==='Group'&&selected===id){
   previous.outerHTML=groupLocationButton(g)
   root.querySelector('.groupLocation').focus({preventScroll:true})
  }
 },{once:true})
}
if(typeof navigator!=='undefined')navigator.serviceWorker?.addEventListener('message',event=>{
 if(event.data?.type==='favor-alerts'&&!root.querySelector('dialog[open]'))openUpdates()
})
