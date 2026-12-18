import test from 'node:test';
import assert from 'node:assert/strict';
import {resonanceRibbonPlan,resonanceRibbonWidth,resonanceCurve} from '../.core-build/src/core/map/resonancePath.js';

const edge=(id,fromDreamId,toDreamId,score)=>({id,fromDreamId,toDreamId,score});
test('ribbon budget is deterministic, scoped, deduplicated, and battery-safe',()=>{
 const main=Array.from({length:25},(_,i)=>edge(String(i),'centre','dream'+i,i/24));
 const duplicate=edge('better','dream24','centre',1.1);
 const other=edge('unrelated','one','two',4);
 const self=edge('self','centre','centre',10);
 const invalid=edge('invalid','centre','test',NaN);
 const edges=[...main,duplicate,other,self,invalid];
 const focused=resonanceRibbonPlan(edges,'centre','high',12);
 assert.equal(focused.length,12);assert.equal(focused[0].id,'better');
 assert.equal(focused.filter(e=>e.fromDreamId==='dream24'||e.toDreamId==='dream24').length,1);
 assert.ok(focused.every(e=>e.fromDreamId==='centre'||e.toDreamId==='centre'));
 assert.deepEqual(focused,resonanceRibbonPlan(edges.slice().reverse(),'centre','high',12));
 assert.equal(resonanceRibbonPlan(edges,null,'balanced',12).length,5);
 assert.equal(resonanceRibbonPlan(edges,null,'balanced',100).length,2);
 assert.equal(resonanceRibbonPlan(edges,null,'high',100).length,3);
 assert.deepEqual(resonanceRibbonPlan(edges,'centre','battery',12),[]);
 assert.deepEqual(resonanceRibbonPlan(edges,'absent','high',12),[]);
 assert.equal(edges.length,29,'input remains untouched');
});
test('ribbon width is finite, endpoint-tapered and bounded at every quality-independent sample',()=>{
 for(const strength of [-100,0,.5,1,100,NaN,Infinity]){
  const start=resonanceRibbonWidth(strength,0,true),middle=resonanceRibbonWidth(strength,.5,true),end=resonanceRibbonWidth(strength,1,true);
  assert.ok(Math.abs(start-end)<1e-10&&middle>start);
  assert.ok(middle<=.183&&resonanceRibbonWidth(strength,.5,false)<middle);
  for(let i=0;i<=100;i++){
   const width=resonanceRibbonWidth(strength,i/100,true);
   assert.ok(Number.isFinite(width)&&width>0&&width<=.183);
  }
 }
 const a={x:0,y:0,z:0},b={x:4,y:2,z:-3};
 const curve=resonanceCurve(a,b,'link');
 assert.deepEqual(curve(0),a);assert.deepEqual(curve(1),b);
});
