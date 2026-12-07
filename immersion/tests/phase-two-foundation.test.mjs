import test from 'node:test';
import assert from 'node:assert/strict';
import {PHASE_TWO_DEFAULTS,resolvePhaseTwoFlags,validateFragmentText,MAX_FRAGMENT_LENGTH} from '../.core-build/src/core/consciousness/phaseTwo.js';

test('Phase II capabilities fail closed by default and cannot mutate defaults',()=>{
  assert.deepEqual(resolvePhaseTwoFlags(),PHASE_TWO_DEFAULTS);
  assert.ok(Object.isFrozen(PHASE_TWO_DEFAULTS));
  assert.ok(Object.isFrozen(resolvePhaseTwoFlags()));
  assert.ok(Object.values(resolvePhaseTwoFlags()).every(v=>v===false));
});
test('Sanctuary, voice and notification routing cannot bypass fragment acceptance',()=>{
  assert.equal(resolvePhaseTwoFlags({morningSanctuary:true,voiceCapture:true,morningEchoRouting:true}).morningSanctuary,false);
  const flags=resolvePhaseTwoFlags({fragments:true,morningSanctuary:true,voiceCapture:true});
  assert.equal(flags.morningSanctuary,true);
  assert.equal(flags.voiceCapture,true);
  assert.equal(flags.morningEchoRouting,false);
  assert.equal(resolvePhaseTwoFlags({fragments:'true'}).fragments,false);
});
test('Echoes cannot be enabled before personal lexicon and fingerprint gates',()=>{
  assert.equal(resolvePhaseTwoFlags({dreamEchoes:true,fingerprints:true}).dreamEchoes,false);
  assert.equal(resolvePhaseTwoFlags({personalLexicon:true,fingerprints:true,dreamEchoes:true}).dreamEchoes,true);
});
test('A single remembered word or grapheme is enough, without invented content',()=>{
  for(const value of ['Rain','Tākaka','🌊','霧','a','  blue door  ']){
    assert.deepEqual(validateFragmentText(value),{ok:true,text:value.trim()});
  }
  assert.deepEqual(validateFragmentText(' \\n '.replace('\\n','\n')),{ok:false,reason:'empty'});
  assert.deepEqual(validateFragmentText(null),{ok:false,reason:'invalid-type'});
});
test('Fragment length is bounded without silently truncating private memories',()=>{
  assert.equal(validateFragmentText('x'.repeat(MAX_FRAGMENT_LENGTH)).ok,true);
  assert.deepEqual(validateFragmentText('x'.repeat(MAX_FRAGMENT_LENGTH+1)),{ok:false,reason:'too-long'});
});
