const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{pathToFileURL}=require('url')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function test(name,exe){
 const dir=fs.mkdtempSync(path.resolve('.qa-'))
 const proc=spawn(exe,['--headless','--disable-local-storage','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'--remote-debugging-port=0','about:blank'],{stdio:'ignore',windowsHide:true})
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
 await send('Page.enable');await send('Runtime.enable');await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true})
 const js=async expression=>{const m=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(m.exceptionDetails)throw Error(m.result.description);return m.result.value}
 const load=async file=>{await send('Page.navigate',{url:pathToFileURL(path.resolve(file)).href});await wait(400)}
 const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1})
 const key=async (key,code)=>{for(const type of ['rawKeyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code})}
 const tab=()=>key('Tab',9),enter=()=>key('Enter',13)
 await send('Network.enable')
 const receive=ws.onmessage
 ws.onmessage=e=>{
  const m=JSON.parse(e.data)
  if(m.method!=='Fetch.requestPaused')return receive(e)
  const {requestId,request}=m.params
  const file=new URL(request.url).pathname.slice(1)
  if(!['index.html','app.js','model.js','locations.js','style.css','local-test.js'].includes(file))return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'})
  const value=file.endsWith('js')?'application/javascript':file.endsWith('css')?'text/css':'text/html'
  send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:value+'; charset=utf-8'}],body:fs.readFileSync(file).toString('base64')})
 }
 await send('Fetch.enable',{patterns:[{urlPattern:'http://127.0.0.1:8000/*'}]})
 await send('Network.setBlockedURLs',{urls:['https://*']})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:"window.loopOfflineQA=true;Object.defineProperty(window,'localStorage',{value:{getItem:()=>null,setItem(){}}});window.fetch=()=>{throw Error('Offline only')}"})
 const click=async selector=>{
 const point=await js("(()=>{const el=document.querySelector("+JSON.stringify(selector)+");if(!el)throw Error('missing '+ "+JSON.stringify(selector)+");el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
 for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1})
 await wait(120)
 }
 for(const [width,height] of [[390,844],[1280,800]]){
 await size(width,height)
 await send('Page.navigate',{url:'http://127.0.0.1:8000/index.html?build=vit-5'})
 await wait(750)
 check(width+' isolation',await js('window.loopOfflineQA===true'))
 check(width+' VIT home',await js("document.querySelector('.location select').selectedOptions[0].text==='VIT Central Library'&&!root.innerText.includes('Cubbon')"),await js("({name:document.querySelector('.location select').selectedOptions[0].text,position:s.pos[0],hasOld:root.innerText.includes('Cubbon'),mock:window.loopOfflineQA===true})"))
 await click('.mapModes button:nth-child(2)')
 check(width+' local food',await js("document.querySelectorAll('.placeRow button').length===13&&document.querySelectorAll('.placeTag').length>0&&document.body.scrollWidth<=innerWidth"))
 fs.writeFileSync('campus'+width+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))
 await click('.placeTag')
 await click('.placeRow button')
 check(width+' restaurant draft',await js("page==='New favor'&&eateries.some(p=>p.directory===places[+document.querySelector('.compose').elements.place.value][0])"))
 await js("go('Nearby');document.querySelector('.geoViewport').focus()")
 await enter()
 check(width+' keyboard center',await js("!!document.querySelector('.chosen')"))
 await click('.placeRow button:last-child')
 await click('.mapModes button:nth-child(3)')
 const xy=await js("(()=>{const v=document.querySelector('.geoViewport');v.scrollIntoView({block:'center'});const r=v.getBoundingClientRect();return {x:r.x+68,y:r.y+80,center:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.className}})()")
 console.log('center target',xy.center)
 for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x:xy.x,y:xy.y,button:'left',clickCount:1})
 await wait(130)
 check(width+' tap selection',await js("!!document.querySelector('.chosen')"))
 await js("go('Nearby')")
 await click('.searchpin')
 await send('Input.insertText',{text:'way2eat outside vit'})
 check(width+' food alias',await js("document.querySelector('.matches').innerText.includes('Way 2 Eat')"))
 await js("document.querySelector('dialog').close()")
 await click('.searchpin')
 check(width+' click search',await js("!!document.querySelector('dialog[open] input[type=search]')"))
 await send('Input.insertText',{text:'Katpadi Junction'})
 await click('dialog[open] .matches button')
 check(width+' choose Katpadi',await js("s.pos[0]===4"))
 await click('nav button:nth-child(3)')
 await click('.searchpin')
 await send('Input.insertText',{text:'library'})
 await enter()
 check(width+' draft search',await js("document.querySelector('.compose select[name=place]').value==='0'"))
 await click('.compose .primary')
 check(width+' post favor',await js("page==='Tasks'&&s.tasks[0].place===0"))
 }
 await js(`window.lookups=[];window.loopLocal={request:async url=>(url.includes("/v2/places")&&lookups.push(new URL(url).searchParams.get("filter")),url.includes('/tile/')?new Response('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"></svg>',{headers:{'Content-Type':'image/svg+xml'}}):{ok:true,json:async()=>({features:[{properties:{name:'Synthetic Market',lat:12.971,lon:79.153}},{properties:{name:'Remote Market',lat:26.9,lon:75.8}}]})})};geoEnabled=()=>true;s.pos[0]=0;go('Nearby');true`)
 await wait(1200)
 check('automatic discovery',await js("lookups.length===1&&!!document.querySelector('.placeTag[title=\"Synthetic Market\"]')"))
 await js("document.querySelector('.geoViewport').focus()")
 await key('ArrowRight',39)
 await key('ArrowLeft',37)
 await key('ArrowRight',39)
 await wait(1300)
 check('pan refresh debounce',await js("lookups.length===2&&lookups[0]!==lookups[1]"))
 await click('.mapModes button:nth-child(3)')
 await wait(1200)
 check('mock shop label and area',await js("!!document.querySelector('.placeTag[title=\"Synthetic Market\"]')&&!document.querySelector('.placeTray').innerText.includes('Remote Market')"))
 await click('.placeTag[title="Synthetic Market"]')
 await click('.placeRow button')
 await click('.compose .primary')
 check('mock shop posted',await js("page==='Tasks'&&places[s.tasks[0].place][0]==='Synthetic Market'&&places[s.tasks[0].place][1]===12.971"))
 await js("geoEnabled=()=>false;true")
 const stale=await js("(()=>{let fn=localMatch;const old=places[0];try{places[0]=['Cubbon Park',12.976,77.59,24,42];localMatch=undefined;s.me=0;s.pos[0]=0;go('Nearby');pickLocation();return 'unexpected'}catch(e){return [document.querySelector('.location select').selectedOptions[0].text,e.message]}finally{places[0]=old;localMatch=fn}})()")
 check('simulated mixed build',stale[0]==='Cubbon Park'&&stale[1].includes('localMatch'),stale)
 }catch(e){check('interrupted',false,e.stack)}
 finally{
 const failed=results.filter(x=>!x.ok)
 fs.writeFileSync('qa-'+name+'.json',JSON.stringify(results,null,2))
 console.log(name,results.length,'checks',failed.length,'failed',JSON.stringify(failed).slice(0,1400))
 if(ws?.readyState===1){send('Browser.close');await wait(2700);ws.close()}
 if(proc.exitCode!==null&&path.dirname(dir)===process.cwd()&&path.basename(dir).startsWith('.qa-'))fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})
 }
}

 test('campus-isolated','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
