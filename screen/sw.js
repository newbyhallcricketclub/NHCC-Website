// Keeps the last copy of the clubhouse screen on the Mac mini, so it still starts if the wifi is down.
// Always tries the internet first, so changes come straight through.
const CACHE='clubhouse-screen';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const r=await fetch(e.request,{signal:AbortSignal.timeout(8000)});
      if(r.ok)cache.put(e.request,r.clone()).catch(()=>{});
      return r;
    }catch(err){
      const old=await cache.match(e.request,{ignoreSearch:true,ignoreVary:true});
      if(old)return old;
      throw err;
    }
  })());
});
