'use strict';
const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const handlers={},cached=new Set(),network=[],messages=[];
const key=x=>typeof x==='string'?x:x.url;
const cache={addAll:async urls=>{for(const url of urls)cached.add(url);},match:async x=>cached.has(key(x))?new Response('cached'):undefined,put:async(x,r)=>{assert.equal(r.status,200);cached.add(key(x));}};
const sandbox={self:{addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{},location:{origin:'https://example.test'}},caches:{open:async()=>cache},Response,URL,fetch:async path=>{network.push(path);return new Response('asset');}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('sw.js','utf8'),sandbox);
(async()=>{
 let promise;handlers.install({waitUntil:p=>promise=p});await promise;
 assert([...cached].some(x=>x.includes('Cozy_Christmas_1280x960_Smooth.gif')));assert(![...cached].some(x=>x.includes('christmas-still')||x.includes('christmas-optimized')));
 assert(![...cached].some(x=>x.includes('christmas-playlist.mp3')||x.includes('.wasm')||x.includes('python_stdlib.zip')));assert.equal(network.length,0);
 const event={data:{type:'PREPARE_OFFLINE'},ports:[{postMessage:m=>messages.push(m)}],waitUntil:p=>promise=p};handlers.message(event);await promise;
 assert.equal(network.length,6);assert.equal(messages.filter(m=>m.done).length,6);assert.equal(messages.at(-1).complete,true);assert([...cached].some(x=>x.includes('christmas-playlist.mp3')));assert([...cached].some(x=>x.includes('pyodide.asm.wasm')));
 handlers.message(event);await promise;assert.equal(network.length,6,'already prepared assets do not download twice');
 console.log('PASS: lightweight shell, deferred large assets, explicit full offline preparation, progress and cached repeat.');
})().catch(e=>{console.error(e);process.exit(1)});
