// Run the deployed callback in workerd with synthetic Google and database
// stand-ins. Construct real runtime Requests, but never send them.
import {start,callback} from './auth.mjs'
export default {
 async test(){
  const check=(ok,label)=>{if(!ok)throw Error(label)}
  const env={APP_ORIGIN:'https://favor.test',GOOGLE_CLIENT_ID:'fixture',GOOGLE_CLIENT_SECRET:'fixture',
   DB:{prepare:()=>({bind:()=>({})}),batch:async rows=>check(rows.length===3,'session write')}}
  const original=globalThis.fetch
  try{
   for(const redirectAt of [0,1,2]){
    const login=await start(env)
    const state=new URL((await login.json()).url).searchParams.get('state')
    const cookie=login.headers.get('set-cookie').split(';')[0]
    let calls=0
    globalThis.fetch=async (url,init)=>{
     const req=new Request(url,init)
     check(req.redirect==='manual','redirects must not be followed')
     calls++
     if(calls===redirectAt)return Response.redirect('https://example.invalid/')
     return Response.json(calls===1?{access_token:'fake'}:{sub:'sample',email:'test@example.org',email_verified:true})
    }
    const result=await callback(new Request(env.APP_ORIGIN+'/api/auth/callback?code=fake&state='+state,{headers:{Cookie:cookie}}),env)
    check(calls===(redirectAt||2),'exchange and profile calls')
    check(result.headers.get('location')===env.APP_ORIGIN+(redirectAt?'/?signin=failed':'/'),'callback destination')
    check(result.headers.getAll('Set-Cookie').some(v=>v.startsWith('__Host-favor='))===!redirectAt,'session issuance')
   }
  }finally{globalThis.fetch=original}
 }
}
