
import test from 'node:test';import assert from 'node:assert/strict';
import {openingTick,openingStage,OPENING_DURATION_MS} from '../.core-build/src/core/map/visibleOpening.js';
import {contextualReflections} from '../.core-build/src/core/analysis/contextualCues.js';
import {matchDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';
import {recordedMotifEchoes} from '../.core-build/src/core/analysis/dreamPatterns.js';
test('visible opening cannot be shortened by background time or stalled clocks',()=>{
 let elapsed=0;for(let i=0;i<45;i++)elapsed=openingTick(elapsed,100,true);
 assert.equal(elapsed,4500);assert.equal(openingStage(elapsed,4),2);
 elapsed=openingTick(elapsed,60000,false);assert.equal(elapsed,4500);
 elapsed=openingTick(elapsed,60000,true);assert.equal(elapsed,4750);
 assert.equal(openingTick(elapsed,-100,true),elapsed);assert.equal(openingTick(elapsed,NaN,true),elapsed);
 for(let i=0;i<43;i++)elapsed=openingTick(elapsed,100,true);
 assert.equal(elapsed,OPENING_DURATION_MS);assert.equal(openingStage(elapsed,4),3);
});
test('selected idioms are not literal colours and liking an animal is not a simile',()=>{
 const ids=s=>matchDreamMeanings(s).map(m=>m.entry.id);
 assert.ok(!ids('There was too much red tape. A white lie. Green with envy.').some(id=>['red','white','green'].includes(id)));
 assert.ok(ids('A red kite and a green door.').includes('red'));
 assert.ok(ids('I like a dog.').includes('dog'));
 assert.ok(!ids('She ran like a dog.').includes('dog'));
});
test('departure and silence invite a question without asserting motive',()=>{
 const r=contextualReflections('They drove off without saying a word.');
 assert.ok(r.symbolic.some(s=>s.includes('absence of spoken response')));
 assert.ok(r.spiritual.some(s=>s.includes('unspoken')));
 assert.equal(contextualReflections('They drove off.').symbolic.length,0);
});
test('cross-dream combinations are separate from common single motifs',()=>{
 const rec=(id,content)=>({id,title:id,content,createdAt:'2026-01-01T00:00:00Z',dreamDate:'2026-01-01'});
 const c=rec('c','A bridge over a river and a tree.');
 const r=recordedMotifEchoes(c,[c,rec('a','A bridge and a lake.'),rec('b','A bridge.'),rec('d','A tree and a bridge over water.')]);
 assert.deepEqual(r.combinations.map(x=>x.id),['d','a']);
 assert.equal(r.combinations[0].shared.length,3);assert.equal(r.combinations[1].shared.length,2);
 assert.ok(!r.combinations.some(x=>x.id==='b'||x.id==='c'));
});
