'use strict';
const CACHE_NAME='bitbound-trees-bst-avl-v5-full-quality';
const CORE_ASSETS=[
  './','./index.html','./style.css?v=treesbstavlquality1','./ide-v4.css?v=treesbstavlquality1',
  './core.js?v=treesbstavlquality1','./questions.js?v=treesbstavlquality1',
  './vendor/codemirror/editor.css?v=treesbstavlquality1','./vendor/codemirror/editor.js?v=treesbstavlquality1',
  './python-worker.js?v=treesbstavlquality1','./python-client.js?v=treesbstavlquality1','./python-ide.js?v=treesbstavlquality1','./game.js?v=treesbstavlquality1',
  './assets/Cozy_Christmas_1280x960_Smooth.gif?v=treesbstavlquality1',
  './assets/boss1_circuit.png','./assets/boss2_circuit.png','./assets/trees-balance.png','./assets/trees-base.png','./assets/trees-deletion.png','./assets/trees-invalid.png','./assets/trees-ll.png','./assets/trees-lr.png','./assets/trees-one-child.png','./assets/trees-rl.png','./assets/trees-rr.png','./assets/trees-skewed.png'
];
const OPTIONAL_RUNTIME=['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json'].map(n=>'./vendor/pyodide/'+n);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(async cache=>{
    await cache.addAll(CORE_ASSETS);
    // Cache the lightweight shell first. Large audio/runtime assets are fetched on demand
    // or explicitly prepared before class, avoiding concurrent downloads during gameplay.
  }).then(()=>self.skipWaiting()));
});
const FULL_OFFLINE_ASSETS=['./assets/christmas-playlist.mp3?v=treesbstavlquality1',...OPTIONAL_RUNTIME];
self.addEventListener('message',event=>{
  if(event.data?.type!=='PREPARE_OFFLINE')return;
  const port=event.ports[0];if(!port)return;
  event.waitUntil((async()=>{
    try{
      const cache=await caches.open(CACHE_NAME);let done=0;
      for(const path of FULL_OFFLINE_ASSETS){
        if(!await cache.match(path)){const response=await fetch(path);if(!response.ok||response.status!==200)throw Error('Could not cache '+path);await cache.put(path,response);}
        port.postMessage({done:++done,total:FULL_OFFLINE_ASSETS.length});
      }
      port.postMessage({complete:true});
    }catch(error){port.postMessage({error:String(error.message||error)});}
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>/^(bitbound-list-basics-|bitbound-sorting-|bitbound-topic5-|bitbound-lecture11-|bitbound-trees-bst-avl-)/.test(key)&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
// Media elements request byte ranges; serve them from the complete cached MP3.
async function musicRange(req){
  const cache=await caches.open(CACHE_NAME);
  const cached=await cache.match(req,{ignoreVary:true});
  if(!cached||cached.status!==200)return fetch(req);
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range')||'');
  if(!m)return fetch(req);
  const blob=await cached.blob(),size=blob.size;
  let start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  let end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
  if((!m[1]&&!m[2])||start>=size||end<start){
    return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
  }
  return new Response(blob.slice(start,end+1,'audio/mpeg'),{status:206,headers:{
    'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${end}/${size}`,
    'Content-Length':String(end-start+1)
  }});
}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('/assets/christmas-playlist.mp3')&&req.headers.has('Range')){
    event.respondWith(musicRange(req));return;
  }
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).then(response=>{
      if(response.ok&&response.status!==206){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(req,copy)));}
      return response;
    }).catch(async()=>await caches.match(req)||await caches.match('./index.html')||Response.error()));return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(cache=>cache.match(req)).then(cached=>cached||fetch(req).then(response=>{
    if(response.ok&&response.status!==206){const copy=response.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(req,copy)));}
    return response;
  })));
});
