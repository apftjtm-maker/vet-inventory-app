/* ONMARU VetDeck — Service Worker (오프라인 캐시) */
var CACHE = "vetdeck-v7-1";

var CORE = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  "icon-180.png",
  "books/tobias_2nd.json",
  "stickers/love.webp",
  "stickers/joy.webp",
  "stickers/moved.webp",
  "stickers/yum.webp",
  "stickers/oops.webp",
  "stickers/judging.webp",
  "stickers/angry.webp",
  "stickers/cry.webp",
  "stickers/sulk.webp",
  "stickers/panic.webp",
  "stickers/w_hmph.webp",
  "stickers/w_treat.webp",
  "stickers/w_yum.webp",
  "stickers/w_judge.webp",
  "stickers/w_angry.webp",
  "stickers/w_steam.webp",
  "stickers/w_fever.webp",
  "stickers/w_laugh.webp",
  "stickers/w_party.webp",
  "stickers/w_sos.webp",
  "stickers/w_no.webp",
  "stickers/w_cry.webp",
  "stickers/w_pout.webp",
  "stickers/w_glare.webp",
  "stickers/w_spark.webp"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(CORE.map(function(u){
        return c.add(new Request(u, { cache: "reload" })).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k !== CACHE) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  var url = new URL(req.url);
  if(url.origin !== location.origin) return;

  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) {
        /* 캐시본을 먼저 주고, 뒤에서 조용히 갱신 */
        fetch(req).then(function(res){
          if(res && res.ok) caches.open(CACHE).then(function(c){ c.put(req, res.clone()); });
        }).catch(function(){});
        return hit;
      }
      return fetch(req).then(function(res){
        if(res && res.ok){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){
        return caches.match("index.html");
      });
    })
  );
});
