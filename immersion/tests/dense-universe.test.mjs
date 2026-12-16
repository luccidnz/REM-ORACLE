import test from 'node:test';import assert from 'node:assert/strict';import {denseUniversePlan,batchFaceOwner,BATCH_SIZE,denseGeometryKey} from '../.core-build/src/core/map/denseUniverse.js';import {orbAppearance} from '../.core-build/src/core/map/orbAppearance.js';
test('dense overview preserves every record exactly once and leaves veils independent',()=>{for(const n of [0,12,35,36,50,100,1000]){const dreams=Array.from({length:n},(_,i)=>({id:'dense-'+i}));const p=denseUniversePlan(dreams,null,'balanced');assert.deepEqual([...p.individual,...p.batches.flat()].map(d=>d.id).sort(),dreams.map(d=>d.id).sort());assert.ok(p.batches.every(b=>b.length<=BATCH_SIZE&&b.every(d=>orbAppearance(d.id).family!=='veil')));if(n>=36){assert.ok(p.batches.length>0);assert.ok(p.individual.every(d=>orbAppearance(d.id).family==='veil'));assert.ok(p.individual.length+p.batches.length<n);}else assert.equal(p.batches.length,0);const focused=denseUniversePlan(dreams,'dense-0','balanced');if(n)assert.ok(focused.individual.some(d=>d.id==='dense-0'));assert.deepEqual([...focused.individual,...focused.batches.flat()].map(d=>d.id).sort(),dreams.map(d=>d.id).sort());assert.equal(denseUniversePlan(dreams,null,'high').batches.length,0);}});
test('batch raycast identifies the correct dream across indexed face boundaries',()=>{const ranges=[{id:'a',first:0,end:3},{id:'b',first:3,end:12}];for(const [face,expected] of [[0,'a'],[2,'a'],[3,'b'],[11,'b'],[12,null],[-1,null],[undefined,null],[null,null],[1.5,null]])assert.equal(batchFaceOwner(ranges,face),expected);});

test('focus preserves fixed batch membership, full resonance and unique records',()=>{const ds=Array.from({length:100},(_,i)=>({id:'focus-dense-'+i}));const before=denseUniversePlan(ds,null,'balanced');const opaque=before.batches.flat();const selected=opaque[0].id,neighbor=opaque[12].id;const after=denseUniversePlan(ds,selected,'balanced',new Map([[neighbor,.7]]));assert.ok(after.individual.some(d=>d.id===selected));assert.ok(after.individual.some(d=>d.id===neighbor));assert.equal(after.batches.flat().length,opaque.length-2);for(let i=0;i<after.batches.length;i++){const original=before.batches[before.batchKeys.indexOf(after.batchKeys[i])];assert.deepEqual(after.batches[i],original.filter(d=>d.id!==selected&&d.id!==neighbor));}assert.equal(new Set([...after.individual,...after.batches.flat()].map(d=>d.id)).size,100);assert.ok(after.batches.length>0);});

test('static geometry keys ignore unrelated text changes but include all baked attributes and order',()=>{
 const a={id:'a',position:{x:1,y:2,z:3},analysis:{emotionalIntensity:.5},isLucid:false,isPinned:false,isFavourite:false,content:'fictional'};
 const b={...a,id:'b'};
 const key=denseGeometryKey([a,b]);
 assert.equal(key,denseGeometryKey([{...a,content:'changed'}, {...b}]));
 for(const patch of [{id:'c'},{position:{...a.position,x:4}},{position:{...a.position,y:4}},{position:{...a.position,z:4}},{analysis:{emotionalIntensity:.9}},{isLucid:true},{isPinned:true},{isFavourite:true}]){
  assert.notEqual(key,denseGeometryKey([{...a,...patch},b]));
 }
 assert.notEqual(key,denseGeometryKey([b,a]));
});
