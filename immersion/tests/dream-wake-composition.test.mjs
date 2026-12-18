import test from 'node:test';
import assert from 'node:assert/strict';
import {overviewDreamWakes} from '../.core-build/src/core/map/overviewDreamWakes.js';
import {sculptureScale,overviewSculpturePadding,fitDreamBounds} from '../.core-build/src/core/map/mapExploration.js';
const dreams=Array.from({length:24},(_,i)=>({id:'wake-specimen-'+i,position:{x:i*3,y:i/2,z:i%3},isLucid:i%2===0,analysis:{emotionalIntensity:1}}));
test('small-vault dream wakes preserve identity and are bounded to one small deterministic particle batch',()=>{
 const sparse=dreams.slice(0,12);
 const before=JSON.stringify(sparse);
 const balanced=overviewDreamWakes(sparse,'balanced',false),high=overviewDreamWakes(sparse,'high',false);
 assert.equal(balanced.length,108);assert.equal(high.length,168);
 assert.deepEqual(balanced,overviewDreamWakes(sparse,'balanced',false));
 assert.equal(JSON.stringify(sparse),before);
 assert.ok(new Set(high.map(p=>p.colour)).size>4);
 for(let i=0;i<balanced.length;i++){
  const point=balanced[i],dream=sparse[Math.floor(i/9)];
  assert.ok([point.x,point.y,point.z,point.weight,point.size,point.phase].every(Number.isFinite));
  assert.ok(Math.hypot(point.x-dream.position.x,point.y-dream.position.y,point.z-dream.position.z)<=overviewSculpturePadding(sparse.length));
 }
 assert.equal(overviewDreamWakes(dreams,'high',false).length,336);
 assert.deepEqual(overviewDreamWakes([...dreams,{...dreams[0],id:'extra'}],'high',false),[]);
 assert.deepEqual(overviewDreamWakes(sparse,'battery',false),[]);
 assert.deepEqual(overviewDreamWakes(sparse,'high',true),[]);
});
test('more readable sparse silhouettes retain dense scale and camera headroom',()=>{
 assert.ok(sculptureScale(1,true,12)>0.74);
 assert.equal(sculptureScale(1,true,50),.43+.14+.035);
 for(const count of [1,12,24,50,100]){
  const radius=sculptureScale(1,true,count)*1.22*2.1;
  const pad=overviewSculpturePadding(count);assert.ok(pad>=radius);
  for(const [width,height] of [[280,560],[412,710],[840,280]]){
   const {distance}=fitDreamBounds([{position:{x:0,y:0,z:0}}],width,height,pad);
   const minFov=Math.min(54*Math.PI/360,Math.atan(Math.tan(54*Math.PI/360)*width/height));
   assert.ok(distance*Math.sin(minFov)>=pad);
  }
 }
});
