// Only this test harness imports SQLite or substitutes Google endpoints.
// The deployable worker has no test route, identity header or development login.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../../backend/worker.mjs'
import {digest} from '../../backend/auth.mjs'
export const origin='https://favor.test'
export function fixture(){
 const db=new DatabaseSync(':memory:')
 db.exec('PRAGMA foreign_keys=ON')
 db.exec(readFileSync(new URL('../../backend/migrations/0001_groups.sql',import.meta.url),'utf8'))
 db.exec(readFileSync(new URL('../../backend/migrations/0002_social.sql',import.meta.url),'utf8'))
 const DB={
  prepare(sql){
   const q=db.prepare(sql)
   return {bind(...values){
    return {
     run:()=>{const result=q.run(...values);return {meta:{changes:result.changes,last_row_id:result.lastInsertRowid}}},
     first:()=>q.get(...values)||null,
     all:()=>({results:q.all(...values)}),
     batch:()=>({results:q.all(...values)})
    }
   }}
  },
  batch(items){
   db.exec('BEGIN')
   try{const rows=items.map(x=>x.batch());db.exec('COMMIT');return rows}
   catch(e){db.exec('ROLLBACK');throw e}
  }
 }
 const env={DB,APP_ORIGIN:origin,GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'stand-in-only'}
 async function call(path,{method='GET',body,cookie='',who,headers={}}={}){
  return worker.fetch(new Request(origin+path,{
   method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,...(who?{'X-Favor-User':String(who)}:{}),...headers},
   body:body===undefined?undefined:JSON.stringify(body)
  }),env)
 }
 async function login(name,verified=true){
  const start=await call('/api/auth/google',{method:'POST',body:{}})
  const url=new URL((await start.json()).url)
  assert.equal(url.origin,'https://accounts.google.com')
  assert.equal(url.searchParams.get('redirect_uri'),origin+'/api/auth/callback')
  assert.equal(url.searchParams.get('code_challenge_method'),'S256')
  const cookie=start.headers.get('Set-Cookie').split(';')[0]
  let sent=0
  const original=globalThis.fetch
  try{
   globalThis.fetch=async (path,options)=>{
    sent++
    if(path==='https://oauth2.googleapis.com/token'){
     assert.equal(await digest(options.body.get('code_verifier')),url.searchParams.get('code_challenge'))
     assert.equal(options.body.get('code'),'fake-code')
     return Response.json({access_token:'fake-access'})
    }
    assert.equal(path,'https://openidconnect.googleapis.com/v1/userinfo')
    assert.equal(options.headers.Authorization,'Bearer fake-access')
    return Response.json({sub:'subject-'+name,email:name+'@example.org',email_verified:verified,given_name:name})
   }
   const reply=await call('/api/auth/callback?state='+url.searchParams.get('state')+'&code=fake-code',{cookie})
   assert.equal(sent,2)
   assert.equal(reply.status,303)
   const cookies=reply.headers.getSetCookie()
   if(!verified){assert(!cookies.some(c=>c.startsWith('__Host-favor=')));return null}
   const sid=cookies.find(c=>c.startsWith('__Host-favor='))
   assert(sid&&sid.includes('Secure; HttpOnly; SameSite=Lax'))
   const session=sid.split(';')[0]
   const {me}=await (await call('/api/session',{cookie:session})).json()
   return {cookie:session,who:me.id,name}
  }finally{globalThis.fetch=original}
 }
 return {env,db,call,login}
}
