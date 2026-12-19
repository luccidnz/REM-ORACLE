import test from 'node:test';
import assert from 'node:assert/strict';
import {composeUniverse,universeLens,fitDreamBounds,overviewSculpturePadding} from '../.core-build/src/core/map/mapExploration.js';
const dreams=Array.from({length:12},(_,i)=>({id:String(i),position:{x:8*Math.cos(i*2.4),y:4*Math.sin(i*1.7),z:6*Math.sin(i*2.4)}}));
test('universe framing preserves source identity and adapts to the canvas',()=>{
 const original=JSON.stringify(dreams);
 const wide=composeUniverse(dreams,1144,425),tall=composeUniverse(dreams,390,660);
 assert.deepEqual(wide.map(d=>d.id),dreams.map(d=>d.id));
 assert.notDeepEqual(wide,tall);
 assert.equal(JSON.stringify(dreams),original);
 assert.equal(composeUniverse(dreams,0,10),dreams);
 assert.equal(universeLens([],[],0,0,0,0,0),1);
});
test('all sculpture envelopes fit the neutral lens across orbit and aspect ratios',()=>{
 for(const [width,height] of [[1144,425],[1525,787],[390,650],[320,350],[1024,670],[700,110]]){
  const scene=composeUniverse(dreams,width,height),padding=overviewSculpturePadding(scene.length),pad=padding/1.18;
  const {distance,target}=fitDreamBounds(scene,width,height,padding);
  for(let i=0;i<24;i++)for(const pitch of [-1.1,.12,.6,1.1]){
   const yaw=.25+i*Math.PI/12;
   const lens=universeLens(scene,target,distance,width/height,yaw,pitch,pad);
   if(i===0&&pitch===.12&&width===1144)assert.ok(lens>1.25);
   const v=Math.tan(27*Math.PI/180)/lens,h=v*width/height;
   for(const d of scene){
    const x=d.position.x-target[0],y=d.position.y-target[1],z=d.position.z-target[2];
    const along=Math.sin(yaw)*x+Math.cos(yaw)*z;
    const depth=distance-Math.sin(pitch)*y-Math.cos(pitch)*along;
    const right=Math.cos(yaw)*x-Math.sin(yaw)*z;
    const up=Math.cos(pitch)*y-Math.sin(pitch)*along;
    assert.ok((depth*h-Math.abs(right))/Math.hypot(h,1)>=pad-1e-6);
    assert.ok((depth*v-Math.abs(up))/Math.hypot(v,1)>=pad-1e-6);
   }
  }
 }
});
