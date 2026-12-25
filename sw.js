/* Word Island v1.15 service worker: cache the single-file shell for instant reopen */
const CACHE = 'wi-shell-v115';

self.addEventListener('install', function(){
  self.skipWaiting();
});

self.addEventListener('activate', function(event){
  event.waitUntil((async function(){
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(function(k){
        return k.indexOf('wi-shell-') === 0 && k !== CACHE;
      }).map(function(k){ return caches.delete(k); }));
    } catch (e) {}
    try { await self.clients.claim(); } catch (e) {}
  })());
});

self.addEventListener('message', function(event){
  const data = event.data || {};
  if (data.type === 'warm'){
    event.waitUntil((async function(){
      try {
        const cache = await caches.open(CACHE);
        const hit = await cache.match('./');
        if (!hit) await cache.addAll(['./']);
      } catch (e) {}
    })());
  }
});

self.addEventListener('fetch', function(event){
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode !== 'navigate') return;
  event.respondWith((async function(){
    try {
      const cache = await caches.open(CACHE);
      let hit = await cache.match(req, { ignoreSearch: true });
      if (!hit) hit = await cache.match('./');
      if (hit) return hit;
    } catch (e) {}
    try {
      const res = await fetch(req);
      if (res && res.ok){
        const copy = res.clone();
        try {
          const cache = await caches.open(CACHE);
          cache.put('./', copy).catch(function(){});
        } catch (e) {}
      }
      return res;
    } catch (e) {
      return new Response('Offline', { status: 503, statusText: 'Offline' });
    }
  })());
});
