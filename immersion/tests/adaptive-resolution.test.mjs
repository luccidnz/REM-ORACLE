import test from 'node:test';
import assert from 'node:assert/strict';
import {initialResolution,adaptResolution,scaledDpr} from '../.core-build/src/core/map/adaptiveResolution.js';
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
