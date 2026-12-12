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

test('living silhouettes preserve finite bounded geometry and the established triangle budgets',()=>{
 for(let i=0;i<240;i++){
  const a=orbAppearance('living-dreamscape-'+i);
  for(const quality of ['battery','balanced','high']){
   const m=astralMesh(a,quality);
   const steps=quality==='high'?32:quality==='balanced'?22:14;
   const sides=quality==='high'?10:quality==='balanced'?8:6;
   const triangles={veil:3*steps*sides*2,helix:3*steps*sides*2,calyx:62,rift:40+steps*sides*2,drift:5*steps*sides*2}[a.family];
   assert.equal(m.indices.length/3,triangles,a.family+' '+quality);
   for(let j=0;j<m.positions.length;j+=3)assert.ok(Math.hypot(m.positions[j],m.positions[j+1],m.positions[j+2])<=2.1,'Sculpture exceeds overview radius: '+a.family);
   for(const [x,y] of m.seams)for(let k=0;k<3;k++)assert.ok(Math.abs(m.positions[x*3+k]-m.positions[y*3+k])<1e-8,'Tube seam must remain closed');
  }
 }
});

test('wide-family extreme appearances retain camera headroom across LODs',()=>{
 for(const family of ['rift','drift'])for(let i=0;i<64;i++)for(const tilt of [-.435,.435])for(const spread of [.85,1.207])for(const stretch of [.86,1.20]){
  const a={...orbAppearance('extreme-appearance'),family,phase:i*Math.PI*2/64,tilt,spread,stretch};
  for(const quality of ['battery','balanced','high']){
   const m=astralMesh(a,quality);
   for(let j=0;j<m.positions.length;j+=3)assert.ok(Math.hypot(m.positions[j],m.positions[j+1],m.positions[j+2])<=2.1,'Wide-family radius: '+family+' '+quality);
  }
 }
});
