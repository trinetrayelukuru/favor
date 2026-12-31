// Phone-specific conveniences with no account or third-party SDK.
;(() => {
 const doc=document.documentElement
 const preference='favor.appearance.v1'
 const ember=()=>doc.dataset.theme==='ember'
 function setTheme(name,save){
  doc.dataset.theme=['paper','ember'].includes(name)?name:'obsidian'
  for(const k of ['sheet','iris'])doc.style.removeProperty('--'+k)
  const palette=doc.dataset.theme==='obsidian'?LoopAssets.obsidianColors:ember()?LoopAssets.emberColors:LoopAssets.colors
  for(const [token,value] of Object.entries(palette))doc.style.setProperty('--'+token,value)
  document.querySelector('meta[name=theme-color]').content=palette.paper
  document.querySelectorAll('.themeChoice').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===doc.dataset.theme)))
  const logo=document.querySelector('.brand img')
  if(logo)logo.src=ember()?'./ember.svg':'./post.svg'
  window.favorSettings?.tint()
  if(save){
   try{localStorage.setItem(preference,doc.dataset.theme)}
   catch{notifyStatus('Theme changed for this visit. Storage is unavailable.')}
  }
 }
 let saved
 try{saved=localStorage.getItem(preference)}catch{}
 setTheme(saved,false)

 let invite=null
 let installed=matchMedia('(display-mode: standalone)').matches
 function installLabel(){
  return installed?'On your home screen':invite?'Install Favor':'Add to home screen'
 }
 function syncInstall(){
  const b=document.querySelector('.installFavor')
  if(b){b.textContent=installLabel();b.disabled=installed}
 }
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  invite=event
  syncInstall()
 })
 window.addEventListener('appinstalled',()=>{
  installed=true
  invite=null
  syncInstall()
 })
 async function requestInstall(){
  if(installed)return
  if(invite){
   const prompt=invite
   invite=null
   try{
    await prompt.prompt()
    const choice=await prompt.userChoice
    syncInstall()
    if(choice.outcome==='accepted')notifyStatus('Install requested. Check your home screen.')
    return
   }catch{syncInstall()}
  }
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  const note=local?'This address only opens on the device running the server. For a different phone, you’ll need a phone-accessible HTTPS address.':
   !window.isSecureContext?'Android installation and location access need a secure HTTPS address.':'If Chrome offers a shortcut instead of installation, you can still launch Favor from that shortcut.'
  phoneDialog('Add to home screen','installHelp',
   '<p>In Chrome on Android, open the browser menu ⋮ and choose <strong>Add to Home screen</strong>. Select <strong>Install</strong> if offered.</p><small>'+note+'</small>')
 }
 function preferences(){
  return `<article class="phonePrefs"><div class="vKicker">Appearance</div>
   <div class="themeChoices" role="group" aria-label="App colors">
    ${['obsidian','ember','paper'].map(n=>'<button class="themeChoice" aria-pressed="'+(n===doc.dataset.theme)+'" data-theme-choice="'+n+'" onclick="favorPhone.setTheme(this.dataset.themeChoice,true)"><i aria-hidden="true"></i>'+(n==='ember'?'Ember':n==='paper'?'Paper':'Obsidian')+'</button>').join('')}
   </div>
   <button class="vLink installFavor" ${installed?'disabled':''} onclick="favorPhone.requestInstall()">${installLabel()}</button></article>`
 }
 // Render a regular external link. The browser only navigates on a user tap.
 function directions(lat,lng){
  if(!inArea(lat,lng))return ''
  const destination=encodeURIComponent(lat.toFixed(6)+','+lng.toFixed(6))
  return '<a class="walkLink" href="https://www.google.com/maps/dir/?api=1&amp;travelmode=walking&amp;destination='+destination+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'+icon('Route')+' Walk there with Google Maps ↗</a>'
 }
 window.favorPhone={ember,setTheme,preferences,requestInstall,directions}
})()
