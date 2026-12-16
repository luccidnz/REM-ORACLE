import test from 'node:test';import assert from 'node:assert/strict';import {orbAppearance} from '../.core-build/src/core/map/orbAppearance.js';import {astralMesh,astralLines,smoothAstralSeams} from '../.core-build/src/core/map/astralGeometry.js';
test('five independent spatial meshes are deterministic, bounded and indexed correctly',()=>{const families=new Map();for(let i=0;i<100;i++){const a=orbAppearance('ascension-'+i);for(const quality of ['battery','balanced','high']){const m=astralMesh(a,quality);assert.deepEqual(m,astralMesh(a,quality));assert.ok(m.positions.every(x=>Number.isFinite(x)&&Math.abs(x)<3));assert.equal(m.positions.length/3,m.uvs.length/2);assert.equal(m.positions.length/3,m.sheets.length);assert.ok(m.indices.every(i=>i>=0&&i<m.positions.length/3));assert.ok(m.indices.length%3===0&&m.indices.length>0);assert.ok(m.positions.filter((_,i)=>i%3===2).some(z=>Math.abs(z)>.15));}families.set(a.family,astralMesh(a,'battery').positions.length);assert.ok(astralLines(a,30).length>0);}assert.equal(families.size,5);assert.ok(new Set(families.values()).size>=4);});

test('signature projection uses bounded, deterministic geometry across all five families',()=>{for(let i=0;i<100;i++){const a=orbAppearance('seal-'+i);const lines=astralLines(a,30);assert.ok(lines.length>=10&&lines.length<=30);assert.deepEqual(lines,astralLines(a,30));assert.ok(lines.some(l=>l.edge));for(const l of lines){assert.ok(l.length>0&&Number.isFinite(l.angle));const r=l.angle*Math.PI/180;assert.ok(Math.abs(l.x)+Math.abs(Math.cos(r)*l.length/2)<=1.651);assert.ok(Math.abs(l.y)+Math.abs(Math.sin(r)*l.length/2)<=1.651);}assert.deepEqual(astralLines(a,0),[]);}});

test('closed crystal rings and explicitly paired smooth tubular seams remain geometrically coincident',()=>{for(let i=0;i<100;i++){const a=orbAppearance('seam-'+i);for(const quality of ['battery','balanced','high']){const m=astralMesh(a,quality);for(const [x,y] of m.seams){assert.ok(Math.hypot(...m.positions.slice(x*3,x*3+3).map((v,k)=>v-m.positions[y*3+k]))<1e-8);assert.equal(m.sheets[x],m.sheets[y]);}if(a.family==='calyx'||a.family==='rift'){const sides=a.family==='calyx'?6:4;const start=m.positions.slice(3,6),end=m.positions.slice((sides*6-4)*3,(sides*6-3)*3);assert.deepEqual(start,end,'last top facet closes at original ring vertex');}}}const n=smoothAstralSeams([1,0,0,0,1,0,0,0,1],[[0,1]]);assert.ok(Math.abs(n[0]-Math.SQRT1_2)<1e-8);assert.deepEqual(n.slice(0,3),n.slice(3,6));assert.deepEqual(n.slice(6),[0,0,1]);});
test('dense overview detail is bounded and focus retains quality',async()=>{const {sculptureDetail}=await import('../.core-build/src/core/map/mapExploration.js');assert.equal(sculptureDetail('high',12,false),'high');assert.equal(sculptureDetail('high',36,false),'balanced');assert.equal(sculptureDetail('high',100,false),'battery');assert.equal(sculptureDetail('high',100,true),'high');assert.equal(sculptureDetail('balanced',100,true),'balanced');assert.equal(sculptureDetail('battery',100,true),'battery');});

test('large seal engravings use bounded mesh outlines and distinguish individual identities',async()=>{
 const {astralEngraving}=await import('../.core-build/src/core/map/astralGeometry.js');
 const signatures=new Set();
 for(let i=0;i<100;i++){
  const a=orbAppearance('engraving-'+i),lines=astralEngraving(a);
  assert.ok(lines.length>0&&lines.length<=48);
  assert.deepEqual(lines,astralEngraving(a));
  for(const l of lines){assert.ok(Object.values(l).every(Number.isFinite));const r=l.angle*Math.PI/180;assert.ok(l.x>=0&&l.x<=1&&l.y>=0&&l.y<=1&&l.length>0);assert.ok(Math.abs(l.x-.5)+Math.abs(Math.cos(r)*l.length/2)<.5);assert.ok(Math.abs(l.y-.5)+Math.abs(Math.sin(r)*l.length/2)<.5);}
  signatures.add(JSON.stringify(lines));
 }
 assert.equal(signatures.size,100);
});
