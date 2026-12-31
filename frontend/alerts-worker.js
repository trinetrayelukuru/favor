// Local browser notifications only. No network fetch interception or push.
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const app=new URL('./index.html',self.location.href)
  const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  for(const tab of pages){
   const url=new URL(tab.url)
   if(url.origin!==app.origin||![app.pathname,new URL('./',app).pathname].includes(url.pathname))continue
   await tab.focus()
   tab.postMessage({type:event.notification.data?.connected?'group-alerts':'favor-alerts'})
   return
  }
  app.hash=event.notification.data?.connected?'group-alerts':'alerts'
  return self.clients.openWindow(app.href)
 })())
})
