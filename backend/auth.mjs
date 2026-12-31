// Google authorization code flow. Only the Worker exchanges the code.
// No browser tokens, client-side identity claims or passwords are accepted.
const sessionCookie='__Host-favor'
const loginCookie='__Host-favor-login'
const lifetime=7*24*60*60
function base64url(bytes){
 return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function random(){
 return base64url(crypto.getRandomValues(new Uint8Array(32)))
}
export async function digest(text){
 return base64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
}
function cookie(name,value,seconds){
 return name+'='+value+'; Path=/; Max-Age='+seconds+'; Secure; HttpOnly; SameSite=Lax'
}
function read(request,name){
 const part=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))
 return part?.slice(name.length+1)||''
}
export function json(value,status=200){
 return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
}
export function configured(env){
 return !!(env.DB&&env.APP_ORIGIN&&env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)
}
export async function start(env){
 const verifier=random(),state=random()
 const query=new URLSearchParams({
  response_type:'code',client_id:env.GOOGLE_CLIENT_ID,
  redirect_uri:env.APP_ORIGIN+'/api/auth/callback',
  scope:'openid email profile',prompt:'select_account',state,
  code_challenge:await digest(verifier),code_challenge_method:'S256'
 })
 const response=json({url:'https://accounts.google.com/o/oauth2/v2/auth?'+query})
 response.headers.append('Set-Cookie',cookie(loginCookie,state+'.'+verifier,600))
 return response
}
export async function callback(request,env){
 const query=new URL(request.url).searchParams
 const finish=(token)=>{
  const headers=new Headers({Location:env.APP_ORIGIN+(token?'/':'/?signin=failed'),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'})
  headers.append('Set-Cookie',cookie(loginCookie,'',0))
  if(token)headers.append('Set-Cookie',cookie(sessionCookie,token,lifetime))
  return new Response(null,{status:303,headers})
 }
 const [state,verifier]=read(request,loginCookie).split('.')
 const code=query.get('code')
 if(!code||!state||state!==query.get('state')||!verifier||query.has('error'))return finish()
 try{
  // Workerd supports manual redirects at our compatibility date. Reject all
  // non-2xx responses below so Google credentials never follow a redirect.
  const exchange=await fetch('https://oauth2.googleapis.com/token',{
   method:'POST',redirect:'manual',body:new URLSearchParams({
    grant_type:'authorization_code',code,code_verifier:verifier,
    redirect_uri:env.APP_ORIGIN+'/api/auth/callback',
    client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET
   })
  })
  if(!exchange.ok)return finish()
  const {access_token}=await exchange.json()
  if(!access_token)return finish()
  const info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
   redirect:'manual',headers:{Authorization:'Bearer '+access_token}
  })
  if(!info.ok)return finish()
  const profile=await info.json()
  if(typeof profile.sub!=='string'||!profile.sub||profile.sub.length>255||!profile.email||profile.email_verified!==true)return finish()
  // Identity uses Google's stable subject. Store no email, photo or Google tokens.
  const name=String(profile.given_name||'Member').replace(/[^\p{L}\p{M}\p{N} .’-]/gu,'').trim().slice(0,40)||'Member'
  const token=random(),now=Date.now(),db=env.DB
  const oldSession=read(request,sessionCookie)
  await db.batch([
   db.prepare('INSERT INTO accounts(google_subject,name) VALUES(?,?) ON CONFLICT(google_subject) DO UPDATE SET name=excluded.name').bind(profile.sub,name),
   db.prepare('DELETE FROM sessions WHERE expires<=? OR digest=?').bind(now,await digest(oldSession)),
   db.prepare('INSERT INTO sessions(digest,account,expires) SELECT ?,id,? FROM accounts WHERE google_subject=?').bind(await digest(token),now+lifetime*1000,profile.sub)
  ])
  return finish(token)
 }catch{return finish()}
}
export async function user(request,db){
 const token=read(request,sessionCookie)
 if(!token)return null
 return db.prepare('SELECT a.id,a.name,a.points,a.received FROM accounts a JOIN sessions s ON a.id=s.account WHERE s.digest=? AND s.expires>?').bind(await digest(token),Date.now()).first()
}
export async function logout(request,db){
 const hash=await digest(read(request,sessionCookie))
 await db.batch([
  db.prepare('DELETE FROM broadcasts WHERE sender IN (SELECT account FROM sessions WHERE digest=?)').bind(hash),
  db.prepare('DELETE FROM sessions WHERE digest=?').bind(hash)
 ])
 const response=json({ok:true})
 response.headers.append('Set-Cookie',cookie(sessionCookie,'',0))
 response.headers.append('Set-Cookie',cookie(loginCookie,'',0))
 return response
}
