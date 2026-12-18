const version='ludo-royale-2'
const files=['./','./index.html','./app.webmanifest',...['app.js','game.js','board.js','art.js','link.js','audio.js','config.js','style.css','icon.png','portraits.png','fahhh.mp3'].map(x=>'./assets/'+x)]
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ludo-royale-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(version).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))}
