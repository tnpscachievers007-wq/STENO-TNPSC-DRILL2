// Steno + TNPSC Drill service worker: newest upload when online, saved copy when offline
var CACHE="steno-drill-videosound-v4";
var CORE=["./","./index.html"];
var EXTRA=["./manifest.webmanifest","./icon-192.png","./apple-touch-icon.png"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(CORE).then(function(){return Promise.all(EXTRA.map(function(u){return c.add(u).catch(function(){})}))});
  }).then(function(){return self.skipWaiting()}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(k){
    return Promise.all(k.filter(function(n){return n.indexOf("steno")===0&&n!==CACHE}).map(function(n){return caches.delete(n)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r,{cache:"no-cache"}).then(function(res){
    if(res&&res.status===200){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(r,copy)})}
    return res;
  }).catch(function(){
    return caches.match(r,{ignoreSearch:true}).then(function(m){return m||(r.mode==="navigate"?caches.match("./index.html"):Response.error())});
  }));
});
