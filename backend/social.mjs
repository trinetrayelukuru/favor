import {json,random} from './auth.mjs'

const reject=(error,status=400)=>json({error},status)
const mode=x=>['ghost','everyone','custom'].includes(x)
const shareable=`(m.visibility='everyone' OR (m.visibility='custom' AND EXISTS(
 SELECT 1 FROM viewers v WHERE v.team=m.team AND v.sender=m.account AND v.viewer=peer.account)))`
const allowed=`EXISTS(SELECT 1 FROM members m JOIN members peer ON m.team=peer.team AND m.account<>peer.account
 WHERE m.account=broadcasts.sender AND ${shareable})`
const ttl=60000
export async function photo(db,id,other){
 const row=await db.prepare(`SELECT jpeg FROM photos WHERE account=? AND (account=? OR EXISTS(
 SELECT 1 FROM members mine JOIN members them ON mine.team=them.team
 WHERE mine.account=? AND them.account=photos.account))`).bind(other,id,id).first()
 if(!row)return reject('Photo unavailable.',404)
 return new Response(Uint8Array.from(atob(row.jpeg),c=>c.charCodeAt(0)),{headers:{
  'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  'Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'"}})
}
export async function live(db,id){
 const now=Date.now()
 const [,peers,tasks,watch]=await db.batch([
  db.prepare('DELETE FROM broadcasts WHERE expires<=?').bind(now),
  // Authorize each tuple through one shared group. A grant in group A must
  // never reveal friends, favors or permissions in unrelated group B.
  db.prepare(`SELECT m.team,b.sender AS id,b.lat,b.lng,b.updated,b.expires,
    a.name,a.handle,a.photo_rev FROM members peer JOIN members m ON peer.team=m.team
    JOIN broadcasts b ON b.sender=m.account JOIN accounts a ON a.id=b.sender
    WHERE peer.account=? AND peer.account<>m.account AND b.expires>? AND b.lat IS NOT NULL AND ${shareable}
    ORDER BY b.sender,m.team`).bind(id,now),
  db.prepare(`SELECT f.id,f.team,f.owner,f.helper,f.lat,f.lng,f.completed FROM members m
   JOIN favors f ON m.team=f.team WHERE m.account=? AND (f.completed IS NULL OR f.completed>?)
   ORDER BY f.id DESC`).bind(id,now-86400000),
  db.prepare('SELECT expires FROM broadcasts WHERE sender=? AND lat IS NOT NULL').bind(id)
 ])
 return json({now,peers:peers.results,tasks:tasks.results,active:!!watch.results.length})
}
export async function social(db,id,path,b){
 if(path==='/api/profile'){
  const handle=String(b.handle??'').trim().replace(/^@/,'').toLowerCase()
  const photoOnly=!handle&&b.photo!==undefined
  if(!photoOnly&&(!/^[a-z][a-z0-9_]{2,23}$/.test(handle)||/^member_\d+$/.test(handle)))return reject('Use 3–24 letters, numbers or underscores. Start with a letter. Member numbers are reserved.')
  const photo=b.photo!==undefined
  if(photo&&b.photo!==null&&(typeof b.photo!=='string'||b.photo.length>24576||b.photo.length%4||
     !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(b.photo)||!atob(b.photo).endsWith('\xff\xd9')))return reject('Choose a smaller photo.')
  const queries=[db.prepare('UPDATE accounts SET handle=COALESCE(?,handle),photo_rev=CASE WHEN ?=1 THEN ? ELSE photo_rev END WHERE id=?')
   .bind(handle||null,+photo,b.photo?Date.now():0,id)]
  if(photo)queries.push(b.photo?db.prepare('INSERT INTO photos(account,jpeg) VALUES(?,?) ON CONFLICT(account) DO UPDATE SET jpeg=excluded.jpeg').bind(id,b.photo)
   :db.prepare('DELETE FROM photos WHERE account=?').bind(id))
  try{await db.batch(queries)}
  catch(e){
   if(/unique|constraint/i.test(e.message))return reject('This username is taken. Try another.',409)
   throw e
  }
  return json({ok:true,handle})
 }
 if(path==='/api/preferences'){
  if(!mode(b.defaultMode)||typeof b.requests!=='boolean'||typeof b.proximity!=='boolean'||
     !Number.isInteger(b.radius)||b.radius<100||b.radius>2000)return reject('Check the notification settings.')
  await db.prepare('UPDATE accounts SET default_mode=?,requests=?,proximity=?,radius=? WHERE id=?')
   .bind(b.defaultMode,+b.requests,+b.proximity,b.radius,id).run()
  return json({ok:true})
 }
 if(path==='/api/privacy'){
  if(!mode(b.mode)||!Number.isSafeInteger(b.team)||!Array.isArray(b.viewers)||!b.viewers.every(Number.isSafeInteger))return reject('Check group and audience.')
  const selected=b.mode==='custom'?[...new Set(b.viewers)].filter(x=>x!==id):[]
  const [res,grants]=await db.batch([
   db.prepare('UPDATE members SET visibility=? WHERE team=? AND account=? RETURNING team').bind(b.mode,b.team,id),
   db.prepare(`INSERT INTO viewers(team,sender,viewer)
    SELECT mine.team,mine.account,peer.account FROM members mine JOIN members peer ON peer.team=mine.team
    WHERE mine.team=? AND mine.account=? AND mine.visibility='custom' AND peer.account IN (SELECT value FROM json_each(?))
    RETURNING viewer`).bind(b.team,id,JSON.stringify(selected))
  ])
  if(!res.results.length)return reject('Group unavailable.',404)
  return json({ok:true,viewers:grants.results.map(x=>x.viewer)})
 }
 const now=Date.now()
 if(path==='/api/live/start'){
  const stream=random()
  const r=await db.prepare(`INSERT INTO broadcasts(sender,stream,updated,expires)
   SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM members m JOIN members peer ON m.team=peer.team
    AND peer.account<>m.account WHERE m.account=? AND ${shareable})
   ON CONFLICT(sender) DO UPDATE SET stream=excluded.stream,updated=excluded.updated,expires=excluded.expires,lat=NULL,lng=NULL`)
   .bind(id,stream,now,now+ttl,id).run()
  return r.meta.changes?json({stream}):reject('Choose at least one group member first.',409)
 }
 if(path==='/api/live/stop'){
  if(typeof b.stream==='string')await db.prepare('DELETE FROM broadcasts WHERE sender=? AND stream=?').bind(id,b.stream).run()
  else await db.prepare('DELETE FROM broadcasts WHERE sender=?').bind(id).run()
  return json({ok:true})
 }
 if(path==='/api/live/update'){
  if(typeof b.stream!=='string'||!Number.isFinite(b.lat)||!Number.isFinite(b.lng)||Math.abs(b.lat)>85.05112878||Math.abs(b.lng)>180||
    !Number.isFinite(b.accuracy)||b.accuracy<0||b.accuracy>500)return reject('A more precise reading is needed.')
  const r=await db.prepare('UPDATE broadcasts SET lat=?,lng=?,updated=?,expires=? WHERE sender=? AND stream=? AND expires>? AND '+allowed)
   .bind(b.lat,b.lng,now,now+ttl,id,b.stream,now).run()
  return r.meta.changes?json({ok:true}):reject('Sharing stopped. Check your audience before restarting.',409)
 }
 return reject('Unknown action.',404)
}
