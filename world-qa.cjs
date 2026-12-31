// Opt-in public data test. browser-qa restricts network traffic and replaces storage.
require('./browser-qa.cjs')('world',[[1280,800],[390,844],[320,640]],async({width,js,click,assess,send,key,enter,wait,snap,check})=>{
 const poll=async expr=>{
  for(let i=0;i<100;i++){
   if(await js(expr))return true
   await wait(160)
  }
  return false
 }
 const load=async name=>{
  await wait(200)
  const done=await poll("document.querySelector('.geoState')?.dataset.status!=='Loading map…'")
  const info=await js("(()=>{const q=s=>document.querySelector(s);return [q('.mapSource')?.textContent,q('.mapReadout')?.textContent,document.querySelectorAll('.poi:not([hidden])').length,q('.placeRow button')?.textContent,q('.geoState')?.dataset.status]})()")
  console.log(width,name,info)
  check(width+' '+name+' mapped places',done&&info[4]===''&&info[2]>0,info)
  await assess(name+' no overflow',"document.body.scrollWidth<=innerWidth&&root.scrollWidth<=innerWidth+1")
  await wait(250);await snap('world-'+name)
 }
 const find=async text=>{
  await js("document.querySelector('#find').focus()")
  await send('Input.insertText',{text})
  await enter()
 }
 await load('VIT')
 if(width===1280){
  await find('Kyoto')
  const hit=await poll("document.querySelector('.photonResult')||document.querySelector('#hits small[role=status]').textContent.includes('unavailable')")
  check('Photon search returns Japan',hit&&await js("document.querySelector('.photonResult')?.innerText.includes('Japan')"),await js("document.querySelector('#hits').innerText.slice(0,180)"))
  await snap('world-search')
  if(await js("!!document.querySelector('.photonResult')")){
   await key('ArrowDown',40);await enter()
   await load('Kyoto')
   await assess('search leaves simulated stop unchanged',"s.pos[0]===0 && Math.abs(parseFloat(document.querySelector('.mapReadout').textContent)-35)<0.1")
  }else await key('Escape',27)
 }
 const city=width===1280?'London':width===390?'NYC':'Tokyo'
 await find(({London:'51.511, -0.128',NYC:'40.758, -73.986',Tokyo:'35.681, 139.766'})[city])
 await load(city)
 await assess('no VIT leakage',"![...document.querySelectorAll('.placeRow button')].some(b=>/VIT demo|VIT Central Library/.test(b.innerText))")
 async function filter(mode){
  const sel='.mapModes [data-mode='+mode+']'
  if(await js("!!document.querySelector("+JSON.stringify(sel)+").offsetWidth"))await click(sel)
  else{await click('.layerToggle');await click('.layerModes button:nth-child('+(mode==='All'?1:3)+')')}
 }
 if(width===390)await find('shops')
 else await filter('Shops')
 await load(city+'-shops')
 await assess('filtered map only contains shops',"[...document.querySelectorAll('.poi')].every(b=>['shop','food','health'].includes(b.dataset.category))")
 await click(width===390?'.mapSource':'.listToggle')
 await assess('list contains sourced real places',"!!document.querySelector('.placeDirectory button small')?.innerText.includes('OSM')")
 await snap('world-list')
 await key('Escape',27)
 await js("document.querySelector('.geoViewport').focus()")
 const before=await js("document.querySelector('.mapReadout').textContent")
 await key('ArrowRight',39)
 await assess('pan by keyboard',"document.querySelector('.mapReadout').textContent!=="+JSON.stringify(before))
 await key('+',187);await wait(300)
 await assess('zoom by keyboard',"Number(document.querySelector('.geoState').dataset.zoom)>=17")
 await filter('All')
 check(width+' at least one selectable marker after zoom',await poll("!!document.querySelector('.poi:not([hidden])')"))
 if(await js("!!document.querySelector('.poi:not([hidden])')")){
  const name=await js("document.querySelector('.poi:not([hidden])').title")
  await click('.poi:not([hidden])')
  await assess('mapped marker selects place',"document.querySelector('.itemTitle').textContent==="+JSON.stringify(name.split(',')[0]))
  await click('.hotAction')
  await assess('place becomes draft',"page==='New favor'&&places[+document.querySelector('.compose').elements.place.value][0]==="+JSON.stringify(name))
  await wait(260);await snap('world-draft')
  await js("document.querySelector('.compose').requestSubmit()")
  await assess('worldwide task created',"page==='Tasks'&&places[s.tasks[0].place][0]==="+JSON.stringify(name))
  await js("s.me=1;go('Tasks')")
  await assess('mutual friend sees location without auto-accept',"document.querySelector('section').innerText.includes("+JSON.stringify(name)+")&&!nearby(s).includes(s.tasks[0])")
  await js("s.pos[1]=s.tasks[0].place;go('Nearby')")
  await assess('eligible at new demo stop',"nearby(s).includes(s.tasks[0])")
  await js("accept(s,s.tasks[0]);go('Handover',0)")
  await assess('accepted pin on handover',"s.tasks[0].helper===1&&document.querySelector('.favorLocation')?.textContent.includes(places[s.tasks[0].place][1].toFixed(6))")
  await js("s.me=0;go('Nearby')")
 }
 await js("document.querySelector('[aria-label^=Recenter]').click()")
 await assess('recenter returns to VIT stop',"document.querySelector('.mapReadout').textContent.startsWith('12.96932')")
 if(width===390){
  await find('-33.8688, 151.2093')
  await load('Sydney')
  await js("go('Tasks');go('Nearby')")
  await assess('browsing camera retained across navigation',"document.querySelector('.mapReadout').textContent.startsWith('-33.86880')")
  await click('.layerToggle');await click('.layerOption:nth-of-type(2)')
  await assess('light streets',"document.querySelector('.geoFrame').classList.contains('lightMap')")
  await click('.layerToggle');await click('.layerOption:nth-of-type(3)')
  await assess('minimal mode hides points only',"!!document.querySelector('.minimal canvas')&&!document.querySelector('.poi')")
  await click('.layerToggle');await click('.layerOption:nth-of-type(1)')
  await find('0, 179.9999')
  await js("document.querySelector('.geoViewport').focus()")
  await key('ArrowRight',39)
  await assess('wrap beyond 180 degrees',"document.querySelector('.mapReadout').textContent.includes('-179.')")
  await js("document.querySelector('.zoomBar button:last-child').click();document.querySelector('.zoomBar button:last-child').click();document.querySelector('.zoomBar button:last-child').click()")
  await poll("document.querySelector('.geoState')?.dataset.status!=='Loading map…'")
  await assess('low zoom has no stale places',"!document.querySelector('.poi')&&document.querySelector('.mapSource').textContent.includes('Zoom in')")
  await js("window.publicFetch=fetch;window.fetch=async()=>{throw Error('Simulated data outage')}")
  await find('48.858, 2.294')
  await wait(350)
  await assess('explicit map failure',"document.querySelector('.mapSource').textContent.includes('unavailable')&&!document.querySelector('.retryMap').hidden&&!document.querySelector('.poi')")
  await snap('world-outage')
  await find('London')
  await wait(1600)
  await assess('explicit search failure',"document.querySelector('#hits [role=status]').innerText.includes('unavailable')")
  await key('Escape',27)
  await js("window.fetch=window.publicFetch")
  await click('.retryMap')
  await load('Paris-retry')
 }
 await js("s=fresh();restorePins();go('Nearby')")
},false,true)
