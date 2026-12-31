import {fixture} from './fixture.mjs'
import assert from 'node:assert/strict'
const {env,db,call,login}=fixture()
let checked=0
async function expect(promise,status){
 const r=await promise
 const data=await r.json()
 assert.equal(r.status,status,JSON.stringify(data))
 checked++
 return data
}
const post=(actor,path,body={},status=200)=>expect(call('/api/'+path,{...actor,method:'POST',body}),status)
const state=a=>expect(call('/api/state',a),200)
const dbBinding=env.DB
env.DB=null
assert.equal((await expect(call('/api/session'),200)).configured,false)
await post({},'auth/google',{},503)
env.DB=dbBinding
await expect(call('/api/state'),401)
await expect(call('/api/auth/google',{method:'POST',headers:{Origin:'https://elsewhere.test'}}),403)
assert.equal((await call('/api/auth/callback?state=wrong&code=no')).status,303)
assert.equal(await login('Unverified',false),null)
const a=await login('Asha'),b=await login('Bhav'),c=await login('Chris'),d=await login('Diya')
assert.equal((await login('Asha')).who,a.who)
await expect(call('/api/state',{...a,who:b.who}),401)
const {id}=await post(a,'groups',{name:'Library & friends'},201)
const team='groups/'+id+'/'
await post(b,team+'invite',{},404)
await post(a,'groups',{name:'<script>'},400)
const first=await post(a,team+'invite')
const second=await post(a,team+'invite')
await post(b,'join',first,409)
await post(b,'join',second)
await post(c,'join',second,409)
await post(c,'join',await post(a,team+'invite'))
const expires=await post(a,team+'invite')
db.exec('UPDATE invitations SET expires=1')
await post(d,'join',expires,409)
const pin={lat:12.96932,lng:79.15686,accuracy:30}
const body={team:id,owner:d.who,...pin,job:1,detail:2,label:'Sample library',receipt:true,form:true}
await post(d,'favors',body,404)
await post(a,'favors',{...body,lng:181},400)
await post(a,'favors',{...body,label:'<img src=x>'},400)
const task=await post(a,'favors',body,201)
const path='favors/'+task.id+'/'
assert.equal((await state(a)).tasks[0].owner,a.who)
assert.equal((await state(b)).tasks[0].detail,null)
assert.equal((await state(d)).tasks.length,0)
assert.equal((await state(d)).members.length,0)
assert(!JSON.stringify(await state(b)).includes('subject-'))
await post(a,path+'accept',pin,404)
await post(d,path+'accept',pin,404)
await post(b,path+'accept',{...pin,lat:13.5},403)
await post(b,path+'accept',{...pin,accuracy:501},400)
await post(b,path+'accept',{},400)
const race=await Promise.all([b,c].map(actor=>call('/api/'+path+'accept',{...actor,method:'POST',body:pin})))
assert.deepEqual(race.map(r=>r.status).sort(),[200,409])
const [winner,other]=race[0].ok?[b,c]:[c,b]
assert.equal((await state(winner)).tasks[0].detail,2)
assert.equal((await state(other)).tasks[0].detail,null)
await post(a,team+'remove',{person:winner.who},409)
await post(other,team+'remove',{person:a.who},409)
await post(winner,path+'complete',{receipt:true},409)
await post(other,path+'complete',{receipt:true,form:true},409)
await post(winner,path+'complete',{receipt:true,form:true})
await post(winner,path+'complete',{receipt:true,form:true},409)
assert.equal((await state(winner)).me.points,1)
assert.equal((await state(a)).me.received,1)
await post(winner,path+'delete',{},404)
await post(a,team+'remove',{person:other.who})
assert.equal((await state(other)).tasks.length,0)
await post(a,path+'delete')
assert.equal((await state(a)).tasks.length,0)
assert.equal((await state(winner)).me.points,1)
await post(a,'logout')
await expect(call('/api/state',a),401)
db.exec('UPDATE sessions SET expires=0')
await expect(call('/api/state',winner),401)
db.close()
console.log(checked+' request status checks passed plus Google flow stand-ins, data isolation, claim race and score assertions')
