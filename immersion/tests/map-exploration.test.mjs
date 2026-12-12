import test from 'node:test';
import assert from 'node:assert/strict';
import {selectMapDreams,zoomDistance} from '../.core-build/src/core/map/mapExploration.js';
const make=(id,clusterId,patch={})=>({id,clusterId,createdAt:'2025-01-01',dreamDate:'2025-01-01',isPinned:false,isFavourite:false,...patch});
const ds=[make('a','one',{isPinned:true}),make('b','one'),make('c','two'),make('d','three')];
test('selection preserves existing eligible membership and ordering',()=>{
 assert.deepEqual(selectMapDreams(ds,'b',3,2),selectMapDreams(ds,null,3,2));
 assert.deepEqual(selectMapDreams([...ds].reverse(),'b',3,2),selectMapDreams(ds,null,3,2));
 assert.equal(selectMapDreams(ds,'d',3,2).length,3);
 assert.ok(selectMapDreams(ds,'d',3,2).some(d=>d.id==='d'));
 assert.deepEqual(ds.map(d=>d.id),['a','b','c','d']);
});
test('node and legacy cluster caps remain enforced, including selected external dream',()=>{
 const visible=selectMapDreams(ds,'d',4,1);assert.deepEqual(visible.map(d=>d.id),['d']);
 assert.equal(selectMapDreams(ds,'d',0,1).length,0);
 assert.equal(selectMapDreams(ds,'d',4,0).length,0);
 assert.equal(selectMapDreams(ds,null,undefined,undefined).length,4);
});
test('zoom is reciprocal, finite and clamped to safe camera range',()=>{
 assert.ok(Math.abs(zoomDistance(zoomDistance(12,'in'),'out')-12)<1e-9);
 assert.equal(zoomDistance(2.4,'in'),2.4);
 assert.equal(zoomDistance(38,'out',38),38);
 assert.ok(Number.isFinite(zoomDistance(NaN,'out')));
});

test('portrait focus framing expands distance without overzooming desktop or invalid viewports',async()=>{
 const {focusDistanceForViewport}=await import('../.core-build/src/core/map/mapExploration.js');
 assert.equal(focusDistanceForViewport(1200,800),3.4);
 assert.ok(focusDistanceForViewport(412,840)>5);
 assert.ok(focusDistanceForViewport(100,1000)<=3.4*2.15);
 assert.equal(focusDistanceForViewport(NaN,0),3.4);
});

test('discrete orbit steps are finite and reciprocal',async()=>{const {orbitYaw}=await import('../.core-build/src/core/map/mapExploration.js');assert.ok(Math.abs(orbitYaw(orbitYaw(.25,'left'),'right')-.25)<1e-9);assert.ok(Math.abs(orbitYaw(100,'left'))<=Math.PI);assert.ok(Number.isFinite(orbitYaw(NaN,'right')));});

test('overview framing includes sparse sculpture margin across scene aspect ratios',async()=>{
 const {fitDreamBounds,overviewSculpturePadding,sculptureScale}=await import('../.core-build/src/core/map/mapExploration.js');
 const dreams=[{position:{x:-4,y:0,z:0}},{position:{x:4,y:2,z:1}}];
 for(const count of [1,12,50,100]){
   const pad=overviewSculpturePadding(count);
   assert.ok(pad>=1.35&&pad>=sculptureScale(1,true,count)*1.22*2.1+.18);
   const wide=fitDreamBounds(dreams,800,400,pad),narrow=fitDreamBounds(dreams,320,640,pad);
   assert.deepEqual(wide.target,narrow.target);assert.ok(narrow.distance>wide.distance);
   assert.ok(Number.isFinite(narrow.distance));
 }
});

test('canvas-only resizing preserves relative zoom, default fit and bounded finite distance',async()=>{
 const {resizeCameraDistance,fitDreamBounds}=await import('../.core-build/src/core/map/mapExploration.js');
 const dreams=[{position:{x:-4,y:0,z:0}},{position:{x:4,y:2,z:1}}];
 const fits=[[700,142],[700,210],[412,840],[480,142]].map(([w,h])=>fitDreamBounds(dreams,w,h,1.8).distance);
 for(const old of fits)for(const next of fits){
  assert.equal(resizeCameraDistance(old,old,next,100),next);
  assert.ok(Math.abs(resizeCameraDistance(old*.78,old,next,100)/next-.78)<1e-10);
  assert.ok(Math.abs(resizeCameraDistance(old*1.25,old,next,100)/next-1.25)<1e-10);
 }
 assert.equal(resizeCameraDistance(.001,10,12,48),2.4);
 assert.equal(resizeCameraDistance(1000,10,12,48),48);
 assert.equal(resizeCameraDistance(NaN,0,12,48),12);
 assert.equal(resizeCameraDistance(12,12,NaN,NaN),12);
});

test('landscape fit uses tighter margin without crossing the full bounding sphere frustum',async()=>{
 const {fitDreamBounds,overviewSculpturePadding}=await import('../.core-build/src/core/map/mapExploration.js');
 const dreams=[{position:{x:-4,y:-2,z:1}},{position:{x:4,y:2,z:-1}}];
 const pad=overviewSculpturePadding(12),r=Math.hypot(4,2,1)+pad,half=54*Math.PI/360;
 for(const [w,h] of [[540,110],[700,260],[840,412],[320,640],[412,840]]){
  const angle=Math.min(half,Math.atan(Math.tan(half)*w/h));
  const fit=fitDreamBounds(dreams,w,h,pad);
  assert.ok(fit.distance*Math.sin(angle)>=r,'Bounding sphere fits at every orientation');
  if(w/h>=1.4)assert.ok(fit.distance<r/Math.sin(angle)*1.12,'Landscape surplus margin reduced');
 }
});
