var C="shelf-v21";
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(["./","config.js","quotes.js","attendance.js","manifest.webmanifest","icon-192.png","bg.jpg"]);}));self.skipWaiting();});
self.addEventListener("fetch",function(e){
  var r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r,{cache:"no-cache"}).then(function(res){if(res.ok){var copy=res.clone();caches.open(C).then(function(c){c.put(r,copy);});}return res;}).catch(function(){return caches.match(r,{ignoreSearch:true});}));
});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==C;}).map(function(n){return caches.delete(n);}));}).then(function(){return self.clients.claim();}));});
