import test from 'node:test';
import assert from 'node:assert/strict';
import {matchDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';
import {personalReflections,PERSONAL_NOTE_LIMIT} from '../.core-build/src/core/analysis/personalSymbolism.js';
test('personal reflections preserve user wording and only address matched symbols',()=>{
 const m=matchDreamMeanings('A river and a tree.');
 const r=personalReflections(m,[{motifId:'water',note:'  Reminds me of a family holiday.  '},{motifId:'dragon',note:'Not in this dream.'}]);
 assert.equal(r.length,1);assert.equal(r[0].motifId,'water');assert.equal(r[0].association,'Reminds me of a family holiday.');
 assert.ok(r[0].question.includes('your own association'));
 assert.equal(personalReflections(m,[]).length,0);
});
test('personal reflection notes have a bounded length and can be cleared',()=>{
 const m=matchDreamMeanings('A tree.');
 assert.equal(personalReflections(m,[{motifId:'tree',note:'x'.repeat(900)}])[0].association.length,PERSONAL_NOTE_LIMIT);
 assert.deepEqual(personalReflections(m,[{motifId:'tree',note:'A memory'},{motifId:'tree',note:'   '}]),[]);
 assert.equal(personalReflections(m,[{motifId:'tree',note:'first'},{motifId:'tree',note:'second'}])[0].association,'second');
});
