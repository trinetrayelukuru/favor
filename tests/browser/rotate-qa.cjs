// Use named public tiles and in-view search. Do not query a geocoder on rotation.
require('./browser-qa.cjs')('rotate',[[390,844]],async({send,wait,js,click,assess,check,snap,key})=>{
 const loaded=async()=>{
  for(let i=0;i<80;i++){
   if(await js("document.querySelector('.geoState')?.dataset.status===''&&!!document.querySelector('.placeRow button')"))return true
   await wait(175)
  }
  return false
 }
 const touch=async sel=>{
  const where=await js("(()=>{let el=document.querySelector("+JSON.stringify(sel)+");el.scrollIntoView({block:'center'});let r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,id:0}})()")
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[where]})
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await wait(400)
 }
 const resize=async(width,height)=>{
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1})
  await wait(420)
  check(width+' named map places after resize',await loaded())
  await assess(width+' navigation fits',"document.body.scrollWidth<=innerWidth&&document.querySelector('nav').getBoundingClientRect().bottom<=innerHeight+1")
  await snap('rotate-'+width+'-')
 }
 await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
 await resize(390,844)
 await touch('.layerToggle');await touch('.layerModes button:nth-child(3)')
 await resize(844,390)
 await assess('landscape retains shop category',"document.querySelector('.mapModes [data-mode=Shops]').getAttribute('aria-pressed')==='true'")
 await touch('.mapSource')
 await assess('shop list after rotation',"!!document.querySelector('.placeDirectory button')")
 await touch('.placeDirectory button')
 const selected=await js("document.querySelector('.itemTitle').textContent")
 const coordinates=await js("document.querySelector('.coords').textContent")
 await resize(768,1024)
 await assess('same marker and selection in portrait',"document.querySelector('.itemTitle').textContent==="+JSON.stringify(selected)+"&&document.querySelector('.coords').textContent==="+JSON.stringify(coordinates))
 await touch('.sheetClose')
 await resize(1024,768)
 await touch('#find')
 await send('Input.insertText',{text:selected})
 await wait(170)
 await assess('loaded place appears in search',"Array.from(document.querySelectorAll('#hits button')).some(b=>b.textContent.startsWith("+JSON.stringify(selected)+"))")
 await touch('#hits button:not(.searchWorld)')
 await assess('local search selects shop',"document.querySelector('.itemTitle').textContent==="+JSON.stringify(selected))
 await touch('.hotAction')
 await assess('place carried into tablet draft',"page==='New favor'&&document.querySelector('.pinPreview small').textContent.includes("+JSON.stringify(coordinates.split(',')[0].slice(0,-1))+")")
 await snap('rotate-draft-')
 await touch('.compose .primary')
 await assess('posted on tablet',"page==='Tasks'&&places[s.tasks[0].place][0]==="+JSON.stringify(selected))
},false,true)
