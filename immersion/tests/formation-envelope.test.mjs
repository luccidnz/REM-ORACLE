import test from 'node:test';
import assert from 'node:assert/strict';
import {formationEnvelope} from '../.core-build/src/core/map/formationEnvelope.js';
test('elongated formations produce a containing elongated veil',()=>{
 const points=[{x:-6,y:0,z:1},{x:8,y:1,z:0},{x:4,y:-1,z:-1}];
 const {centre,scale}=formationEnvelope(points);
 assert.ok(scale[0]>scale[1]*2);
 for(const p of points)assert.ok(Math.hypot((p.x-centre.x)/scale[0],(p.y-centre.y)/scale[1],(p.z-centre.z)/scale[2])<1);
 assert.deepEqual(formationEnvelope(points),formationEnvelope(points));
});
test('coincident positions remain padded and nonfinite inputs are ignored',()=>{
 const p={x:1,y:2,z:3};
 const result=formationEnvelope([p,p,{x:NaN,y:0,z:0}]);
 assert.ok(result.scale.every(v=>Number.isFinite(v)&&v>0));
 assert.deepEqual(result.centre,p);
 assert.equal(formationEnvelope([p]),null);
});
