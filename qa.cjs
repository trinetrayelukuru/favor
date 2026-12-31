const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{pathToFileURL}=require('url')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function test(name,exe){
 const dir=fs.mkdtempSync(path.resolve('.qa-'))
 const proc=spawn(exe,['--headless','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'--remote-debugging-port=0','about:blank'],{stdio:'ignore',windowsHide:true})
 const portFile=path.join(dir,'DevToolsActivePort')
 let ws,send,results=[]
 const check=(label,ok,info='')=>results.push({label,ok:!!ok,info})
 try{
 for(let i=0;i<100&&!fs.existsSync(portFile);i++)await wait(100)
 const port=parseInt(fs.readFileSync(portFile,'utf8'))
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl)
 await new Promise(r=>ws.onopen=r)
 let id=0,pending=new Map()
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)pending.get(m.id)(m);if(m.method==='Runtime.exceptionThrown')check('page exception',false,m.params.exceptionDetails.text)}
 send=(method,params={})=>new Promise((r,j)=>{pending.set(++id,m=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));ws.send(JSON.stringify({id,method,params}))})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:'window.loopOfflineQA=true'});await send('Runtime.enable');await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true})
 const js=async expression=>{const m=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(m.exceptionDetails)throw Error(m.result.description);return m.result.value}
 const load=async file=>{await send('Page.navigate',{url:pathToFileURL(path.resolve(file)).href});await wait(400)}
 const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1})
 const key=async (key,code)=>{for(const type of ['rawKeyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code})}
 const tab=()=>key('Tab',9),enter=()=>key('Enter',13)
 await size(390,844)
 for(const value of ['no-preference','reduce']){
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]})
 await load('checks.html')
 const out=await js('document.body.innerText')
 check('browser suite '+value,out.trim()==='PASS reduced='+(value==='reduce'),out.slice(0,60))
 }
 await load('index.html')
 await tab()
 check('first Tab rounded focus',await js("document.activeElement.id==='profile'&&getComputedStyle(document.activeElement).boxShadow!=='none'"),await js('document.activeElement.outerHTML.slice(0,90)'))
 await enter();await key('ArrowDown',40)
 check('arrow preview',await js("document.activeElement.getAttribute('aria-activedescendant')==='person-1'"))
 await key('Escape',27)
 check('Escape retains focus',await js("document.activeElement.id==='profile'&&s.me===0&&document.querySelector('#profiles').hidden"))
 await enter();await key('End',35);await enter()
 check('keyboard commit',await js("s.me===3&&document.activeElement.id==='profile'"))
 await enter();await key('Home',36);await enter()
 await enter();await tab()
 check('Tab exits popup',await js("document.activeElement.matches('.location select')&&document.querySelector('#profiles').hidden"))
 await send('Emulation.setTouchEmulationEnabled',{enabled:true})
 const tap=async selector=>{
 const p=await js("(()=>{const b=document.querySelector("+JSON.stringify(selector)+");b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
 for(const type of ['touchStart','touchEnd'])await send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchStart'?[p]:[]})
 await wait(80)
 }
 await tap('#profile');await tap('#person-1')
 check('touch switch',await js('s.me===1'))
 await tap('nav button:nth-child(3)')
 await tap('[name=receipt]');await tap('[name=form]');await tap('[name=code]');await tap('.primary')
 check('touch create',await js("page==='Tasks'&&s.tasks.length===5&&s.tasks[0].owner===1&&s.tasks[0].code&&s.tasks[0].form&&s.tasks[0].receipt"))
 await tap('#profile');await tap('#person-0')
 await js("move(1)")
 await tap('.card')
 check('hidden before acceptance',await js("page==='Handover'&&!root.innerText.includes('SAMPLE-ONLY')"))
 await tap('.primary')
 check('sample after acceptance',await js("root.innerText.includes('SAMPLE-ONLY')&&s.tasks[0].helper===0"))
 await tap('.primary')
 check('incomplete blocked and focused',await js("document.activeElement.name==='receipt'&&!s.tasks[0].done"))
 await tap('[name=receipt]');await tap('[name=form]');await tap('.primary')
 check('touch completion',await js("s.tasks[0].done&&s.history[0][1]===3"))
 await send('Page.reload');await wait(450)
 check('isolated storage reload',await js("s.tasks.length===5&&s.tasks[0].done&&s.history[0][1]===3"))
 for(const [w,h] of [[320,568],[360,740],[390,844],[430,932],[844,390],[768,1024],[1280,720]]){
 await size(w,h)
 for(const page of ['Nearby','Tasks','New favor','Friends','Privacy','Handover','Popup']){
 await js("go("+JSON.stringify(page==='Popup'?'Nearby':page)+",0)"+(page==='Popup'?";document.querySelector('#profile').click()":""))
 const info=await js(`(()=>{const controls=[...root.querySelectorAll('button,select,input,.check')].filter(x=>x.offsetWidth)
 const clipped=controls.filter(x=>{const r=x.getBoundingClientRect();return r.x<0||r.right>innerWidth+1}).map(x=>x.outerHTML.slice(0,50))
 return {clipped,width:root.scrollWidth-root.clientWidth,motion:document.getAnimations().length}})()`)
 check(w+' '+page+' width/motion',!info.clipped.length&&info.width<=1&&!info.motion,info)
 if(w===390){
 const ax=(await send('Accessibility.getFullAXTree')).nodes.filter(x=>!x.ignored)
 const unnamed=ax.filter(x=>['button','checkbox','combobox','option'].includes(x.role.value)&&!x.name?.value)
 check('AX '+page,!unnamed.length&&ax.some(x=>x.role.value==='heading')&&ax.some(x=>x.role.value==='navigation'),{unnamed:unnamed.length,controls:ax.filter(x=>['button','checkbox','combobox','option'].includes(x.role.value)).map(x=>x.name?.value)})
 }
 }
 }
 await size(320,568)
 await js("s=fresh();restorePins();go('Nearby');document.querySelector('.searchpin').click()")
 check('dialog focus',await js("document.activeElement.matches('dialog input')"))
 await send('Input.insertText',{text:'Annexe'})
 check('offline search',await js("document.querySelectorAll('.matches button').length===1"))
 await enter()
 check('move from search',await js("s.pos[0]===1"))
 await js("go('New favor');document.querySelector('[name=receipt]').click();document.querySelector('.searchpin').click()")
 await send('Input.insertText',{text:'91,190'})
 check('reject invalid coordinates',await js("document.querySelectorAll('.matches button').length===0"))
 await key('Escape',27)
 check('escape returns focus',await js("document.activeElement.matches('.searchpin')&&!document.querySelector('dialog[open]')"),await js('document.activeElement.tagName'))
 await js("document.querySelector('.searchpin').click()")
 await send('Input.insertText',{text:'12.975, 79.161'})
 if(name==='edge'&&process.argv[2]&&!process.argv.includes('--local'))fs.writeFileSync('picker.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
 await enter()
 check('draft preservation',await js("document.querySelector('[name=receipt]').checked&&document.querySelector('[name=place]').value==='13'"))
 await js("document.querySelector('.primary').click()")
 await send('Page.reload');await wait(400)
 check('custom pin reload',await js("s.tasks[0].place===13&&places[13][1]===12.975&&places[13][2]===79.161"))
 await js("s.me=1;go('Nearby')")
 check('custom pin in range',await js("nearby(s).includes(s.tasks[0])"))
 await js("move(4)")
 check('custom pin out of range',await js("!nearby(s).includes(s.tasks[0])"))
 check('offline no external resources',await js("!performance.getEntriesByType('resource').some(r=>r.name.startsWith('http'))"))
 await js(`(()=>{
  s=fresh();restorePins()
  window.geoCalls=[]
  window.Image=function(){
   const img=document.createElement('img')
   Object.defineProperty(img,'src',{set(url){
    geoCalls.push(url)
    setTimeout(()=>window.rejectTiles?img.onerror():img.onload(),10)
   }})
   return img
  }
  window.fetch=async url=>{
   geoCalls.push(url)
   if(url.includes('Limited'))return {ok:false,status:429}
   return {ok:true,json:async()=>({results:[{formatted:'Sample Park, Katpadi',lat:12.975,lon:79.161},{formatted:'Bad',lat:245,lon:0}]})}
  }
  geoEnabled=()=>true
  go('Nearby')
 })()`)
 await wait(150)
 check('Geo mock tile address',await js("geoCalls.some(x=>x.includes('maps.geoapify.com/v1/tile/osm-bright/15/'))"))
 check('Geo map credits',await js("document.querySelectorAll('.geoFrame .geoCredit a').length===3"))
 await js("document.querySelector('.geoViewport').focus()")
 const oldX=await js("document.querySelector('.geoPoint').style.left")
 await key('ArrowRight',39)
 check('Geo keyboard pan',await js("document.querySelector('.geoPoint').style.left")!==oldX)
 await js("document.querySelector('.geoControls button').click()")
 check('Geo zoom',await js("document.querySelector('.geoState').dataset.zoom==='16'"))
 await js("document.querySelector('.geoControls button:last-child').click()")
 check('Geo recenter',await js("document.querySelector('.geoPoint').style.left")===oldX)
 await js("document.querySelector('button.geoPoint').click()")
 check('Geo marker opens task',await js("page==='Handover'"))
 await js("go('New favor');document.querySelector('.searchpin').click()")
 await send('Input.insertText',{text:'Sample Park'})
 await wait(800)
 check('Geo autocomplete and filtering',await js("document.querySelectorAll('.matches button').length===1&&geoCalls.some(u=>u.includes('autocomplete?text=Sample+Park')&&u.includes('filter=rect%3A'))"))
 await key('ArrowDown',40);await enter()
 check('Geo selection in draft',await js("document.querySelector('[name=place]').value==='13'"))
 await js("document.querySelector('.compose .primary').click();s.me=1;go('Nearby')")
 check('Geo posted task visible nearby',await js("nearby(s).includes(s.tasks[0])&&s.pins[0].geo==='Sample Park, Katpadi'"))
 await js("pickLocation()")
 await send('Input.insertText',{text:'Limited'})
 await wait(800)
 check('Geo 429 fallback',await js("document.querySelector('dialog [role=status]').textContent.includes('limit reached')"))
 await js("document.querySelector('dialog').close();window.rejectTiles=true;go('Nearby')")
 await wait(700)
 check('Geo tile error fallback',await js("!document.querySelector('.geoFrame')&&document.querySelector('.map small').textContent.includes('unavailable')"))
 await send('Page.reload');await wait(450)
 check('Geo persisted label offline',await js("places[13][0]==='Sample Park, Katpadi'&&s.tasks[0].place===13"))
 if(process.argv.includes('--local')){
  check('file origin has no control',await js("!document.querySelector('.devSettings')"),await js("({host:location.hostname,ready:document.readyState,app:!!document.querySelector('#profile'),visible:!!document.querySelector('.devSettings')})"))
  await send('Network.enable')
  await send('Network.setBlockedURLs',{urls:['https://*']})
  const mockSource=`
   window.loopOfflineQA=false
   window.mockCount=0
   window.safeRequests=true
   window.fetch=async (url,opt)=>{
    mockCount++
    safeRequests=safeRequests&&!!opt.headers['x-api-key']&&!url.searchParams.has('apiKey')&&opt.redirect==='error'&&opt.cache==='no-store'
    if(url.hostname==='maps.geoapify.com')return new Response(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"></svg>'],{type:'image/svg+xml'}))
    return new Response(JSON.stringify({results:[{formatted:'Sample Market',lat:12.97,lon:79.157}]}))
   }`
  await send('Page.addScriptToEvaluateOnNewDocument',{source:mockSource})
  async function openLocal(url){
   await send('Page.navigate',{url})
   for(let attempt=0;attempt<60;attempt++){
    await wait(100)
    if(await js('location.href==='+JSON.stringify(url)+'&&document.readyState==="complete"&&!!document.querySelector("#profile")').catch(()=>false))break
   }
   if(await js("typeof window.mockCount")!=="number")await js(mockSource+";true")
  }
  await openLocal('http://localhost:8000/')
  check('localhost excluded',await js("location.hostname==='localhost'&&!!document.querySelector('#profile')&&!document.querySelector('.devSettings')"),await js("({host:location.hostname,ready:document.readyState,app:!!document.querySelector('#profile'),visible:!!document.querySelector('.devSettings')})"))
  await openLocal('http://127.0.0.1:8000/')
  check('loopback offline on load',await js("!geoEnabled()&&mockCount===0&&!!document.querySelector('.devSettings')"),await js("({host:location.hostname,ready:document.readyState,app:!!document.querySelector('#profile'),visible:!!document.querySelector('.devSettings')})"))
  await js("document.querySelector('.devSettings').click()")
  check('masked input',await js("document.querySelector('.localTest input').type==='password'&&document.querySelector('.localTest input').autocomplete==='off'"))
  await js("document.querySelector('.localTest input').value='[invalid stand-in]'.replaceAll(' ','-');document.querySelector('#keepLocal').click()")
  check('save clears input and stays offline',await js("!document.querySelector('.localTest input').value&&!geoEnabled()&&mockCount===0&&localStorage.length===2"))
  await openLocal('http://127.0.0.1:8000/index.html')
  await js("document.querySelector('.devSettings').click()")
  check('reload stopped and blank',await js("!document.querySelector('#toggleTest').disabled&&!document.querySelector('.localTest input').value&&!geoEnabled()&&!mockCount"))
  await js("document.querySelector('#toggleTest').click()")
  await wait(320)
  check('tile mock uses header only',await js("mockCount>0&&safeRequests&&!!document.querySelector('.geoLayer img[src^=blob]')"))
  await js("pickLocation()")
  await send('Input.insertText',{text:'Sample'})
  await wait(850)
  check('search mock uses header only',await js("safeRequests&&document.querySelector('.matches').innerText.includes('Sample Market')"))
  await key('Escape',27);await wait(100)
  await js("document.querySelector('.devSettings').click();document.querySelector('#toggleTest').click()")
  check('stop retains saved entry',await js("!geoEnabled()&&localStorage.length===2"))
  await js("document.querySelector('.devSettings').click();document.querySelector('#toggleTest').click();document.querySelector('.devSettings').click();document.querySelector('#removeLocal').click()")
  check('clear active returns offline',await js("!geoEnabled()&&localStorage.length===1&&!!localStorage.getItem('loop.vit.vellore.1')&&!document.querySelector('.geoFrame')"))
  const count=await js('mockCount')
  await wait(500)
  check('clear drops queued requests',await js('mockCount')===count)
 }
 if(name==='edge'&&process.argv[2]&&!process.argv.includes('--local')){
 for(const [w,h,page] of [[1280,800,'Nearby'],[390,844,'Nearby'],[320,690,'Tasks'],[390,844,'Friends'],[390,844,'Privacy'],[390,844,'New favor'],[390,844,'Handover'],[1280,800,'Friends'],[1280,800,'New favor']]){
 await size(w,h)
 await js("s=fresh();restorePins();accept(s,s.tasks[1]);go("+JSON.stringify(page)+",1)")
 if(page==='Nearby')await js("s=fresh();go('Nearby')")
 await wait(70)
 const file=process.argv[2]+'-'+page.replace(' ','')+w+'.png'
 fs.writeFileSync(file,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
 }
 }
 }catch(e){check('interrupted',false,e.stack)}
 finally{
 const failed=results.filter(x=>!x.ok)
 fs.writeFileSync('qa-'+name+'.json',JSON.stringify(results,null,2))
 console.log(name,results.length,'checks',failed.length,'failed',JSON.stringify(failed).slice(0,1400))
 if(ws?.readyState===1){send('Browser.close');await wait(1300);ws.close()}
 if(proc.exitCode!==null&&path.dirname(dir)===process.cwd()&&path.basename(dir).startsWith('.qa-'))fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})
 }
}
if(process.argv[2]==='before')test('edge','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');else Promise.all([test('brave','C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'),test('edge','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),test('chrome','C:/Program Files/Google/Chrome/Application/chrome.exe')])
