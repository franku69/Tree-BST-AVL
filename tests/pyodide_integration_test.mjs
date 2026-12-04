import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';

const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const runtime=path.join(root,'vendor','pyodide');
const graderSource=fs.readFileSync(path.join(root,'python-grader.py'),'utf8');
const worker=fs.readFileSync(path.join(root,'python-worker.js'),'utf8');
const match=worker.match(/const PYTHON = ("(?:\\.|[^"])*");\n  let pyodide=null/);
assert.ok(match,'worker contains the embedded grader source');
assert.equal(JSON.parse(match[1]),graderSource,'worker grader exactly matches the tested Python module');

const {loadPyodide}=await import(pathToFileURL(path.join(runtime,'pyodide.mjs')).href);
const pyodide=await loadPyodide({indexURL:runtime+path.sep});
pyodide.runPython(graderSource);
const questions=JSON.parse(fs.readFileSync(path.join(root,'tests','legacy_coding_fixture.json'),'utf8')).questions;
const tasks=questions.filter(item=>item.type==='code');
const expected={q27:8,q28:13,q29:14,q30:15};
for(const item of tasks){
  pyodide.globals.set('_test_payload',JSON.stringify({item,source:item.solution,mode:'check',seed:2048}));
  const result=JSON.parse(pyodide.runPython('_bb_evaluate_json(_test_payload)'));
  assert.equal(result.correct,true,`${item.id}: ${result.output}`);
  assert.equal(result.passed,expected[item.id]);
  assert.equal(result.total,expected[item.id]);
  console.log(`PASS: bundled Pyodide ${item.id}, ${result.passed}/${result.total} checks`);
}
const factorial=tasks.find(item=>item.id==='q27');
pyodide.globals.set('_test_payload',JSON.stringify({item:factorial,source:factorial.solution,mode:'run',options:{sampleInput:7}}));
const run=JSON.parse(pyodide.runPython('_bb_evaluate_json(_test_payload)'));
assert.equal(run.correct,true);assert.match(run.output,/factorial\(7\) -> 5040/);
console.log('PASS: bundled Pyodide factorial sample run returns 5040');
pyodide.globals.delete('_test_payload');
