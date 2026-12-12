import test from 'node:test';
import assert from 'node:assert/strict';
import {resonanceCurve,resonanceLight} from '../.core-build/src/core/map/resonancePath.js';
test('resonance path joins exact endpoints, reverses consistently and bends in space',()=>{
 const a={x:-3,y:1,z:2},b={x:5,y:2,z:-1},f=resonanceCurve(a,b,'fictional-edge'),r=resonanceCurve(b,a,'fictional-edge');
 assert.deepEqual(f(0),a);assert.deepEqual(f(1),b);
 for(let i=0;i<=20;i++){const t=i/20,p=f(t),q=r(1-t);for(const k of ['x','y','z'])assert.ok(Math.abs(p[k]-q[k])<1e-9);}
 assert.ok(f(.5).y>1.5);
 assert.notEqual(f(.5).z,.5);
 assert.deepEqual(f(NaN),a);
});
test('vertical and coincident paths are finite; light has a readable centre and quiet ends',()=>{
 const a={x:0,y:0,z:0},b={x:0,y:4,z:0};
 for(const p of [resonanceCurve(a,b,'edge')(.5),resonanceCurve(a,a,'same')(.5)])assert.ok(Object.values(p).every(Number.isFinite));
 assert.deepEqual(resonanceCurve(a,a,'same')(.5),a);
 assert.equal(resonanceLight(0),.34);assert.equal(resonanceLight(.5),1);
 assert.ok(Math.abs(resonanceLight(.25)-resonanceLight(.75))<1e-9);
});
