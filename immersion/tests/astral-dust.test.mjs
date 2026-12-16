import test from 'node:test';import assert from 'node:assert/strict';import {astralDust} from '../.core-build/src/core/map/astralDust.js';import {orbAppearance} from '../.core-build/src/core/map/orbAppearance.js';
test('focused dust is deterministic, bounded, nonuniform and absent on battery',()=>{for(let i=0;i<100;i++){const id='dust-'+i,a=orbAppearance(id),high=astralDust(id,a,'high'),balanced=astralDust(id,a,'balanced');assert.equal(high.length,64);assert.equal(balanced.length,32);assert.deepEqual(high.slice(0,32),balanced);assert.deepEqual(high,astralDust(id,a,'high'));assert.deepEqual(astralDust(id,a,'battery'),[]);assert.ok(high.every(p=>Object.values(p).every(Number.isFinite)&&Math.abs(p.x)<2.1&&Math.abs(p.y)<=1.4&&Math.abs(p.z)<1.4&&p.weight>=.22&&p.weight<=1&&p.size>=.52&&p.size<=1.4));assert.ok(new Set(high.map(p=>p.y)).size>50);}});

test('focused wakes differ across five families without increasing the particle budget',()=>{
 const id='controlled-fictional-wake',appearance=orbAppearance(id);
 const families=['veil','helix','calyx','rift','drift'];
 const signatures=families.map(family=>astralDust(id,{...appearance,family},'high'));
 assert.equal(new Set(signatures.map(s=>JSON.stringify(s.map(p=>[p.x,p.y,p.z])))).size,5);
 for(const points of signatures){assert.equal(points.length,64);assert.ok(points.every(p=>Math.abs(p.x)<2.1&&Math.abs(p.y)<=1.4&&Math.abs(p.z)<1.4));}
});
