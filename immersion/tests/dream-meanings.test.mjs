import test from 'node:test';
import assert from 'node:assert/strict';
import {DREAM_MEANINGS,interpretDreamMeanings,searchDreamMeanings,matchDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';

test('original dictionary contains unique complete entries and is searchable by alias and colour',()=>{
 assert.ok(DREAM_MEANINGS.length>=35);
 assert.equal(new Set(DREAM_MEANINGS.map(e=>e.id)).size,DREAM_MEANINGS.length);
 for(const e of DREAM_MEANINGS)assert.ok(e.title&&e.terms.length&&e.symbolic.length>40&&e.spiritual.length>30&&e.question.endsWith('?'));
 assert.ok(searchDreamMeanings('azure').some(e=>e.id==='blue'));
 assert.ok(searchDreamMeanings('wizard').some(e=>e.id==='witch'));
 assert.deepEqual(searchDreamMeanings('zzzznotamatch'),[]);
});
test('fictional scene connects guided action, falling, enclosure and recurrence without declaring facts',()=>{
 const r=interpretDreamMeanings('A wizard guided me through the woods. At a ledge he shoved me and I fell into a cage. I kept dreaming this.');
 const ids=r.matches.map(m=>m.entry.id);
 for(const id of ['witch','guide','forest','cliff','coercion','falling','confinement','recurrence'])assert.ok(ids.includes(id),id);
 assert.ok(r.together.some(t=>t.includes('losing the ability to choose')));
 assert.ok(r.together.some(t=>t.includes('restriction')));
 assert.ok(r.together.some(t=>t.includes('repetition')));
});
test('short image retains distinct family, water and colour meanings without inventing emotional state',()=>{
 const r=interpretDreamMeanings('My daughter beside a blue lake under golden clouds.');
 assert.deepEqual(r.matches.map(m=>m.entry.id),['family','blue','water','gold']);
 assert.ok(r.together.some(t=>t.includes('family figure and water')));
 assert.ok(r.together.some(t=>t.includes('Blue and gold')));
 assert.ok(!r.together.join(' ').includes('you felt'));
});
test('word boundaries distinguish son from sun and ignore simple explicit negations',()=>{
 assert.ok(!matchDreamMeanings('The sunlight was bright.').some(m=>m.entry.id==='family'));
 assert.ok(!matchDreamMeanings('My son walked.').some(m=>m.entry.id==='light'));
 assert.ok(!matchDreamMeanings('There was no water.').some(m=>m.entry.id==='water'));
 assert.ok(matchDreamMeanings('No water. Later a lake appeared.').some(m=>m.entry.id==='water'));
 assert.ok(!interpretDreamMeanings('Something happened.').together.length);
 assert.equal(interpretDreamMeanings('Something happened.').limited,true);
});
test('coercion before guidance does not manufacture a guided-to-pushed sequence',()=>{
 const r=interpretDreamMeanings('Someone pushed me. Later a person guided me towards a cliff.');
 assert.ok(!r.together.some(t=>t.includes('movement from being guided to being pushed')));
});

test('exact symbol and alias searches lead before incidental matches',()=>{
 assert.equal(searchDreamMeanings('water')[0].id,'water');
 assert.equal(searchDreamMeanings('azure')[0].id,'blue');
 assert.equal(searchDreamMeanings('murky water')[0].id,'dirty-water');
 assert.equal(searchDreamMeanings('spider')[0].id,'spider');
});
test('water context changes the reading and preserves distinct motifs',()=>{
 const clear=interpretDreamMeanings('I was swimming in clear water.');
 const murky=interpretDreamMeanings('I was swimming in murky water.');
 assert.ok(clear.matches.some(m=>m.entry.id==='clear-water'));
 assert.ok(murky.matches.some(m=>m.entry.id==='dirty-water'));
 assert.ok(clear.together.some(t=>t.includes('active exploration')));
 assert.ok(murky.together.some(t=>t.includes('without full visibility')));
 assert.ok(!murky.together.some(t=>t.includes('active exploration')));
});
test('spiritual whole-dream synthesis differs from symbolic and stays hypothetical',()=>{
 const r=interpretDreamMeanings('I crossed a bridge over a river.');
 assert.ok(r.together.some(t=>t.includes('navigating change')));
 assert.ok(r.spiritualTogether.some(t=>t.includes('archetypal passage')));
 assert.notDeepEqual(r.together,r.spiritualTogether);
 assert.deepEqual(interpretDreamMeanings('Something happened.').spiritualTogether,[]);
});
