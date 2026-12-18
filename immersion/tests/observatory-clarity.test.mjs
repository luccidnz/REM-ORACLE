import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalEchoes} from '../.core-build/src/core/map/livingUniverse.js';
const entry=(id,dreamDate,symbols=['water'],isLucid=false)=>({
 id,title:id,dreamDate,isLucid,position:{x:0,y:0,z:0},
 analysis:{symbols:symbols.map(canonical=>({canonical,label:canonical})),themes:[],dominantMood:'neutral'}
});
test('history merges overlapping discovery and comparison candidates without repeating pairs',()=>{
 const a=entry('a','2026-01-01',['water','moon'],true),b=entry('b','2026-03-01',['water','moon']),c=entry('c','2026-07-01',['water']);
 const before=structuredClone([a,b,c]);
 const result=historicalEchoes([c,b,a,a]);
 assert.equal(new Set(result.map(x=>x.key)).size,result.length);
 assert.ok(result.some(x=>x.first.id==='a'&&x.second.id==='c'));
 assert.ok(result.some(x=>x.first.id==='a'&&x.second.id==='b'&&x.comparison.shared.length===2));
 assert.ok(result.some(x=>x.title.startsWith('Return')));
 assert.ok(result.every(x=>x.daysApart>=0&&x.comparison.shared.length>0&&x.first.id!==x.second.id));
 assert.deepEqual([a,b,c],before);
});
test('historical pairs only use supplied dated records and actual common motifs',()=>{
 const a=entry('a','2026-02-01'),b=entry('b','2026-02-01'),bad=entry('bad','2026-02-30'),other=entry('other','2026-10-01',['fire']);
 assert.equal(historicalEchoes([]).length,0);
 assert.equal(historicalEchoes([a]).length,0);
 assert.equal(historicalEchoes([a,b,bad,other]).length,1);
 assert.equal(historicalEchoes([a,b,bad,other])[0].daysApart,0);
 assert.equal(historicalEchoes([b,bad,other]).length,0);
});
