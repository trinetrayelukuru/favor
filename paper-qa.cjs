// Layout, contrast and input checks in synthetic, temporary Chrome sessions.
const test=require('./browser-qa.cjs')
const sizes=[[390,844],[844,390],[768,1024],[1024,768],[320,640],[667,375],[820,1180],[1180,820]]
function inspect(){
 const meta={width:innerWidth,height:innerHeight}
 const section=document.querySelector('section')
 const controls=[...document.querySelectorAll('button,select,input,[role="combobox"],[tabindex="0"],summary')].filter(e=>e.offsetWidth&&e.offsetHeight)
 const names=e=>(e.className||e.id||e.tagName).toString().slice(0,30)
 const small=controls.filter(e=>Math.min(e.offsetHeight,e.offsetWidth)<24)
 meta.small=small.map(names)
 meta.rows=controls.length
 const large=controls.filter(e=>e.matches('nav button,.command button,#find,.primary,#profile,.privacyQuick,.newTask,.hotAction,.taskRow,.card,.sheetClose,.vLink,.layerOption,.compose select'))
 meta.major=large.filter(e=>Math.min(e.offsetHeight,e.offsetWidth)<44).map(e=>[names(e),e.offsetWidth,e.offsetHeight])
 const view=document.querySelector('.geoViewport')
 if(view)meta.map=[view.clientWidth,view.clientHeight]
 meta.over=[document.body,document.querySelector('main'),section,...section.querySelectorAll('form,.sheet,.sheetBody,.vScope,article,.board,.geoFrame')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(names)
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number)
 const lum=arr=>arr.slice(0,3).reduce((v,n,i)=>{let x=n/255;return v+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0)
 let min=100,bad=[],samples=0
 for(const el of document.body.querySelectorAll('*')){
  if(!el.offsetWidth||!el.offsetHeight||el.closest('.sr')||el.closest('svg')||!Array.from(el.childNodes).some(n=>n.nodeType===3&&n.nodeValue.trim()))continue
  const css=getComputedStyle(el)
  let bg=[],node=el
  while(node){
   bg=rgb(getComputedStyle(node).backgroundColor)
   if(bg.length===3||bg[3]>.9)break
   node=node.parentElement
  }
  if(!node)continue
  const a=lum(rgb(css.color)),b=lum(bg),contrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
  min=Math.min(min,contrast);samples++
  const size=parseFloat(css.fontSize)
  if(contrast<(size>=24||size>=18.67&&Number(css.fontWeight)>=700?3:4.5))bad.push([names(el),contrast.toFixed(1)])
 }
 return {...meta,bad,min:+min.toFixed(2),samples}
}
test('paper',sizes,async({js,width,height,wait,snap,assess,send,click,tab,enter,key,check})=>{
 const audit=async name=>{
  const data=await js('('+inspect.toString()+')()')
  check(width+' '+name+' layout',!data.over.length&&(!data.map||data.map[1]>145),data)
  check(width+' '+name+' targets',!data.small.length&&!data.major.length,data.small.concat(data.major))
  check(width+' '+name+' DOM contrast',!data.bad.length&&data.samples>0,data.bad)
 }
 await wait(370)
 await snap('paper-map')
 await audit('map')
 await js("document.querySelector('#find').focus()")
 await key('Tab',9)
 await assess('keyboard focus on bookmarks',"document.activeElement.matches('.bookmarks:focus-visible')&&getComputedStyle(document.activeElement).outlineWidth==='3px'")
 await js("document.querySelector('.filters button:nth-child(2)').focus()")
 const nativeEnter=async()=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,...(type==='keyDown'?{text:'\r'}:{})})}
 await nativeEnter()
 await assess('filter chosen by keyboard',"document.activeElement.getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.taskRow').length===2")
 await js("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
 await assess('selection motion preference',"!!document.activeElement.getAnimations({subtree:true}).length===!matchMedia('(prefers-reduced-motion: reduce)').matches")
 await js("document.querySelector('.filters button:nth-child(1)').focus()")
 await key(' ',32)
 await assess('Space resets filters',"document.activeElement.getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.taskRow').length===3")
 await js("document.querySelector('.geoViewport').focus()")
 await key('ArrowLeft',37);await enter();await wait(340)
 await assess('map and details keyboard selection',"document.activeElement.matches('.itemTitle')&&!!document.querySelector('.targetPin:not([hidden])')")
 await audit('point')
 await snap('paper-point')
 await key('Escape',27)
 await assess('return from detail',"!document.querySelector('.itemTitle')&&document.activeElement.closest('.sheet')!==null")
 for(const name of ['Tasks','Profile','Friends','Privacy','Vault','New favor','Handover']){
  await js("go("+JSON.stringify(name)+",1);true")
  await wait(310)
  await audit(name)
  if([390,844,768,1024,320].includes(width))await snap('paper-'+name.replace(' ',''))
 }
 await js("go('Tasks',null,'Sample notice');true")
 await assess('drop obeys motion preference',"!!document.querySelector('aside').getAnimations().length===!matchMedia('(prefers-reduced-motion: reduce)').matches")
 await js("go('Nearby');true")
 await wait(360)
 await js("document.querySelector('#profile').focus()")
 await enter();await key('ArrowDown',40)
 await assess('profile focus',"document.activeElement.id==='profile'&&document.querySelector('.pointed').id===document.activeElement.getAttribute('aria-activedescendant')")
 await key('Escape',27)
 await assess('escape returns to demo profile',"document.querySelector('#profiles').hidden&&document.activeElement.id==='profile'")
 await js("s=fresh();restorePins();go('Nearby')")
 await wait(330)
 await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
 const tap=async sel=>{
  const pos=await js("(()=>{let el=document.querySelector("+JSON.stringify(sel)+");el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,id:0}})()")
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pos]})
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await wait(320)
 }
 await tap('.layerToggle')
 await assess('touch opens layers',"!!document.querySelector('dialog[open] .layerModes')")
 await tap('dialog[open] .layerModes button:nth-child(3)')
 await assess('touch shops',"document.querySelector('.mapModes [data-mode=Shops]').getAttribute('aria-pressed')==='true'")
 await tap('nav button[aria-label="Tasks"]')
 await assess('touch navigates to Tasks',"page==='Tasks'")
 await send('Emulation.setTouchEmulationEnabled',{enabled:false})
 await js("s=fresh();restorePins();go('Nearby')")
})
