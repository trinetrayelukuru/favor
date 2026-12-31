import {callback,configured,digest,json,logout,random,start,user} from './auth.mjs'

import {live,photo,social} from './social.mjs'

const error=(message,status=400)=>json({error:message},status)
const denied=()=>error('This group or favor is unavailable.',404)
const member='EXISTS(SELECT 1 FROM members m WHERE m.team=favors.team AND m.account=?)'
const point=p=>Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=85.05112878&&Math.abs(p.lng)<=180
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const text=(x,len)=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=len&&!/[<>\u0000-\u001f\u007f]/.test(x)
function distance(a,b){
 const r=Math.PI/180
 const h=Math.sin((a.lat-b.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lng-b.lng)*r/2)**2
 return 12742000*Math.asin(Math.sqrt(Math.min(1,h)))
}

async function snapshot(db,me){
 // Restrict every query to current membership. Only the two participants
 // receive meeting instructions, including after the handover.
 const [self,grants,teams,members,tasks]=await db.batch([
  db.prepare('SELECT handle,photo_rev,default_mode,requests,proximity,radius FROM accounts WHERE id=?').bind(me.id),
  db.prepare('SELECT team,viewer FROM viewers WHERE sender=?').bind(me.id),
  db.prepare('SELECT t.id,t.name,t.owner,m.visibility FROM teams t JOIN members m ON m.team=t.id WHERE m.account=? ORDER BY t.id DESC').bind(me.id),
  db.prepare(`SELECT m.team,a.id,a.name,a.handle,a.photo_rev FROM members m JOIN accounts a ON a.id=m.account
   WHERE m.team IN (SELECT team FROM members WHERE account=?) ORDER BY a.id`).bind(me.id),
  db.prepare(`SELECT f.id,f.team,f.owner,f.helper,f.job,f.label,f.lat,f.lng,f.urgent,f.receipt,f.form,
   f.created,f.completed,poster.name AS poster,helper.name AS helperName,
   CASE WHEN f.owner=? OR f.helper=? THEN f.detail END AS detail
   FROM favors f JOIN accounts poster ON poster.id=f.owner LEFT JOIN accounts helper ON helper.id=f.helper
   WHERE f.team IN (SELECT team FROM members WHERE account=?) ORDER BY f.id DESC`).bind(me.id,me.id,me.id)
 ])
 return json({me:{...me,...self.results[0]},groups:teams.results.map(g=>({...g,viewers:grants.results.filter(v=>v.team===g.id).map(v=>v.viewer)})),members:members.results,tasks:tasks.results})
}

async function mutate(db,id,path,b){
 const now=Date.now()
 if(path==='/api/groups'){
  if(!text(b.name,48))return error('Enter a group name of up to 48 characters.')
  const result=await db.prepare('INSERT INTO teams(name,owner) VALUES(?,?)').bind(b.name.trim(),id).run()
  return json({id:result.meta.last_row_id},201)
 }
 if(path==='/api/join'){
  if(typeof b.invite!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(b.invite))return error('Check the invitation.')
  const invite=await db.prepare(`UPDATE invitations SET claimed_by=?
   WHERE digest=? AND expires>? AND claimed_by IS NULL
   AND NOT EXISTS(SELECT 1 FROM members m WHERE m.team=invitations.team AND m.account=?)
   RETURNING team`).bind(id,await digest(b.invite),now,id).first()
  return invite?json({id:invite.team}):error('Invitation unavailable, already used, or already a member.',409)
 }
 let match=path.match(/^\/api\/groups\/(\d+)\/(invite|remove)$/)
 if(match){
  const team=Number(match[1])
  if(match[2]==='invite'){
   const token=random(),expires=now+86400000
   const result=await db.prepare(`INSERT INTO invitations(team,digest,expires)
    SELECT id,?,? FROM teams WHERE id=? AND owner=?
    ON CONFLICT(team) DO UPDATE SET digest=excluded.digest,expires=excluded.expires,claimed_by=NULL`)
    .bind(await digest(token),expires,team,id).run()
   return result.meta.changes?json({invite:token,expires}):denied()
  }
  if(!Number.isSafeInteger(b.person))return denied()
  const removed=await db.prepare(`DELETE FROM members WHERE team=? AND account=?
    AND EXISTS(SELECT 1 FROM teams t WHERE t.id=members.team AND t.owner<>members.account AND (t.owner=? OR members.account=?))
    AND NOT EXISTS(SELECT 1 FROM favors f WHERE f.team=members.team AND f.completed IS NULL
      AND (f.owner=members.account OR f.helper=members.account))`).bind(team,b.person,id,id).run()
  return removed.meta.changes?json({ok:true}):error('Check membership or finish outstanding favors first.',409)
 }
 if(path==='/api/favors'){
  if(!point(b)||!text(b.label,95)||!valid(b.job,3)||!valid(b.detail,2)||!Number.isSafeInteger(b.team))return error('Check the favor, group and pin.')
  const result=await db.prepare(`INSERT INTO favors(team,owner,job,detail,label,lat,lng,urgent,receipt,form,created)
    SELECT team,account,?,?,?,?,?,?,?,?,? FROM members WHERE team=? AND account=?`)
   .bind(b.job,b.detail,b.label.trim(),b.lat,b.lng,+(b.urgent===true),+(b.receipt===true),+(b.form===true),now,b.team,id).run()
  return result.meta.changes?json({id:result.meta.last_row_id},201):denied()
 }
 match=path.match(/^\/api\/favors\/(\d+)\/(accept|complete|delete)$/)
 if(!match)return denied()
 const fid=Number(match[1])
 if(match[2]==='delete'){
  const result=await db.prepare('DELETE FROM favors WHERE id=? AND owner=? AND '+member).bind(fid,id,id).run()
  return result.meta.changes?json({ok:true}):denied()
 }
 if(match[2]==='accept'){
  if(!point(b)||!Number.isFinite(b.accuracy)||b.accuracy<0||b.accuracy>500)return error('A more precise location is needed to accept.')
  const pin=await db.prepare('SELECT lat,lng FROM favors WHERE id=? AND owner<>? AND '+member).bind(fid,id,id).first()
  if(!pin)return denied()
  // Compare only for this request. Never store a helper's device coordinates.
  if(distance(pin,b)>1500)return error('Get within 1.5 km of this pin to accept.',403)
  const result=await db.prepare('UPDATE favors SET helper=? WHERE id=? AND owner<>? AND helper IS NULL AND completed IS NULL AND '+member)
   .bind(id,fid,id,id).run()
  return result.meta.changes?json({ok:true}):error('This favor has already been taken or closed.',409)
 }
 const result=await db.prepare(`UPDATE favors SET completed=? WHERE id=? AND helper=? AND completed IS NULL
   AND (receipt=0 OR ?=1) AND (form=0 OR ?=1) AND `+member)
  .bind(now,fid,id,+(b.receipt===true),+(b.form===true),id).run()
 return result.meta.changes?json({ok:true}):error('Check the handover requirements and favor status.',409)
}

async function api(request,env,url){
 const path=url.pathname
 if(!configured(env))return path==='/api/session'?json({configured:false}):error('Sign-in is not configured.',503)
 if(url.protocol!=='https:'||url.origin!==env.APP_ORIGIN)return error('Use the configured Favor address.',403)
 const max=path==='/api/profile'?26000:12288
 const post=request.method==='POST'
 if(post){
  if(request.headers.get('Origin')!==url.origin||request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return error('Invalid request source.',403)
  if(Number(request.headers.get('Content-Length'))>max)return error('Request too large.',413)
 }else if(request.method!=='GET')return error('Method unavailable.',405)
 if(!post&&path==='/api/auth/callback')return callback(request,env)
 if(post&&path==='/api/auth/google')return start(env)
 if(post&&path==='/api/logout')return logout(request,env.DB)
 const me=await user(request,env.DB)
 if(!post&&path==='/api/session')return json({configured:true,me})
 const pic=path.match(/^\/api\/avatar\/(\d+)$/)
 if(!post&&me&&pic)return photo(env.DB,me.id,Number(pic[1]))
 if(!me||request.headers.get('X-Favor-User')!==String(me.id))return error('Sign in again to continue.',401)
 if(!post&&path==='/api/live')return live(env.DB,me.id)
 if(!post)return path==='/api/state'?snapshot(env.DB,me):denied()
 let body
 try{
  const raw=await request.text()
  if(raw.length>max)return error('Request too large.',413)
  body=JSON.parse(raw)
 }catch{return error('Invalid JSON.')}
 if(!body||typeof body!=='object'||Array.isArray(body))return error('Invalid request.')
 if(/^\/api\/(profile|preferences|privacy|live\/\w+)$/.test(path))return social(env.DB,me.id,path,body)
 return mutate(env.DB,me.id,path,body)
}

export default {
 async fetch(request,env){
  const url=new URL(request.url)
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request)
  try{return await api(request,env,url)}
  catch{return error('Favor could not reach the database. Please try again.',503)}
 }
}
