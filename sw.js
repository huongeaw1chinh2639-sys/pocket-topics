const version='pocket-topics-v1';
const files=['./','index.html','app.js','match.js','style.css','icon.png','small.png','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pocket-topics-v')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 const u=new URL(e.request.url);u.search='';
 e.respondWith(caches.open(version).then(async c=>(await c.match(u.href))||fetch(e.request)))
});
