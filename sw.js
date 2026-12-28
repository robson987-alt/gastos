/* Faz o app abrir na hora e funcionar sem internet.
   Ao publicar uma versão nova, mude o número: cada aparelho se atualiza sozinho. */
const V = 'gasto-14', PESADOS = 'gasto-leitor-7';
const BASE = ['./', 'index.html', 'estilo.css', 'config.js', 'calculo.js', 'dicas.js', 'graficos.js', 'dados.js', 'app.js', 'leitor/ler.js', 'fonte/archivo.woff2', 'manifest.webmanifest', 'privacidade.html', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
/* arquivos grandes que quase nunca mudam: ficam guardados entre uma versão e outra */
const pesado = p => (p.includes('/leitor/') && !p.endsWith('/ler.js')) || p.includes('/nuvem/');

self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const novo = await caches.open(PESADOS);
  for (const n of await caches.keys()) {
    if (!n.startsWith('gasto-') || n === V || n === PESADOS) continue;
    const c = await caches.open(n);
    for (const r of await c.keys()) if (pesado(new URL(r.url).pathname) && !(await novo.match(r))) await novo.put(r, await c.match(r));
    await caches.delete(n);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (pesado(u.pathname)) return e.respondWith(caches.open(PESADOS).then(async c => (await c.match(r)) || fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; })));
  if (r.mode === 'navigate' && !u.pathname.endsWith('privacidade.html')) return e.respondWith(caches.open(V).then(async c => (await c.match('index.html')) || fetch(r)));
  e.respondWith(caches.open(V).then(async c => (await c.match(r, { ignoreSearch: true })) || fetch(r)));
});
