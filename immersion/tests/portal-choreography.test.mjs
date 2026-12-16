import test from 'node:test';
import assert from 'node:assert/strict';
import {portalChoreography} from '../.core-build/src/core/map/portalChoreography.js';
test('portal choreography is deterministic, finite, bounded and unique across five sculpture families',()=>{
 const families=new Map();
 for(let i=0;i<200;i++){
  const id='portal-'+i,p=portalChoreography(id);
  assert.deepEqual(p,portalChoreography(id));
  assert.ok(p.segments.length<=100&&p.segments.length>=10);
  assert.ok(p.segments.every(s=>[s.x,s.y,s.length,s.angle].every(Number.isFinite)));
  assert.ok(p.duration>=1000&&p.duration<=1300);
  families.set(p.appearance.family,p.label);
 }
 assert.equal(families.size,5);assert.equal(new Set(families.values()).size,5);
});

test('individual portal motion stays within a bounded family choreography',()=>{
 const byFamily=new Map();
 for(let i=0;i<300;i++){
  const p=portalChoreography('echo-'+i);
  assert.ok(p.echoScale>=1&&p.echoScale<=1.2);
  assert.ok(Math.abs(p.echoOffset)<=18);
  assert.ok(p.spread>.8&&p.spread<1.7);
  assert.ok(p.rotate>=-45&&p.rotate<=105);
  const values=byFamily.get(p.appearance.family)??new Set();values.add(p.rotate);byFamily.set(p.appearance.family,values);
 }
 assert.ok([...byFamily.values()].every(v=>v.size>10));
});
