// Maths4all service worker : réseau d'abord (toujours à jour), cache de secours pour l'application,
// notifications push, pastille sur l'icône et bibliothèques nécessaires au mode hors ligne.
// Les requêtes vers Supabase et les PDF ne sont jamais interceptées ni mises en cache ici.
const C='m4a-v3',A=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const CDN=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(async c=>{
  await c.addAll(A);
  await Promise.all(CDN.map(u=>fetch(u,{mode:'no-cors'}).then(r=>c.put(u,r)).catch(()=>{})));
}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=e.request.url;
  if(CDN.includes(url)){
    // versions épinglées : cache d'abord
    e.respondWith(caches.match(url).then(m=>m||fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(url,cp));return r})));
    return;
  }
  if(new URL(url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})
    .catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(_){}
  e.waitUntil((async()=>{
    await self.registration.showNotification(d.title||'Maths4all',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url||'./'}});
    if(typeof d.badge==='number'&&self.navigator&&'setAppBadge' in self.navigator){
      try{d.badge>0?await self.navigator.setAppBadge(d.badge):await self.navigator.clearAppBadge()}catch(_){}
    }
  })());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c)return c.focus()}
    return clients.openWindow((e.notification.data&&e.notification.data.url)||'./');
  }));
});
