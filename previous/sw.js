/* خدمة العمل دون إنترنت: تحفظ الصفحة والصور. روابط الكتب تفتح عبر الإنترنت. */
var CACHE='salwa-portal-v11';
var SHELL=[
 "./",
 "index.html",
 "manifest.json",
 "courses.json",
 "books.json",
 "css/style.css",
 "js/app.js",
 "js/ribbon.js",
 "fonts/Tajawal-Medium.ttf",
 "fonts/Tajawal-Bold.ttf",
 "fonts/Tajawal-ExtraBold.ttf",
 "fonts/Lalezar.ttf",
 "img/logo.png",
 "img/hero_arrows.jpg",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "icons/apple-touch-icon.png",
 "icons/favicon-32.png",
 "img/books/arabic.jpg",
 "img/books/arabic_ar101.jpg",
 "img/books/music.jpg",
 "img/books/home_mgmt.jpg",
 "img/books/bonjour.jpg",
 "img/books/computing.jpg",
 "img/books/english.jpg",
 "img/books/ex101.jpg",
 "img/books/explore2.jpg",
 "img/books/geo.jpg",
 "img/books/homeec.jpg",
 "img/books/interior.jpg",
 "img/books/islamic.jpg",
 "img/books/math.jpg",
 "img/books/pe.jpg",
 "img/books/quran.jpg",
 "img/books/science.jpg",
 "img/books/traffic.jpg"
];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(SHELL.map(function(u){return c.add(u).catch(function(){})}));
  }).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
function netFirst(req){
  return fetch(req).then(function(r){var cp=r.clone();caches.open(CACHE).then(function(c){c.put(req,cp)});return r}).catch(function(){return caches.match(req).then(function(m){return m||caches.match('index.html')})});
}
self.addEventListener('fetch',function(e){
  var req=e.request;if(req.method!=='GET')return;
  var u=new URL(req.url);if(u.origin!==location.origin)return;
  if(req.mode==='navigate'||/books\.json$|courses\.json$/.test(u.pathname)){e.respondWith(netFirst(req));return}
  e.respondWith(caches.match(req).then(function(m){return m||fetch(req).then(function(r){var cp=r.clone();caches.open(CACHE).then(function(c){c.put(req,cp)});return r})}));
});
