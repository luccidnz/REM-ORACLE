import test from 'node:test';
import assert from 'node:assert/strict';
import {initialResolution,adaptResolution,scaledDpr,nativeAtmosphereBudget,adaptiveBatchQuality} from '../.core-build/src/core/map/adaptiveResolution.js';
test('requires sustained slow samples and does not oscillate on isolated dips',()=>{
 let state=initialResolution();
 state=adaptResolution(state,15);assert.equal(state.scale,1);
 state=adaptResolution(state,35);assert.equal(state.slow,0);
 state=adaptResolution(adaptResolution(state,15),15);assert.equal(state.scale,.85);
});
test('resolution has a bounded floor and gradual recovery',()=>{
 let state=initialResolution();
 for(let i=0;i<30;i++)state=adaptResolution(state,8);
 assert.equal(state.scale,.55);
 for(let i=0;i<3;i++)state=adaptResolution(state,60);
 assert.equal(state.scale,.55);
 state=adaptResolution(state,60);assert.equal(state.scale,.65);
 for(let i=0;i<40;i++)state=adaptResolution(state,60);
 assert.equal(state.scale,1);
 assert.equal(scaledDpr(.5,.55),.5);
 assert.equal(scaledDpr(1,.55),.65);
 assert.equal(adaptResolution(state,NaN),state);
});

test('native atmosphere preserves manual baseline and bounds ambient effects',()=>{
 assert.deepEqual(nativeAtmosphereBudget(4,20,1),{octaves:4,pulses:20});
 assert.deepEqual(nativeAtmosphereBudget(4,20,.55),{octaves:3,pulses:11});
 assert.deepEqual(nativeAtmosphereBudget(1,0,.55),{octaves:1,pulses:0});
 assert.deepEqual(nativeAtmosphereBudget(3,10,NaN),{octaves:3,pulses:10});
});

test('automatic dense detail responds to sustained low scale without changing manual or comparison detail',()=>{
 assert.equal(adaptiveBatchQuality('balanced','auto',.85,false),'balanced');
 assert.equal(adaptiveBatchQuality('balanced','auto',.70,false),'battery');
 assert.equal(adaptiveBatchQuality('balanced','auto',.55,true),'balanced');
 assert.equal(adaptiveBatchQuality('balanced','balanced',.55,false),'balanced');
 assert.equal(adaptiveBatchQuality('high','auto',.55,false),'high');
 assert.equal(adaptiveBatchQuality('battery','auto',1,false),'battery');
 assert.equal(adaptiveBatchQuality('balanced','auto',NaN,false),'balanced');
 let s=initialResolution();
 for(let i=0;i<4;i++)s=adaptResolution(s,10);
 assert.equal(adaptiveBatchQuality('balanced','auto',s.scale,false),'battery');
 for(let i=0;i<4;i++)s=adaptResolution(s,60);
 assert.equal(adaptiveBatchQuality('balanced','auto',s.scale,false),'balanced');
});
