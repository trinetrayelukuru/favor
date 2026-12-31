// React Bits FoldSend · David Haz · MIT + Commons Clause, see BITS.md.
// DOM port of the official SVG paths and promise-gated fold/wait/fly/retry sequence.
;(()=>{
 const folds=[
  [
   'M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z',
   'M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z',
   'M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z'
  ],
  ['M14 18 L27.5 4.5','M12 15 L28 10','M11 15.5 L29 12'],
  ['M14 18 L14 18 L14 18','M12 15 L9 22 L15 18','M11 15.5 L16 22 L17 14.5']
 ]
 const paper='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linejoin="round" stroke-linecap="round">'+folds.map((p,i)=>'<path d="'+p[0]+'" '+(i===2?'fill="currentColor" fill-opacity=".29" stroke-width="1.45"':'')+'/>').join('')+'</svg>'
 let last
 document.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button)return
  last=button
  queueMicrotask(()=>last=null)
 },true)
 window.foldWire=()=>{
  for(const b of root.querySelectorAll('.compose footer .primary,nav [aria-label="New favor"] span')){
   if(b.matches('span'))b.innerHTML=paper
   else if(!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',paper)
  }
 }
 window.foldSend=(element,preview=false)=>{
  const button=preview?(last||element):element
  if(!button?.matches('button'))return
  const box=button.getBoundingClientRect()
  const plane=document.createElement('div')
  let ready=Promise.resolve()
  if(!favorReduce()&&favorSettings.enabled('fold')&&box.width){
   plane.className='foldFlight'
   plane.setAttribute('aria-hidden','true')
   plane.innerHTML=paper
   const x=Math.min(innerWidth-46,Math.max(4,box.left+box.width/2-21))
   plane.style.left=x+'px'
   plane.style.top=Math.max(6,Math.min(innerHeight-50,box.top+box.height/2-21))+'px'
   document.body.append(plane)
   const options={duration:preview?170:240,fill:'forwards',easing:'ease-in-out'}
   plane.querySelectorAll('path').forEach((path,i)=>path.animate(folds[i].map(d=>({d:'path("'+d+'")'})),options))
   const animation=plane.firstChild.animate({transform:['none','scale(.86) rotate(-16deg) rotateX(58deg) rotateY(20deg)','rotateX(-10deg)','none']},options)
   ready=animation.finished.catch(()=>{})
  }
  if(!preview){button.disabled=true;button.textContent='Sending…';button.setAttribute('aria-busy','true')}
  async function finish(ok){
   if(!preview){
    button.removeAttribute('aria-busy')
    button.disabled=ok
    button.textContent=ok?'Sent':'Try again'
   }
   await ready
   if(plane.isConnected&&!favorReduce()){
    const path=ok?['none','translate(-5px,3px)','translate(24px,-14px)','translate(78px,-56px) scale(.62)']:['none','translateX(-4px)','translateX(3px)','none']
    await plane.animate({transform:path,opacity:[1,1,.9,0]},{duration:preview?220:300,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{})
   }
   plane.remove()
  }
  if(preview)finish(true)
  return {finish}
 }
})()
