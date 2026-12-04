'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..');let checks=0;
function ok(value,label){assert.ok(value,label);checks++;console.log('PASS:',label);}
function env(behavior='ready'){
 const timers=new Map(),instances=[];let n=0;const globals=new Map();
 const s={console,Promise,Uint32Array,Map,Blob,URL,WebAssembly,location:{protocol:'file:'},document:{baseURI:'file:///quiz/index.html'},crypto:require('node:crypto').webcrypto,
  CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},dispatchEvent:()=>{},
  setTimeout:(fn,ms)=>{const id=++n;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),BitboundPythonWorkerSource:'self.onmessage=()=>{};',
 };
 s.Worker=class{
  constructor(url){this.dead=false;instances.push(this);}
  postMessage(message){this.last=message;if(message.kind==='init'&&behavior==='ready')queueMicrotask(()=>this.onmessage({data:{kind:'ready',version:'3.13-test',base:'test'}}));}
  send(data){this.onmessage({data});}
  terminate(){this.dead=true;}
 };
 s.window=s;vm.createContext(s);vm.runInContext(fs.readFileSync(path.join(ROOT,'python-client.js'),'utf8'),s);
 return {s,client:s.BitboundPythonClient,timers,instances};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const item={id:'q28',number:28,topic:'Tuples',validator:'tuple-operations',functionName:'tuple_operations',fileName:'tuple_operations',sampleInput:[10,20,30,40,50]};
(async()=>{
 let e=env();await e.client.prepare();
 ok(e.client.getState().phase==='ready','client exposes real runtime readiness');
 await e.client.prepare();ok(e.instances.length===1,'runtime is reused rather than reloaded for each edit');
 let pending=e.client.evaluate(item,'def bubble_sort(v): return v');await tick();
 let w=e.instances[0];ok(w.last.payload.source.includes('def bubble_sort'),'unaltered source reaches the worker');
 ok(w.last.payload.seed!==undefined,'each run has a varied-case seed');
 ok(w.last.payload.item.validator==='tuple-operations'&&w.last.payload.item.topic==='Tuples'&&w.last.payload.item.fileName==='tuple_operations','worker receives the selected coding validator and topic metadata');
 ok(JSON.stringify(w.last.payload.item.sampleInput)==='[10,20,30,40,50]','worker receives the tuple sample without coercing it into a function list');
 const id=w.last.id;w.send({kind:'started',id});
 ok([...e.timers.values()].filter(x=>x.ms===20000).length===0,'acknowledged jobs clear the initial watchdog');
 ok([...e.timers.values()].filter(x=>x.ms===15000).length===1,'one execution watchdog remains');
 w.send({kind:'result',id,result:{correct:true,passed:13,total:13}});let r=await pending;
 ok(r.correct&&e.timers.size===0,'results resolve once and clear all watchdogs');
 pending=e.client.evaluate(item,'def bubble_sort(v): return v');await tick();
 ok(e.client.stats.workerJobs===2,'identical source is re-executed, not answered by a stale result cache');
 e.client.stop();r=await pending;
 ok(r.cancelled&&r.infrastructureError&&w.dead,'Stop terminates the worker and marks the result non-gradable');
 e=env();pending=e.client.evaluate(item,'while True: pass');await tick();
 w=e.instances[0];w.send({kind:'started',id:w.last.id});[...e.timers.values()].find(x=>x.ms===15000).fn();r=await pending;
 ok(r.timedOut&&!r.correct&&w.dead,'hard execution timeout terminates the worker');
 e=env('loading');pending=e.client.evaluate(item,'pass');[...e.timers.values()].find(x=>x.ms===90000).fn();r=await pending;
 ok(r.infrastructureError&&!r.correct,'startup timeout is not treated as a wrong quiz answer');
 e=env('loading');pending=e.client.evaluate(item,'pass');e.client.stop();r=await pending;
 ok(r.infrastructureError,'Stop during startup resolves pending requests');
 // Exercise the shipped worker's message protocol with a fake Pyodide API.
 // This intentionally checks marshaling only, NOT a WebAssembly interpreter.
 const messages=[],store=new Map();let loadedPython='';
 const workerScope={console,JSON,globalThis:null,self:null,importScripts:()=>{},loadPyodide:async()=>({
   globals:{set:(k,v)=>store.set(k,v),delete:k=>store.delete(k)},
   runPython:source=>{if(source.includes('def _bb_evaluate_json')){loadedPython=source;return null;}if(source==='sys.version.split()[0]')return '3.13-protocol-test';if(source==='_bb_evaluate_json(_bb_payload_json)')return JSON.stringify({correct:true,source:JSON.parse(store.get('_bb_payload_json')).source});throw Error(source);}
 }),postMessage:m=>messages.push(m)};
 workerScope.globalThis=workerScope;workerScope.self=workerScope;vm.createContext(workerScope);
 vm.runInContext(fs.readFileSync(path.join(ROOT,'python-worker.js'),'utf8'),workerScope);
 await workerScope.onmessage({data:{kind:'init',sources:['https://runtime.example/']}});await tick();
 ok(loadedPython===fs.readFileSync(path.join(ROOT,'python-grader.py'),'utf8'),'embedded Python is byte-for-byte identical to the tested grader');
 await workerScope.onmessage({data:{kind:'evaluate',id:44,payload:{source:'print(7)'}}});
 ok(messages.some(m=>m.kind==='ready'),'worker reports readiness after loading its harness');
 ok(messages.some(m=>m.kind==='started'&&m.id===44),'worker acknowledges code execution separately from startup');
 ok(messages.some(m=>m.kind==='result'&&m.result.source==='print(7)'),'worker marshals a Python result to the matching job');
 ok(!store.has('_bb_payload_json'),'temporary payload is removed after execution');
 fs.writeFileSync(path.join(ROOT,'tests/worker_client_results.json'),JSON.stringify({assertions:checks,scope:'Client lifecycle and worker message protocol using doubles; not external runtime loading.'},null,2));
 console.log('PASS: '+checks+' client/worker protocol assertions.');
})().catch(error=>{console.error(error);process.exitCode=1;});
