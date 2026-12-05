import test from 'node:test';
import assert from 'node:assert/strict';
import {portalChoreography} from '../.core-build/src/core/map/portalChoreography.js';
test('portal choreography is deterministic, finite, bounded and unique across five sculpture families',()=>{
 const families=new Map();
 for(let i=0;i<200;i++){
  const id='portal-'+i,p=portalChoreography(id);
  assert.deepEqual(p,portalChoreography(id));
  assert.ok(p.segments.length<=120&&p.segments.length>=90);
  assert.ok(p.segments.every(s=>[s.x,s.y,s.length,s.angle].every(Number.isFinite)));
  assert.ok(p.duration>=1000&&p.duration<=1300);
  families.set(p.appearance.family,p.label);
 }
 assert.equal(families.size,5);assert.equal(new Set(families.values()).size,5);
});
