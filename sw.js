/* Ao publicar uma versão nova, mude o número. */
const V='gasto-2',BASE=['./','index.html','manifest.webmanifest','icone-192.png','icone-512.png','leitor/ler.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gasto-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const guarda=r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(k=>k.put(e.request,c)))}return r};
 e.respondWith(u.pathname.includes('/leitor/')&&!u.pathname.endsWith('ler.js')?caches.match(e.request).then(r=>r||fetch(e.request).then(guarda)):fetch(e.request).then(guarda).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))))});
