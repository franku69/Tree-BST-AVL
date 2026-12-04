/* In-game real-Python workspace. All four tasks stay in their topic quiz. */
(function(){
'use strict';
const $=id=>document.getElementById(id),drafts=new Map(),sessions=new Map();
const storageKey='bitbound-topic5-explicit-drafts-v1';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function download(filename,text,type='text/plain'){
  const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function getDraft(key,item){return drafts.get(key)||{code:item.starter,functionName:'',stdin:'',sampleInput:JSON.stringify(item.sampleInput)};}
function render(item,includeSubmit=false,key=item.id){
  const d=getDraft(key,item),id=esc(key),factorial=item.validator==='factorial-recursive',file=esc(item.fileName||'student'),
    sampleText=typeof d.sampleInput==='string'?d.sampleInput:JSON.stringify(item.sampleInput??''),
    contract={
      'factorial-recursive':'Define factorial(n) recursively with a base case at zero. The checker calls it with several non-negative integers and verifies the returned values and recursive calls.',
      'tuple-operations':'Print the tuple’s last item, its first three items using a slice, and the sum. The checker changes the example values and confirms the tuple stays unchanged.',
      'set-operations':'Convert the given list to a set, add 5, remove 1, then print the number of values and whether 3 is present. The checker varies the list and ignores set display order.',
      'dictionary-updates':'Add and update the requested records, remove ID02 with pop(), and use get() for ID04. The checker varies the starting dictionary and checks the final records and printed results.'
    }[item.validator]||'Write the requested Python program. The checker runs it with changed examples and verifies the required results.';
  const settings=factorial?`<label>FACTORIAL SAMPLE n<input id="sample-${id}" value="${esc(sampleText)}" inputmode="numeric" spellcheck="false"><small>Used only by RUN SAMPLE. Enter a whole number from 0 to 100.</small></label>`:'';
  return `<section class="code-ide real-python-ide" id="ide-${id}" data-question-id="${esc(item.id)}">
    <div class="ide-titlebar"><span class="ide-dot red"></span><span class="ide-dot amber"></span><span class="ide-dot green"></span><b>PYTHON WORKSPACE</b><span class="ide-python">QUIZ Q${item.number} · REAL PYTHON</span></div>
    <div class="ide-runtime"><span class="runtime-light" aria-hidden="true"></span><span class="ide-runtime-status" id="runtime-${id}" role="status">Python is not loaded yet.</span><button type="button" id="retry-${id}" class="text-button">RETRY PYTHON</button></div>
    <div class="ide-actions ide-primary-actions"><button type="button" class="run-code-btn" id="file-${id}" title="Run the entire file (Ctrl+Enter)">▶ RUN FILE</button>${factorial?`<button type="button" id="run-${id}">RUN SAMPLE</button>`:''}<button type="button" id="check-${id}" title="Ctrl+Shift+Enter">CHECK TESTS</button><button type="button" class="stop-code-btn" id="stop-${id}" disabled>■ STOP</button><span>Run and check do not submit an answer.</span></div>
    <div class="ide-workbench">
      <aside class="ide-explorer"><strong>EXPLORER</strong><span>⌄ TOPIC 5 QUIZ</span><b>▸ ${file}.py</b><small>QUESTION ${item.number}<br>${esc(item.topic)}<br><br>Use the requirements in the question.<br><br>Results are tested across varied examples.</small></aside>
      <div class="ide-main"><div class="ide-tab">${file}.py <span id="dirty-${id}" title="Edited in this session">●</span></div>
        <div class="ide-editor"><textarea id="code-${id}" maxlength="100000" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Python code for Question ${item.number}">${esc(d.code)}</textarea></div>
        <div class="ide-editor-status"><span id="cursor-${id}">Ln 1, Col 1</span><span>Spaces: 4 · UTF-8 · Python</span><button type="button" id="find-${id}">FIND</button><button type="button" id="indent-${id}" title="Tab">INDENT</button><button type="button" id="outdent-${id}" title="Shift+Tab">OUTDENT</button></div>
        <div class="ide-terminal-head"><b>OUTPUT / ERRORS</b><span id="status-${id}" role="status">READY TO EDIT</span><button type="button" id="error-${id}" hidden>GO TO ERROR</button><button type="button" id="clear-${id}">CLEAR</button></div>
        <pre class="ide-output" id="output-${id}" aria-live="polite">RUN FILE executes your Python program normally.${factorial?'\nRUN SAMPLE calls factorial(n) with the selected whole number.':''}\nCHECK TESTS runs the assessment checks without submitting an answer.</pre>
      </div>
    </div>
    <details class="ide-run-settings"><summary>RUN SETTINGS <span>Optional · standard input (stdin)</span></summary><div class="run-settings-grid">${settings}
      <label class="stdin-setting">STANDARD INPUT (stdin)<textarea id="stdin-${id}" rows="2" maxlength="16000" placeholder="For input(), enter one response per line before running.">${esc(d.stdin||'')}</textarea><small>Optional input for RUN FILE. The supplied exercise does not require input().</small></label>
    </div></details>
    <div id="tests-${id}" class="test-results"></div>
    <div class="ide-contract"><b>HOW YOUR ANSWER IS CHECKED</b><p>${esc(contract)}</p><small>Run and check are practice tools. Only SUBMIT ANSWER records a quiz result.</small></div>
    <div class="ide-footer"><button type="button" id="reset-${id}">RESET STARTER</button><button type="button" id="save-${id}" title="Ctrl+S">SAVE DRAFT</button><button type="button" id="load-${id}">LOAD DRAFT</button><button type="button" id="import-${id}">IMPORT .PY</button><input id="import-file-${id}" type="file" accept=".py,text/x-python,text/plain" hidden><button type="button" id="download-${id}">EXPORT .PY</button>${includeSubmit?`<button type="button" class="submit-code-btn" id="submit-${id}">SUBMIT ANSWER</button>`:''}</div>
    <div class="runner-disclosure">CPython via Pyodide · Runs in a separate browser worker. First load needs internet unless the offline runtime was prepared. Python language features and bundled standard-library modules are available; desktop-only features and extra packages are not included. Ctrl+Enter: run file · Ctrl+F: find · Ctrl+S: save draft · Ctrl+Space: word completion.</div>
  </section>`;
}
function capture(key){
  const session=sessions.get(key),el=$(`code-${key}`);if(!session||!el)return drafts.get(key);
  const code=session.cm?session.cm.getValue():el.value;
  const d={code,functionName:$(`function-${key}`)?.value||'',stdin:$(`stdin-${key}`)?.value||'',sampleInput:$(`sample-${key}`)?.value||JSON.stringify(session.item.sampleInput)};
  el.value=code;drafts.set(key,d);return d;
}
function setCode(key,source){const s=sessions.get(key);if(s?.cm)s.cm.setValue(source);else if($(`code-${key}`)){$(`code-${key}`).value=source;$(`code-${key}`).dispatchEvent(new Event('input'));}}
function clearErrors(s){if(s.cm){s.cm.clearGutter('python-errors');if(s.errorLine!=null)s.cm.removeLineClass(s.errorLine,'background','python-error-line');}s.errorLine=null;const b=$(`error-${s.key}`);if(b)b.hidden=true;}
function markError(s,line){clearErrors(s);if(!line||!s.cm)return;const n=Math.max(0,Math.min(s.cm.lineCount()-1,line-1));s.errorLine=n;const dot=document.createElement('span');dot.className='python-error-dot';dot.textContent='●';dot.title='Python reported an error on this line';s.cm.setGutterMarker(n,'python-errors',dot);s.cm.addLineClass(n,'background','python-error-line');$(`error-${s.key}`).hidden=false;}
function updateRuntime(){const runtime=window.BitboundPythonClient.getState();document.querySelectorAll('.ide-runtime-status').forEach(el=>{el.textContent=runtime.message;el.parentElement.dataset.phase=runtime.phase;});}
window.addEventListener('bitbound-python-status',updateRuntime);
function dispose(key){const s=sessions.get(key);if(!s)return;if(s.busy)window.BitboundPythonClient.stop();if(s.cm){try{s.cm.toTextArea();}catch{}}sessions.delete(key);}
function wire(item,onSubmit,key=item.id){
  dispose(key);
  const editor=$(`code-${key}`);if(!editor)return;
  const s={key,item,busy:false,frozen:false,cm:null,errorLine:null};sessions.set(key,s);
  function changed(){if(s.frozen)return;capture(key);clearErrors(s);$(`dirty-${key}`).textContent='●';$(`status-${key}`).textContent='EDITED · RUN AGAIN';$(`output-${key}`).className='ide-output';$(`tests-${key}`).innerHTML='';}
  function saveDraft(){const d=capture(key);try{let all={};try{all=JSON.parse(localStorage.getItem(storageKey)||'{}');}catch{}all[item.id]=d;localStorage.setItem(storageKey,JSON.stringify(all));$(`status-${key}`).textContent='DRAFT SAVED ON THIS DEVICE';$(`dirty-${key}`).textContent='';}catch{$(`status-${key}`).textContent='STORAGE BLOCKED · USE EXPORT .PY';}}
  if(window.CodeMirror){
    s.cm=CodeMirror.fromTextArea(editor,{mode:{name:'python',version:3},theme:'bitbound',lineNumbers:true,indentUnit:4,tabSize:4,indentWithTabs:false,matchBrackets:true,autoCloseBrackets:true,styleActiveLine:true,lineWrapping:false,viewportMargin:10,undoDepth:100,gutters:['CodeMirror-linenumbers','python-errors'],inputStyle:'textarea',extraKeys:{
      Tab:cm=>{if(cm.somethingSelected())cm.indentSelection('add');else cm.replaceSelection('    ','end','+input');},
      'Shift-Tab':cm=>cm.indentSelection('subtract'),
      'Ctrl-Enter':()=>run(item,'file',key),'Cmd-Enter':()=>run(item,'file',key),
      'Ctrl-Shift-Enter':()=>run(item,'check',key),'Cmd-Shift-Enter':()=>run(item,'check',key),
      'Ctrl-S':saveDraft,'Cmd-S':saveDraft,'Ctrl-/':'toggleComment','Cmd-/':'toggleComment',
      'Ctrl-Space':cm=>cm.showHint({hint:CodeMirror.hint.anyword,completeSingle:false})
    }});
    s.cm.on('change',changed);
    s.cm.on('beforeChange',(_,change)=>{if(s.frozen||s.busy)if(change.origin!=='setValue')change.cancel();if(change.text.join('\n').length+s.cm.getValue().length>200000)change.cancel();});
    s.cm.on('cursorActivity',cm=>{const c=cm.getCursor();$(`cursor-${key}`).textContent=`Ln ${c.line+1}, Col ${c.ch+1}`;});
    // A few old callers mount before their modal is shown; refresh on the next frame.
    requestAnimationFrame(()=>{if(sessions.get(key)===s)s.cm.refresh();});setTimeout(()=>{if(sessions.get(key)===s)s.cm.refresh();},150);
  }else{
    editor.addEventListener('input',changed);
    $(`status-${key}`).textContent='PLAIN EDITOR · EDITOR ASSETS NOT LOADED';
  }
  for(const name of ['function','sample','stdin']){const field=$(`${name}-${key}`);if(field)field.addEventListener('input',changed);}
  $(`file-${key}`).onclick=()=>run(item,'file',key);if($(`run-${key}`))$(`run-${key}`).onclick=()=>run(item,'run',key);$(`check-${key}`).onclick=()=>run(item,'check',key);
  $(`stop-${key}`).onclick=()=>window.BitboundPythonClient.stop();
  $(`retry-${key}`).onclick=()=>window.BitboundPythonClient.prepare().catch(()=>updateRuntime());
  $(`find-${key}`).onclick=()=>s.cm?.execCommand('find');
  $(`indent-${key}`).onclick=()=>{s.cm?.indentSelection('add');s.cm?.focus();};$(`outdent-${key}`).onclick=()=>{s.cm?.indentSelection('subtract');s.cm?.focus();};
  $(`error-${key}`).onclick=()=>{if(s.errorLine!=null){s.cm.setCursor(s.errorLine,0);s.cm.scrollIntoView({line:s.errorLine,ch:0},70);s.cm.focus();}};
  $(`clear-${key}`).onclick=()=>{$(`output-${key}`).textContent='';$(`output-${key}`).className='ide-output';};
  $(`reset-${key}`).onclick=()=>{if(!window.confirm('Replace your code with the original starter?'))return;setCode(key,item.starter);if($(`function-${key}`))$(`function-${key}`).value='';capture(key);$(`output-${key}`).textContent='Original starter restored.';};
  $(`save-${key}`).onclick=saveDraft;
  $(`load-${key}`).onclick=()=>{try{const d=JSON.parse(localStorage.getItem(storageKey)||'{}')[item.id];if(!d){$(`status-${key}`).textContent='NO SAVED DRAFT';return;}if(!window.confirm('Load your saved draft into this editor?'))return;setCode(key,String(d.code||item.starter));for(const field of ['functionName','stdin','sampleInput']){const name=field==='functionName'?'function':field==='sampleInput'?'sample':field,target=$(`${name}-${key}`);if(target)target.value=d[field]??(field==='sampleInput'?JSON.stringify(item.sampleInput):'');}capture(key);}catch{$(`status-${key}`).textContent='SAVED DRAFT UNAVAILABLE';}};
  $(`download-${key}`).onclick=()=>download(`${item.id}_${item.fileName||'student'}.py`,capture(key).code+'\n','text/x-python');
  $(`import-${key}`).onclick=()=>$(`import-file-${key}`).click();
  $(`import-file-${key}`).onchange=async event=>{const f=event.target.files[0];if(!f)return;try{if(f.size>100000)throw new Error('The file is too large (100 KB maximum).');if(!window.confirm('Replace this editor with '+f.name+'?'))return;setCode(key,(await f.text()).replace(/^\uFEFF/,''));$(`status-${key}`).textContent='IMPORTED · NOT SUBMITTED';}catch(error){$(`output-${key}`).textContent=String(error.message||error);}finally{event.target.value='';}};
  if($(`submit-${key}`)&&onSubmit)$(`submit-${key}`).onclick=onSubmit;
  updateRuntime();window.BitboundPythonClient.prepare().catch(()=>updateRuntime());
}
function setBusy(s,busy){
  s.busy=busy;const section=$(`ide-${s.key}`);if(!section)return;
  section.querySelectorAll('button,textarea,input').forEach(el=>el.disabled=busy||s.frozen);
  s.cm?.setOption('readOnly',busy||s.frozen);
  $(`stop-${s.key}`).disabled=!busy;
  const input=s.cm?.getInputField();if(input)input.disabled=false; // CodeMirror's readOnly handles edits.
}
async function run(item,mode='check',key=item.id){
  const s=sessions.get(key);if(!s)return {error:'Editor is unavailable.',correct:false,infrastructureError:true};
  if(s.busy)return {error:'Python is already running.',correct:false,busy:true,infrastructureError:true};
  if(s.frozen)return {error:'This answer has already been submitted.',correct:false,infrastructureError:true};
  const d=capture(key),section=$(`ide-${key}`),panel=$(`output-${key}`),options={stdin:d.stdin};if(d.functionName)options.functionName=d.functionName;
  if(mode==='run'&&item.validator==='factorial-recursive'){
    try{options.sampleInput=JSON.parse(d.sampleInput);if(!Number.isInteger(options.sampleInput)||options.sampleInput<0||options.sampleInput>100)throw new Error();}
    catch{panel.textContent='Enter a whole number from 0 to 100 for the factorial sample.';return {correct:false,error:panel.textContent,infrastructureError:true};}
  }
  clearErrors(s);setBusy(s,true);$(`tests-${key}`).innerHTML='';
  panel.textContent=mode==='file'?'Running your Python file…':mode==='run'?'Running factorial with the sample number…':'Running the Topic 5 behavior tests…';
  $(`status-${key}`).textContent='RUNNING';
  let result;
  try{result=await window.BitboundPythonClient.evaluate(item,d.code,mode,options);}catch(error){result={correct:false,error:String(error.message||error),output:'',infrastructureError:true};}
  if(sessions.get(key)!==s||!section.isConnected){s.busy=false;return {...result,stale:true};}
  setBusy(s,false);
  panel.textContent=[result.output,result.error].filter(Boolean).join('\n\n')||(mode==='file'?'Process finished (no output).':'No output.');
  panel.className='ide-output '+(result.error||result.correct===false&&!result.infrastructureError?'failed':mode==='check'&&result.correct?'passed':'ran');
  $(`status-${key}`).textContent=result.cancelled?'STOPPED · CODE KEPT':result.error?'CHECK THE MESSAGE':mode==='file'?'FILE FINISHED':mode==='run'?'SAMPLE FINISHED':`${result.passed??0} / ${result.total??0} CHECKS PASSED`;
  markError(s,result.errorLine);
  if(mode==='check'&&result.tests?.length){
    const rows=result.tests.map(t=>`<tr><td>${esc(t.name)}</td><td><code>${esc(JSON.stringify(t.input))}</code></td><td><code>${esc(t.actual)}</code>${t.error?`<small>${esc(t.error)}</small>`:''}</td><td class="${t.passed?'test-pass':'test-fail'}">${t.passed?'PASS':'FAIL'}</td></tr>`).join('');
    $(`tests-${key}`).innerHTML=`<details ${result.correct?'':'open'}><summary>${result.correct?'✓ All behavior tests passed':'Review the failing cases'} · ${result.passed}/${result.total}</summary><div class="test-table"><table><thead><tr><th>TEST</th><th>INPUT</th><th>YOUR RESULT</th><th>STATUS</th></tr></thead><tbody>${rows}</tbody></table></div><p>Changed examples are used to catch answers that only work for the PDF sample. Passing checks is not a proof of correctness for every possible input.</p></details>`;
  }
  return {...result,source:d.code};
}
function submissionReady(item,key=item.id){const d=capture(key);return d?.code?.trim()?null:'Write your Python program first.';}
function freeze(key){const s=sessions.get(key);if(s){s.frozen=true;setBusy(s,false);}}
function cancelActive(){for(const s of sessions.values()){if(s.busy){capture(s.key);window.BitboundPythonClient.stop();}}}
function refreshControls(key){const s=sessions.get(key);if(s)setBusy(s,s.busy);}
function report(){return [...drafts].map(([key,draft])=>({workspace:key,...draft}));}
window.BitboundIDE=Object.freeze({render,wire,run,capture,submissionReady,freeze,cancelActive,refreshControls,download,report,
  clearSession:()=>{for(const key of [...sessions.keys()])dispose(key);drafts.clear();},escapeHtml:esc});
})();
