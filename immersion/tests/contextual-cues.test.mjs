import test from 'node:test';
import assert from 'node:assert/strict';
import { matchDreamMeanings,interpretDreamMeanings } from '../.core-build/src/core/analysis/dreamMeanings.js';
import { dreamNarrative } from '../.core-build/src/core/analysis/dreamNarrative.js';
import { analyseDream } from '../.core-build/src/core/analysis/deterministicAnalyzer.js';
const ids=s=>matchDreamMeanings(s).map(x=>x.entry.id);
const draft=content=>({title:'Synthetic fixture',content,dreamDate:'2026-01-01',isLucid:false,audioUri:null});
test('idiom, explicit place nickname and animal simile are not literal motifs',()=>{
 assert.ok(!ids('Out of the blue, I ran like a puppy. We went to a place nicknamed the blue house.').includes('blue'));
 assert.ok(!ids('She ran like a puppy.').includes('dog'));
 assert.ok(ids('She ran like a puppy. Later a real puppy appeared.').includes('dog'));
 assert.ok(ids('We visited a blue house and a blue lake.').includes('blue'));
 assert.ok(ids('We visited a place nicknamed the blue house. A blue lake appeared.').includes('blue'));
 assert.ok(!analyseDream(draft('This is the second time I dreamt of a garden.')).symbols.some(s=>s.canonical==='time'));
 assert.ok(analyseDream(draft('This is the second time I dreamt of a clock.')).symbols.some(s=>s.canonical==='time'));
});
test('recurrence and meaningful endings survive colloquial wording',()=>{
 const t="This is the second time that I've dreamt about a beach. In waking life it is familiar. (I went there before.)";
 assert.ok(dreamNarrative(t).recurring);
 assert.ok(ids(t).includes('recurrence'));
 assert.match(dreamNarrative(t).beats.at(-1).excerpt,/I went there before/);
 assert.ok(!dreamNarrative('It was not a recurring dream.').recurring);
});
test('explicit waking loss contrast gets distinct, careful interpretations',()=>{
 const t="I saw my uncle by the garden. In my dream it didn't feel as if he had died. In real life he passed away last year.";
 const r=interpretDreamMeanings(t);
 assert.match(r.together[0],/death you report in waking life/);
 assert.match(r.spiritualTogether[0],/cannot establish contact/);
 assert.match(analyseDream(draft(t)).interpretation,/death you report in waking life/);
 assert.doesNotMatch(interpretDreamMeanings('I dreamed of a funeral.').together.join(' '),/death you report in waking life/);
});
test('the linked actions receive a contextual reading without declaring motive',()=>{
 const t='A person ran away. We hid him in a shed. Other people were looking for him.';
 assert.match(interpretDreamMeanings(t).together[0],/shelter, responsibility/);
 assert.match(interpretDreamMeanings(t).spiritualTogether[0],/sanctuary and boundaries/);
 assert.doesNotMatch(interpretDreamMeanings('A person ran away.').together.join(' '),/shelter, responsibility/);
});
