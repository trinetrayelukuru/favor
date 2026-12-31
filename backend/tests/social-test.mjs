import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
const {call,login,db}=fixture()
const a=await login('Asha'),b=await login('Bhav'),c=await login('Chai'),d=await login('Devi')
let count=0
async function ask(actor,path,payload,status=200){
 const reply=await call('/api/'+path,{...actor,...(payload?{method:'POST',body:payload}:{})})
 const data=await reply.json()
 assert.equal(reply.status,status,path+' '+JSON.stringify(data))
 count++
 return data
}
const {id:team}=await ask(a,'groups',{name:'Library'},201)
const second=(await ask(a,'groups',{name:'Class'},201)).id
for(const person of [b,c])for(const id of [team,second])await ask(person,'join',await ask(a,'groups/'+id+'/invite',{}))
const state=x=>ask(x,'state')
const peers=async x=>(await ask(x,'live')).peers
assert((await state(a)).groups.every(g=>g.visibility==='ghost'))
await ask(a,'profile',{handle:'@Asha',photo:'/9j/2Q=='})
assert.equal((await state(a)).me.handle,'asha')
await ask(b,'profile',{handle:'ASHA'},409)
await ask(a,'profile',{handle:'x<0'},400)
await ask(a,'profile',{handle:'asha',photo:'https://elsewhere.invalid'},400)
for(const [who,status] of [[b,200],[d,404],[{},401]]){
 const res=await call('/api/avatar/'+a.who,who)
 assert.equal(res.status,status)
}
await ask(a,'preferences',{defaultMode:'custom',proximity:true,requests:true,radius:250})
assert.equal((await state(a)).me.radius,250)
await ask(b,'preferences',{defaultMode:'everyone',proximity:true,requests:false,radius:20},400)
await ask(a,'live/start',{},409)
await ask(d,'privacy',{team,mode:'everyone',viewers:[]},404)
const set=(mode,viewers=[])=>ask(a,'privacy',{team,mode,viewers})
const coords={lat:12.9704,lng:79.1598,accuracy:30}
const start=async()=>{
 const {stream}=await ask(a,'live/start',{})
 await ask(a,'live/update',{stream,...coords})
 return stream
}
assert.deepEqual((await set('custom',[b.who,d.who])).viewers,[b.who])
const first=await start()
assert.deepEqual((await peers(b)).map(p=>p.team),[team])
assert.equal((await peers(c)).length,0)
assert.equal((await peers(d)).length,0)
assert(!(await state(c)).members.some(m=>'lat'in m||'visibility'in m))
await set('ghost')
assert.equal((await peers(b)).length,0)
await ask(a,'live/update',{stream:first,...coords},409)
await set('everyone')
const stream=await start()
assert.equal((await peers(c))[0].lat,coords.lat)
assert.equal((await peers(b)).length,1)
await ask(a,'live/update',{stream,...coords,accuracy:900},400)
await ask(c,'live/update',{stream,...coords},409)
await ask(a,'groups/'+team+'/remove',{person:c.who})
assert.equal((await peers(c)).length,0)
await ask(a,'live/stop',{stream})
assert.equal((await peers(b)).length,0)
await ask(a,'live/update',{stream,...coords},409)
await start()
db.exec('UPDATE broadcasts SET expires=0')
assert.equal((await peers(b)).length,0)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM broadcasts').get().n,0)
await set('custom',[b.who])
await start()
await ask(b,'groups/'+team+'/remove',{person:b.who})
assert.equal((await peers(b)).length,0)
await ask(b,'join',await ask(a,'groups/'+team+'/invite',{}))
assert.equal((await peers(b)).length,0)
await set('everyone')
await start()
await ask(a,'logout',{})
assert.equal((await peers(b)).length,0)
db.close()
console.log(count+' social API checks passed plus membership, expiry, photo and revocation assertions')
