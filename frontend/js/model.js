const people=['Mira','Arjun','Leela','Dev']
// Approximate public landmarks. Source IDs in CAMPUS.md.
const places=[
 ['VIT Central Library',12.96932,79.15686,25,55,'periyar evr ev library lib vit vellore'],
 ['TT Annexe',12.97083,79.16020,59,34,'technology tower annexe annex vit'],
 ['VIT Bus Stop',12.96814,79.15625,19,72,'bus stand vit'],
 ['SJT Ground',12.96951,79.16329,85,52,'silver jubilee tower ground vit'],
 ['Katpadi Junction',12.97224,79.13643,50,50,'railway station katpadi jn kpd'],
 ['VIT Lake',12.96950,79.16050,62,51,'lake'],
 ['Greenos',12.96940,79.15840,41,54,'greenos park vit'],
 ['CS Hall',12.97017,79.15568,15,43,'cs hall vit'],
 ['VIT Estates Office & CTS',12.97018,79.15631,20,43,'cts'],
 ['Anna Audi Tennis Court',12.97049,79.15639,20,38,'tennis vit'],
 ['VIT Women’s Indoor Sports Room',12.97061,79.16071,64,37,'indoor sports'],
 ['PRP · Research Park',12.97142,79.16625,93,31,'prp vit'],
 ['Vellore Fort',12.92047,79.12833,50,50,'fort vellore city']
]
// Web Mercator clips the poles. Stored place indices and demo positions stay stable.
const service={west:-180,south:-85.05112878,east:180,north:85.05112878}
function meters(a,b){
 const rad=Math.PI/180
 const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2
 return 12742000*Math.asin(Math.sqrt(Math.min(1,h)))
}
function inArea(lat,lon){
 return Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=service.south&&lat<=service.north&&lon>=service.west&&lon<=service.east
}
function localMatch(place,query){
 const normalize=v=>v.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
 const label=normalize(place[0]+' '+(place[5]||''))
 return inArea(place[1],place[2])&&normalize(query).split(' ').every(word=>label.includes(word))
}
const jobs=['Pick up a parcel','Collect a book','Drop off documents','Pick up groceries']
const details=['Meet at the main entrance','Ask at the collection desk','Meet beside the marked pin']
function fresh(){
 return {me:0,groups:[],pos:[0,1,2,4],following:['01','10','02','20','30'],live:[],
 history:[[0,2,1,0],[3,0,0,0],[2,0,0,0],[0,0,0,0]],
 tasks:[[1,0,1],[2,1,0],[0,2,2],[3,4,3]].map(([owner,place,job],i)=>({owner,place,job,urgent:i===1,detail:i%3,receipt:i===1,form:i!==0,code:i===1,helper:null,done:false}))}
}
const follows=(s,a,b)=>s.following.includes(''+a+b)
const friend=(s,a,b)=>follows(s,a,b)&&follows(s,b,a)
const visiblePosition=(s,a,b)=>a===b||friend(s,a,b)&&s.live.includes(''+a+b)?s.pos[a]:null
function toggle(s,key,b){
 const a=s.me,id=''+a+b
 if(a===b||!people[b]||!['live','following'].includes(key)||key==='live'&&!friend(s,a,b))return
 s[key]=s[key].includes(id)?s[key].filter(x=>x!==id):s[key].concat(id)
 if(!friend(s,a,b))s.live=s.live.filter(x=>x!==id&&x!==''+b+a)
}
// GPS fixes never belong in the serialized demo state. The active profile alone
// uses a device reading for proximity. Group display has separate consent checks.
const devicePositions=new WeakMap()
function currentFix(s){
 const fix=devicePositions.get(s)
 return fix?.user===s.me?fix:null
}
function distance(s,t){
 const [,lat,lng]=places[s.pos[s.me]], [,y,x]=places[t.place]
 return Math.round(meters(currentFix(s)||{lat,lng},{lat:y,lng:x}))
}
// Group IDs are independent of array order and names. Missing groupId means
// an original mutual-friends favor. An unknown ID never falls back to friends.
function groupFor(s,id){
 return s.groups?.find(g=>g.id===id&&g.members.includes(s.me))
}
function myGroups(s){
 return (s.groups||[]).filter(g=>g.members.includes(s.me))
}
function groupMembers(owner,ids){
 return [...new Set([owner,...ids.filter(id=>Number.isInteger(id)&&!!people[id])])]
}
function createGroup(s,name,ids){
 const title=String(name||'').trim().replace(/\s+/g,' ')
 if(!title||title.length>48)return
 s.groups??=[]
 const id=s.groups.reduce((last,g)=>Math.max(last,g.id),0)+1
 const group={id,name:title,owner:s.me,members:groupMembers(s.me,ids)}
 s.groups.unshift(group)
 return group
}
function busyInGroup(s,id,person){
 return s.tasks.some(t=>t.groupId===id&&!t.done&&(person===t.owner||person===t.helper))
}
// A creator can edit the roster. Other members can only remove themselves.
// Keep both participants in the group until an outstanding favor is resolved.
function changeMembers(s,id,ids){
 const group=groupFor(s,id)
 if(!group)return false
 const next=groupMembers(group.owner,ids)
 if(s.me!==group.owner){
  const remaining=group.members.filter(i=>i!==s.me)
  if(next.length!==remaining.length||!remaining.every(i=>next.includes(i)))return false
 }
 if(group.members.some(i=>!next.includes(i)&&busyInGroup(s,id,i)))return false
 if(group.visible)group.visible=group.visible.filter(i=>next.includes(i))
 group.members=next
 return true
}
function groupShares(s,g,user=s.me){
 return !!g&&g.members.includes(s.me)&&g.members.includes(user)&&!s.ghost?.[user]&&!!g.visible?.includes(user)
}
function setGroupSharing(s,id,on){
 const g=groupFor(s,id)
 if(!g||on&&s.ghost?.[s.me])return false
 g.visible=(g.visible||[]).filter(i=>i!==s.me)
 if(on)g.visible.push(s.me)
 return true
}
function hideFromGroups(s){
 for(const g of myGroups(s))if(g.visible)setGroupSharing(s,g.id,false)
}
function canSeeGroupPost(s,t){
 if(!t||t.groupId==null||!groupFor(s,t.groupId))return false
 return t.owner===s.me||t.helper===s.me||!!t.sharePin||distance(s,t)<=1500
}
function canViewFavor(s,t){
 if(!t||(t.groupId!=null&&!groupFor(s,t.groupId)))return false
 if(t.owner===s.me||t.helper===s.me)return true
 if(t.done||t.helper!==null)return false
 return t.groupId!=null?canSeeGroupPost(s,t):friend(s,s.me,t.owner)&&(!!t.sharePin||distance(s,t)<=1500)
}
function canAccept(s,t){
 if(s.online&&!currentFix(s))return false
 return canViewFavor(s,t)&&t.owner!==s.me&&!t.done&&t.helper===null&&distance(s,t)<=1500
}
function nearby(s){
 return s.tasks.filter(t=>canAccept(s,t)).sort((a,b)=>distance(s,a)-distance(s,b))
}
// Each task carries its short activity log. Removing it also removes these
// entries, and the inbox checks current access every time it opens.
function recordActivity(s,t,type,user){
 if(user===s.me&&type!=='nearby'||type==='nearby'&&s.ghost?.[user])return
 t.events??={}
 t.events[user]={type,at:Date.now()}
}
function announcePost(s,t){
 people.forEach((_,me)=>{
  if(me!==s.me&&canViewFavor({...s,me},t))recordActivity(s,t,'posted',me)
 })
}
function enterRange(s,previous){
 const fresh=nearby(s).filter(t=>!previous.includes(t))
 for(const t of fresh){
  const event=t.events?.[s.me]
  if(event?.type!=='nearby'||Date.now()-event.at>600000)recordActivity(s,t,'nearby',s.me)
 }
 return fresh.length
}
function deleteFavor(s,t){
 const i=s.tasks.indexOf(t)
 if(i<0||t.owner!==s.me||!canViewFavor(s,t))return false
 if(t.done&&Number.isFinite(t.completedAt)){
  // Retain just the day for the existing helper streak, never the deleted post.
  const days=(s.helpDays??={})[t.helper]??=[]
  const day=new Date(t.completedAt).toDateString()
  if(!days.includes(day))days.push(day)
 }
 if(!t.done&&t.helper!==null){
  const notices=s.cancellations??={}
  notices[t.helper]={type:'cancelled',at:Date.now()}
 }
 s.tasks.splice(i,1)
 return true
}
function accept(s,t){
 if(s.tasks.includes(t)&&canAccept(s,t)){
  t.helper=s.me
  t.events={}
  recordActivity(s,t,'accepted',t.owner)
 }
}
function complete(s,t,r,f){
 if(!canViewFavor(s,t)||t.helper!==s.me||t.done||t.receipt&&!r||t.form&&!f)return
 t.done=true; t.completedAt=Date.now()
 t.received=t.receipt
 t.signed=t.form
 s.history[s.me][t.owner]++
 recordActivity(s,t,'completed',t.owner)
}
if(typeof module!=='undefined')module.exports={groupShares,setGroupSharing,hideFromGroups,enterRange,announcePost,deleteFavor,fresh,toggle,visiblePosition,nearby,accept,complete,distance,groupFor,myGroups,createGroup,changeMembers,canSeeGroupPost,canViewFavor,canAccept}
