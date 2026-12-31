// Stand-ins only. Hold session responses open so launch behavior is deterministic.
const test=require('./browser-qa.cjs')
let hold=false,release
function api(path){
 if(path!=='/api/session')throw Error('Unexpected API '+path)
 if(!hold)return Response.json({configured:true})
 return new Promise(resolve=>{release=resolve})
}
test('launch',[[390,844],[320,640],[844,390],[768,1024],[1280,800]],async({js,width,height,wait,assess,check,snap,click,send,key,tab})=>{
 const until=async expression=>{
  for(let n=0;n<100;n++){
   if(await js(expression))return
   await wait(45)
  }
  throw Error('Waiting for '+expression)
 }
 // Observe the actual first animations. Waiting for every app script first
 // can place the sample after the bounded progress arc on a busy machine.
 const probe=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
  window.sawProgress=false
  const launchProbe=new MutationObserver(()=>{
   const arc=document.querySelector('#launchStatus svg')
   if(arc?.getAnimations().length){window.sawProgress=true;launchProbe.disconnect()}
   else if(document.querySelector('#app')?.hasChildNodes())launchProbe.disconnect()
  })
  launchProbe.observe(document,{subtree:true,childList:true})
 `})
 const reload=async()=>{
  release=null;hold=true
  await send('Page.reload',{ignoreCache:true})
  await until("!!document.querySelector('#launchStatus')&&typeof go==='function'")
  for(let i=0;!release&&i<60;i++)await wait(30)
  if(!release)throw Error('Missing session request')
 }
 const reply=(payload,status=200)=>{hold=false;release(Response.json(payload,{status}))}
 const visible=selector=>'(()=>{const e=document.querySelector('+JSON.stringify(selector)+');if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'
 await assess('quick response dismisses launch immediately','!document.querySelector("#launch")&&!!document.querySelector(".googleLogin")')
 await reload()
 await wait(470)
 await snap('start')
 await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:probe.identifier})
 await assess('status exposed','document.querySelector("#launchStatus").getAttribute("role")==="status"')
 await assess('brand and map fit',visible('#launchName')+'&&'+visible('#favorScene')+'&&'+visible('#launchStatus'))
 await assess('motion preference respected','sawProgress==='+String(width>360))
 await assess('waiting for session only','document.querySelector("#app").childNodes.length===0&&!document.querySelector("#launch a:not([hidden])")')
 if(width===390){
  await wait(4800)
  await assess('slow path','document.querySelector("#launchStatus").textContent.includes("Still connecting")')
  await wait(7100)
  await assess('stalled startup has retry link',visible('#launch a'))
 }
 reply({configured:true})
 await until('!!document.querySelector(".googleLogin")')
 await wait(360)
 await snap('entered')
 await assess('sign in and demo fit',visible('.googleLogin')+'&&'+visible('.accountGate .vLink'))
 await assess('only one scene after handoff','!document.querySelector("#launch")&&document.querySelectorAll("#favorScene").length===1')
 await tab()
 await assess('no hidden focus stop','document.activeElement===document.querySelector(".googleLogin")')
 await click('.accountGate .vLink')
 await wait(400)
 await assess('demo free of launch overlay','!!document.querySelector(".geoViewport")&&!document.querySelector("#favorScene,#launch")')
 await js("go('Tasks');true")
 await assess('selection and motion','document.querySelector("nav [aria-current=page]").getAttribute("aria-label")==="Tasks" && !!document.querySelector("nav .active").getAnimations({subtree:true}).length==='+String(width>360))
 await wait(400)
 await snap('tabs')
 await js("go('Groups');true")
 await assess('group tab motion','!!document.querySelector(".taskSections [aria-pressed=true]").getAnimations({subtree:true}).length==='+String(width>360))
 await js("go('Profile');favorSettings.open('device');true")
 await wait(450)
 await js("document.querySelector('[role=switch]').click();true")
 await assess('switch obeys motion','!!document.querySelector("[role=switch]").getAnimations({subtree:true}).length==='+String(width>360))
 await key('Escape',27)
 if(width===390){
  await reload()
  reply({error:'Synthetic connection failure'},503)
  await until('!!document.querySelector(".accountError")')
  await wait(400)
  await assess('outage exposes retry and demo','!document.querySelector("#launch")&&!!document.querySelector(".accountGate .primary")&&!!document.querySelector(".accountGate .vLink")')
  await snap('outage')
  await click('.accountGate .primary')
  await until('!!document.querySelector(".googleLogin")')
  await assess('retry shows sign in','!document.querySelector("#launch")&&!!document.querySelector(".accountGate #favorScene")')
  const patch=await send('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("favor.look.1",JSON.stringify({reduce:true}));localStorage.setItem("favor.appearance.v1","paper")'})
  await reload()
  await wait(100)
  await assess('app motion override at first paint','document.documentElement.dataset.theme==="paper"&&!document.getAnimations().length')
  await snap('start-light')
  reply({configured:true})
  await until('!!document.querySelector(".googleLogin")')
  await assess('manual reduction survives handoff','!document.getAnimations().length')
  await snap('entered-light')
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:patch.identifier})
 }
},false,false,api)
