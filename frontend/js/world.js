// Small, read-only Mapbox vector tile decoder for OpenFreeMap's OpenMapTiles layers.
// Draw data directly. No map SDK, account, remote code or persistent tile cache.
;(function(global){
'use strict'
const utf8=new TextDecoder()
function reader(bytes){
 let pos=0
 function uint(){
  let value=0,mult=1
  for(let i=0;i<10&&pos<bytes.length;i++){
   const byte=bytes[pos++]
   value+=(byte&127)*mult
   if(byte<128)return value
   mult*=128
  }
  throw Error('Invalid vector data')
 }
 const more=()=>pos<bytes.length
 function fields(fn){
  while(more()){
   const tag=uint(),type=tag&7
   if(type===0){fn(tag>>>3,uint());continue}
   const len=type===2?uint():type===1?8:type===5?4:-1
   if(len<0||pos+len>bytes.length)throw Error('Bad vector field')
   if(type===2)fn(tag>>>3,bytes.subarray(pos,pos+len))
   pos+=len
  }
 }
 return {fields,uint,more}
}
function geometry(data){
 const {uint,more}=reader(data)
 const coords=[]
 let x=0,y=0,line
 const delta=()=>{const n=uint();return (n>>>1)^-(n&1)}
 while(more()){
  const cmd=uint(),op=cmd&7,count=cmd>>>3
  if(op===7){if(line)line.push(line[0],line[1]);continue}
  if(op!==1&&op!==2)throw Error('Bad geometry')
  for(let i=0;i<count;i++){
   if(op===1){line=[];coords.push(line)}
   x+=delta();y+=delta()
   line.push(x,y)
  }
 }
 return coords
}
const needed=new Set(['landcover','landuse','park','water','waterway','boundary','building','transportation','place','transportation_name','poi','water_name'])
function decode(buffer){
 const groups=Object.create(null)
 reader(new Uint8Array(buffer)).fields((field,layer)=>{
  if(field!==3)return
  let name,extent=4096
  const keys=[],values=[],features=[]
  reader(layer).fields((f,v)=>{
   if(f===1)name=utf8.decode(v)
   if(f===2)features.push(v)
   if(f===3)keys.push(utf8.decode(v))
   if(f===4){
    let value
    reader(v).fields((k,n)=>{value=k===1?utf8.decode(n):n})
    values.push(value)
   }
   if(f===5)extent=v
  })
  if(!needed.has(name)||!extent)return
  const list=groups[name]=[]
  for(const feature of features){
   let type,data
   const attrs=Object.create(null)
   reader(feature).fields((f,v)=>{
    if(f===2){
     const tags=reader(v)
     while(tags.more())attrs[keys[tags.uint()]]=values[tags.uint()]
    }
    if(f===3)type=v
    if(f===4)data=v
   })
   const title=attrs['name:en']||attrs.name||attrs['name:latin']||''
   if(!data||(!title&&['poi','transportation_name','water_name','place'].includes(name)))continue
   const paths=geometry(data)
   if(paths.length)list.push({title,type,extent,paths,kind:attrs.class||'',sub:attrs.subclass||'',rank:+attrs.rank||100,level:+attrs.admin_level||0})
  }
 })
 return groups
}

function category(kind,sub){
 const value=kind+' '+sub
 if(/cafe|coffee|tea_shop/.test(value))return 'cafe'
 if(/restaurant|fast_food|bakery|ice_cream|pub|beer|\bbar\b|food_court/.test(value))return 'food'
 if(/pharmacy|hospital|doctor|clinic|dentist/.test(value))return 'health'
 if(/shop|store|grocery|market|mall|clothes|hairdresser|convenience|books|laundry|florist|electronics|butcher|greengrocer/.test(value))return 'shop'
 if(/railway|bus|station|ferry|tram|subway|airport/.test(value))return 'transit'
 if(/college|university|school|library/.test(value))return 'study'
 if(/park\b|garden|playground|pitch/.test(value))return 'park'
 return 'place'
}
function isCategory(p,mode){
 if(mode==='All')return true
 if(mode==='Food')return ['food','cafe'].includes(p.category)
 if(mode==='Shops')return p.category==='shop'||p.kind==='pharmacy'||p.kind==='bakery'
 return mode==='Transit'?p.category==='transit':false
}
const icons={
 shop:'M4 8h16l1 13H3L4 8Zm4 1V6a4 4 0 0 1 8 0v3',
 cafe:'M3 7h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 8h2a3 3 0 0 1 0 6h-2M7 2v2m5-2v2',
 food:'M4 3v6q0 3 4 3t4-3V3M8 3v18m11 0V3q-4 2-4 11h4',
 health:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
 transit:'M5 4q7-3 14 0v13H5ZM5 11h14M8 14h1m6 0h1M9 17l-3 4m9-4 3 4',
 study:'M2 9l10-5 10 5-10 5ZM6 11v6l6 3 6-3v-6m4-2v7',
 park:'M12 2 5 11h3l-5 6h18l-5-6h3ZM12 17v5',
 place:'M3 9l9-6 9 6Zm2 3v5m7-5v5m7-5v5M3 21h18'
}
const glyph=key=>'<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+(icons[key]||icons.place)+'"/></svg>'
const dark={base:'#19232e',urban:'#1d2936',park:'#163831',forest:'#15342e',building:'#2b3948',edge:'#354654',water:'#103e59',shore:'#27546a',minor:'#364758',road:'#52677a',main:'#748ca2',trunk:'#b4a17c',rail:'#738397',path:'#425563',label:'#d3e1ee',dim:'#a2b9cf',ink:'#111d29'}
const ember={base:'#181827',urban:'#1e1c2b',park:'#263a33',forest:'#20342e',building:'#373140',edge:'#514455',water:'#1b3852',shore:'#39586e',minor:'#494155',road:'#62556a',main:'#99817c',trunk:'#d69964',rail:'#9e8c89',path:'#635769',label:'#ffe3c3',dim:'#d9c2b2',ink:'#100e1c'}
const paper={base:'#f1eede',urban:'#ece9dc',park:'#c3dfbe',forest:'#aacfac',building:'#d8d4c7',edge:'#c3bfb2',water:'#a2d4cb',shore:'#77ab9e',minor:'#fffdf5',road:'#fffef8',main:'#fffcf1',trunk:'#ecc893',rail:'#8c8474',path:'#bcb7a6',label:'#29372e',dim:'#4c564b',ink:'#fdfbf1'}
const light={base:'#ecece7',urban:'#e4e6e1',park:'#cbe1c4',forest:'#bddbb9',building:'#d0d5d4',edge:'#c7ccca',water:'#a1d9f4',shore:'#92c6df',minor:'#f8f9f6',road:'#fff',main:'#fffbdd',trunk:'#ffcf82',rail:'#9e9ea8',path:'#bec5bf',label:'#263449',dim:'#455768',ink:'#fff'}
function tileArt(ctx,tile,z,palette,labels,points,w,h){
 const {left,top,size,groups,x,y,count}=tile
 const c=palette
 ctx.save()
 ctx.translate(left,top)
 ctx.beginPath();ctx.rect(0,0,size,size);ctx.clip()
 ctx.fillStyle=c.base;ctx.fillRect(0,0,size,size)
 ctx.lineCap=ctx.lineJoin='round'
 function shape(f,fill,stroke,width=1){
  if(!fill&&!stroke)return
  const k=size/f.extent
  ctx.beginPath()
  for(const line of f.paths){
   ctx.moveTo(line[0]*k,line[1]*k)
   for(let i=2;i<line.length;i+=2)ctx.lineTo(line[i]*k,line[i+1]*k)
  }
  if(fill){ctx.fillStyle=fill;ctx.fill('evenodd')}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 for(const f of groups.landuse||[])shape(f,/park|grass|garden|cemetery|pitch/.test(f.kind)?c.park:c.urban)
 for(const f of groups.landcover||[])if(/wood|forest|grass|farmland|wetland/.test(f.kind))shape(f,f.kind==='wood'?c.forest:c.park)
 for(const f of groups.park||[])if(f.type===3&&z>=10)shape(f,c.park)
 for(const f of groups.water||[])shape(f,c.water,c.shore,.7)
 for(const f of groups.waterway||[])shape(f,null,c.water,f.kind==='river'?3:1)
 for(const f of groups.building||[])shape(f,c.building,z>=16?c.edge:null,.65)
 ctx.setLineDash([4,4])
 for(const f of groups.boundary||[])if(f.level<=4)shape(f,null,c.rail,f.level===2?1.3:.65)
 ctx.setLineDash([])
 const roads=groups.transportation||[],factor=Math.max(.26,Math.min(2.6,2**((z-16)*.56)))
 for(const f of roads){
  if(f.type===3){shape(f,c.minor);continue}
  if(/motorway|trunk|primary|secondary|tertiary/.test(f.kind))continue
  if(/rail/.test(f.kind)){
   ctx.setLineDash([5,3]);shape(f,null,c.rail,1.6*factor);ctx.setLineDash([])
  }else if(/path|track|cycleway|footway/.test(f.kind))shape(f,null,c.path,Math.max(.7,1.6*factor))
  else{
   const width=(f.kind==='minor'?5.4:3.2)*factor
   if(c===paper)shape(f,null,'#cac6b9',width+1.6)
   shape(f,null,f.kind==='minor'?c.road:c.minor,width)
  }
 }
 for(const f of roads){
  if(!/motorway|trunk|primary|secondary|tertiary/.test(f.kind))continue
  const major=/motorway|trunk/.test(f.kind),width=(major?9:f.kind==='tertiary'?5.4:7)*factor
  shape(f,null,c.edge,width+1.5);shape(f,null,major?c.trunk:c.main,width)
 }
 ctx.restore()
 for(const group of ['place','water_name','transportation_name']){
  for(const f of groups[group]||[]){
   if(f.title.length>55)continue
   const k=size/f.extent,line=f.paths[0]
   let px=line[0],py=line[1],angle=0
   if(f.type===2){
    let best=0
    for(let i=2;i<line.length;i+=2){
     const dx=line[i]-line[i-2],dy=line[i+1]-line[i-1],len=Math.hypot(dx,dy)
     if(len<=best)continue
     best=len;px=line[i]-dx/2;py=line[i+1]-dy/2
     angle=Math.atan2(dy,dx)
     if(Math.abs(angle)>Math.PI/2)angle+=Math.PI
    }
    if(best*k<f.title.length*4.3)continue
   }
   const lx=px*k+left,ly=py*k+top
   if(lx<0||lx>w||ly<0||ly>h)continue
   const big=group==='place'&&/country|state|city|town/.test(f.kind)
   labels.push({lx,ly,title:f.title,angle,big,rank:group==='place'?f.rank:1000,road:group==='transportation_name'})
  }
 }
 if(z<14)return
 for(const f of groups.poi||[]){
  const [u,v]=f.paths[0],dx=u/f.extent,dy=v/f.extent
  if(dx<0||dy<0||dx>=1||dy>=1)continue
  const px=left+dx*size,py=top+dy*size
  if(px<0||px>=w||py<0||py>=h)continue
  const p=unprojectPin((x+dx)/count,(y+dy)/count)
  const name=geoLabel(f.title).trim()
  if(!name)continue
  const id=name.toLowerCase()+p.lat.toFixed(5)+','+p.lng.toFixed(5)
  if(points.has(id))continue
  points.set(id,{...p,geo:name,osm:true,kind:f.sub||f.kind,category:category(f.kind,f.sub),distance:Math.hypot(px-w/2,py-h/2)})
 }
}
function lettering(ctx,list,c,w,h){
 const placed=[],seen=new Set()
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
 for(const l of list.sort((a,b)=>a.rank-b.rank)){
  const {title,lx:x,ly:y,big,angle,road}=l
  if(seen.has(title))continue
  ctx.font=(big?'650 16':road?'500 11':'600 13')+'px "Segoe UI",sans-serif'
  const half=ctx.measureText(title).width/2+6
  const dx=Math.abs(Math.cos(angle))*half+7,dy=Math.abs(Math.sin(angle))*half+9
  if(x<dx||x>w-dx||y<dy||y>h-dy||placed.some(([a,b,m,n])=>Math.abs(a-x)<m+dx&&Math.abs(b-y)<n+dy))continue
  placed.push([x,y,dx,dy]);seen.add(title)
  ctx.save();ctx.translate(x,y);ctx.rotate(angle)
  ctx.lineWidth=3;ctx.strokeStyle=c.ink;ctx.strokeText(title,0,0)
  ctx.fillStyle=road?c.dim:c.label;ctx.fillText(title,0,0)
  ctx.restore()
  if(placed.length>90)break
 }
}

// Only request tiles intersecting this viewport. Share pending requests across map screens.
const cache=new Map(),queue=[]
let running=0,manifest
async function get(url,type){
 const abort=new AbortController()
 const timer=setTimeout(()=>abort.abort(),12000)
 try{
  const r=await fetch(url,{signal:abort.signal,credentials:'omit',referrerPolicy:'origin',redirect:'error'})
  if(!r.ok)throw Error('Map unavailable')
  return await r[type]()
 }finally{clearTimeout(timer)}
}
async function loadTile(id){
 manifest??=get(LoopAssets.world,'json').then(data=>{
  const path=data.tiles[0]
  if(new URL(path).origin!==new URL(LoopAssets.world).origin||!path.includes('{z}/{x}/{y}'))throw Error('Unknown tile source')
  return path
 }).catch(err=>{manifest=null;throw err})
 const path=await manifest
 return decode(await get(path.replace('{z}/{x}/{y}',id),'arrayBuffer'))
}
function pump(){
 while(running<4&&queue.length){
  const job=queue.shift()
  if(!job.wanted()){cache.delete(job.id);continue}
  running++
  loadTile(job.id).then(data=>job.groups=data,()=>job.failed=true).finally(()=>{
   running--
   for(const fn of job.clients.values())fn()
   job.clients.clear()
   pump()
  })
 }
}
function mount(frame,layer,draw){
 const canvas=document.createElement('canvas')
 canvas.className='worldMap'
 canvas.setAttribute('aria-hidden','true')
 layer.prepend(canvas)
 const ctx=canvas.getContext('2d')
 const retry=document.createElement('button')
 retry.type='button';retry.className='retryMap';retry.textContent='Retry map';retry.hidden=true
 frame.querySelector('.geoCredit').append(retry)
 let last='',current=new Set(),output={},scheduled=false
 function update(){
  if(scheduled||!frame.isConnected)return
  scheduled=true
  requestAnimationFrame(()=>{scheduled=false;last='';if(frame.isConnected)draw()})
 }
 retry.onclick=()=>{
  for(const id of current)if(cache.get(id)?.failed)cache.delete(id)
  manifest=null;last='';draw()
 }
 function render(w,h,z,left,top){
  const ratio=Math.min(devicePixelRatio||1,2)
  const bright=frame.classList.contains('lightMap'),night=frame.classList.contains('nightMap')
  const warm=frame.classList.contains('emberMap')
  const key=[w,h,z,left,top,bright,night,warm,ratio].join('/')
  if(last===key)return output
  last=key
  const palette=bright?light:night?dark:warm?ember:paper
  const level=Math.max(0,Math.min(14,z-1)),count=2**level,size=256*2**(z-level)
  const parts=[],labels=[],points=new Map()
  current=new Set()
  let failed=0,loading=0
  for(let x=Math.floor(left/size);x*size<left+w;x++){
   for(let y=Math.max(0,Math.floor(top/size));y<count&&y*size<top+h;y++){
    const id=level+'/'+((x%count+count)%count)+'/'+y
    current.add(id)
    let job=cache.get(id)
    if(!job){
     job={id,clients:new Map(),wanted:()=>[...job.clients.keys()].some(fn=>fn(id))}
     queue.push(job)
    }
    cache.delete(id);cache.set(id,job)
    if(job.groups)parts.push({groups:job.groups,x,y,count,size,left:x*size-left,top:y*size-top})
    else if(job.failed)failed++
    else{loading++;job.clients.set(wanted,update)}
   }
  }
  for(const [id,job]of cache){
   if(cache.size<=28)break
   if((job.groups||job.failed)&&!current.has(id))cache.delete(id)
  }
  pump()
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  ctx.scale(ratio,ratio)
  for(const part of parts)tileArt(ctx,part,z,palette,labels,points,w,h)
  lettering(ctx,labels,palette,w,h)
  retry.hidden=!failed
  frame.classList.toggle('gridOnly',!parts.length)
  const status=failed?(parts.length?'Partial map':'Map unavailable'):loading?'Loading map…':z<14?'Zoom in for places':''
  output={rows:[...points.values()].sort((a,b)=>a.distance-b.distance),status,failed,loading}
  return output
 }
 function wanted(id){return frame.isConnected&&current.has(id)}
 return {render}
}
global.FavorWorld={mount,glyph,isCategory}
if(typeof module!=='undefined')module.exports={decode,category,isCategory}
})(globalThis)
