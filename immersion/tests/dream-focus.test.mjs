import test from 'node:test';
import assert from 'node:assert/strict';
import {matchDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';
import {focusedThemes,prioritizeMeanings} from '../.core-build/src/core/analysis/dreamFocus.js';
test('focused themes require distinct supporting groups and expose matched evidence',()=>{
 assert.deepEqual(focusedThemes(matchDreamMeanings('A river.')),[]);
 assert.deepEqual(focusedThemes(matchDreamMeanings('A cage. Someone pushed me.')),[]);
 const r=focusedThemes(matchDreamMeanings('A wizard guided me through the forest. Someone pushed me towards a cliff.'));
 const agency=r.find(t=>t.id==='agency');
 assert.ok(agency);assert.ok(agency.evidence.some(e=>e.id==='coercion'));
 assert.notEqual(agency.symbolic,agency.spiritual);assert.ok(agency.question.endsWith('?'));
});
test('thematic synthesis distinguishes relationships, navigation and awareness',()=>{
 for(const [scene,id] of [['My daughter stood beside a lake.','connection'],['I got lost while holding a map.','orientation'],['I realised I was dreaming and saw my double.','awareness']]){
  assert.ok(focusedThemes(matchDreamMeanings(scene)).some(t=>t.id===id),scene);
 }
 assert.ok(focusedThemes(matchDreamMeanings('A river and a cliff.')).length<=3);
});
test('specific variants are prioritised without dropping matches or changing chronological source order',()=>{
 const source=matchDreamMeanings('I saw water and a forest. I was trapped in a cage. A person guided me through a door.');
 const before=source.map(m=>m.entry.id);
 const ranked=prioritizeMeanings(source);
 assert.equal(ranked[0].entry.id,'confinement');
 assert.deepEqual(ranked.map(m=>m.entry.id).sort(),before.slice().sort());
 assert.deepEqual(source.map(m=>m.entry.id),before);
 assert.deepEqual(prioritizeMeanings([]),[]);
});
