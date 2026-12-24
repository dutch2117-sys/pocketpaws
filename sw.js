'use strict';
const CACHE='pocket-paws-v1.0.0';
const FILES=['./','./index.html','./content.js?v=1.0','./game.js?v=1.0','./activities.js?v=1.0','./manifest.webmanifest','./assets/cottage.png','./assets/puppy.png','./assets/music.mp3','./assets/pet-effect.mp3','./assets/dog-walk.webp','./assets/dog-poses.webp','./assets/cat-poses.webp','./assets/cat-effect.mp3','./assets/homes.webp','./assets/parks.webp','./assets/extras.webp','./assets/breeds.webp','./assets/species.webp','./assets/items.webp','./assets/adults.webp','./assets/reward.mp3'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pocket-paws-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
 const isNav=r.mode==='navigate',isCode=/\.(js|html|webmanifest)$/.test(new URL(r.url).pathname)||isNav;
 e.respondWith((async()=>{const c=await caches.open(CACHE);
 if(r.headers.has('range')){
  const hit=await c.match(r.url);if(!hit)return fetch(r);
  const bytes=await hit.arrayBuffer(),range=r.headers.get('range').match(/^bytes=(\d*)-(\d*)$/);
  if(!range)return fetch(r);
  let start=range[1]?Number(range[1]):Math.max(0,bytes.byteLength-Number(range[2]||0));let end=range[1]&&range[2]?Math.min(Number(range[2]),bytes.byteLength-1):bytes.byteLength-1;
  if(start> end||start>=bytes.byteLength)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':hit.headers.get('Content-Type')||'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
 }
 if(!isCode){let hit=await c.match(r);if(hit)return hit}try{let res=await fetch(r);if(res.status===200)c.put(r,res.clone()).catch(()=>{});return res}catch(err){let hit=await c.match(r);if(hit)return hit;if(isNav){hit=await c.match('./index.html');if(hit)return hit}throw err}})());
});
