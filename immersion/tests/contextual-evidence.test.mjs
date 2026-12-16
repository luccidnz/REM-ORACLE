import test from 'node:test';
import assert from 'node:assert/strict';
import {contextualReflections} from '../.core-build/src/core/analysis/contextualCues.js';
import {dreamNarrative} from '../.core-build/src/core/analysis/dreamNarrative.js';
test('contextual reading evidence quotes actual input, never inferred wording',()=>{
 const input='A friend ran away. We hid him in a shed. Others were looking for him. He appeared worried.';
 const r=contextualReflections(input);
 assert.deepEqual(r.anchors.map(a=>a.id),['shelter','observed']);
 for(const a of r.anchors)for(const wording of a.wording)assert.ok(input.includes(wording));
 assert.deepEqual(contextualReflections('A house and a tree.').anchors,[]);
});
test('expectation contrasts are specific to first person and support two lenses',()=>{
 const input='I expected the gate to open, but it remained shut.';
 const r=contextualReflections(input);
 assert.equal(r.anchors[0].id,'expectation');
 assert.match(r.symbolic[0],/contrasting outcome/);
 assert.match(r.spiritual[0],/openness and discernment/);
 assert.equal(contextualReflections('She expected the gate to open, but it remained shut.').anchors.length,0);
});
test('explicitly timed emotions are distinguishable without guessing the rest',()=>{
 const r=dreamNarrative('In my dream, I felt uneasy. On waking, I felt relieved. I felt curious.');
 assert.deepEqual(r.inDream,['uneasy']);assert.deepEqual(r.waking,['relieved']);assert.deepEqual(r.distinct,['uneasy','relieved','curious']);
 assert.equal(r.cues.at(-1).phase,'unspecified');
});

test('evidence skips a negated occurrence and preserves curly apostrophes',()=>{
 const input='Nobody said she ran away. Later she escaped. We hid her. Others were looking for her.';
 const r=contextualReflections(input);
 assert.equal(r.anchors.find(a=>a.id==='shelter').wording[0],'escaped');
 const loss='In my dream it didn’t feel as if he had died. In real life he passed away.';
 const l=contextualReflections(loss);
 assert.ok(l.anchors.find(a=>a.id==='loss').wording[0].includes('didn’t'));
});
test('the explicit recurrence cue retains the original source wording',()=>{
 const input='This is the second time that I’ve dreamt about a lake.';
 assert.ok(contextualReflections(input).anchors.find(a=>a.id==='recurrence').wording[0].includes('I’ve'));
});

test('blocked speech and altered familiar places receive evidence-linked reflections',()=>{
 const input='I tried to speak, but no sound came out. I recognised the house, but it looked different.';
 const r=contextualReflections(input);
 assert.ok(r.anchors.some(a=>a.id==='blocked-expression'));
 assert.ok(r.anchors.some(a=>a.id==='changed-place'));
 for(const a of r.anchors)for(const wording of a.wording)assert.ok(input.includes(wording));
 assert.ok(!contextualReflections('She tried to speak, but no sound came out.').anchors.some(a=>a.id==='blocked-expression'));
 assert.ok(!contextualReflections('I recognised the house.').anchors.some(a=>a.id==='changed-place'));
});
test('observed intensifiers do not assign another person’s feelings to the dreamer',()=>{
 const r=contextualReflections('My sister looked really worried.');
 assert.ok(r.anchors.some(a=>a.id==='observed'));
 assert.deepEqual(dreamNarrative('My sister looked really worried.').distinct,[]);
 assert.deepEqual(dreamNarrative('I awoke and felt calm.').waking,['calm']);
 assert.deepEqual(dreamNarrative('I wondered if I felt sad.').distinct,[]);
});

test('reported personal associations supply grounded evidence without inventing one',()=>{
 const t='The place reminded me of my childhood garden.';
 const r=contextualReflections(t);
 assert.equal(r.anchors.find(a=>a.id==='personal-association').wording[0],t.slice(0,-1));
 assert.ok(r.symbolic.some(s=>s.includes('Your own connection')));
 assert.ok(!contextualReflections('The place had a garden.').anchors.some(a=>a.id==='personal-association'));
});

test('awareness without control is grounded in two explicit cues',()=>{
 const input='I realised I was dreaming. I could not control the dream.';
 const r=contextualReflections(input);
 assert.deepEqual(r.anchors.find(a=>a.id==='awareness-without-control').wording,['I realised I was dreaming','I could not control the dream']);
 assert.ok(r.symbolic.some(s=>s.includes('Awareness and control are different experiences')));
 assert.ok(!contextualReflections('I realised I was dreaming.').anchors.some(a=>a.id==='awareness-without-control'));
 assert.ok(!contextualReflections('I never knew I was dreaming. I could not control the dream.').anchors.some(a=>a.id==='awareness-without-control'));
});
test('apparent waking requires the reported recognition of continued dreaming',()=>{
 const t='I thought I was awake. I realised I was still dreaming.';
 const r=contextualReflections(t);
 assert.equal(r.anchors.find(a=>a.id==='apparent-awakening').wording.length,2);
 assert.ok(r.spiritual.some(s=>s.includes('does not establish that waking reality is a dream')));
 assert.ok(!contextualReflections('I thought I was awake. I made a cup of tea.').anchors.some(a=>a.id==='apparent-awakening'));
});

test('changed intention and recognition despite appearance remain grounded in exact reported wording',()=>{
 const input='I wanted to leave, but decided to stay with my friend. I knew it was my sister, but she looked different.';
 const r=contextualReflections(input);
 assert.ok(r.anchors.some(a=>a.id==='changed-intention'));
 assert.ok(r.anchors.some(a=>a.id==='changed-identity'));
 for(const a of r.anchors)for(const wording of a.wording)assert.ok(input.includes(wording));
 assert.ok(!contextualReflections('I wondered if I wanted to leave, but decided to stay.').anchors.some(a=>a.id==='changed-intention'));
 assert.ok(!contextualReflections('My sister looked different.').anchors.some(a=>a.id==='changed-identity'));
});
test('reported speech from another person is not a first-person feeling cue',()=>{
 assert.deepEqual(dreamNarrative('My sister said “I felt sad.” I felt calm.').distinct,['calm']);
 assert.deepEqual(dreamNarrative('He told me that I felt afraid.').distinct,[]);
 assert.deepEqual(dreamNarrative('I said “I felt sad.”').distinct,['sad']);
});
