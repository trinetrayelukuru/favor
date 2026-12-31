// Included only by index.html. No provider requests until explicit activation.
if(location.origin==='http://127.0.0.1:8000' && window===window.top &&
   ['/', '/index.html'].includes(location.pathname) && mapsConfig.provider==='geoapify'){
 const slot='loop.dev.geoapify'
 const preference=slot+'.active'
 function remember(active){
  try{if(active)localStorage.setItem(preference,'yes');else localStorage.removeItem(preference);return true}catch{return false}
 }
 function resume(){
  if(window.loopOfflineQA)return
  try{if(localStorage.getItem(preference)==='yes'&&read())activate()}catch{}
 }
 let enabled=false
 const read=()=>{try{return localStorage.getItem(slot)}catch{return null}}
 const panel=document.createElement('dialog')
 panel.className='localTest'
 panel.setAttribute('aria-labelledby','testTitle')
 panel.innerHTML=`<div class="dialogtop"><h2 id="testTitle">Geoapify · Local test</h2><button aria-label="Close local test settings">×</button></div>
 <p>Only for this browser on 127.0.0.1:8000. People and scripts with access to this origin can read saved keys. Use a browser key restricted to this origin.</p>
 <label>Geoapify browser key<input type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="256" placeholder="Enter privately on this device"></label>
 <button class="secondary" id="keepLocal">Save locally</button>
 <p role="status"></p>
 <small>Starting sends map requests, searches, hovered points and simulated coordinates to Geoapify and can use credits. Start live maps keeps maps on across reloads in this browser until you stop them or remove the key. Removing the key leaves demo tasks intact.</small>
 <button class="primary" id="toggleTest"></button>
 <button id="removeLocal">Remove saved key</button>`
 document.body.append(panel)
 const input=panel.querySelector('input'),toggle=panel.querySelector('#toggleTest'),remove=panel.querySelector('#removeLocal')
 function update(note=''){
  input.value=''
  const saved=!!read()
  toggle.disabled=!saved
  remove.disabled=!saved
  toggle.textContent=enabled?'Stop live maps':'Start live maps'
  panel.querySelector('[role=status]').textContent=note||(enabled?'Live test active':saved?'Key saved · Test stopped':'Live maps need a browser key')
 }
 function stop(){
  enabled=false
  geoJobs.length=0
  if(window.loopLocal)window.loopLocal.abort.abort()
  window.loopLocal=null
 }
 function close(){input.value='';panel.close()}
 panel.onclose=()=>{input.value=''}
 panel.querySelector('button').onclick=close
 panel.querySelector('#keepLocal').onclick=()=>{
  if(!input.value.trim()||/\s/.test(input.value.trim()))return update('Enter a nonempty key without spaces.')
  try{localStorage.setItem(slot,input.value.trim())}
  catch{return update('Cannot save. Check local storage availability.')}
  stop();remember(false);update('Saved on this origin · Test stopped')
  render()
  toggle.focus()
 }
 remove.onclick=()=>{
  stop();remember(false)
  try{localStorage.removeItem(slot);update('Removed · Test stopped')}
  catch{update('Test stopped. Removal failed. Check browser site data.')}
  render();input.focus()
 }
 function activate(){
   enabled=true
   const abort=new AbortController()
   window.loopLocal={abort,request(url,signal){
    const endpoint=new URL(url)
    const allowed=endpoint.origin==='https://api.geoapify.com'&&['/v1/geocode/autocomplete','/v1/geocode/search','/v1/geocode/reverse','/v2/places'].includes(endpoint.pathname)||
     endpoint.origin==='https://maps.geoapify.com'&&/^\/v1\/tile\/(?:osm-bright|dark-matter)\/\d+\/\d+\/\d+\.png$/.test(endpoint.pathname)
    const value=read()
    if(!allowed||!enabled||!value||abort.signal.aborted)return Promise.reject(Error('Unavailable'))
    return fetch(endpoint,{signal:signal?AbortSignal.any([abort.signal,signal]):abort.signal,
     headers:{'x-api-key':value},credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'origin'})
   }}
 }
 toggle.onclick=()=>{
  if(enabled)stop()
  else if(read())activate()
  else return update()
  const persisted=remember(enabled)
  close()
  go('Nearby',null,!persisted?'Map preference could not be saved':enabled?'Live maps on · Locations simulated':'Live maps stopped')

 }
 window.addEventListener('storage',e=>{
  if(e.key===slot||e.key===null||(e.key===preference&&!e.newValue)){
   const running=enabled
   stop();update()
   if(running)go('Nearby',null,'Local test stopped · Saved key changed')
  }
 })
 window.addEventListener('pagehide',()=>{stop();close()})
 window.addEventListener('pageshow',e=>{if(e.persisted){resume();render()}})
 resume()
 window.openMapSettings=()=>{update();panel.showModal()}
 window.attachLoopTest=()=>{
  const section=root.querySelector('section')
  if(page!=='Nearby'&&page!=='Privacy')return
  const open=document.createElement('button')
  open.className='devSettings'
  open.textContent=enabled?'Live maps on · Manage':'Set up live maps'
  open.onclick=window.openMapSettings
  section.append(open)
 }
}
