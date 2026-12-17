const CACHE='fuelr-v39-auth-recovery';
const SHELL=['./','index.html','assets/styles.css','assets/app.js','assets/cloud-config.js','assets/cloud.js','assets/schools.js','assets/meal-placeholder.svg','assets/icon.svg','manifest.webmanifest','data/recipes.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(async c=>{
  await Promise.allSettled(SHELL.map(path=>c.add(new Request(path,{cache:'reload'}))));
  await self.skipWaiting();
})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fuelr-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const url=new URL(e.request.url);
  // Never cache authentication, session, API or other cross-origin requests.
  if(url.origin!==self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const networkFirst=e.request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/sw.js')||url.pathname.includes('/assets/')||url.pathname.includes('/data/');
  const save=async response=>{
    if(response.ok && response.type==='basic'){
      const c=await caches.open(CACHE);
      await c.put(e.request,response.clone());
    }
    return response;
  };
  const fallback=async ()=>{
    const exact=await caches.match(e.request);
    if(exact) return exact;
    if(e.request.mode==='navigate'){
      const scope=new URL(self.registration.scope);
      const shell=await caches.match(new URL('index.html',scope).href);
      if(shell) return shell;
    }
    return new Response('Fuelr is offline. Reconnect and reopen the app.',{status:503,headers:{'Content-Type':'text/plain'}});
  };
  if(networkFirst){
    e.respondWith(fetch(e.request,{cache:'no-store'}).then(save).catch(fallback));
    return;
  }
  e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(save).catch(fallback)));
});
