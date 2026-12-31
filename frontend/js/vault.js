// Local simulation. No credential input, code generation or secure storage.
const vaultSessions=new WeakMap()
const sampleDeadlines=new WeakMap()
let vaultClock
function privacyMode(){
 if(activeShares().length||people.some((_,b)=>friend(s,s.me,b)&&s.live.includes(''+s.me+b)))return 'Live'
 return s.ghost?.[s.me]?'Ghost':'Proximity'
}
function cyclePrivacy(){
 choosePrivacy({Live:'Proximity',Proximity:'Ghost',Ghost:'Live'}[privacyMode()])
}
function choosePrivacy(mode){
 const a=s.me,prev=document.activeElement
 const commit=ids=>{
  if(a!==s.me)return
  s.live=s.live.filter(id=>!id.startsWith(String(a))).concat(ids.map(b=>''+a+b))
  s.ghost??={}
  s.ghost[a]=mode==='Ghost'
  if(mode!=='Live'){
   hideFromGroups(s)
   recentPositions.delete(a)
  }
  if(mode==='Ghost'){
   releaseDevice()
   root.querySelector('section')?.updatePosition?.(true)
   refreshBell()
  }
  const focusKey=prev?.closest?.(".modePicker")
  const pill=root.querySelector('.privacyQuick')
  if(['Privacy','Profile','Friends','Group','Tasks'].includes(page)||page==='Handover'&&s.tasks[selected]?.helper===null||!pill)render()
  else{
   // Keep the current map camera and any unsaved form values intact.
   try{localStorage.setItem(key,JSON.stringify(s))}catch{volatile=true}
   pill.dataset.mode=mode
   pill.textContent=mode
   pill.setAttribute('aria-label','Privacy mode, '+mode+'. Change mode')
  }
  const msg=root.querySelector('section>aside')
  const statusText=mode==='Live'?'Demo stop shared with '+ids.map(i=>people[i]).join(', '):mode==='Ghost'?'Location and nearby alerts paused':'Proximity alerts on · Location hidden'
  if(msg?.parentElement.mapNotify)msg.parentElement.mapNotify(statusText)
  else if(msg)msg.textContent=statusText
  const focus=focusKey?root.querySelector('.modePicker [data-mode="'+mode+'"]'):root.querySelector('[onclick*="cyclePrivacy"]')
  focus?.focus({preventScroll:true})
 }
 if(mode!=='Live'){commit([]);return}
 const targets=people.map((_,i)=>i).filter(i=>i!==a&&friend(s,a,i))
 const dialog=document.createElement('dialog')
 dialog.className='vaultDialog'
 dialog.setAttribute('aria-labelledby','liveTitle')
 dialog.innerHTML=`<div class="vHead"><h2 id="liveTitle">Share my demo stop</h2><button type="button" aria-label="Close sharing settings">×</button></div>
 <p>Selected friends can see your simulated stop when you change it. Friend sharing uses demo stops only. Manage device sharing in each group.</p>
 ${targets.length?`<form>${targets.map(b=>`<label class="check"><input name="friend" type="checkbox" value="${b}" ${s.live.includes(''+a+b)?'checked':''}>${people[b]}</label>`).join('')}
 <p role="alert"></p><button class="primary">Enable live demo</button></form>`:'<p>Follow each other first to share your stop.</p><button class="primary" data-friends>Find friends</button>'}`
 root.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.querySelector('button').onclick=()=>dialog.close()
 const form=dialog.querySelector('form')
 if(form)form.onsubmit=e=>{
  e.preventDefault()
  const ids=new FormData(form).getAll('friend').map(Number).filter(b=>targets.includes(b)&&friend(s,a,b))
  if(!ids.length){form.querySelector('[role=alert]').textContent='Choose at least one friend.';form.querySelector('input').focus();return}
  dialog.close();commit(ids)
 }
 else dialog.querySelector('[data-friends]').onclick=()=>{dialog.close();go('Friends')}
 dialog.showModal()
 window.bitsSheet?.(dialog,18)
}
function privacyChooser(){
 const mode=privacyMode()
 const copy={Live:(activeShares().length?'Location shared with '+activeShares().map(g=>groupText(g.name)).join(', ')+'. Proximity and Ghost switch off group sharing. ':'')+'Approved friends see your demo stop.',Proximity:'Nearby alerts are on. Your location is hidden.',Ghost:'Sharing and nearby alerts paused. Posted favor pins stay visible.'}
 return `<div class="modePicker"><div class="vKicker">Location · ${currentFix(s)?'Device':'Demo stop'}</div><div role="group" aria-label="Location privacy">
 ${['Live','Proximity','Ghost'].map(label=>`<button type="button" data-mode="${label}" aria-pressed="${mode===label}" onclick="choosePrivacy('${label}')">${label}</button>`).join('')}
 </div><p>${copy[mode]}</p></div>`
}
function vaultScreen(){
 const mine=s.tasks.filter(t=>canViewFavor(s,t)&&!t.done&&(t.helper===s.me||t.owner===s.me))
 const active=mine.filter(t=>t.helper!==null)
 const pending=mine.filter(t=>t.helper===null)
 const row=t=>{
  const i=s.tasks.indexOf(t),help=t.helper===s.me
  const needs=[t.receipt?'Receipt':'',t.form?'Form':'',t.code?'Demo pickup tag':''].filter(Boolean)
  return `<article class="vTask" data-spotlight><div class="vHead"><span class="tile t${t.job}">${icon(t.job)}</span><div><strong>${jobs[t.job]}</strong><small>${places[t.place][0]}</small>${groupTag(t)}</div></div>
  <div class="vStatus">${help?'Helping '+people[t.owner]:t.helper===null?(t.groupId==null?'Awaiting a friend':'Waiting for the group'):'Accepted by '+people[t.helper]}</div>
  <p>${needs.join(' · ')||'Meeting notes only'}</p>
  <button type="button" class="${help?'primary':'secondary'}" onclick="${help?'openVault('+i+')':"go('Handover',"+i+")"}">${help?'Open handover':'View request'}</button></article>`
 }
 return `<div class="vScope"><div class="vKicker">Demo handover</div><p>Sample documents and pickup tags only. No private data or real codes.</p>
 <h2>In progress <em>${active.length}</em></h2>
 <div class="vTasks" data-animated-list>${active.map(row).join('')||`<article class="vTask" data-spotlight><strong>No handovers yet</strong><p>Accept a nearby favor to see its notes and checklist here.</p><button class="primary" onclick="go('Nearby')">Find nearby favors</button></article>`}</div>
 ${pending.length?`<h2>Waiting for a helper <em>${pending.length}</em></h2><div class="vTasks" data-animated-list>${pending.map(row).join('')}</div>`:''}
 <button class="vLink" onclick="go('Tasks')">View all tasks ↗</button></div>`
}
// A short-lived visual placeholder only. Closing the dialog keeps the same deadline.
function mountSample(host,t){
 clearInterval(vaultClock)
 if(t.done||t.helper===null||!t.code||![t.helper,t.owner].includes(s.me)){
  host.textContent=t.done?'Demo pickup tag closed':'Demo tag appears after acceptance.'
  return
 }
 if(!sampleDeadlines.has(t))sampleDeadlines.set(t,Date.now()+180000)
 host.classList.add('vSample')
 host.innerHTML='<span>Demo pickup tag</span><b>[SAMPLE-ONLY]</b><span role="timer" aria-label="Time remaining"></span>'
 const timer=host.querySelector('[role=timer]')
 function tick(){
  if(!host.isConnected){clearInterval(vaultClock);return}
  const left=Math.max(0,Math.ceil((sampleDeadlines.get(t)-Date.now())/1000))
  host.classList.toggle('expiring',left<=30)
  timer.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  if(left)return
  clearInterval(vaultClock)
  host.innerHTML='<span role="status">Demo tag expired</span><button type="button">Refresh demo tag</button>'
  host.querySelector('button').onclick=()=>{
   sampleDeadlines.delete(t);mountSample(host,t)
   host.tabIndex=-1;host.focus()
  }
 }
 vaultClock=setInterval(tick,1000)
 tick()
}
function openVault(i){
 const t=s.tasks[i]
 if(!canViewFavor(s,t)||t.done||t.helper!==s.me)return
 const draft=vaultSessions.get(t)||{step:0,receipt:false,form:false}
 vaultSessions.set(t,draft)
 const dialog=document.createElement('dialog')
 dialog.className='vaultDialog'
 dialog.setAttribute('aria-labelledby','vaultTitle')
 root.append(dialog)
 dialog.onclose=()=>{dialog.remove();if(page==='Handover'){clearInterval(vaultClock);const host=root.querySelector('.sample');if(host)mountSample(host,t)}else if(page==='Vault')clearInterval(vaultClock)}
 function display(){
  clearInterval(vaultClock)
  const step=draft.step
  const notes=`<strong>${places[t.place][0]}</strong><p>${details[t.detail]}</p>${t.code?'<div class="vTagSlot"></div><small>Simulated countdown only. Never enter a real code.</small>':''}`
  const checklist=[['receipt',t.receipt,'Attach sample receipt · ₹120'],['form',t.form,'Confirm handover to '+people[t.owner]]].filter(([,required])=>required).map(([name,,label])=>`<label class="check"><input type="checkbox" required name="${name}" ${draft[name]?'checked':''}>${label}</label>`).join('')
  const review=`<strong>Return to ${people[t.owner]}</strong><p>${[t.receipt?'Sample receipt attached':'',t.form?'Form confirmed':''].filter(Boolean).join(' · ')||'No paperwork required.'}</p><p>Completing adds one point to your help score.</p>`
  dialog.innerHTML=`<div class="vHead"><h2 id="vaultTitle" tabindex="-1">${jobs[t.job]}</h2><button aria-label="Close handover">×</button></div>
  <ol class="steps">${['Pickup','Checklist','Review'].map((label,j)=>`<li ${step===j?'aria-current="step"':''} class="${j<=step?'reached':''}"><b>${j<step?'✓':j+1}</b>${label}</li>`).join('')}</ol>
  <form><div class="vStage">${[notes,checklist||'<p>No receipt or form required.</p>',review][step]}</div>
  <div class="vBtns">${step?'<button type="button" data-back>Back</button>':''}<button class="primary">${step===2?'Mark complete':'Continue'}</button></div></form>`
  dialog.querySelector('button').onclick=()=>dialog.close()
  if(t.code&&step===0)mountSample(dialog.querySelector('.vTagSlot'),t)
  if(step)dialog.querySelector('[data-back]').onclick=()=>{draft.step--;display()}
  const form=dialog.querySelector('form')
  form.onchange=e=>{if(['receipt','form'].includes(e.target.name))draft[e.target.name]=e.target.checked}
  form.onsubmit=e=>{
   e.preventDefault()
   if(!canViewFavor(s,t)||t.done||t.helper!==s.me||s.tasks[i]!==t){dialog.close();return}
   if(step<2){draft.step++;display();return}
   complete(s,t,draft.receipt,draft.form)
   if(!t.done){draft.step=1;display();return}
   dialog.close()
   go('Profile',null,'Favor complete · +1 help point')
  }
  if(dialog.open){
   dialog.querySelector('h2').focus()
   window.bitsSheet?.(dialog.querySelector('.vStage'),7)
  }
 }
 display()
 dialog.showModal()
 window.bitsSheet?.(dialog,18)
}
function favorStreak(done){
 const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
 const dates=new Set(done.filter(t=>t.helper===s.me&&Number.isFinite(t.completedAt)).map(t=>day(new Date(t.completedAt))))
 for(const date of s.helpDays?.[s.me]||[])dates.add(day(new Date(date)))
 const today=day(new Date())
 let date=dates.has(today)?today:today-1,count=0
 while(dates.has(date--))count++
 return count
}
function profileScreen(){
 const a=s.me
 const score=s.history[a].reduce((v,n)=>v+n,0)
 const received=s.history.reduce((v,row)=>v+row[a],0)
 const mutual=people.map((_,i)=>i).filter(i=>i!==a&&friend(s,a,i))
 const done=s.tasks.filter(t=>canViewFavor(s,t)&&t.done&&(t.helper===a||t.owner===a)).sort((x,y)=>(y.completedAt||0)-(x.completedAt||0))
 const streak=favorStreak(done)
 const balances=mutual.map(i=>{
  const out=s.history[a][i],incoming=s.history[i][a],net=out-incoming
  return `<li><span class="vAvatar" aria-hidden="true">${people[i][0]}</span><div><strong>${people[i]}</strong><small>Helped ${out} · Received ${incoming}</small></div>
   <div class="vNet"><b>${net>0?'+':''}${net}</b><small>${net>0?'Owed to you':net<0?'You owe':'Even'}</small></div></li>`
 }).join('')
 return `<div class="vScope vProfile"><div>
 <div class="vKicker">${people[a]} · Simulated profile</div>
 <div class="vStats">
  <article data-spotlight class="vScore"><span>Help score</span><strong id="points">${score}</strong><small>1 point per favor</small></article>
  <article data-spotlight>Received<strong>${received}</strong></article>
  <article data-spotlight title="Consecutive days helping since dated records began">Help streak<strong>${streak} ${streak===1?'day':'days'}</strong></article>
 </div>
 <article data-spotlight>${privacyChooser()}<button class="vLink profileDevice" onclick="openUpdates(true)">Location & alerts ↗</button><button class="vLink" onclick="go('Privacy')">Sharing settings ↗</button></article>
 ${window.favorPhone?.preferences()||''}
 </div><div>
 <article data-spotlight><div class="vHead"><h2>Favor balance</h2><button class="vLink" onclick="go('Friends')">Friends ↗</button></div>
 <ul class="vBalances" data-animated-list>${balances||'<li>Follow each other to compare favors.</li>'}</ul></article>
 <h2>Completed log <em>${done.length}</em></h2>
 <div data-animated-list>${done.map(card).join('')||'<p>New completions appear here. Scores include earlier demo favors.</p>'}</div></div></div>`
}
function wireVaultProfile(){
 clearInterval(vaultClock)
 if(!root.querySelector)return
 if(page==='Handover'){
  const host=root.querySelector('.sample')
  if(host)mountSample(host,s.tasks[selected])
 }
 if(page!=='Privacy')return
 const panel=root.querySelector('.notice')
 if(!panel)return
 panel.classList.add('vScope')
 panel.innerHTML=privacyChooser()+'<button class="vLink" onclick="openUpdates(true)">Location & alerts ↗</button><small>Friends see selected demo stops only. Choose device sharing in Tasks → Groups. All profiles use this browser.</small>'
 if(privacyMode()==='Ghost'){
  for(const row of root.querySelectorAll('.sharing')){
   row.querySelector('.who small').textContent='Sharing paused'
   row.querySelector('button').textContent='Go live with '+people[+row.dataset.person]
  }
 }
}
