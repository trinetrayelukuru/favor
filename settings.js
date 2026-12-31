// Signed-in settings. Only the theme, tint and density live in localStorage.
window.favorSettings=(()=>{
 const doc=document.documentElement,storage='favor.look.1'
 let look={}
 try{look=JSON.parse(localStorage.getItem(storage))||{}}catch{}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 window.favorReduce=()=>!!look.reduce||reduced.matches
 function tint(){
  const light=doc.dataset.theme==='paper'
  const color={cyan:light?'#006575':'#22d3ee',iris:light?'#5a4296':'#a7a9ff',coral:light?'#9d2e44':'#fb7185'}[look.tint]
  if(color)doc.style.setProperty('--accent',color)
  doc.dataset.density=look.compact?'compact':'standard'
  doc.dataset.reduce=String(favorReduce())
  if(favorReduce())document.getAnimations?.().forEach(a=>a.cancel())
 }
 reduced.addEventListener?.('change',tint)
 tint()
 // Size the visible window even in browsers that overlay the soft keyboard.
 const view=window.visualViewport
 let queued=0,full=innerHeight,wide=innerWidth
 function resize(){
  if(queued)return
  queued=requestAnimationFrame(()=>{
   queued=0
   if(view?.scale>1.02)return
   const height=Math.round(view?.height||innerHeight)
   const top=Math.round(view?.offsetTop||0)
   const field=document.activeElement
   const editing=field?.matches('input:not([type=checkbox],[type=radio],[type=range],[type=file]),textarea,[contenteditable=true]')
   if(!editing||Math.abs(innerWidth-wide)>60){full=innerHeight;wide=innerWidth}
   const typing=!!editing&&Math.max(innerHeight,full)-height>85
   doc.style.setProperty('--visible-height',height+'px')
   doc.style.setProperty('--visible-top',top+'px')
   doc.classList.toggle('typing',typing)
   if(!typing)return
   // Only the current pane scrolls, never center the whole document.
   const pane=field.closest('dialog,section')
   if(!pane||field.id==='find')return
   const rect=field.getBoundingClientRect(),box=pane.getBoundingClientRect()
   const low=Math.max(top,box.top)+8
   const footer=pane.querySelector('.settingsSave,form>.primary,.compose footer .primary')
   const high=Math.min(top+height,box.bottom,footer?.getBoundingClientRect().top??Infinity)-(pane.matches('dialog:has(.matches)')?115:10)
   if(rect.bottom>high)pane.scrollTop+=Math.min(rect.bottom-high,rect.top-low)
   else if(rect.top<low)pane.scrollTop+=rect.top-low
  })
 }
 for(const target of [window,view])target?.addEventListener('resize',resize)
 view?.addEventListener('scroll',resize)
 // A soft keyboard can collapse between down and click, moving the submit
 // button out from under a finger. Keep the input focused until activation.
 document.addEventListener('mousedown',event=>{
  if(event.button!==0||!doc.classList.contains('typing'))return
  const button=event.target.closest('button')
  if(button&&(button.type==='submit'||button.closest('.matches')))event.preventDefault()
 },true)
 document.addEventListener('focusin',resize)
 document.addEventListener('focusout',()=>requestAnimationFrame(resize))
 resize()
 const labels={ghost:'Ghost / Hidden',everyone:'Everyone in Group',custom:'Custom (Selected People)'}
 const options=value=>Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+v+'</option>').join('')
 const tag=p=>'@'+(p.handle||'member_'+p.id)
 function avatar(p){
  return '<span class="userPhoto" aria-hidden="true">'+groupText(Array.from(p.name||'?')[0].toUpperCase())+
   (p.photo_rev?'<img alt="" src="/api/avatar/'+p.id+'?v='+p.photo_rev+'" onerror="this.remove()">':'')+'</span>'
 }
 function summary(){
  const count=s.groups.filter(g=>g.visibility==='everyone'||g.visibility==='custom'&&g.viewers.length).length
  return '<p>'+groupCount(count,'group')+' selected · '+favorLive.status()+'</p><small>Only while Favor is visible. Nearby alerts can use GPS privately.</small>'
 }
 function groupLink(g){
  return '<button class="privacyLink" onclick="favorSettings.open(\'privacy\','+g.id+')">'+icon('Privacy')+' '+labels[g.visibility]+' ›</button>'
 }
 const row=(key,text,note='')=>'<button type="button" class="settingRow" data-panel="'+key+'"><span>'+text+(note?'<small>'+note+'</small>':'')+'</span>›</button>'
 const submit=label=>'<footer class="settingsSave"><button class="primary" type="submit">'+label+'</button></footer>'
 const switcher=(key,text,yes)=>'<label class="check"><input type="checkbox" name="'+key+'" '+(yes?'checked':'')+'>'+text+'</label>'
 const enabled=name=>look[name]!==false
 const titles={device:'Map & controls',menu:'Settings',account:'Account',appearance:'Appearance',privacy:'Location & Privacy',notifications:'Notifications',audience:'Group visibility'}
 function open(panel='menu',groupId){
  const d=phoneDialog('Settings','userSettings','<div class="settingsBody"></div><p role="status" class="settingsNote"></p>')
  const body=d.querySelector('.settingsBody'),note=d.querySelector('.settingsNote')
  let dirty=false,loading=false,previousPanel
  const say=text=>{
   const footer=body.querySelector('.settingsSave')
   if(footer)footer.prepend(note)
   else d.append(note)
   note.textContent=text
  }
  function show(name,id){
   if(loading)return
   const me=favorAccount.me
   d.querySelector('h2').textContent=titles[name]
   d.append(note);note.textContent=''
   const prev=name==='audience'?'privacy':'menu'
   body.innerHTML=(name==='menu'||!s.online?'':'<button class="vLink settingsBack" data-panel="'+prev+'">← '+titles[prev]+'</button>')+'<div class="settingsPane"></div>'
   const pane=body.lastElementChild
   if(name==='menu')pane.innerHTML=row('account','Account',tag(me))+row('appearance','Appearance','Theme, tint, density and motion')+row('privacy','Location & Privacy',favorLive.status())+row('notifications','Notifications','Proximity and favor requests')+row('device','Map & controls','Markers, labels and send animation')
   if(name==='device'){
    const choices=[['places','Show place markers'],['labels','Show pin labels'],['fold','Fold Send animation']]
    if(s.online)choices.push(['notices','Allow device alerts'])
    pane.innerHTML='<small>Applies immediately on this device.</small>'+choices.map(([id,label])=>switcher(id,label,enabled(id))).join('')+
     '<small>Favor pins remain available. Reduced motion always takes priority.</small>'
    for(const input of pane.querySelectorAll('input')){
     input.setAttribute('role','switch')
     input.onchange=()=>{
      look[input.name]=input.checked
      dirty=true
      try{localStorage.setItem(storage,JSON.stringify(look));say('Saved on this device')}
      catch{say('Changed for this session only')}
     }
    }
   }
   if(name==='account')pane.innerHTML=`<form>
    <div class="photoTools"><div class="previewPhoto">${avatar(me)}</div>
    <div><button type="button" class="choosePhoto">Choose photo</button><input type="file" accept="image/jpeg,image/png,image/webp" hidden>
    <button type="button" class="clearPhoto">Remove</button></div></div>
    <small>Group members can see your name, username and photo.</small>
    <label>Username<input name="handle" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="25" value="${me.handle||''}" placeholder="@username" aria-describedby="handleInfo"></label>
    <small id="handleInfo">3–24 characters. Start with a letter.</small>
    ${summary()}${submit('Save profile')}</form>`
   if(name==='appearance')pane.innerHTML=`<form>${favorPhone.preferences()}
    <label>Accent tint<select name="tint">${['theme','cyan','iris','coral'].map(k=>'<option value="'+k+'" '+(look.tint===k?'selected':'')+'>'+k[0].toUpperCase()+k.slice(1)+'</option>').join('')}</select></label>
    <label>CLI density<select name="density"><option>Standard</option><option ${look.compact?'selected':''}>Compact</option></select></label>
    ${switcher('reduce','Reduce motion',look.reduce)}
    <small>System reduced motion always takes priority.</small>${submit('Save appearance')}</form>`
   if(name==='privacy'){
    pane.innerHTML=`<div class="shareBox"><strong data-live-status>${favorLive.status()}</strong>
     <small>Live shares a precise GPS fix while this tab is visible. Updates expire after 60 seconds. Stopping clears your current fix on the server.</small>
     <button class="toggleLive primary" type="button">${favorLive.active()?'Stop sharing':'Start live sharing'}</button></div>
     <h3>My groups</h3>${s.groups.map(g=>row('audience',groupText(g.name),labels[g.visibility]+(g.visibility==='custom'?' · '+g.viewers.length:''))).join('')||'<p>Create or join a group first.</p>'}
     <form><label>Default for new groups<select name="mode">${options(me.default_mode)}</select></label><small>Custom starts with nobody selected. Existing groups keep their own settings.</small>${submit('Save default')}</form>`
    pane.querySelectorAll('[data-panel]').forEach((b,i)=>b.dataset.group=s.groups[i].id)
    pane.querySelector('.toggleLive').onclick=()=>save(async()=>{
     if(favorLive.active())await favorLive.stop()
     else await favorLive.start()
     return favorLive.status()
    },'privacy')
   }
   if(name==='audience'){
    const g=groupFor(s,id)
    if(!g)return show('privacy')
    pane.innerHTML=`<form><h3>${groupText(g.name)}</h3>
     <label>Who can see me?<select name="mode">${options(g.visibility)}</select></label>
     <div class="viewers">${g.members.filter(i=>i!==s.me).map(i=>{
      const p=favorAccount.person(i)
      return '<label class="check">'+avatar(p)+'<span>'+groupText(p.name)+'<small>'+tag(p)+'</small></span><input type="checkbox" name="viewer" value="'+p.id+'" '+(g.viewers.includes(p.id)?'checked':'')+'></label>'
     }).join('')||'<small>No other members yet.</small>'}</div>
     <small>Everyone includes future members. Ghost hides you in this group. A shared group elsewhere can still grant access. Saving pauses live sharing until you start it again.</small>
     ${submit('Save visibility')}</form>`
    const mode=pane.querySelector('select')
    mode.onchange=()=>pane.querySelector('.viewers').hidden=mode.value!=='custom'
    mode.onchange()
   }
   if(name==='notifications'){
    pane.innerHTML=`<form>${switcher('requests','Favor request alerts',me.requests)}
     ${switcher('proximity','Proximity alerts',me.proximity)}
     <label>Alert radius <output>${me.radius} m</output><input type="range" name="radius" min="100" max="2000" step="100" value="${me.radius}"></label>
     <small>Get alerts for open favors and visible friends while Favor is open. Proximity uses GPS on this device. It never starts sharing.</small>
     <button type="button" class="allowNotices secondary">Enable device alerts</button>
     <small class="permission"></small>${submit('Save notifications')}</form>`
    const slider=pane.querySelector('[type=range]')
    slider.oninput=()=>pane.querySelector('output').textContent=slider.value+' m'
    const enable=pane.querySelector('.allowNotices')
    function permission(){
     const status=window.Notification?.permission
     pane.querySelector('.permission').textContent=status==='granted'?(enabled('notices')?'Device alerts allowed.':'Device alerts off in Map & controls.'):status==='denied'?'Device alerts blocked. In-app alerts still work.':status?'In-app alerts only.':'This browser supports in-app alerts only.'
     enable.hidden=status!=='default'
    }
    permission()
    enable.onclick=async()=>{try{await Notification.requestPermission()}catch{}permission()}
   }
   for(const b of body.querySelectorAll('[data-panel]'))b.onclick=()=>show(b.dataset.panel,+b.dataset.group)
   const form=pane.querySelector('form')
   if(form){
    for(const b of form.querySelectorAll('.phonePrefs button'))b.type='button'
    let picture
    if(name==='account'){
     const input=form.querySelector('[type=file]'),handle=form.elements.handle
     const preview=form.querySelector('.previewPhoto')
     handle.oninput=()=>{
      const h=handle.value.trim().replace(/^@/,'')
      const valid=/^[a-z][a-z0-9_]{2,23}$/i.test(h)&&!/^member_\d+$/i.test(h)
      handle.setAttribute('aria-invalid',String(!valid))
      form.querySelector('#handleInfo').textContent=valid?'@'+h.toLowerCase():'Use 3–24 letters, digits or underscores. Start with a letter.'
      return valid
     }
     form.querySelector('.choosePhoto').onclick=()=>input.click()
     form.querySelector('.clearPhoto').onclick=()=>{input.value='';picture=null;preview.innerHTML=avatar({...me,photo_rev:0})}
     input.onchange=async()=>{
      if(!input.files.length)return
      const saveBtn=form.querySelector('.primary')
      saveBtn.disabled=true
      try{
       const image=await thumbnail(input.files[0])
       if(!input.files.length)return
       picture=image
       preview.innerHTML='<span class="userPhoto"><img alt="Selected photo" src="data:image/jpeg;base64,'+picture+'"></span>'
       say('Photo ready to save')
      }catch{say('Select a JPG, PNG or WebP photo under 10 MB.')}
      finally{saveBtn.disabled=false}
     }
    }
    form.onsubmit=e=>{
     e.preventDefault()
     const data=new FormData(form)
     if(name==='account'&&!form.elements.handle.oninput()&&(data.get('handle')||picture===undefined||me.handle)){form.elements.handle.focus();return}
     save(async()=>{
      if(name==='appearance'){
       look={...look,compact:data.get('density')==='Compact',tint:data.get('tint'),reduce:data.has('reduce')}
       try{localStorage.setItem(storage,JSON.stringify(look))}catch{}
       favorPhone.setTheme(doc.dataset.theme,false)
       return 'Appearance saved'
      }
      if(name==='account')await favorAccount.request('profile',{handle:data.get('handle'),photo:picture})
      if(name==='audience'){
       await favorAccount.request('privacy',{team:id,mode:data.get('mode'),viewers:data.getAll('viewer').map(Number)})
       favorLive.paused()
      }
      if(name==='privacy'||name==='notifications')await favorAccount.request('preferences',{
        defaultMode:data.get('mode')||me.default_mode,radius:Number(data.get('radius')||me.radius),
        requests:name==='notifications'?data.has('requests'):!!me.requests,
        proximity:name==='notifications'?data.has('proximity'):!!me.proximity})
      await favorAccount.sync()
      if(name==='notifications')favorLive.configure()
      return name==='account'?'Profile saved':name==='audience'?'Visibility saved':'Settings saved'
     },name==='audience'?'privacy':name==='account'?'menu':name)
    }
   }
   if(previousPanel&&previousPanel!==name&&!body.inert){
    const next=body.querySelector('[data-panel="'+previousPanel+'"]')||body.querySelector('.settingsBack')
    next?.focus({preventScroll:true})
   }
   previousPanel=name
   d.scrollTop=0
   window.wireBits?.(d)
  }
  async function save(action,next){
   if(loading)return
   loading=true
   body.inert=true
   say('Saving…')
   try{
    const text=await action()
    dirty=true
    loading=false
    if(d.open){show(next);say(text)}
   }catch(e){say(e.message)}
   finally{
    body.inert=false;loading=false
    if(d.open&&!d.contains(document.activeElement))d.querySelector('button').focus({preventScroll:true})
   }
  }
  d.addEventListener('close',()=>{if(dirty&&['Profile','Group','Nearby'].includes(page))render()},{once:true})
  show(groupId?'audience':panel,groupId)
 }
 // Decode, crop and re-encode instead of sending the original file or metadata.
 async function thumbnail(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024)throw Error()
  const image=new Image(),url=URL.createObjectURL(file)
  try{
   image.src=url
   await image.decode()
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=144
   const w=image.naturalWidth,h=image.naturalHeight,n=Math.min(w,h)
   canvas.getContext('2d').drawImage(image,(w-n)/2,(h-n)/2,n,n,0,0,144,144)
   for(const quality of [.85,.65,.45]){
    const data=canvas.toDataURL('image/jpeg',quality).split(',')[1]
    if(data.length<=24576)return data
   }
   throw Error()
  }finally{URL.revokeObjectURL(url)}
 }
 return {enabled,open,avatar,tag,summary,tint,groupLink}
})()
