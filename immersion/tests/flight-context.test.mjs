import test from 'node:test';
import assert from 'node:assert/strict';
import {analyseDream} from '../.core-build/src/core/analysis/deterministicAnalyzer.js';
import {interpretDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';
import {readingPresentation} from '../.core-build/src/core/analysis/readingPresentation.js';
import {observatoryIndex} from '../.core-build/src/core/insights/renaissanceIndex.js';
const draft={title:'Above the bay',content:'I turned into a golden eagle and flew across the North Island.',isLucid:true};
test('first-person flight is a scene and named geography is not isolation evidence',()=>{
 const a=analyseDream(draft);
 assert.deepEqual(a.symbols.map(x=>x.canonical).sort(),['bird','flight']);
 assert.match(a.summary,/golden eagle and flew over the North Island/);
 assert.ok(!a.themes.some(t=>t.key==='isolation'));
 const m=interpretDreamMeanings(draft.content);
 assert.deepEqual(m.matches.map(x=>x.entry.id),['transformation','bird','flight']);
 assert.match(m.together[0],/golden eagle/);
 assert.match(m.spiritualTogether[0],/golden eagle/);
 assert.match(a.reflectionPrompts.join(' '),/body of the golden eagle/);
});
test('a real generic island still counts and figurative or quoted flight stays separate',()=>{
 const a=analyseDream({...draft,content:'Time flew. We left the South Island and reached an island.'});
 assert.equal(a.symbols.find(x=>x.canonical==='island').occurrences,1);
 assert.ok(!a.symbols.some(x=>x.canonical==='flight'));
 for(const content of ['He said “I became an owl and flew.”','I saw an eagle and flew home.','What if I became a bird and flew?']){
  assert.doesNotMatch(analyseDream({...draft,content}).summary,/took the form/);
  assert.doesNotMatch(interpretDreamMeanings(content).together.join(' '),/through the eyes/);
 }
});
test('refresh only affected previous local readings without mutating the stored analysis',()=>{
 const old={...draft,id:'sample',createdAt:'2026-01-02T00:00:00Z',analysis:{...analyseDream(draft),summary:'Previous',symbols:[],engineVersion:'local-oracle-1.2.9'}};
 const original=structuredClone(old);
 assert.match(readingPresentation(old).analysis.summary,/golden eagle/);
 assert.equal(observatoryIndex([old]).dreams[0].analysis.symbols.length,2);
 assert.deepEqual(old,original);
 for(const change of [{engineVersion:'local-oracle-1.2.11'},{source:'other'}])assert.equal(readingPresentation({...old,analysis:{...old.analysis,...change}}).recomputed,false);
 assert.equal(readingPresentation({...old,content:'A quiet lake.'}).recomputed,false);
});

test('the dictionary distinguishes taking a form from already being in it',()=>{
 for(const verb of ['became','was','changed into','morphed into']){
  const content='I '+verb+' an owl and soared above Stewart Island.';
  const reading=interpretDreamMeanings(content);
  const ids=reading.matches.map(m=>m.entry.id);
  assert.deepEqual(ids,verb==='was'?['bird','flight']:['transformation','bird','flight']);
  assert.match(reading.matches.find(m=>m.entry.id==='bird').entry.question,/were the owl/);
  assert.match(analyseDream({...draft,content}).summary,/an owl and flew over Stewart Island/);
 }
 assert.doesNotMatch(interpretDreamMeanings('An owl appeared.').matches[0].entry.question,/were the owl/);
 assert.ok(!interpretDreamMeanings('I became tired.').matches.some(m=>m.entry.id==='transformation'));
});
test('no first-person flight recap for imagined, denied or idiomatic actions',()=>{
 for(const content of ['I imagined that I became an eagle and flew.', 'I never said I was an owl and flew.', 'I became a bird and flew off the handle.']){
  assert.doesNotMatch(analyseDream({...draft,content}).summary,/took the form|you were an owl/i);
  assert.doesNotMatch(interpretDreamMeanings(content).together.join(' '),/through the eyes/);
 }
});
