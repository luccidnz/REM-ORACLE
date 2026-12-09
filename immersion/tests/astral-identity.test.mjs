import test from 'node:test';
import assert from 'node:assert/strict';
import {orbAppearance,orbFamilies} from '../.core-build/src/core/map/orbAppearance.js';
import {astralMesh} from '../.core-build/src/core/map/astralGeometry.js';
test('all sculpture families have distinct reproducible ID-specific geometry at each quality',()=>{
 const groups=new Map(orbFamilies.map(f=>[f,[]]));
 for(let i=0;i<400;i++){const a=orbAppearance('fictional-identity-'+i);groups.get(a.family).push(a);}
 for(const [family,entries] of groups){
  assert.ok(entries.length>=2,family);
  for(const quality of ['battery','balanced','high']){
   const a=astralMesh(entries[0],quality),b=astralMesh(entries[1],quality);
   assert.deepEqual(a,astralMesh(entries[0],quality));
   assert.notDeepEqual(a.positions,b.positions);
   for(const m of [a,b]){
    assert.ok(m.positions.every(x=>Number.isFinite(x)&&Math.abs(x)<4));
    assert.equal(m.positions.length/3,m.uvs.length/2);
    assert.equal(m.positions.length/3,m.sheets.length);
    assert.ok(m.indices.every(i=>Number.isInteger(i)&&i>=0&&i<m.positions.length/3));
   }
  }
 }
});
