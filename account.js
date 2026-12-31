// Same-origin group mode. Only the Worker can establish a signed-in identity.
// Never merge the local profile picker, demo tasks or saved stops with a session.
window.favorAccount=(()=>{
 let me=null,ids=[],profiles=new Map(),configured=false,busy=false
 const feedPages=['Tasks','Groups','Group','Vault','Profile']
 const html=value=>groupText(value)
 const button=(text,method,style='vLink')=>btn(text,'favorAccount.'+method,style)
 const errorSlot='<p role="alert" class="accountError"></p>'
 const connectionError='Cannot reach Favor. Check your connection and refresh before retrying.'
 async function request(path,body,keepalive=false){
  const headers={Accept:'application/json'}
  if(me)headers['X-Favor-User']=String(me.id)
  if(body)headers['Content-Type']='application/json'
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000)
  try{
   const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers,
    body:body?JSON.stringify(body):undefined,credentials:'same-origin',cache:'no-store',
    keepalive,redirect:'error',signal:controller.signal})
   const json=r.headers.get('Content-Type')?.includes('application/json')
   if(path==='session'&&(r.status===404||r.ok&&!json))return {configured:false}
   if(r.status===401){location.replace('/');throw Error('Session expired.')}
   if(!json)throw Error(connectionError)
   const data=await r.json()
   if(!r.ok)throw Error(data.error||connectionError)
   return data
  }catch(e){
   throw Error(e instanceof TypeError||e.name==='AbortError'||e.name==='SyntaxError'?connectionError:e.message)
  }finally{clearTimeout(timer)}
 }
 // Prevent two submissions and leave form contents available after a refusal.
 async function run(fn){
  if(busy)return
  busy=true
  const target=root.querySelector('dialog[open]')||root
  target.setAttribute('aria-busy','true')
  try{await fn()}
  catch(e){
   const slot=root.querySelector('dialog[open] .accountError,.accountGate .accountError')||root.querySelector('section>aside')
   if(slot){slot.textContent=e.message;slot.scrollIntoView({block:'nearest'})}
  }finally{busy=false;target.removeAttribute('aria-busy')}
 }
 function gate(note=''){
  root.innerHTML=`<div class="accountGate"><div>
    <img src="${favorPhone.ember()?'./circle-ember.svg':'./circle.svg'}" width="278" height="138" alt="">
    <h1>favor</h1>
    ${configured?'<small>Sign in or create an account</small>':''}
    ${configured?button('Continue with Google','login()','googleLogin'):button('Retry connection','boot()','primary')}
    ${errorSlot}
    ${btn('Explore demo','startDemo()','vLink')}
   </div></div>`
  root.querySelector('.accountError').textContent=note
  window.wireBits?.()
 }
 async function boot(){
  try{
   const session=await request('session')
   configured=session.configured===true
   if(!configured){startDemo();return}
   const failed=new URLSearchParams(location.search).get('signin')==='failed'
   if(failed)history.replaceState(null,'','/')
   if(!session.me){gate(failed?'Sign-in was cancelled or unsuccessful. Please try again.':'');return}
   me=session.me
   await sync()
   go(s.groups.length?'Tasks':'Groups')
   if(location.hash==='#group-alerts')favorLive.inbox()
  }catch{
   // A failed request is never a valid signed-in session.
   if(me){me=null;configured=false}
   gate(connectionError)
  }
 }
 function login(){
  run(async()=>{
   const result=await request('auth/google',{})
   const target=new URL(result.url)
   if(target.origin!=='https://accounts.google.com')throw Error('Google sign-in unavailable.')
   location.assign(target.href)
  })
 }
 function logout(){
  run(async()=>{favorLive.reset();await request('logout',{});location.replace('/')})
 }
 addEventListener('pageshow',event=>{if(event.persisted&&(me||configured))location.reload()})
 function demoNotice(){
  return '<article class="accountNote"><strong>Local demo</strong><small>These profiles and favors stay in this browser. '+
   (configured?'Sign in to share new favors with a group.':'Google sign-in and shared groups are unavailable on this preview.')+'</small>'+
   (configured?button('Sign in with Google','login()','googleLogin'):'')+'</article>'
 }
 async function sync(){
  applyState(await request('state'))
 }
 let lastState=''
 function applyState(data){
  lastState=JSON.stringify(data)
  if(data.me.id!==me.id)throw Error('Account changed. Reload to continue.')
  me=data.me
  profiles=new Map(data.members.map(m=>[m.id,m]))
  profiles.set(me.id,me)
  const names=new Map([[me.id,me.name]])
  for(const member of data.members)names.set(member.id,member.name)
  for(const t of data.tasks){
   names.set(t.owner,t.poster)
   if(t.helper!=null)names.set(t.helper,t.helperName)
  }
  ids=[...names.keys()]
  const index=new Map(ids.map((id,i)=>[id,i]))
  people.splice(0,people.length,...names.values())
  if(!s.online)s={online:true,me:0,following:[],live:[],groups:[],tasks:[],pos:[0],pins:[]}
  s.groups=data.groups.map(g=>({...g,owner:index.get(g.owner),
   members:data.members.filter(m=>m.team===g.id).map(m=>index.get(m.id))}))
  // Remap only surviving pins, so revoked group data cannot remain searchable.
  const oldPins=s.pins,remap=new Map(),remote=new Map()
  const visible=new Set(data.tasks.map(t=>t.id))
  s.pins=[]
  for(let i=0;i<oldPins.length;i++){
   const p=oldPins[i]
   if(p.shared&&!visible.has(p.shared))continue
   const id=basePlaces+s.pins.push(p)-1
   remap.set(i+basePlaces,id)
   if(p.shared)remote.set(p.shared,id)
  }
  for(const list of [s.trips,s.savedPlaces])if(list?.[0]){
   list[0]=list[0].map(i=>i<basePlaces?i:remap.get(i)).filter(i=>i!=null)
  }
  s.tasks=data.tasks.map(t=>{
   const place=remote.get(t.id)??basePlaces+s.pins.push({shared:t.id,geo:t.label,lat:t.lat,lng:t.lng})-1
   return {...t,place,groupId:t.team,sharePin:true,done:t.completed!=null,
    owner:index.get(t.owner),helper:t.helper==null?null:index.get(t.helper)}
  })
  restorePins()
  s.pos[0]=s.tasks.find(t=>!t.done)?.place??s.tasks[0]?.place??0
  favorLive.initialize(me)
 }
 // Refresh the feed when the user comes back from another app. Leave
 // maps, dialogs, handover forms and drafts alone during background checks.
 async function onResume(map){
  const refreshMap=()=>map?.isConnected&&page==='Nearby'&&map.querySelector('.sheet[data-state=list]')&&!map.querySelector('#find:focus')
  if(!me||!s.online||busy||document.hidden||(!feedPages.includes(page)&&!refreshMap())||root.querySelector('dialog[open]'))return
  const original=s,screen=page,group=selected
  const previous=lastState
  try{
   const data=await request('state')
   if(busy||document.hidden||screen==='Nearby'&&!refreshMap()||screen!==page||group!==selected||original!==s||previous!==lastState||
      root.querySelector('dialog[open]')||JSON.stringify(data)===lastState)return
   const top=root.querySelector('section').scrollTop
   applyState(data)
   if(refreshMap()){map.updatePosition?.(false);return}
   message='Group updates received'
   render()
   root.querySelector('section').scrollTop=top
  }catch{
   const slot=root.querySelector('section>aside')
   if(slot&&screen===page)slot.textContent='Could not check for updates. Tap Refresh to try again.'
  }
 }
 document.addEventListener('visibilitychange',onResume)
 function refresh(){
  run(async()=>{
   const oldPage=page,id=page==='Handover'?s.tasks[selected]?.id:selected
   await sync()
   go(oldPage,oldPage==='Handover'?s.tasks.findIndex(t=>t.id===id):id,'Up to date')
  })
 }
 async function change(path,body,dest,notice,select=null){
  const flight=path==='favors'?window.foldSend?.(root.querySelector('.compose button.primary')):null
  let result
  try{result=await request(path,body);flight?.finish(true)}
  catch(e){flight?.finish(false);throw e}
  root.querySelector('dialog[open]')?.close()
  try{await sync()}
  catch{location.replace('/');return}
  go(dest,dest==='Group'?select??result.id:dest==='Handover'?s.tasks.findIndex(t=>t.id===select):null,notice)
 }
 function dialog(title,contents){
  return phoneDialog(title,'accountDialog',contents+errorSlot)
 }
 function groupForm(joining){
  const d=dialog(joining?'Join a group':'New group',`<form>
   <label>${joining?'Invitation from a friend':'Group name'}
   <input name="value" required autocomplete="off" autocapitalize="off" spellcheck="false"
    maxlength="${joining?60:48}" placeholder="${joining?'Paste invitation':'e.g. Hostel mates'}"></label>
   <small>${joining?'Members can see your first name.':'Only you can create invitations. New members can see earlier group posts.'}</small>
   <button class="primary">${joining?'Join group':'Create group'}</button></form>`)
  const field=d.querySelector('input')
  field.focus()
  d.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const value=field.value.trim()
   run(()=>joining?change('join',{invite:value},'Group','You joined the group'):
     change('groups',{name:value},'Group','Group created'))
  }
 }
 function members(id){
  if(id==null)return groupForm(false)
  const g=groupFor(s,id)
  if(!g)return
  const rows=g.members.map(i=>{
   const action=i===g.owner?'Creator':i===s.me||g.owner===s.me?
    '<button data-person="'+ids[i]+'">'+(i===s.me?'Leave':'Remove')+'</button>':''
   return '<div class="memberLine">'+favorSettings.avatar(profiles.get(ids[i]))+'<span>'+html(people[i])+' · '+favorSettings.tag(profiles.get(ids[i]))+(i===s.me?' (you)':'')+'</span>'+action+'</div>'
  })
  const d=dialog('Group members',rows.join('')+'<small>Complete active favors before leaving or removing someone. Earlier posts remain in the group.</small>')
  for(const b of d.querySelectorAll('[data-person]'))b.onclick=()=>{
   const person=+b.dataset.person,leaving=person===me.id
   if(!confirm(leaving?'Leave this group?':'Remove this member from the group?'))return
   run(()=>change('groups/'+id+'/remove',{person},leaving?'Groups':'Group',leaving?'You left the group':'Member removed',id))
  }
 }
 function invite(id){
  const d=dialog('Invite a friend','<p>One person can use this invitation in the next 24 hours. It replaces any unused invitation. Send it privately.</p><button class="primary makeInvite">Create invitation</button>')
  const b=d.querySelector('.makeInvite')
  b.onclick=()=>run(async()=>{
   const data=await request('groups/'+id+'/invite',{})
   if(!d.open)return
   b.insertAdjacentHTML('beforebegin','<label>One-use invitation<input readonly autocomplete="off" spellcheck="false"></label>')
   const input=d.querySelector('input')
   input.value=data.invite
   b.textContent='Copy invitation'
   b.onclick=async()=>{
    try{await navigator.clipboard.writeText(input.value);b.textContent='Copied'}
    catch{input.select();d.querySelector('.accountError').textContent='Select and copy the invitation manually.'}
   }
  })
 }
 function compose(){
  if(!s.groups.length)return '<p>Create or join a group to post your first favor.</p>'+btn('Go to groups',"go('Groups')",'primary')
  const group=groupFor(s,composeGroup)
  const choices=s.groups.map(g=>'<option value="'+g.id+'">'+html(g.name)+'</option>').join('')
  return `<form class="compose" onchange="draft(this)" onsubmit="event.preventDefault();favorAccount.post(this)">
   <div>${group?audienceField(group.id):'<label>Post to<select name="audience">'+choices+'</select></label>'}
    <h2>Favor details</h2>${field('job','Favor',jobs)}
    <label>Pin location<select name="place">${placeOptions(selected??s.pos[0])}</select></label>
    ${searchControl()}<div class="pinPreview"></div><div class="draft"></div>
   </div>
   <div><h2>Handover</h2>${field('detail','Meeting instructions',details)}
    ${check('receipt','Confirm a receipt at handover')}${check('form','Confirm the form is complete')}
    <small>Checklist only. No files or access codes.</small>
   </div>
   <footer><div>${check('urgent','Mark as urgent')}
    <small>Group members can see this pin, including members who join later. Pick a public meeting point. Members within 1.5 km can accept.</small>
   </div><button class="primary">Post favor</button></footer></form>`
 }
 function post(form){
  const f=new FormData(form)
  const [label,lat,lng]=places[+f.get('place')]
  const payload={team:+f.get('audience'),job:+f.get('job'),detail:+f.get('detail'),
   urgent:f.has('urgent'),form:f.has('form'),receipt:f.has('receipt'),label:label.slice(0,95),lat,lng}
  run(()=>change('favors',payload,'Group','Posted to your group',payload.team))
 }
 function fix(){
  return new Promise((resolve,reject)=>{
   const fail=()=>reject(Error('Could not read your location. Allow location access and try again.'))
   if(!navigator.geolocation)return fail()
   navigator.geolocation.getCurrentPosition(({coords})=>resolve({
    lat:coords.latitude,lng:coords.longitude,accuracy:coords.accuracy
   }),fail,{enableHighAccuracy:true,maximumAge:0,timeout:15000})
  })
 }
 function locate(){
  run(async()=>{
   const point=await fix()
   if(page!=='Nearby')return
   devicePositions.set(s,{...point,user:0})
   go('Nearby',null,'Map centered on a single GPS reading')
  })
 }
 function acceptTask(id){
  run(async()=>{
   const point=await fix()
   if(page!=='Handover'||s.tasks[selected]?.id!==id)return
   await change('favors/'+id+'/accept',point,'Handover','Accepted · Ready for handover',id)
  })
 }
 function completeTask(id,form){
  const data=new FormData(form)
  run(()=>change('favors/'+id+'/complete',{receipt:data.has('receipt'),form:data.has('form')},'Tasks','Completed · +1 help point'))
 }
 function remove(t){
  if(!t||t.owner!==s.me)return
  const d=dialog('Delete favor?','<p>This removes the favor for the whole group. Earned points stay. This cannot be undone.</p><button class="danger confirmDelete">Delete favor</button>')
  d.querySelector('.confirmDelete').onclick=()=>run(()=>change('favors/'+t.id+'/delete',{},'Group','Favor deleted',t.team))
 }
 function handover(t){
  const [place,lat,lng]=places[t.place]
  const mine=t.owner===s.me,helping=t.helper===s.me
  const confirm=(key,label)=>t[key]?check(key,label).replace('type="checkbox"','required type="checkbox"'):''
  const action=t.done?'<strong>Completed with '+html(people[t.helper])+'</strong>':
   mine?'<p>'+(t.helper==null?'Waiting for a helper.':html(people[t.helper])+' is helping.')+'</p>':
   helping?`<form onsubmit="event.preventDefault();favorAccount.completeTask(${t.id},this)">
    ${confirm('receipt','Receipt handed over')}${confirm('form','Form completed')}
    <button class="primary">Complete favor</button></form>`:
   '<p>Accepting sends one GPS reading to Favor to check the 1.5 km limit. We don’t save it or share it with the group.</p>'+
     button('Check distance &amp; accept','acceptTask('+t.id+')','primary')
  return `<div class="accountHand">
   ${groupTag(t)}<h2>${jobs[t.job]} · ${mine?'You':html(people[t.owner])}</h2>
   <strong>${html(place)}</strong><small>${pinText(t.place)}</small>
   <div class="map"></div>${favorPhone.directions(lat,lng)}
   <article><h2>Meeting instructions</h2><p>${t.detail==null?'Visible after you accept.':details[t.detail]}</p>
   <small>${[t.receipt?'Receipt required':'',t.form?'Form required':''].filter(Boolean).join(' · ')||'No paperwork'} · No file uploads</small>
   ${action}</article>
   ${mine?button('Delete favor','remove(s.tasks[selected])','deleteFavor'):''}
   ${btn('Back to group',"go('Group',"+t.team+")",'vLink')}</div>`
 }
 function screen(active){
  switch(page){
   case 'Nearby':return mapScreen()
   case 'Tasks':return taskSections()+btn('+ New favor',"go('New favor')",'primary taskAdd')+taskBoard(active)
   case 'Groups':return taskSections()+groupsScreen()
   case 'Group':return groupRoom(groupFor(s,selected))
   case 'New favor':return compose()
   case 'Handover':return handover(s.tasks[selected])
   case 'Vault':return '<p>Meeting notes and handover checklists for accepted favors.</p><div data-animated-list>'+
     (active.filter(t=>!t.done&&t.helper!=null).map(card).join('')||'<p>No active handovers.</p>')+'</div>'
   case 'Profile':return `<div class="accountProfile">
    <article class="identityPanel" data-spotlight><div class="whoLine">${favorSettings.avatar(me)}
    <div><div class="vKicker">Signed in with Google</div><h2>${html(me.name)}</h2><span class="userTag">${favorSettings.tag(me)}</span></div></div>
    <p>${groupCount(me.points,'help point')} · ${me.received} received</p>
    <div class="controlPair"><button class="primary openSettings" onclick="favorSettings.open()">Settings</button><button class="secondary editAccount" onclick="favorSettings.open('account')">Edit profile</button></div></article>
    <article><h2>Group sharing</h2>
    ${favorSettings.summary()}
    <div class="controlPair"><button class="vLink" onclick="favorSettings.open('privacy')">Location &amp; Privacy</button>
    ${btn('My groups ↗',"go('Groups')",'vLink')}</div></article>
    ${favorPhone.preferences()}
    ${button('Sign out','logout()','secondary')}
    <h2>Completed in your groups</h2>${active.filter(t=>t.done).map(card).join('')||'<p>No completed favors yet.</p>'}</div>`
   default:return ''
  }
 }
 function header(){
  return '<div class="headTools accountTools">'+(page==='New favor'?'':'<button class="refreshGroups" aria-label="Refresh" onclick="favorAccount.refresh()">↻</button>')+
   (page==='Nearby'?favorLive.control():'')+favorLive.bell()+
   btn(html(me.name),"go('Profile')",'signedName')+'</div>'
 }
 return {request,sync,onResume,get me(){return me},get busy(){return busy},person:i=>profiles.get(ids[i]),id:i=>ids[i],boot,login,logout,demoNotice,screen,header,join:()=>groupForm(true),members,invite,
  locate,refresh,post,acceptTask,completeTask,remove}
})()
