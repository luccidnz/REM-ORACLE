import test from 'node:test';
import assert from 'node:assert/strict';
import { orbAppearance } from '../.core-build/src/core/map/orbAppearance.js';

test('orb identity survives reloads, ordering and reanalysis with only the vault ID', () => {
  const ids = Array.from({ length: 120 }, (_, index) => `example-orb-${index}`);
  const first = new Map(ids.map(id => [id, orbAppearance(id)]));
  for (const id of ids.reverse()) assert.deepEqual(orbAppearance(id), first.get(id));
  const appearances = [...first.values()];
  assert.equal(new Set(appearances.map(item => item.family)).size, 5);
  assert.equal(new Set(appearances.map(item => item.primary)).size, 12);
  assert.equal(new Set(appearances.map(item => JSON.stringify(item))).size, ids.length);
});

test('each membrane has tapered ends and a raised centre ridge', async () => {
  const { orbStripCount, sampleOrbStrip } = await import('../.core-build/src/core/map/orbForm.js');
  for (let id = 0; id < 80; id++) {
    const shape = orbAppearance(String(id));
    for (let strip = 0; strip < orbStripCount(shape); strip++) {
      for (const end of [0, 1]) {
        const left = sampleOrbStrip(shape, strip, end, -1);
        const right = sampleOrbStrip(shape, strip, end, 1);
        assert.ok(Math.hypot(...left.map((v, n) => v - right[n])) < 0.00001);
      }
      const [left, ridge, right] = [-1, 0, 1].map(w => sampleOrbStrip(shape, strip, .5, w));
      assert.ok(Math.hypot(...left.map((v, n) => v - right[n])) > .08);
      assert.ok(ridge[2] > (left[2] + right[2]) / 2);
    }
  }
});

test('family-specific surfaces remain bounded, finite and deterministic',async()=>{
 const {sampleOrbStrip,orbStripCount}=await import('../.core-build/src/core/map/orbForm.js');
 for(let id=0;id<100;id++){
  const a=orbAppearance('geometry-'+id);
  for(let j=0;j<orbStripCount(a);j++)for(let i=0;i<=16;i++)for(const w of [-1,-.5,0,.5,1]){
   const point=sampleOrbStrip(a,j,i/16,w);assert.ok(point.every(Number.isFinite));assert.ok(point.every(x=>Math.abs(x)<3));assert.deepEqual(point,sampleOrbStrip(a,j,i/16,w));
  }
 }
});

test('all existing palette indices have distinct readable names without changing colour identity',async()=>{
 const {orbPalette,orbPaletteNames,orbColourName}=await import('../.core-build/src/core/map/orbAppearance.js');
 assert.equal(orbPaletteNames.length,orbPalette.length);assert.equal(new Set(orbPaletteNames.map(p=>p[0])).size,12);assert.equal(new Set(orbPaletteNames.map(p=>p[1])).size,12);
 for(let i=0;i<orbPalette.length;i++)assert.equal(orbColourName(i),orbPaletteNames[i][1]);
});

test('astral family motion differs without disturbing reduced-motion identity',async()=>{
 const {astralMotion,orbFamilies}=await import('../.core-build/src/core/map/orbAppearance.js');
 const a=orbAppearance('fictional-motion');
 const profiles=orbFamilies.map(family=>astralMotion({...a,family},10,false));
 assert.equal(new Set(profiles.map(JSON.stringify)).size,5);
 for(const family of orbFamilies){
  const shape={...a,family};
  assert.deepEqual(astralMotion(shape,100,true),astralMotion(shape,0,true));
  assert.equal(astralMotion(shape,100,true).bob,0);
  for(let t=0;t<100;t++){const m=astralMotion(shape,t,false);assert.ok(Object.values(m).every(Number.isFinite));assert.ok(Math.abs(m.bob)<=.052);assert.ok(Math.abs(m.pitch-.11)<=.20);assert.ok(Math.abs(m.roll-.18*Math.sin(a.phase))<=.30);}
 }
});
