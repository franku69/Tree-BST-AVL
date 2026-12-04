/* One lazily loaded real-Python worker. No main-thread Python and no source matching. */
(function(){
'use strict';
const VERSION='0.28.3',STARTUP_MS=90000,EXECUTION_MS=15000;
let worker=null,workerURL=null,readyPromise=null,readyResolve=null,readyReject=null,startupTimer=null,serial=0,active=null;
let state={phase:'idle',message:'Real Python loads when you first open a coding question.'};
const stats={workerJobs:0,cancelledJobs:0,timeouts:0};
function publish(phase,message,extra={}){state={phase,message,...extra};window.dispatchEvent(new CustomEvent('bitbound-python-status',{detail:state}));}
function failure(error,extra={}){return {correct:false,error,output:'',tests:[],infrastructureError:true,...extra};}
function destroy(message='Execution stopped. Your code is kept.',cancelled=true){
  const reject=readyReject;readyReject=readyResolve=null;readyPromise=null;
  clearTimeout(startupTimer);startupTimer=null;
  if(worker)worker.terminate();worker=null;
  if(workerURL)URL.revokeObjectURL(workerURL);workerURL=null;
  if(reject)reject(new Error(message));
  if(active){clearTimeout(active.timer);const job=active;active=null;job.resolve(failure(message,{cancelled}));}
  publish('idle',message);
}
function prepare(){
  if(readyPromise)return readyPromise;
  if(typeof Worker==='undefined'||typeof WebAssembly==='undefined')return Promise.reject(new Error('This browser needs WebAssembly and Web Workers to run real Python. Use a current Chrome, Edge, Firefox, or Safari browser.'));
  const sources=[];
  if(/^https?:$/.test(location.protocol))sources.push(new URL('vendor/pyodide/',document.baseURI).href);
  sources.push(`https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`,`https://unpkg.com/pyodide@${VERSION}/`);
  publish('loading','Starting real Python. First load may take a moment…');
  readyPromise=new Promise((resolve,reject)=>{readyResolve=resolve;readyReject=reject;});
  // Keep the exact promise even when a synchronous startup failure resets state.
  const promise=readyPromise;
  try{
    workerURL=URL.createObjectURL(new Blob([window.BitboundPythonWorkerSource],{type:'application/javascript'}));
    const current=new Worker(workerURL);worker=current;
    current.onmessage=event=>{
      if(worker!==current)return;
      const m=event.data||{};
      if(m.kind==='loading'){publish('loading',m.message);return;}
      if(m.kind==='ready'){
        clearTimeout(startupTimer);startupTimer=null;
        const resolve=readyResolve;readyResolve=readyReject=null;
        publish('ready',`CPython ${m.version} · ready`,{version:m.version,base:m.base});
        if(resolve)resolve(state);return;
      }
      if(m.kind==='boot-error'){destroy(m.error,false);publish('error',m.error);return;}
      if(!active||m.id!==active.id)return;
      if(m.kind==='started'){
        clearTimeout(active.timer);
        active.timer=setTimeout(()=>{
          if(!active||active.id!==m.id)return;
          stats.timeouts++;
          const job=active;active=null;clearTimeout(job.timer);
          destroy('Execution stopped after 15 seconds. Check loops or recursion; Python will restart on the next run.',false);
          job.resolve({correct:false,error:'ExecutionLimit: execution exceeded 15 seconds. Check for an infinite loop.',errorKind:'ExecutionLimit',timedOut:true,output:'',tests:[]});
        },EXECUTION_MS);
      }
      if(m.kind==='result'){
        const job=active;active=null;clearTimeout(job.timer);
        job.resolve(m.result);
      }
    };
    current.onerror=event=>{event.preventDefault();if(worker!==current)return;const message='Python worker could not start. Connect to the internet or prepare the offline runtime, then retry.';destroy(message,false);publish('error',message);};
    startupTimer=setTimeout(()=>{if(worker===current){destroy('Python startup timed out. Check the connection and try again; no class points were deducted.',false);publish('error','Python could not finish loading. Retry with internet or use the offline setup.');}},STARTUP_MS);
    current.postMessage({kind:'init',sources});
  }catch(error){destroy('Could not create the Python worker: '+String(error.message||error),false);}
  return promise;
}
async function evaluate(item,source,mode='check',options={}){
  if(active)return failure('Python is busy. Stop or wait for the current run.',{busy:true});
  try{await prepare();}catch(error){return failure(String(error.message||error));}
  if(active)return failure('Python is busy. Stop or wait for the current run.',{busy:true});
  if(!worker)return failure('Python was stopped. Run your code again.');
  const seed=crypto.getRandomValues(new Uint32Array(1))[0];
  stats.workerJobs++;
  return new Promise(resolve=>{
    const id=++serial;
    // A watchdog also covers a worker that never acknowledges the request.
    active={id,resolve,timer:setTimeout(()=>destroy('Python did not respond. Your code is kept; retry the run.',false),20000)};
    worker.postMessage({kind:'evaluate',id,payload:{item:{id:item.id,number:item.number,topic:item.topic,validator:item.validator,functionName:item.functionName,fileName:item.fileName,sampleInput:item.sampleInput},source,mode,options,seed}});
  });
}
window.BitboundPythonClient=Object.freeze({
  evaluate,prepare,stats,getState:()=>({...state}),
  stop:()=>{stats.cancelledJobs++;destroy();},
  // Compatibility with campaign reset; results are deliberately NOT cached.
  clearCache:()=>{},version:VERSION
});
})();
