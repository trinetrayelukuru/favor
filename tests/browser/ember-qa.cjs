// Local synthetic map tiles and Android UI events. No external navigation.
const test=require('./browser-qa.cjs')
function fixture(){
 const n=value=>value<128?[value]:[(value&127)|128,...n(value>>>7)]
 const field=(key,value)=>[...n(key*8+2),...n(value.length),...value]
 const layer=(name,lines,polygon)=>field(3,[
  ...field(1,[...Buffer.from(name)]),
  ...lines.flatMap(line=>{
   const encoded=[]
   let x=0,y=0
   for(let i=0;i<line.length;i++){
    const [a,b]=line[i],dx=a-x,dy=b-y
    if(i===0)encoded.push(9)
    if(i===1)encoded.push((line.length-1)*8+2)
    encoded.push(...n(dx*2^(dx>>31)),...n(dy*2^(dy>>31)))
    x=a;y=b
   }
   if(polygon)encoded.push(15)
   return field(2,[24,polygon?3:2,...field(4,encoded)])
  })
 ])
 const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
 const roads=[],buildings=[]
 for(let x=0;x<4096;x+=512){
  roads.push([[0,x],[4096,x]],[[x,0],[x,4096]])
  for(let y=0;y<4096;y+=512){
   if(x<1280&&y<1536||y>2700&&x>2500)continue
   buildings.push(box(x+84,y+100,196,265),box(x+320,y+162,91,164))
  }
 }
 return [...layer('park',[box(0,0,1250,1550)],true),...layer('water',[box(2600,2720,1400,1220)],true),...layer('building',buildings,true),...layer('transportation',roads,false)]
}
test('ember',[[360,800],[412,915],[915,412],[800,1280]],async({js,click,wait,send,assess,key,enter,snap,width})=>{
 await wait(320)
 const check=(label,expr)=>assess(label,expr)
 await check('obsidian as clean default',"document.documentElement.dataset.theme==='obsidian'&&document.querySelector('.map').classList.contains('nightMap')")
 await js("favorPhone.setTheme('ember',true);go('Nearby');true")
 await wait(280)
 await check('selected ember with dark status bar',"favorPhone.ember()&&getComputedStyle(document.body).backgroundColor==='rgb(9, 10, 25)'&&document.querySelector('meta[name=theme-color]').content==='#090a19'&&document.querySelector('.map').classList.contains('emberMap')")
 await check('no overflow',"document.querySelector('header').scrollWidth<=innerWidth+1&&document.querySelector('nav').scrollWidth<=innerWidth+1")
 await js("s.ghost={2:true};createGroup(s,'Library club',[1,3]);go('Profile');true")
 await wait(390)
 await snap('ember-profile')
 await check('theme switch accessible',"document.querySelectorAll('.themeChoice').length===3&&document.querySelector('[data-theme-choice=ember]').getAttribute('aria-pressed')==='true'")
 await click('[data-theme-choice=paper]')
 await check('paper saved',"!favorPhone.ember()&&getComputedStyle(document.body).backgroundColor==='rgb(255, 253, 245)'&&memory.get('favor.appearance.v1')==='paper'&&document.querySelector('.brand img').src.endsWith('post.svg')")
 await js("go('Nearby');true")
 await check('paper map', "!document.querySelector('.emberMap')")
 await js("go('Profile');true")
 await js("document.querySelector('[data-theme-choice=ember]').focus()")
 await key(' ',32)
 await check('keyboard toggles without changing demo data',"favorPhone.ember()&&s.ghost[2]&&myGroups(s).length===1&&document.activeElement.matches('.themeChoice')")
 await click('.installFavor')
 await check('install help on loopback',"document.querySelector('.installHelp').textContent.includes('HTTPS')")
 await key('Escape',27)
 await js("window.fakePrompt=0;const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=()=>{fakePrompt++};event.userChoice=Promise.resolve({outcome:'dismissed'});window.dispatchEvent(event);true")
 await check('install only on choice',"!fakePrompt&&document.querySelector('.installFavor').textContent==='Install Favor'")
 await click('.installFavor')
 await check('dismissed install no false success',"fakePrompt===1&&!document.querySelector('.installFavor').disabled")
 await js("dispatchEvent(new Event('appinstalled'));true")
 await check('install success updates UI',"document.querySelector('.installFavor').disabled")
 await js("go('Tasks');true");await click('.viewGroups');await click('.groupEntry')
 await snap('ember-group')
 await js("go('Handover',1);true")
 await check('walking link has only destination and walking preference',`(()=>{
  const link=document.querySelector('.walkLink'),url=new URL(link.href)
  return url.hostname==='www.google.com'&&url.pathname==='/maps/dir/'&&[...url.searchParams.keys()].join(',')==='api,travelmode,destination'&&url.searchParams.get('destination')==='12.970830,79.160200'&&url.searchParams.get('travelmode')==='walking'&&link.referrerPolicy==='no-referrer'
 })()`)
 await js("accept(s,s.tasks[1]);go('Vault');openVault(1);true")
 await wait(320)
 await snap('ember-vault')
 await key('Escape',27)
 await js(`(()=>{
  const tile=new Uint8Array(${JSON.stringify(fixture())})
  window.fetch=async url=>{
   if(!String(url).startsWith(LoopAssets.world))throw Error('Unexpected resource')
   return {ok:true,json:async()=>({tiles:[LoopAssets.world+'/{z}/{x}/{y}']}),arrayBuffer:async()=>tile.buffer}
  }
  geoEnabled=()=>true
  go('Nearby')
 })()`)
 await wait(530)
 await check('local vector canvas rendered', "document.querySelector('.worldMap')?.width>100&&!document.querySelector('.geoFrame.gridOnly')")
 await check('ember palette reaches map canvas',`(()=>{
  const c=document.querySelector('.worldMap'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]===24&&pixels[i+1]===24&&pixels[i+2]===39)return true
  return false
 })()`)
 await snap('ember-fixture')
 await click('.layerToggle')
 await js("document.querySelector('.layerOption').click();true")
 await check('paper layer independently selectable',"!document.querySelector('.emberMap')&&favorPhone.ember()")
 await click('.layerToggle')
 await js("[...document.querySelectorAll('.layerOption')].find(b=>b.textContent==='Ember').click();true")
 await check('ember layer reselected',"!!document.querySelector('.emberMap')")
 await js("document.querySelector('.geoViewport').focus()")
 await key('ArrowLeft',37);await enter();await wait(270)
 await check('pin has directions link', "!!document.querySelector('.sheetBody .walkLink')")
 await click('.actions button:nth-child(2)')
 await check('single stop trip still works',"!!document.querySelector('.leg')&&!!document.querySelector('.sheetBody .walkLink')")
 await check('no focus or layout overflow after trip',"document.querySelector('.sheetBody').scrollWidth<=document.querySelector('.sheetBody').clientWidth+1")
})
