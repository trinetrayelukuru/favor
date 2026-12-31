require('./browser-qa.cjs')('provider',[[390,844],[1280,800]],async({width,height,js,send,click,key,tab,enter,assess,snap,check,wait})=>{
 const provider=()=>{
  window.trace=[]
  window.loopLocal={request:async raw=>{
   const url=new URL(raw),path=url.pathname
   trace.push(path)
   if(path.includes('/tile/')){
    if(window.breakTiles)throw Error('Synthetic tile outage')
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#1f2936"/><path d="M0 120h256M117 0v256" stroke="#455063" stroke-width="5"/></svg>',{headers:{'Content-Type':'image/svg+xml'}})
   }
   if(path.endsWith('/reverse'))return {ok:true,json:()=>({results:[{lat:+url.searchParams.get('lat'),lon:+url.searchParams.get('lon'),name:'Synthetic Gate'}]})}
   const shop={name:'Mock Bakery',lat:12.971,lon:79.154,formatted:'Mock Bakery, Katpadi'}
   return {ok:true,json:()=>({features:[shop,{name:'Remote shop',lat:26.9,lon:75.8}].map(properties=>({properties}))})}
  }}
  geoEnabled=()=>true;go('Nearby')
 }
 await js('('+provider.toString()+')()')
 const until=async(label,expr)=>{
  for(let i=0;i<65;i++){if(await js(expr)){check(width+' '+label,true);return}await wait(100)}
  check(width+' '+label,false)
 }
 const type=async str=>send('Input.insertText',{text:str})
 await until('auto discovery',"document.querySelector('.placeTray').innerText.includes('Mock Bakery')")
 await assess('reject remote',"!document.querySelector('.placeTray').innerText.includes('Remote shop')")
 await until('dark layer',"trace.some(u=>u.includes('dark-matter'))")
 const space=await js(`(()=>{
  const v=document.querySelector('.geoViewport'),r=v.getBoundingClientRect()
  for(let x=32;x<r.width-65;x+=18)for(let y=64;y<r.height-70;y+=18){
   const el=document.elementFromPoint(x+r.x,y+r.y)
   if(!v.contains(el)||el.closest('button'))continue
   return {x:r.left+x,y:r.top+y}
  }
 })()`)
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',...space})
 await until('hover reverse',"document.querySelector('.mapTip').textContent.includes('Synthetic Gate')")
 const coords=await js("document.querySelector('.mapTip').textContent.split(' · ').pop()")
 for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...space,button:'left',clickCount:1})
 await wait(480)
 await assess('cursor to selected coordinates',"document.querySelector('.coords').textContent==="+JSON.stringify(coords)+"&&document.querySelector('.itemTitle').textContent.includes('Synthetic Gate')")
 await assess('reuse reverse response',"trace.filter(u=>u.endsWith('/reverse')).length===1")
 await until('synthetic tiles rendered',"Array.from(document.querySelectorAll('.geoLayer img')).every(el=>el.naturalWidth===256)")
 await snap('standin')
 await click('.sheetClose')
 await click('.layerToggle')
 await click('dialog[open] .layerOption:nth-of-type(2)')
 await until('street switch',"trace.some(u=>u.includes('osm-bright'))")
 await click('.layerToggle')
 await click('dialog[open] .layerOption:nth-of-type(3)')
 await assess('minimal enabled',"!!document.querySelector('.minimal')")
 await js("document.querySelector('.geoViewport').focus(); window.baseCount=trace.filter(u=>u.endsWith('/places')).length")
 await key('ArrowLeft',37);await key('ArrowRight',39);await key('ArrowLeft',37)
 await until('moved map refresh',"trace.filter(u=>u.endsWith('/places')).length>baseCount")
 await click('#find')
 await type('Mock Bakery')
 await until('provider search',"document.querySelector('#hits').innerText.includes('Mock Bakery')")
 await enter()
 await wait(420)
 await assess('provider preview',"document.querySelector('.itemTitle').textContent==='Mock Bakery'")
 await click('.hotAction')
 await assess('provider draft',"page==='New favor'&&places[+document.querySelector('.compose').elements.place.value][0].includes('Mock Bakery')")
 await click('.compose .primary')
 await js('window.breakTiles=true;go("Nearby")')
 await until('tiles failed safely',"!!document.querySelector('.gridOnly .mapSetup')")
 await js('window.breakTiles=false')
 await click('.mapSetup')
 await until('retry',"!!document.querySelector('.geoLayer img[src]')&&!document.querySelector('.gridOnly')")
 await js('go("Tasks")')

})
