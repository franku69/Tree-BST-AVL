'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const sandbox={window:null};sandbox.window=sandbox;vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..','core.js'),'utf8'),sandbox,{filename:'core.js'});

const {compactInPlace,pushBounded,ObjectPool,LruCache,SpatialHash1D,FrameBudgetGovernor}=sandbox.BitboundCore;

const dense=[{alive:true,id:1},{alive:false,id:2},{alive:true,id:3}];
compactInPlace(dense,item=>item.alive);
assert.deepEqual(Array.from(dense,item=>item.id),[1,3]);

const bounded=[{alive:false,id:0},{alive:true,id:1}];
pushBounded(bounded,{alive:true,id:2},2);
assert.deepEqual(Array.from(bounded,item=>item.id),[1,2]);

let created=0;
const pool=new ObjectPool(()=>({value:0}),(item,seed)=>{item.value=seed;created++;},2);
const pooled=pool.acquire(7);pool.release(pooled);const reused=pool.acquire(9);
assert.equal(reused,pooled);assert.equal(reused.value,9);assert.equal(created,2);

const cache=new LruCache(2);cache.set('a',1);cache.set('b',2);assert.equal(cache.get('a'),1);cache.set('c',3);
assert.equal(cache.has('b'),false);assert.equal(cache.has('a'),true);assert.equal(cache.size,2);

const index=new SpatialHash1D(100),near={alive:true,x:90,w:25},far={alive:true,x:420,w:20};
index.rebuild([near,far]);let visits=0;
assert.equal(index.some(95,115,item=>{visits++;return item===near;}),true);
assert.equal(visits,1,'an entity spanning two buckets should be visited once per query');
assert.equal(index.some(200,260,()=>true),false);
const nearby=[];index.forEach(0,150,item=>nearby.push(item));assert.deepEqual(Array.from(nearby),[near]);

const governor=new FrameBudgetGovernor(8,.8);
for(let i=0;i<7;i++)assert.equal(governor.record(20,16),false);
assert.equal(governor.record(20,16),true);
governor.reset();assert.equal(governor.samples,0);

console.log('Core systems test passed: dense compaction, bounded stores, pooling, LRU caching, spatial hashing, and frame governance.');

const {TileChunkCache,FixedStepClock}=sandbox.BitboundCore;
let made=0,paints=0;
const chunks=new TileChunkCache(3,()=>({id:++made}));
const paint=(surface,x,y)=>{surface.cell=[x,y];paints++;};
const first=chunks.get(0,0,paint);chunks.get(0,0,paint);assert.equal(paints,1);
chunks.invalidate(0,0);assert.equal(chunks.get(0,0,paint),first);assert.equal(paints,2);
for(let i=0;i<5000;i++)chunks.get(i%100,Math.floor(i/100),paint);
assert.equal(made,3,'chunk surfaces must be recycled, not allocated forever');
assert.equal(chunks.size,3);chunks.clear();assert.equal(chunks.size,0);
for(let i=0;i<3;i++)chunks.get(i,0,paint);assert.equal(made,3);
for(const fps of [24,30,60,120]){
 const clock=new FixedStepClock();let ticks=0;
 for(let i=0;i<fps*10;i++)clock.advance(1/fps,()=>ticks++);
 assert.equal(ticks,600,'physics cadence differs at '+fps+' display FPS');
}
const clock=new FixedStepClock();let ticks=0;assert.equal(clock.advance(20,()=>ticks++),3);assert.equal(ticks,3);
console.log('PASS: recycled chunk caches stay bounded across 5,000 accesses; physics executes 600 steps in 10 seconds at 24/30/60/120 FPS; long stalls are bounded.');
