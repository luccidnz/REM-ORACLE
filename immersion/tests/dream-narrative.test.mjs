import test from 'node:test';
import assert from 'node:assert/strict';
import {dreamNarrative,narrativeBeats,explicitFeelingCues} from '../.core-build/src/core/analysis/dreamNarrative.js';
import {interpretDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';
test('narrative selects exact opening, explicit pivot and closing wording',()=>{
 const text='I entered a garden. Suddenly the gate turned into a mirror. I woke feeling curious.';
 const r=dreamNarrative(text);
 assert.deepEqual(r.beats,[{kind:'opening',excerpt:'I entered a garden.'},{kind:'turning-point',excerpt:'Suddenly the gate turned into a mirror.'},{kind:'ending',excerpt:'I woke feeling curious.'}]);
 assert.deepEqual(r.waking,['curious']);
});
test('brief and unpunctuated accounts are not padded with invented events',()=>{
 assert.deepEqual(narrativeBeats(''),[]);
 assert.deepEqual(narrativeBeats('A blue bird'),[{kind:'opening',excerpt:'A blue bird'}]);
 assert.equal(narrativeBeats('A garden\nA doorway\nI left').length,2);
 assert.ok(!narrativeBeats('I saw a tree. I walked away.').some(x=>x.kind==='turning-point'));
 assert.ok(!narrativeBeats('A tree stood there. It never turned into a bird.').some(x=>x.kind==='turning-point'));
});
test('mixed waking and unspecified feelings stay separate with no inferred emotion',()=>{
 const r=dreamNarrative('I felt worried. The stranger looked angry. I woke up feeling calm and relieved.');
 assert.deepEqual(r.distinct,['worried','calm','relieved']);
 assert.deepEqual(r.waking,['calm','relieved']);
 assert.ok(r.questions.some(q=>q.includes('on waking')));
 assert.deepEqual(explicitFeelingCues('I felt no fear. I was not feeling sad. The sea was calm.'),[]);
});
test('recurrence is a wording cue not a universal meaning',()=>{
 assert.equal(dreamNarrative('I kept dreaming about a garden.').recurring,true);
 assert.equal(dreamNarrative('It was not a recurring dream.').recurring,false);
 assert.ok(dreamNarrative('I kept dreaming about a garden.').questions.some(q=>q.includes('Across repetitions')));
});
test('whole-dream readings include direct feelings with or without recognised imagery',()=>{
 const r=interpretDreamMeanings('I felt afraid beside a tree. I woke feeling relieved.');
 assert.ok(r.together.some(p=>p.includes('on waking (relieved)')));
 assert.ok(r.spiritualTogether.some(p=>p.includes('on waking (relieved)')));
 const feelingOnly=interpretDreamMeanings('I felt sad and confused.');
 assert.equal(feelingOnly.matches.length,0);assert.ok(feelingOnly.together.some(p=>p.includes('sad, confused')));assert.ok(feelingOnly.spiritualTogether.some(p=>p.includes('sad, confused')));
});

test('closing excerpt preserves the real end and is not replaced by a final turning point',()=>{
 const ending='Suddenly '+('a long fictional passage '.repeat(24))+'the last door closed.';
 const beats=narrativeBeats('I entered. '+ending);
 assert.equal(beats.at(-1).kind,'ending');assert.ok(beats.at(-1).excerpt.endsWith('the last door closed.'));assert.ok(beats.at(-1).excerpt.length<=220);
});
test('repeated actions inside one scene are not classified as recurring dreams',()=>{
 const t='The door opened over and over.';
 assert.equal(dreamNarrative(t).recurring,false);
 assert.ok(!interpretDreamMeanings(t).matches.some(m=>m.entry.id==='recurrence'));
 assert.ok(dreamNarrative('I dreamt this over and over.').recurring);
});
