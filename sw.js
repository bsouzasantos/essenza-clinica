const CACHE='essenza-demo-v7';
const ASSETS=['./','./index.html','./styles.css','./desktop.css','./src/app.js','./src/domain.js','./src/demo-care.js','./src/anamnesis-demo.js','./src/anamnesis-view.js','./src/demo-photos.js','./src/photo-view.js','./assets/icon.svg','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;event.respondWith(fetch(event.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}return r;}).catch(()=>caches.match(event.request)));});
