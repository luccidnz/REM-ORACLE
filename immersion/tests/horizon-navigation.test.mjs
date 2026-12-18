import test from 'node:test';
import assert from 'node:assert/strict';
import {horizonRoutes,horizonBearing,placeHorizonRoutes} from '../.core-build/src/core/map/horizonNavigation.js';
import {cameraOrbitDistance,fitDreamBounds,overviewSculpturePadding} from '../.core-build/src/core/map/mapExploration.js';
const dream=(id,x=0,y=0,z=-4)=>({id,title:'Memory '+id,position:{x,y,z}});
const edge=(a,b,score,reasons=['shared-symbol'],sharedSymbols=['river'])=>({fromDreamId:a,toDreamId:b,score,reasons,sharedSymbols});
const dreams=[dream('a'),dream('b',2),dream('c',-2),dream('d',0,2),dream('invalid',NaN)];
const edges=[edge('a','a',1),edge('a','b',.4),edge('b','a',.9),edge('a','c',.8,['theme'],[]),edge('d','a',.6,['emotion'],[]),edge('a','hidden',1),edge('a','invalid',1),edge('c','d',.99),edge('a','c',NaN)];
test('horizon uses only direct scoped links, deduplicates, ranks unvisited and preserves true reason',()=>{
 const result=horizonRoutes(dreams,edges,'a',['b']);
 assert.deepEqual(result.map(r=>r.id),['c','d','b']);
 assert.equal(result[2].reason,'Symbol: river');assert.equal(result[2].score,.9);
 assert.equal(result[0].reason,'Shared theme');
 assert.deepEqual(horizonRoutes([...dreams].reverse(),[...edges].reverse(),'a',['b']),result);
 assert.deepEqual(horizonRoutes(dreams,edges,'hidden',[]),[]);
 assert.deepEqual(horizonRoutes(dreams,edges,null,[]),[]);
 assert.deepEqual(horizonRoutes(dreams.filter(d=>d.id!=='c'),edges,'a',[]).map(r=>r.id),['b','d']);
 assert.deepEqual(horizonRoutes(dreams,[edge('b','c',1)],'a',[]),[]);
});
test('camera-space bearings respect the visible projection, rotation and behind-camera turn',()=>{
 const right=horizonBearing({x:3,y:0,z:-5},412,840);
 const left=horizonBearing({x:-3,y:0,z:-5},412,840);
 assert.equal(right.arrow,'→');assert.equal(left.arrow,'←');
 assert.ok(right.x>206&&left.x<206);
 assert.equal(horizonBearing({x:0,y:3,z:-5},412,840).arrow,'↑');
 assert.equal(horizonBearing({x:0,y:-3,z:-5},412,840).arrow,'↓');
 assert.equal(horizonBearing({x:0,y:0,z:-5},412,840).arrow,'◎');
 assert.equal(horizonBearing({x:-1,y:0,z:2},412,840).direction,'Behind · turn left');
 assert.equal(horizonBearing({x:1,y:0,z:2},412,840).direction,'Behind · turn right');
 assert.equal(horizonBearing({x:NaN,y:0,z:2},412,840),null);
 assert.equal(horizonBearing({x:1,y:0,z:2},0,840),null);
});
test('horizon keeps hit targets inside visible canvas, clear of HUD and each other for real viewport sizes',()=>{
 const routes=horizonRoutes(dreams,edges,'a',[]);
 for(const [w,h,t,b] of [[320,478,0,0],[412,840,100,64],[700,158,0,0],[480,160,0,0],[480,260,104,0],[320,640,140,64],[700,260,94,0],[200,88,0,0]]){
  const projected=routes.map((r,i)=>({...r,...horizonBearing({x:i===0?-50:50,y:i===1?50:-50,z:-5},w,h)}));
  const placed=placeHorizonRoutes(projected,w,h,t,b);
  assert.ok(placed.length>=1);if(w>=320&&(h-t-b)>=110)assert.equal(placed.length,3);
  for(let i=0;i<placed.length;i++){
   const a=placed[i];assert.ok(a.left>=6&&a.top>=t+6&&a.left+a.width<=w-6&&a.top+a.height<=h-b-6);
   assert.ok(a.width>=66&&a.height>=44);
   for(const z of placed.slice(i+1))assert.ok(a.left+a.width<=z.left||z.left+z.width<=a.left||a.top+a.height<=z.top||z.top+z.height<=a.top);
  }
  assert.deepEqual(placeHorizonRoutes(projected,w,h,t,b),placed);
 }
 assert.deepEqual(placeHorizonRoutes([],300,600),[]);
 assert.deepEqual(placeHorizonRoutes(routes,300,25),[]);
});
test('large-vault portrait framing is no longer secretly clamped to 28 world units by the rig',()=>{
 const fit=fitDreamBounds([{position:{x:-20,y:0,z:4}},{position:{x:20,y:5,z:-4}}],320,640,overviewSculpturePadding(500));
 assert.ok(fit.distance>28&&fit.distance<208);
 assert.equal(cameraOrbitDistance(fit.distance),fit.distance);
 assert.equal(cameraOrbitDistance(45),45);
 assert.equal(cameraOrbitDistance(1000),208);
 assert.equal(cameraOrbitDistance(NaN),12);
});
