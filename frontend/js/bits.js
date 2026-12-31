// Favor interaction ports from React Bits (c) David Haz 2026.
// See BITS.md and REACT-BITS-LICENSE.md for upstream sources and terms.
;(() => {
 'use strict'
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
 const animations=new WeakMap()
 const running=new Set()
 const wired=new WeakSet()
 const mapRows=new WeakMap()
 const revealed=new WeakSet()

 // AnimatedList spring samples and fallback, shared with the dragged sheet.
 const spring=window.CSS?.supports('transition-timing-function','linear(0,1)')
  ? 'linear(0,0.0603,0.2033,0.3821,0.5633,0.7258,0.8584,0.9574,1.0242,1.0634,1.0809,1.0828,1.0747,1.0613,1.046,1.0313,1.0186,1.0085,1.0012,0.9965,0.994,0.9931,0.9933,0.9941,0.9953,0.9966,0.9978,0.9988,1)'
  : 'cubic-bezier(0.34,1.4,0.64,1)'

 function slide(el,offset,sheet,delay=0){
  animations.get(el)?.cancel()
  if((reduce.matches||window.favorReduce?.())||!el?.animate||!Number.isFinite(offset)||!offset)return
  const props={translate:['0 '+offset+'px','0 0']}
  if(!sheet)props.opacity=[.55,1]
  const animation=el.animate(props,{duration:sheet?295:218,easing:spring,delay,fill:'backwards'})
  running.add(animation)
  animations.set(el,animation)
  animation.oncancel=animation.onfinish=()=>{
   running.delete(animation)
   if(animations.get(el)===animation)animations.delete(el)
  }
  return animation
 }
 window.bitsSheet=(el,fromY)=>slide(el,fromY,true)
 // Animated Content. Keep the map and the fixed submit area anchored. Transforming
 // a parent of a fixed control changes its containing block, even for one frame.
 window.bitsPage=section=>{
  const pinned=section.matches('[data-screen="New favor"],[data-screen=Nearby]')
  const frames={opacity:[.68,1]}
  if(!pinned){
   const back=section.matches('.left,.return')
   frames.translate=[section.matches('.detail')?'0 12px':(back?'-10px':'10px')+' 0','0 0']
  }
  play(section,frames,{duration:pinned?140:195,easing:ease})
 }
 window.bitsDrop=el=>slide(el,-10,false)
 // React Bits Swipe Toast. A single role=status message drops in from above.
 // Keep the existing timeouts and live region intact, including non-map errors.
 const ease='cubic-bezier(0.23,1,0.32,1)'
 function play(el,frames,options){
  if((reduce.matches||window.favorReduce?.())||!el?.animate)return
  animations.get(el)?.cancel()
  let a
  // A few WebViews expose animate() without support for pseudo-elements.
  try{a=el.animate(frames,options)}catch{return}
  running.add(a);animations.set(el,a)
  a.onfinish=a.oncancel=()=>{running.delete(a);if(animations.get(el)===a)animations.delete(el)}
  return a
 }
 const notices=new WeakMap()
 function toast(el){
  if(!el.textContent||notices.get(el)===el.textContent)return
  notices.set(el,el.textContent)
  play(el,{transform:['translateY(-65%)','translateY(0)'],opacity:[0,1]},{duration:280,easing:ease})
  let start
  el.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   el.setPointerCapture(e.pointerId);start=e.clientX
  }
  el.onpointermove=e=>{
   if(start==null||(reduce.matches||window.favorReduce?.()))return
   el.style.transform='translateX('+(e.clientX-start)+'px)'
  }
  const release=(e,cancelled)=>{
   if(start==null)return
   const dx=e.clientX-start
   start=null;el.style.transform=''
   if(!cancelled&&Math.abs(dx)>Math.min(100,el.clientWidth*.32)){
    el.textContent=''
   }else if(dx)play(el,{transform:['translateX('+dx+'px)','translateX(0)']},{duration:190,easing:ease})
  }
  el.onpointerup=e=>release(e,false)
  el.onpointercancel=e=>release(e,true)
 }
 const watched=new WeakSet()
 function watchMessage(){
  const el=document.querySelector('section>aside[role=status]')
  if(!el||watched.has(el))return
  watched.add(el)
  new MutationObserver(()=>{if(el.textContent)toast(el);else notices.delete(el)}).observe(el,{childList:true,characterData:true,subtree:true})
  toast(el)
 }
 // Rubber Segment's two-edge travel, reduced to one width change for native
 // segmented buttons. Do not scale the lettering or move the hit area.
 document.addEventListener('click',e=>{
  const button=e.target.closest('button[aria-pressed]')
  if(!button||(reduce.matches||window.favorReduce?.()))return
  const current=button.parentElement.querySelector('[aria-pressed=true]')
  const from=current?.getBoundingClientRect(),to=button.getBoundingClientRect()
  // Wait for the native button handler to commit aria-pressed before animating.
  requestAnimationFrame(()=>{
   if(!button.isConnected||button.getAttribute('aria-pressed')!=='true'||button===current)return
   const dir=from&&from.left>to.left?1:-1
   const stretch=from?Math.min(1.12,1+Math.abs(from.left-to.left)/Math.max(1,to.width)*.2):1.08
   if(button.closest('.actions')){
    play(button.querySelector('svg'),{scale:[.7,1]},{duration:245,easing:spring})
   }else if(button.closest('.filters,.mapModes')){
    play(button,[{transform:'translateX('+dir*5+'px) scaleX('+stretch+')'},{transform:'translateX(0) scaleX(1)'}],{duration:195,easing:spring,pseudoElement:'::before'})
   }else slide(button,3,false)
  })
 },true)
 document.addEventListener('change',e=>{
  const input=e.target
  if(input.matches('.settingsPane [role=switch]')){
   // Squish Switch. Only the white thumb moves. The native label and checked
   // state are immediately usable, including during rapid reversals.
   const x=input.checked?-20:20
   play(input,[
    {transform:'translateX('+x+'px)'},
    {transform:'translateX('+x*.4+'px) scale(1.22,.92)',offset:.43},
    {transform:'translateX('+-x*.05+'px) scale(.92,1.05)',offset:.74},
    {transform:'none'}
   ],{duration:225,easing:'cubic-bezier(.2,.6,.35,1)',pseudoElement:'::after'})
  }else if(input.matches('input[type=checkbox]'))slide(input,3,false)
 })
 document.addEventListener('toggle',e=>{
  if(!e.target.matches('dialog[open]')||animations.has(e.target))return
  play(e.target,{translate:['0 16px','0 0'],opacity:[.64,1]},{duration:210,easing:ease})
 },true)

 // Glide the active backing between tabs that are rebuilt during a render.
 // Retain indices only. Using today's geometry keeps it correct after rotation.
 const selections=new Map()
 function glide(scope,group,selected){
  const strip=scope.querySelector(group)
  if(!strip)return
  const buttons=Array.from(strip.querySelectorAll('button'))
  const index=buttons.findIndex(b=>b.matches(selected))
  const before=selections.get(group)
  selections.set(group,index)
  if(index<0||before===undefined||index===before||!buttons[before]||
     reduce.matches||window.favorReduce?.())return
  const active=buttons[index]
  if(group==='nav'&&active.querySelector('span'))return
  const previous=buttons[before].getBoundingClientRect(),next=active.getBoundingClientRect()
  const dx=previous.x+previous.width/2-next.x-next.width/2
  if(!dx||!next.width)return
  play(active,[
   {transform:'translateX('+dx+'px) scaleX(.9)',opacity:.34},
   {transform:'translateX('+dx*.32+'px) scaleX(1.14)',offset:.44,opacity:.8},
   {transform:'none',opacity:1}
  ],{duration:235,easing:'cubic-bezier(.2,.74,.24,1)',pseudoElement:'::before'})
  play(active.querySelector('svg'),{scale:[.88,1]},{duration:260,easing:spring})
 }

 // Reuse the actual launch artwork. The destination sets its final dimensions.
 let welcomeScene
 function welcome(scope){
  const gate=scope.querySelector('.accountGate')
  if(!gate){welcomeScene=null;return}
  const picture=gate.querySelector('img'),scene=document.getElementById('favorScene')||welcomeScene
  if(scene&&picture){
   welcomeScene=scene
   const old=scene.getBoundingClientRect() // zero on retry after a failed session
   picture.replaceWith(scene)
   const to=scene.getBoundingClientRect()
   if(to.width&&old.width&&Math.abs(to.x-old.x)<32){
    const dy=Math.max(-80,Math.min(80,old.y-to.y))
    play(scene,{translate:['0 '+dy+'px','0 0']},{duration:280,easing:ease})
   }
  }
  const controls=gate.querySelectorAll('h1,small,button')
  controls.forEach((el,i)=>play(el,{opacity:[.15,1],translate:['0 9px','0 0']},
    {duration:225,easing:ease,delay:i*24,fill:'backwards'}))
 }

 // Quick spring feedback on the artwork only. The tap target never moves.
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||reduce.matches||window.favorReduce?.())return
  const b=e.target.closest('button:not(:disabled)')
  if(!b||b.closest('.filters,.mapModes,.taskSections,nav')||b.matches('.grip,.taskMarker,.placeTag'))return
  const target=b.querySelector('.taskGlyph,.tile,svg')
  if(target)play(target,{scale:[1,.9,1]},{duration:190,easing:'ease-out'})
 },{passive:true})

 // SpotlightCard. Let the CSS gradient follow a single active cursor.
 let light=null,raf=0
 function clearLight(){
  cancelAnimationFrame(raf)
  if(light)light.el.style.setProperty('--spot-power','0')
  light=null;raf=0
 }
 function paint(now){
  raf=0
  if(!light||!light.el.isConnected||(reduce.matches||window.favorReduce?.()))return clearLight()
  const dt=Math.max(0,(now-light.last)/1000)
  const follow=1-Math.exp(-dt/(0.015+0.18*0.22))
  light.last=now
  light.x+=(light.tx-light.x)*follow
  light.y+=(light.ty-light.y)*follow
  const style=light.el.style
  style.setProperty('--spot-x',light.x.toFixed(1)+'px')
  style.setProperty('--spot-y',light.y.toFixed(1)+'px')
  style.setProperty('--spot-power','1')
  if(Math.hypot(light.tx-light.x,light.ty-light.y)>.3)raf=requestAnimationFrame(paint)
 }
 document.addEventListener('pointermove',event=>{
  if((reduce.matches||window.favorReduce?.())||event.pointerType!=='mouse'||event.buttons)return
  const el=event.target.closest('[data-spotlight]')
  if(light&&el!==light.el)clearLight()
  if(!el)return
  const box=el.getBoundingClientRect()
  const x=event.clientX-box.left,y=event.clientY-box.top
  if(!light)light={el,x,y}
  light.tx=x;light.ty=y
  if(!raf){light.last=performance.now();raf=requestAnimationFrame(paint)}
 },{passive:true})
 document.addEventListener('pointerout',event=>{
  if(light&&!light.el.contains(event.relatedTarget))clearLight()
 })
 document.addEventListener('scroll',clearLight,{passive:true,capture:true})
 window.addEventListener('blur',clearLight)
 reduce.addEventListener?.('change',()=>{
  if(!(reduce.matches||window.favorReduce?.()))return
  clearLight()
  for(const animation of running)animation.cancel()
 })

 // ClickSpark, line variant. A small canvas lives only for the press.
 document.addEventListener('click',event=>{
  if((reduce.matches||window.favorReduce?.())||!event.isTrusted||!event.detail)return
  const el=event.target.closest('button:not(:disabled),[role="button"],a[href]')
  if(!el||el.closest('[aria-disabled="true"],.geoLayer,.filters,.mapModes,.modePicker,nav'))return
  if(!el.matches('.primary,.hotAction,.newTask,[data-spark]')||el.closest('.compose'))return
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const dpr=Math.min(window.devicePixelRatio||1,2)
  const size=48,half=size/2
  canvas.width=canvas.height=Math.round(size*dpr)
  canvas.style.cssText='position:fixed;z-index:2147483646;pointer-events:none;width:'+size+'px;height:'+size+'px;top:'+(event.clientY-half)+'px;left:'+(event.clientX-half)+'px'
  canvas.setAttribute('aria-hidden','true')
  ;(el.closest('dialog[open]')||document.body).append(canvas)
  ctx.scale(dpr,dpr)
  ctx.lineCap='round';ctx.lineWidth=1.7
  const start=performance.now()
  const ink=getComputedStyle(el).getPropertyValue('--accent').trim()||'#155641'
  requestAnimationFrame(function sparkle(now){
   const p=Math.max(0,(now-start)/220)
   if(p>=1||(reduce.matches||window.favorReduce?.())||!canvas.isConnected){canvas.remove();return}
   const d=(half-3)*(1-(1-p)**3)
   const length=10*(1-p)**1.6
   ctx.clearRect(0,0,size,size)
   ctx.globalAlpha=Math.min(1,(1-p)*2.2)
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
    ctx.strokeStyle=ink
    ctx.beginPath()
    ctx.moveTo(half+x*d,half+y*d)
    ctx.lineTo(half+x*(d+length),half+y*(d+length))
    ctx.stroke()
   }
   requestAnimationFrame(sparkle)
  })
 },true)

 // DecryptedText sequential reveal. Keep the accessible value stable.
 function decrypt(el){
  if(revealed.has(el)||(reduce.matches||window.favorReduce?.())||el.children.length||!el.textContent.trim())return
  revealed.add(el)
  const text=el.textContent,chars=Array.from(text)
  const original=document.createElement('span'),visual=document.createElement('span')
  original.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;user-select:none'
  original.textContent=text
  visual.setAttribute('aria-hidden','true')
  visual.style.userSelect='none'
  el.replaceChildren(original,visual)
  const start=performance.now(),pool='<>_+*#'
  let previous=-1
  function tick(now){
   if(visual.parentNode!==el)return
   const step=Math.max(0,Math.floor((now-start)/32))
   if(step>=6||!el.isConnected||(reduce.matches||window.favorReduce?.())){el.textContent=text;return}
   if(step!==previous){
    previous=step
    visual.textContent=chars.map((c,i)=>i<step*chars.length/6||!/[a-z0-9]/i.test(c)?c:pool[(c.codePointAt(0)+i*7+step)%pool.length]).join('')
   }
   requestAnimationFrame(tick)
  }
  tick(start)
 }

 window.wireBits=(scope=document)=>{
  watchMessage()
  if(scope===document){
   welcome(scope)
   glide(scope,'nav','.active')
   glide(scope,'.taskSections','[aria-pressed=true]')
   if(!scope.querySelector('.taskSections'))selections.delete('.taskSections')
  }else if(scope.matches?.('.sheetBody')&&scope.querySelector('.itemTitle')){
   const pin=scope.closest('section')?.querySelector('.targetPin:not([hidden])')
   play(pin,{scale:[.65,1],opacity:[.7,1]},{duration:270,easing:spring})
  }
  if(light&&!light.el.isConnected)clearLight()
  let n=0
  // Position refreshes update distances, sometimes every few seconds. Only
  // animate the list again when its contents change, never just its metrics.
  let reveal=true
  if(scope.matches?.('.sheetBody')){
   const rows=scope.querySelectorAll('.taskRow')
   const key=Array.from(rows).slice(0,8).map(row=>row.querySelector('span:nth-child(2)')?.textContent).join('\n')
   reveal=key!==mapRows.get(scope)
   mapRows.set(scope,key)
  }
  for(const item of scope.querySelectorAll('.taskRow,.vTask,.settingRow,.groupEntry,.vStats article,.card,.contact,.sharing,.bento article,[data-spotlight],[data-bit-item],[data-animated-list] > *')){
   if(wired.has(item))continue
   wired.add(item)
   item.setAttribute('data-spotlight','')
   if(reveal&&n<8&&!(reduce.matches||window.favorReduce?.()))slide(item,5,false,Math.min(n++,5)*16)
  }
  for(const el of scope.querySelectorAll('[data-decrypt]'))decrypt(el)
 }
})()
