var C="shelf-v1";
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(["./","config.js","quotes.js","manifest.webmanifest","icon-192.png"]);}));self.skipWaiting();});
self.addEventListener("fetch",function(e){
  var r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(function(res){if(res.ok){var copy=res.clone();caches.open(C).then(function(c){c.put(r,copy);});}return res;}).catch(function(){return caches.match(r,{ignoreSearch:true});}));
});
