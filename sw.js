// Cache exclusivo de arquivos estáticos da demonstração, nunca de API ou dados clínicos.
const CACHE='essenza-demo-v19-3';
const ASSETS=["./","./index.html","./manifest.webmanifest","./assets/icon.svg","./assets/apple-touch-icon.png","./styles.css","./desktop.css","./documents.css","./agenda-pro.css","./stock.css","./portal.css","./operations.css","./admin.css","./finance.css","./communications.css","./clinical-review.css","./attendance-complements.css","./workflow-integration.css","./reports.css","./access.css","./pwa.css","./src/app.js","./src/pwa-runtime.js","./src/domain.js","./src/access-demo.js","./src/access-view.js","./src/patient-environment.js","./src/access-policy.js","./src/demo-care.js","./src/anamnesis-demo.js","./src/demo-photos.js","./src/demo-documents.js","./src/time-utils.js","./src/admin-demo.js","./src/agenda-pro.js","./src/ui-kit.js","./src/stock-demo.js","./src/portal-demo.js","./src/finance-demo.js","./src/communications-demo.js","./src/clinical-review.js","./src/workflow-integration.js","./src/demo-data.js","./src/reports-demo.js","./src/app-state.js","./src/anamnesis-view.js","./src/photo-view.js","./src/documents-view.js","./src/document-files.js","./src/agenda-view.js","./src/stock-view.js","./src/portal-view.js","./src/attendance-complements.js","./src/operations-demo.js","./src/operations-view.js","./src/admin-view.js","./src/finance-installments-view.js","./src/finance-view.js","./src/communications-view.js","./src/clinical-review-view.js","./src/attendance-complements-view.js","./src/workflow-integration-view.js","./src/reports-view.js","./assets/icon-192.png","./assets/icon-512.png","./assets/icon-maskable-512.png"];
const scope=self.registration.scope;
const cacheName=CACHE+'::'+scope;
const staticUrls=new Set(ASSETS.map(path=>new URL(path,scope).href));
const rootUrl=new URL('./',scope);
const shellUrl=new URL('index.html',scope);
const offlineShell='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Essenza — sem conexão</title><body style="font:16px system-ui;padding:24px;color:#27483e"><h1>Essenza</h1><p>Não foi possível abrir os arquivos do aplicativo. Conecte-se à internet e tente novamente.</p><button onclick="location.reload()">Tentar novamente</button></body></html>';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 try{await cache.addAll([...staticUrls].map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})));}
 catch(error){await caches.delete(cacheName);throw error;}
 // Não ativa uma versão nova sobre uma sessão em uso. O navegador ativa
 // naturalmente na primeira visita ou após fechar todas as abas antigas.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('essenza-demo-')&&k.endsWith('::'+scope)&&k!==cacheName).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='ESSENZA_ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==rootUrl.origin)return;
 const isShell=req.mode==='navigate'&&(url.pathname===rootUrl.pathname||url.pathname===shellUrl.pathname);
 const key=isShell?shellUrl.href:url.href;
 if(!isShell&&!staticUrls.has(key))return;
 // Cache-first para impedir mistura entre versões. Nunca grava respostas dinâmicas.
 event.respondWith((async()=>{
  try{
   const cache=await caches.open(cacheName);
   const cached=await cache.match(key);
   if(cached)return cached;
  }catch{}
  try{return await fetch(req);}
  catch{
   return new Response(isShell?offlineShell:'Recurso indisponível sem conexão.',{status:503,headers:{'Content-Type':isShell?'text/html; charset=utf-8':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  }
 })());
});
