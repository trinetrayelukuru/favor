const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {fresh,createGroup,groupFor,changeMembers,groupShares,setGroupSharing,hideFromGroups,enterRange,announcePost,canViewFavor,deleteFavor,nearby,accept,complete}=require('../../frontend/js/model')
const s=fresh()
const team=createGroup(s,'Travel',[1,3])
const another=createGroup(s,'Study',[1,2])
assert(!groupShares(s,team))
assert(setGroupSharing(s,team.id,true))
s.me=1
assert(groupShares(s,team,0)&&!groupShares(s,another,0))
assert(setGroupSharing(s,another.id,true))
s.me=2
assert(!groupShares(s,team,0))
assert(!setGroupSharing(s,team.id,true))
s.me=0
assert(!groupShares(s,another,0))
assert(groupShares(s,another,1))
assert(changeMembers(s,another.id,[2]))
assert(changeMembers(s,another.id,[2,1]))
assert(!groupShares(s,another,1))
hideFromGroups(s)
assert(!groupShares(s,team))
s.ghost={0:true}
assert(!setGroupSharing(s,team.id,true))
s.ghost={}
const t={owner:0,helper:null,place:0,groupId:team.id,done:false,sharePin:true}
s.tasks.unshift(t)
announcePost(s,t)
assert.deepEqual(Object.keys(t.events),['1','3'])
s.me=1
assert(!deleteFavor(s,t))
accept(s,t)
assert.equal(t.events[0].type,'accepted')
complete(s,t,false,false)
assert.equal(t.events[0].type,'completed')
s.me=0
const before=JSON.stringify(s.history)
assert(deleteFavor(s,t))
assert(!deleteFavor(s,t))
assert.deepEqual(s.helpDays[1],[new Date(t.completedAt).toDateString()])
assert.equal(JSON.stringify(s.history),before)
assert(!s.tasks.includes(t))
const record=JSON.stringify(s)
assert(!record.includes('"events"'))
assert(!record.includes('"completedAt"'))
const pending={...t,events:{},helper:null,done:false}
s.tasks.unshift(pending)
s.me=1
accept(s,pending)
s.me=0
assert(deleteFavor(s,pending))
assert.equal(s.cancellations[1].type,'cancelled')
assert(!s.cancellations[2])
const old=nearby(s)
s.ghost[0]=true
enterRange(s,[])
assert(old.every(t=>!t.events?.[0]))
s.ghost[0]=false
enterRange(s,[])
const current=old.map(t=>t.events[0])
enterRange(s,[])
assert(old.every((t,i)=>t.events[0]===current[i]))
console.log('Mobile model checks passed')

// Execute notification click handling with stand-ins only.
async function workerTest(){
 let click,destination,focused=false,sent,closed=false
 const self={location:{href:'http://127.0.0.1:8000/alerts-worker.js'},addEventListener(type,fn){if(type==='notificationclick')click=fn},
  clients:{matchAll:async()=>[],openWindow:async url=>destination=url}}
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../../frontend/alerts-worker.js'),'utf8'),{self,URL})
 let done
 const event={notification:{close(){closed=true}},waitUntil(p){done=p}}
 click(event);await done
 assert(closed)
 assert.equal(destination,'http://127.0.0.1:8000/index.html#alerts')
 self.clients.matchAll=async()=>[{url:'http://127.0.0.1:8000/other.html'},{url:'http://127.0.0.1:8000/index.html?build=mobile-2',focus:()=>focused=true,postMessage:m=>sent=m.type}]
 click(event);await done
 assert(focused&&sent==='favor-alerts')
 console.log('Notification click handler checks passed with mock clients')
}
workerTest().catch(e=>{console.error(e);process.exitCode=1})
