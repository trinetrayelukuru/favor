const root=document.querySelector('#app'),key='loop.vit.vellore.1'
let composeGroup=null
let s=fresh(),page='Nearby',selected=null,message='',volatile=false
function startDemo(){
 try{s=JSON.parse(localStorage.getItem(key))||s}catch{volatile=true}
 delete s.online
 s.groups??=[]
 restorePins()
 render()
 if(window.location?.hash==='#alerts')openUpdates()
}
window.addEventListener?.('pageshow',()=>{
 const stop=root.querySelector('.location select')
 if(stop)stop.value=String(s.pos[s.me])
})
const paths={
 Bell:'M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7ZM10 20a2.4 2.4 0 0 0 4 0',
 Groups:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a8 5 0 0 1 16 0v1M17 4a4 4 0 0 1 0 8m2 3a5 5 0 0 1 3 5',
 Vault:'M5 10h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 10V7a5 5 0 0 1 10 0v3m-5 4v3',
 Profile:'M16 7.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1',
 Add:'M11 3q1 8 .5 18M3 13q6-2 18-2',
 Layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 Center:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0 M12 1v5M12 18v5M1 12h5M18 12h5 M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 Bookmark:'M6 3h12v18l-6-4-6 4z',
 Route:'M6 6h11a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h10 M14 17l3 3-3 3 M7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 Share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 Nearby:'M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 Tasks:'M3 6l2 2 4-5m3 3h9M3 14l2 2 4-5m3 3h9M4 21h17',
 Friends:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21a8 7 0 0 1 16 0 M17 5q6 3 0 6 M18 14q4 1 4 6',
 Privacy:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6z M8 12l3 3 5-6',
 0:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5V13',
 1:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 2:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h6',
 3:'M5 7h14l2 14H3ZM9 10V6a3 3 0 0 1 6 0v4'}
const icon=n=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`
const opts=(arr,v)=>arr.map((x,i)=>`<option value="${i}" ${i===v?'selected':''}>${x}</option>`).join('')
const btn=(txt,action,c='')=>`<button class="${c}" onclick="${action}">${txt}</button>`
function go(p,t=null,msg='',groupId=null){const prev=page
 if(p==='New favor'&&groupId==null&&prev==='Group')groupId=selected
 if(p==='New favor')window.foldSend?.(document.activeElement,true)
 composeGroup=p==='New favor'?groupId:null
 page=p;selected=t;message=msg;render()
 const section=root.querySelector?.('section')
 if(section){
  const tabs=['Nearby','Tasks','Groups','Group','New favor','Vault','Profile','Friends','Privacy']
  section.className=p==='Handover'?'detail':prev==='Handover'?'return':tabs.indexOf(p)<tabs.indexOf(prev)?'left':'right'
  section.focus({preventScroll:true})
  if(prev!==p)window.bitsPage?.(section)
 }
 root.scrollTo?.(0,0);window.scrollTo(0,0)}
function move(i){
 const old=nearby(s)
 if(currentFix(s)||tracking)releaseDevice()
 s.pos[s.me]=i
 const n=enterRange(s,old)
 go('Nearby',null,n&&window.privacyMode?.()!=='Ghost'?n+' new nearby favor'+(n>1?'s':'')+' within 1.5 km':'Location updated')
}
function searchControl(){
 return '<button type="button" class="searchpin" onclick="pickLocation()"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>'+(geoEnabled()?'Find a city, shop or coordinates':googleEnabled()?'Search Google Maps':'Search places')+'</button>'
}
function map(list){
 const here=s.pos[s.me]
 if(here>=4||list.some(t=>t.place>=4)){
  const known=Number.isFinite(places[here][1])
  return `<div class="map schematic"><div class="spot" style="left:50%;top:50%"><i></i></div>${list.filter((t,j)=>list.findIndex(x=>x.place===t.place)===j).map(t=>{
   const angle=Math.atan2(places[here][1]-places[t.place][1],Math.sin((places[t.place][2]-places[here][2])*Math.PI/180)*57.3*Math.cos(places[here][1]*Math.PI/180))
   const r=distance(s,t)/1500
   return `<div class="spot" style="left:${50+34*r*Math.cos(angle)}%;top:${50+28*r*Math.sin(angle)}%">${btn(icon(t.job),"go('Handover',"+s.tasks.indexOf(t)+")",'pin t'+t.job)}</div>`
  }).join('')}<small>${known?'Approximate demo layout · 1.5 km':'Saved pin unavailable · Change stop'}</small></div>`
 }
 const pins=[...new Set([...list.map(t=>t.place),here])]
 return `<div class="map schematic"><div class="campusLabel">VIT Vellore · Schematic</div>
 ${pins.map(i=>{let [name,,,x,y]=places[i],t=list.find(t=>t.place===i)
 return `<div class="spot" style="left:${x}%;top:${y}%">${i===s.pos[s.me]?'<i></i>':''}${t?btn(icon(t.job),"go('Handover',"+s.tasks.indexOf(t)+")",'pin t'+t.job):''}</div>`}).join('')}
 <small>Simulated map · 1.5 km radius</small></div>`
}
function card(t){
 let d=distance(s,t),status=t.done?'Completed':t.helper!==null?(t.helper===s.me?'Helping':people[t.helper]+' accepted'):t.owner===s.me||s.online&&!currentFix(s)?'Open':d===0?'Here':d<1000?d+' m':(d/1000).toFixed(1)+' km'
 return btn(`<span class="tile t${t.job}">${icon(t.job)}</span><span>${t.urgent&&!t.done?'<span class="urgentFlag">[Urgent]</span>':''}<strong>${jobs[t.job]}</strong><small>${places[t.place][0]} · ${t.owner===s.me?'You':people[t.owner]}</small>${page==='Group'?'':groupTag(t)}</span><b>${status}</b><span class="arrow" aria-hidden="true">›</span>`,"go('Handover',"+s.tasks.indexOf(t)+")",t.urgent&&!t.done?'card urgentCard':'card')
}
const check=(name,label)=>`<label class="check"><input type="checkbox" name="${name}">${label}</label>`
const field=(name,label,arr,v=0)=>`<label>${label}<select name="${name}">${opts(arr,v)}</select></label>`
function pinText(i){
 const [,lat,lon]=places[i]
 return Number.isFinite(lat)?lat.toFixed(6)+', '+lon.toFixed(6):'Unresolved pin'
}
function draft(form,keepZoom=null){
 updateAudience(form)
 const panel=form.querySelector('.pinPreview')
 const index=+form.elements.place.value
 if(panel&&panel.dataset.place!==String(index)){
  panel.dataset.place=index
  panel.innerHTML='<small>Favor pin · '+pinText(index)+'</small>'
  if(panel.ownerDocument||geoEnabled()){
   panel.insertAdjacentHTML('beforeend','<p>Tap to pin, or drag and use the center.</p><div class="map"><small>Map unavailable</small></div>')
   geoMap(index,(point,zoom)=>{
    if(!inArea(point.lat,point.lng)){panel.querySelector('p').textContent='Choose a valid point on the map.';return}
    const i=point.index??rememberPin(point)
    form.elements.place.innerHTML=placeOptions(i)
    const keyboard=panel.contains(document.activeElement)
    draft(form,zoom)
    if(keyboard)panel.querySelector('.geoViewport')?.focus({preventScroll:true})
   },keepZoom)
  }
 }
 const job=+form.elements.job.value,place=+form.elements.place.value
 const summary=form.querySelector('.draft')
 summary.innerHTML=`<span class="tile t${job}">${icon(job)}</span><div><strong>${jobs[job]}</strong><small>${places[place][0]} · ${people[s.me]}</small></div>`
}
function taskSections(){
 return '<div class="taskSections" role="group" aria-label="Task views">'+['Tasks','Groups'].map((name,i)=>
  '<button class="view'+name+'" aria-pressed="'+(page===name)+'" onclick="go(\''+name+'\');root.querySelector(\'.view'+name+'\').focus({preventScroll:true})">'+icon(name)+(i?'Groups <span>'+myGroups(s).length+'</span>':'Favors')+'</button>').join('')+'</div>'
}
function taskBoard(active){
 const shared=s.tasks.filter(t=>t.owner!==s.me&&!t.done&&t.helper===null&&canViewFavor(s,t))
 const feed=(label,items)=>items.length?'<h2>'+label+'</h2>'+items.map(card).join(''):''
 return feed('From groups',shared.filter(t=>t.groupId!=null))+feed('From friends',shared.filter(t=>t.groupId==null))+'<div class="board">'+['Open & in progress','Completed'].map((label,i)=>{
 const group=active.filter(t=>+t.done===i)
 return `<div><h2>${label} <em>${group.length}</em></h2>${group.map(card).join('')||'<p class="empty">'+(i?'Completed favors will appear here.':'Post a favor or accept one nearby.')+'</p>'}</div>`
 }).join('')+'</div>'
}
function createTask(e){
 e.preventDefault()
 let f=new FormData(e.target)
 const audience=f.get('audience')
 const groupId=audience?Number(audience):null
 if((composeGroup!=null&&composeGroup!==groupId)||(groupId!=null&&!groupFor(s,groupId))){
  const alert=root.querySelector('[role=status]')
  alert.className='error';alert.textContent='Check your group membership before posting.'
  return
 }
 const index=+f.get('place')
 if(!visiblePlace(index)||!places[index]||!inArea(places[index][1],places[index][2]))return
 const label=String(f.get('landmark')||'').trim()
 if(label){
  if(!/^[\p{L}\p{M}\s.'’-]{2,55}$/u.test(label))return
  const [,lat,lng]=places[index]
  f.set('place',rememberPin({lat,lng,local:label}))
 }
 s.tasks.unshift({owner:s.me,...(groupId!=null?{groupId}:{}),urgent:f.has('urgent'),sharePin:!f.has('nearOnly'),place:+f.get('place'),job:+f.get('job'),detail:+f.get('detail'),receipt:f.has('receipt'),form:f.has('form'),code:f.has('code'),helper:null,done:false})
 window.foldSend?.(e.target.querySelector?.('.primary'))?.finish(true)
 announcePost(s,s.tasks[0])
 if(groupId!=null){
  go('Group',groupId,f.has('nearOnly')?'Posted for nearby group members':'Posted to the group')
  return
 }
 go('Tasks',null,f.has('nearOnly')?'Posted for nearby mutual friends':'Pin shared with mutual friends in this demo')
}
function resizeDrawer(button){
 const expanded=root.classList.toggle('expanded')
 button.setAttribute('aria-expanded',expanded)
 button.setAttribute('aria-label',expanded?'Show full map':'Expand favor list')
 root.scrollTop=0
}
function steps(t){
 const current=t.done?2:t.helper===null?0:1
 return '<ol class="steps">'+['Accept','Handover','Complete'].map((label,i)=>
  `<li ${i===current?'aria-current="step"':''} class="${i<=current?'reached':''}"><b>${i<current||t.done?'✓':i+1}</b>${label}</li>`).join('')+'</ol>'
}
function handover(t){
 const mine=t.owner===s.me,help=t.helper===s.me,eligible=nearby(s).includes(t)
 return `${steps(t)}<article><span class="tile t${t.job}">${icon(t.job)}</span><h2>${jobs[t.job]}</h2><div class="statusLine">${groupTag(t)}<span>${places[t.place][0]} · ${people[t.owner]}</span>${googleEnabled()&&s.pins?.[t.place-basePlaces]?.id?`<button onclick="pickLocation(${t.place})">View Google pin</button>`:""}
 <p class="stage">${t.done?'Completed by '+people[t.helper]:t.helper===null?'Open':'Accepted by '+people[t.helper]}</p></div>
 <div class="favorLocation"><strong>Favor pin</strong><small>${pinText(t.place)}</small>${window.favorPhone?.directions(places[t.place][1],places[t.place][2])||''}${geoEnabled()?'<div class="map"><small>Map unavailable</small></div>':''}</div>
 ${help&&!t.done&&window.openVault?'<button class="handoverLink" onclick="openVault(selected)">'+icon('Vault')+' Open guided handover</button>':''}<h3>Handover details</h3>${mine||help?details[t.detail]+(t.code?'<p class="sample">Demo collection code <b>[SAMPLE-ONLY]</b></p>':''):'Meeting details appear after acceptance.'}
 <p>${[t.receipt?'Receipt':'',t.form?'Handover form':'',t.code?'Sample code':''].filter(Boolean).join(' · ')||'No paperwork required'}</p>
 ${t.done?(t.received?'Sample receipt attached ✓ ':'')+(t.signed?'Form confirmed ✓':''):help?
 `<form onsubmit="finish(event)">${t.receipt?check('receipt','Attach sample receipt · ₹120'):''}${t.form?check('form','I confirm the item was handed over'):''}<button class="primary">Mark complete</button></form>`:!mine&&t.helper===null&&!eligible?'<p>'+(currentFix(s)?'Get within 1.5 km to accept.':'Move your simulated stop within 1.5 km to accept.')+'</p>':!mine&&t.helper===null?btn('Accept favor',"accept(s,s.tasks[selected]);go('Handover',selected,'Accepted · Ready for handover')",'primary'):''}
 ${mine?btn('Delete favor','confirmDelete('+selected+')','deleteFavor'):''}</article>`+
 (t.groupId!=null?btn('← Back to group',"go('Group',"+t.groupId+")"):btn('Back to '+(mine||help||!eligible?'tasks':'nearby'),"go('"+(mine||help||!eligible?'Tasks':'Nearby')+"')"))
}
function finish(e){
 e.preventDefault()
 const f=new FormData(e.target),t=s.tasks[selected]
 complete(s,t,f.has('receipt'),f.has('form'))
 if(t.done)go('Tasks',null,'Favor completed · +1 help point')
 else {const alert=root.querySelector('[role=status]');alert.className='error';alert.textContent='Complete all required handover items';e.target.querySelector('input:not(:checked)').focus()}
}
function social(a){
 let privacy=page==='Privacy'
 return (privacy?'<article class="notice"><strong>Simulated sharing</strong>Only selected demo stops are shared. Proximity alerts run here when you change stops. All profiles use the same browser storage.</article>':`<div class="bento"><article class="score">${people[a]}’s help score<strong id="points">${s.history[a].reduce((x,y)=>x+y,0)}</strong><small>1 point per favor</small></article><article>Friends<strong>${people.filter((_,i)=>friend(s,a,i)).length}</strong></article><article>Received<strong>${s.history.reduce((sum,row)=>sum+row[a],0)}</strong></article></div><p>Mutual friends can share favors. Unfollowing stops demo sharing both ways.</p>`)+
 people.map((name,b)=>{
 if(a===b)return ''
 let mutual=friend(s,a,b),live=visiblePosition(s,a,b)!==null,pos=visiblePosition(s,b,a)
 if(privacy&&!mutual)return ''
 return `<article data-person="${b}" class="${privacy?'sharing':'contact'}"><div class="who"><span class="avatar t${b}">${name[0]}</span><strong>${name}</strong><small>${privacy?(live?'Can see your demo stop':'Proximity only')+'</small></div>': (mutual?'Mutual friends':follows(s,b,a)?'Follows you':follows(s,a,b)?'Following':'Suggested')+`</small></div><p class="counts"><span>You helped <b>${s.history[a][b]}</b></span><span>They helped <b>${s.history[b][a]}</b></span></p>`+(pos===null?'':'Demo stop · '+places[pos][0])}
 ${btn(privacy?live?'Stop sharing':'Share demo stop':follows(s,a,b)?'Unfollow':'Follow',"changeAccess('"+(privacy?'live':'following')+"',"+b+")",'secondary'+(privacy?live?' quiet':'':follows(s,a,b)?' quiet':''))}</article>`
 }).join('')
}
function changeAccess(key,b){
 toggle(s,key,b)
 if(key==='live'&&s.ghost&&s.live.includes(''+s.me+b))s.ghost[s.me]=false
 render()
 const button=root.querySelector('[data-person="'+b+'"] button')
 button.focus({preventScroll:true})
 button.closest('article').classList.add('changed')
 root.querySelector('[role=status]').textContent=people[b]+' · '+(key==='live'?(visiblePosition(s,s.me,b)!==null?'Demo stop shared':'Demo sharing stopped'):(follows(s,s.me,b)?'Following':'Unfollowed'))
}
function portrait(i){
 return `<span aria-hidden="true" class="portrait t${i}">${people[i][0]}</span>`
}
// Select-only combobox. Focus stays on the chip until a profile is committed.
function wireProfiles(){
 const chip=root.querySelector?.('#profile')
 if(!chip)return
 const box=root.querySelector('#profiles'), rows=[...box.children]
 let cursor=s.me
 function highlight(i){
  cursor=Math.max(0,Math.min(rows.length-1,i))
  box.style.setProperty('--row',cursor)
  rows.forEach((row,j)=>row.classList.toggle('pointed',cursor===j))
  chip.setAttribute('aria-activedescendant',rows[cursor].id)
  rows[cursor].scrollIntoView({block:'nearest'})
 }
 function open(i){
  if(box.hidden)window.bitsDrop?.(box)
  box.hidden=false
  chip.setAttribute('aria-expanded','true')
  highlight(i)
 }
 function close(){
  box.hidden=true
  chip.setAttribute('aria-expanded','false')
  chip.removeAttribute('aria-activedescendant')
 }
 function choose(i){
  close()
  if(i!==s.me){releaseDevice(true);s.me=i;go('Nearby')}
  root.querySelector('#profile').focus({preventScroll:true})
 }
 chip.onclick=()=>{chip.focus({preventScroll:true});box.hidden?open(s.me):close()}
 chip.onblur=close
 chip.onkeydown=e=>{
  if(e.key==='Tab'){close();return}
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const initial=people.findIndex(n=>n[0].toLowerCase()===e.key.toLowerCase())
  switch(e.key){
   case 'Escape':close();break
   case 'Enter':case ' ':box.hidden?open(s.me):choose(cursor);break
   case 'ArrowDown':case 'ArrowUp':
    if(box.hidden)open(s.me)
    else highlight(cursor+(e.key==='ArrowDown'?1:-1))
    break
   case 'Home':open(0);break
   case 'End':open(rows.length-1);break
   default:if(initial<0)return;open(initial)
  }
  e.preventDefault()
 }
 box.onmousedown=e=>e.preventDefault()
 rows.forEach((row,i)=>{
  row.onpointermove=e=>{if(e.pointerType==='mouse'&&cursor!==i)highlight(i)}
  row.onclick=()=>choose(i)
 })
}
document.addEventListener?.('pointerdown',e=>{
 if(!e.target.closest('.picker'))root.querySelector('#profile')?.blur()
})
// SpotlightCard smoothing adapted from David Haz, see REACT-BITS-LICENSE.md.
function enhanceCards(){
 if(typeof matchMedia==='undefined')return
 const motion=matchMedia('(prefers-reduced-motion: no-preference)')
 const points=root.querySelector('#points')
 if(points&&(motion.matches&&!window.favorReduce?.())){
  const total=Number(points.textContent),start=performance.now()
  points.setAttribute('aria-label',String(total))
  requestAnimationFrame(function count(now){
   if(!points.isConnected)return
   const progress=(motion.matches&&!window.favorReduce?.())?Math.min(1,(now-start)/360):1
   points.textContent=Math.round(total*(1-(1-progress)**3))
   if(progress<1)requestAnimationFrame(count)
  })
 }
 if(window.wireBits)return
 root.querySelectorAll('.card,article[data-person]').forEach(card=>{
  let state,tx,ty,frame,last
  function paint(now){
   frame=0
   if(!card.isConnected||!(motion.matches&&!window.favorReduce?.())||!state)return
   const dt=Math.max(0,(now-last)/1000)
   last=now
   const follow=1-Math.exp(-dt/(0.015+0.22*0.18))
   state.x += (tx - state.x) * follow
   state.y += (ty - state.y) * follow
   card.style.setProperty('--light',state.x+'px '+state.y+'px')
   if(Math.hypot(tx-state.x,ty-state.y)>.5)frame=requestAnimationFrame(paint)
  }
  card.onpointermove=e=>{
   if(e.pointerType!=='mouse'||!(motion.matches&&!window.favorReduce?.()))return
   const r=card.getBoundingClientRect()
   tx=e.clientX-r.left;ty=e.clientY-r.top
   if(!state)state={x:tx,y:ty}
   if(!frame){last=performance.now();frame=requestAnimationFrame(paint)}
  }
  card.onpointerleave=()=>{state=null;card.style.removeProperty('--light')}
 })
}
function render(){
 if((page==='Group'&&!groupFor(s,selected))||(page==='New favor'&&composeGroup!=null&&!groupFor(s,composeGroup))){
  page='Groups';selected=composeGroup=null;message='Group unavailable for this profile.'
 }
 if(page==='Handover'&&!canViewFavor(s,s.tasks[selected])){
  page='Tasks';selected=null;message='Favor unavailable for this profile.'
 }
 const heading=page==='Group'?groupText(groupFor(s,selected).name):page==='Groups'?'Tasks':page
 root.classList?.remove('expanded')
 if(!s.online)try{localStorage.setItem(key,JSON.stringify(s))}catch{volatile=true}
 let a=s.me,list=nearby(s),active=s.tasks.filter(t=>(t.owner===a||t.helper===a)&&canViewFavor(s,t))
 let body=s.online?favorAccount.screen(active):page==='Nearby'&&window.mapScreen?window.mapScreen():page==='Nearby'?`<div class="eyebrow">World · Simulated stop</div><label class="location">${icon('Nearby')}<select autocomplete="off" aria-label="Simulate movement" onchange="move(+this.value)">${placeOptions(s.pos[a])}</select></label>${searchControl()}
 ${places.some(p=>!Number.isFinite(p[1]))?'<div class="restore">Unresolved Google pins are excluded from nearby results. '+(googleEnabled()?'<button onclick="resolvePins(this)">Look up saved pins</button>':'Google Maps setup required.')+'</div>':''}
 ${map(list)}<div class="drawer"><div class="drawerhead"><h1>Nearby favors <em>${list.length}</em></h1><button class="expand" aria-label="Expand favor list" aria-expanded="false" onclick="resizeDrawer(this)"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="m4 11 5-5 5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg></button></div>${list.map(card).join('')||'<article>No open favors within 1.5 km. Try another demo stop.</article>'}</div>`:
 page==='Vault'?window.vaultScreen():page==='Profile'?(window.favorAccount?.demoNotice()||'')+'<button class="secondary" onclick="favorSettings.open(\'device\')">Map &amp; controls</button>'+window.profileScreen():
 page==='Groups'?taskSections()+groupsScreen():page==='Group'?groupRoom(groupFor(s,selected)):
 page==='Tasks'?taskSections()+btn('+ New favor',"go('New favor')",'primary taskAdd')+taskBoard(active):
 page==='New favor'?`<form class="compose" onsubmit="createTask(event)" onchange="draft(this)"><div>${audienceField(composeGroup)}<h2>Favor details</h2>${field('job','Favor',jobs)}<label>Pin location<select name="place">${placeOptions(selected??s.pos[a])}</select></label>${searchControl()}<div class="pinPreview"></div><label>Missing shop? Name this pin (optional)<input class="landmark" name="landmark" autocomplete="off" maxlength="55" minlength="2" pattern="[\\p{L}\\p{M} .’'\\-]+" title="Use a public place name with letters and spaces" placeholder="Public shop or stall name"></label><small>Posted names become local, unverified pins. No private details.</small><div class="draft" aria-hidden="true"></div></div><div><h2>Handover</h2>${field('detail','Meeting instructions',details)}${check('receipt','Require sample receipt')}${check('form','Require handover form')}${check('code','Include a sample collection code')}</div><footer><div><small class="audienceHint" aria-live="polite"></small>${check('urgent','Mark as urgent')}${check('nearOnly','Only show within 1.5 km')}<small>Demo only · Never share passwords, PINs or login codes.</small></div><button class="primary">Post favor</button></footer></form>`:
 page==='Handover'?handover(s.tasks[selected]):social(a)
 root.innerHTML=`<header>
 <div class="brand"><svg class="favorMark" width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M16 31C13 28 3 21 3 14a13 13 0 1 1 26 0c0 7-10 14-13 17Zm-7-17 6 6 9-11-2.5-2L15 15l-3.5-3.5Z"/></svg><img src="${window.favorPhone?.ember()?'./ember.svg':'./post.svg'}" alt="" width="42" height="40"><span class="sr">favor</span>${window.favorPaper?.word||''}</div>
 ${s.online?favorAccount.header():`<div class="headTools">${alertBell()}${window.privacyMode?'<button class="privacyQuick" type="button" data-mode="'+privacyMode()+'" aria-label="Privacy mode, '+privacyMode()+'. Change mode" onclick="cyclePrivacy()">'+privacyMode()+'</button>':''}
 <div class="picker">
 <button type="button" id="profile" role="combobox" aria-label="Demo profile, ${people[a]}" aria-expanded="false" aria-controls="profiles" aria-haspopup="listbox">
 ${portrait(a)}<span class="identity"><small>Demo</small>${people[a]}</span>
 <svg width="16" height="16" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
 <div id="profiles" role="listbox" aria-label="Demo profiles" hidden>
 ${people.map((name,i)=>`<div id="person-${i}" role="option" aria-selected="${i===a}">${portrait(i)}${name}${i===a?'<b aria-hidden="true">✓</b>':''}</div>`).join('')}
 </div></div></div>`}</header>
 ${volatile?'<p>Session only · storage unavailable</p>':''}
 <section data-screen="${page}" tabindex="-1" aria-label="${heading}">${page==='Group'?btn('← All groups',"go('Groups')",'vLink groupBack'):''}${page==='Nearby'?'':`<h1>${heading}</h1>`}<aside role="status">${message}</aside>${body}
 ${page==='Privacy'?btn('Reset demo',"if(confirm('Reset all demo profiles and tasks?')){resetDevice();s=fresh();restorePins();go('Nearby')}"):''}</section>
 <nav aria-label="Main">${['Nearby','Tasks','New favor','Vault','Profile'].map(n=>'<button type="button" aria-label="'+(n==='Nearby'?'Map':n)+'" class="'+((page===n||n==='Tasks'&&['Group','Groups'].includes(page)||n==='Profile'&&['Friends','Privacy'].includes(page)||n==='Vault'&&page==='Handover')?'active':'')+'" onclick="go(\''+n+'\')">'+(n==='New favor'?'<span>'+icon('Add')+'</span>':icon(n)+(n==='Nearby'?'Map':n))+'</button>').join('')}</nav>`
 if(page==='Nearby'&&googleEnabled())showDiscoveryMap()
 if(page==='Nearby'&&root.querySelector?.('.map'))geoMap()
 if(page==='Handover'&&(s.online||geoEnabled()))geoMap(s.tasks[selected].place)
 root.querySelector?.('section')?.insertAdjacentHTML('beforeend','<small class="campusCredit">'+(s.online?'Group pins · Check locations before you go':'Demo stops · Approximate landmarks')+'</small>')
 if(!s.online&&page!=='Nearby'&&s.pins?.some(p=>p.geo&&!p.osm))root.querySelector?.('section')?.insertAdjacentHTML('beforeend','<small class="campusCredit">Legacy saved locations · <a href="https://www.geoapify.com/" target="_blank" rel="noopener">Geoapify</a></small>')
 const panel=root.querySelector?.('section')
 if(panel&&window.favorPaper){
  const {art,trail}=window.favorPaper
  if(['Tasks','Groups','Vault','Profile','Friends'].includes(page))panel.querySelector('h1').insertAdjacentHTML('beforeend',art(heading))
  if(page==='Tasks'||page==='Friends')panel.querySelector('.campusCredit')?.insertAdjacentHTML('beforebegin',trail)
  if(page==='Vault')panel.querySelector('.vTasks .vTask:only-child:not(:has(.vHead))')?.insertAdjacentHTML('afterbegin',trail)
 }
 wireProfiles()
 if(!s.online&&root.querySelector)deliverAlerts()
 window.attachLoopTest?.()
 const form=root.querySelector?.(".compose")
 if(form)draft(form)
 window.wireVaultProfile?.()
 window.foldWire?.()
 window.wireBits?.()
 enhanceCards()
 root.querySelectorAll('.card').forEach((card,i)=>card.style.setProperty('--order',i))
 root.querySelector?.('nav .active')?.setAttribute('aria-current','page')
 root.querySelectorAll('.pin').forEach((b,i)=>{
  const t=list.filter((x,j)=>list.findIndex(y=>x.place===y.place)===j)[i]
  b.setAttribute('aria-label',jobs[t.job]+' at '+places[t.place][0])
 })
}
if(window.favorAccount)window.favorAccount.boot()
else startDemo()
