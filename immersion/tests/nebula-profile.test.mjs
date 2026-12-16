import test from 'node:test';
import assert from 'node:assert/strict';
import {nebulaProfile,nebulaOctaveCount} from '../.core-build/src/core/map/nebulaProfile.js';
test('each atmosphere has stable bounded directional structure',()=>{
 const keys=['oracle','midnight','forest','ocean','ember','fictional'];
 const profiles=keys.map(nebulaProfile);
 assert.equal(new Set(profiles.map(JSON.stringify)).size,keys.length);
 for(let i=0;i<keys.length;i++){
  const p=profiles[i];assert.deepEqual(p,nebulaProfile(keys[i]));
  assert.ok(Math.abs(p.cos**2+p.sin**2-1)<1e-12);
  assert.ok(p.fold>=.75&&p.fold<=1.25&&Math.abs(p.offset)<=1);
 }
});
test('invalid atmosphere detail cannot generate an invalid shader loop',()=>{
 for(const [input,expected] of [[NaN,1],[Infinity,1],[-1,1],[2.2,2],[3.6,4],[100,4]])assert.equal(nebulaOctaveCount(input),expected);
});
