const fs=require('fs'),path=require('path'),{spawn}=require('child_process')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
module.exports=async function test(name,sizes,scenario,preview=false,world=false,api=null){
 const entry=preview?'favor/index.html':'index.html?build=live-1'
 const ready=preview?'document.querySelectorAll("#windows a").length===4':'typeof go==="function"&&!!document.querySelector("nav,.accountGate")'
 const exe='C:/Program Files/Google/Chrome/Application/chrome.exe'
 const dir=fs.mkdtempSync(path.resolve('.qa-'+name+'-'))
 const proc=spawn('python',['-I','browser-pipe.py',exe,'--headless','--disable-local-storage','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'--remote-debugging-pipe','about:blank'],{stdio:['pipe','pipe','inherit'],windowsHide:true})
 const results=[],pending=new Map()
 const check=(label,ok,info='')=>results.push({label,ok:!!ok,info})
 let id=0,sessionId,buffer=''
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  const seq=++id
  const timeout=setTimeout(()=>{pending.delete(seq);reject(Error(method+' timed out'))},30000)
  pending.set(seq,m=>{clearTimeout(timeout);m.error?reject(Error(m.error.message)):resolve(m.result)})
  proc.stdin.write(JSON.stringify({id:seq,method,params,sessionId:method.startsWith('Browser.')?undefined:sessionId})+'\0')
 })
 const ws={onmessage:({data})=>{
  const m=JSON.parse(data)
  pending.get(m.id)?.(m);pending.delete(m.id)
  if(m.method==='Runtime.exceptionThrown')check('page exception',false,m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)
 }}
 proc.stdout.setEncoding('utf8')
 proc.stdout.on('data',chunk=>{
  const pieces=(buffer+chunk).split('\0')
  buffer=pieces.pop()
  for(const data of pieces)ws.onmessage({data})
 })
 try{
 const {targetInfos}=await send('Target.getTargets')
 const tabId=targetInfos.find(t=>t.type==='page')?.targetId||(await send('Target.createTarget',{url:'about:blank'})).targetId
 sessionId=(await send('Target.attachToTarget',{targetId:tabId,flatten:true})).sessionId
 await send('Page.enable');await send('Runtime.enable');await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true})
 const js=async expression=>{const m=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(m.exceptionDetails)throw Error(m.result.description);return m.result.value}

 const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<900,deviceScaleFactor:1})
 const key=async (key,code)=>{for(const type of ['rawKeyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code})}
 const tab=()=>key('Tab',9),enter=()=>key('Enter',13)
 await send('Network.enable')
 const receive=ws.onmessage
 ws.onmessage=e=>{
  const m=JSON.parse(e.data)
  if(m.method!=='Fetch.requestPaused')return receive(e)
  const {requestId,request}=m.params
  const url=new URL(request.url)
  if(world&&request.method==='GET'&&(url.origin==='https://tiles.openfreemap.org'&&url.pathname.startsWith('/planet')&&!url.search||
   url.origin==='https://photon.komoot.io'&&url.pathname==='/api/'&&['Kyoto','London','Sydney'].includes(url.searchParams.get('q'))&&[...url.searchParams.keys()].every(k=>['q','lang','limit'].includes(k)))){
   return send('Fetch.continueRequest',{requestId})
  }
  if(url.origin!=='http://127.0.0.1:8000'){
   check('blocked other request',false)
   return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'})
  }
  if(url.pathname.startsWith('/api/')){
   const result=api?api(url.pathname,request):Response.json({configured:false})
   return Promise.resolve(result).then(async r=>send('Fetch.fulfillRequest',{requestId,responseCode:r.status,
    responseHeaders:[{name:'Content-Type',value:r.headers.get('Content-Type')||'application/json'}],body:Buffer.from(await r.arrayBuffer()).toString('base64')}))
  }
  const file=url.pathname.slice(1)||'index.html'
  if(!['favor/index.html','favor/app.webmanifest','favor/icon.svg','src/index.css','src/config/assets.js','src/shell.js','config/assets.js','bits.js','explore.js','terminal.css','vault.css','vault.js','loop.svg','loop.webmanifest','index.html','app.js','account.css','account.js','settings.js','live-map.js','mobile-shell.css','surfaces.css','fold-send.js','model.js','locations.js','style.css','paper.css','atlas.css','mobile.js','mobile.css','appearance.js','ember.css','ember.svg','circle-ember.svg','favor-192.png','favor-512.png','alerts-worker.js','groups.js','groups.css','circle.svg','paper.js','post.svg','world.js','world.css'].includes(file)||!fs.existsSync(file))return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'})
  const value=file.endsWith('.png')?'image/png':file.endsWith('webmanifest')?'application/manifest+json':file.endsWith('js')?'application/javascript':file.endsWith('css')?'text/css':file.endsWith('svg')?'image/svg+xml':'text/html'
  send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:value+'; charset=utf-8'}],body:fs.readFileSync(file).toString('base64')})
 }
 await send('Fetch.enable',{patterns:[{urlPattern:'*'}]})
 if(!world)await send('Network.setBlockedURLs',{urls:['https://*']})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"addEventListener('beforeinstallprompt',e=>{if(e.isTrusted){e.preventDefault();e.stopImmediatePropagation()}});window.loopOfflineQA="+(!world)+";const memory=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)}});window.netAttempts=0;if(window.loopOfflineQA){const nativeFetch=window.fetch.bind(window);window.fetch=(url,options)=>{if(String(url).startsWith('/api/'))return nativeFetch(url,options);netAttempts++;throw Error('Stand-ins only')}}"})
 const click=async selector=>{
 const point=await js("(()=>{const el=document.querySelector("+JSON.stringify(selector)+");if(!el)throw Error('missing '+ "+JSON.stringify(selector)+");el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
 for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1})
 await wait(150)
 }
 for(const [width,height] of sizes){
 await size(width,height)
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:width<=360?'reduce':'no-preference'}]})
 await send('Page.navigate',{url:'http://127.0.0.1:8000/'+entry})
 for(let attempt=0;attempt<90&&!(await js(ready));attempt++)await wait(100)
 if(!await js(ready))throw Error(await js('document.readyState+" "+document.body?.innerText?.slice(0,90)'))
 const assess=async (label,expr)=>check(width+' '+label,await js(expr))
 const snap=async name=>fs.writeFileSync('qa-'+name+width+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
 await assess('isolated memory store','memory instanceof Map && window.loopOfflineQA==='+(!world))
 await scenario({width,height,js,send,click,key,tab,enter,assess,snap,check,wait})
 if(!world)await assess('no provider network','netAttempts===0')
 }
 }catch(e){check('interrupted',false,e.stack)}
 finally{
 const failed=results.filter(x=>!x.ok)
 fs.writeFileSync('qa-'+name+'.json',JSON.stringify(results,null,2))
 console.log(name,results.length,'checks',failed.length,'failed',JSON.stringify(failed).slice(0,1400))
 if(proc.exitCode===null)await send('Browser.close').catch(()=>{})
 proc.stdin.end()
 for(let i=0;i<70&&proc.exitCode===null;i++)await wait(100)
 await wait(700)
 if(failed.length)process.exitCode=1
 if(proc.exitCode!==null&&path.dirname(dir)===process.cwd()&&path.basename(dir).startsWith('.qa-')){try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:8,retryDelay:250})}catch(e){console.log('temporary profile',dir)}}
 }
}
