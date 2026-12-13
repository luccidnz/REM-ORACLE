import test from 'node:test';
import assert from 'node:assert/strict';
import {relationalNarrative,contextualMotifUsage} from '../.core-build/src/core/analysis/dreamContext.js';
import {matchDreamMeanings,interpretDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';
const fixture='A young relative left a place called the Green and arrived at a familiar home. They ran like a kitten. We hid them while others searched nearby. Another relative appeared worried and kept looking at a phone. I tried to get them to respond, but they ignored me. When a visitor arrived to collect the child, I considered saying we had not seen them, but we told the truth. The child left with the visitor. I woke.';
test('relational account preserves ordered actions and grounded interpretations',()=>{
 const r=relationalNarrative(fixture);
 assert.deepEqual(r.events.map(e=>e.id),['departure','arrival','concealment','search','communication','unanswered','decision','disclosure','handover']);
 assert.ok(r.summary.includes('arrival at a home; concealing someone; others searching'));
 assert.ok(r.summary.includes('considering what to say; a disclosure; a handover'));
 assert.deepEqual(r.readings.map(x=>x.id),['care','communication','integrity','belonging','resolution']);
 for(const e of r.events)assert.ok(fixture.includes(e.excerpt));
 for(const p of r.readings){assert.notEqual(p.symbolic,p.spiritual);assert.ok(p.evidence.length>=2);}
 assert.deepEqual(r.apparentFeelings.map(x=>x.feeling),['worried']);
 assert.deepEqual(interpretDreamMeanings(fixture).reportedFeelings,[]);
 const notes=interpretDreamMeanings(fixture).contextNotes;
 assert.ok(notes.some(n=>n.id==='green'&&n.kind==='place-name'));
 assert.ok(notes.some(n=>n.id==='cat'&&n.kind==='comparison'));
});
test('named places and movement similes are not literal dictionary objects',()=>{
 const ids=s=>matchDreamMeanings(s).map(m=>m.entry.id);
 assert.ok(!ids(fixture).includes('green'));
 assert.ok(!ids(fixture).includes('cat'));
 assert.ok(ids(fixture+' A green tree and a kitten appeared.').includes('green'));
 assert.ok(ids(fixture+' A green tree and a kitten appeared.').includes('cat'));
 assert.ok(ids('I like a dog.').includes('dog'));
 assert.ok(ids('The blue sky was clear.').includes('blue'));
 assert.ok(!ids('A home which is called the Blue.').includes('blue'));
 assert.ok(!ids('She ran like a puppy.').includes('dog'));
 assert.equal(contextualMotifUsage('blue','blue','blue water',0),null);
});
test('other character feelings are separate from first-person feelings',()=>{
 const s='He was pacing and almost looked stressed. I felt worried. She appeared calm.';
 assert.deepEqual(relationalNarrative(s).apparentFeelings.map(x=>x.feeling),['stressed','calm']);
 assert.deepEqual(interpretDreamMeanings(s).reportedFeelings,['worried']);
 assert.deepEqual(interpretDreamMeanings('I felt stressed.').reportedFeelings,['stressed']);
});
test('short, hypothetical and negated accounts do not manufacture a relational narrative',()=>{
 assert.equal(relationalNarrative('A house and a car.').summary,null);
 assert.deepEqual(relationalNarrative('A child. We did not hide them. I wondered whether we told the truth.').readings,[]);
 assert.deepEqual(relationalNarrative('I considered saying we told the truth.').events.map(e=>e.id),['decision']);
 assert.equal(relationalNarrative('I saw a green tree.').summary,null);
});
