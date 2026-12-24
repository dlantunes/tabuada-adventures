/* Tabuada Adventures v29.2-natural-voice: scope-relative, atomic app-shell cache. */
// Increment the cache version whenever any precached file changes.
const VERSION='v29.2-natural-voice';
const SCOPE=self.registration.scope;
const PREFIX='tabuada-adventures:'+SCOPE+':';
const CACHE=PREFIX+VERSION;
const FILES=[
 "css/landscape.css",
 "css/libras.css",
 "css/voice.css",
 "css/voice-commands.css",
 "js/core/voice-commands.js",
 "css/share.css",
 "css/exploration.css",
 "js/core/exploration.js",
 "js/core/share.js",
 "js/core/voice.js",
 "js/core/libras-guide.js",
 "css/pwa.css",
 "css/rewards.css",
 "css/shop.css",
 "css/style.css",
 "css/v20.css",
 "css/touch-gamepad.css",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "index.html",
 "js/app.js",
 "js/core/audio.js",
 "js/core/landscape.js",
 "js/core/math-engine.js",
 "js/core/pwa.js",
 "js/core/rewards-ui.js",
 "js/core/rewards.js",
 "js/core/shop-ui.js",
 "js/core/shop.js",
 "js/core/storage.js",
 "js/core/touch-controls.js",
 "js/games/board-animations.js",
 "js/games/board-game.js",
 "js/games/escape-controller.js",
 "js/games/escape-engine.js",
 "js/games/escape-expressions.js",
 "js/games/escape-render.js",
 "js/games/maze-controller.js",
 "js/games/maze-engine.js",
 "js/games/maze-render.js",
 "js/games/platform-controller.js",
 "js/games/platform-engine.js",
 "js/games/platform-render.js",
 "manifest.webmanifest"
];
const URLS=FILES.map(file=>new URL(file,SCOPE).href);
const FILE_SET=new Set(URLS);
const INDEX=new URL('index.html',SCOPE).href;

self.addEventListener('install',event=>{
 // All assets must download successfully before the new worker can activate.
 // A failed update leaves the previously installed cache and worker intact.
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(URLS.map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})));
 })());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith(PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));
  await self.clients.claim();
 })());
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==new URL(SCOPE).origin)return;
 const navigation=request.mode==='navigate'&&(url.pathname===new URL(SCOPE).pathname||url.pathname===new URL(INDEX).pathname);
 const key=navigation?INDEX:url.origin+url.pathname;
 if(!navigation&&!FILE_SET.has(key))return; // Never intercept unrelated sites or paths.
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(key);
  if(cached)return cached;
  // Recovery when a browser has evicted an individual file.
  return fetch(request);
 })());
});

self.addEventListener('message',event=>{
 if(event.data?.type==='ACTIVATE_UPDATE'){
  event.waitUntil(self.skipWaiting());return;
 }
 if(event.data?.type==='CHECK_OFFLINE'&&event.ports[0]){
  event.waitUntil((async()=>{
   let ready=false;
   try{
    const cache=await caches.open(CACHE);
    ready=(await Promise.all(URLS.map(url=>cache.match(url)))).every(Boolean);
   }catch{}
   event.ports[0].postMessage({ready,version:VERSION});
  })());
 }
});
