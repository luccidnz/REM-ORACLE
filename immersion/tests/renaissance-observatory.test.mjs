import {explicitFeelingCues} from '../.core-build/src/core/analysis/dreamNarrative.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {analyseDream} from '../.core-build/src/core/analysis/deterministicAnalyzer.js';
import {observatoryIndex,feelingObservatory} from '../.core-build/src/core/insights/renaissanceIndex.js';
const draft=(id,content)=>({id,title:id,content,dreamDate:'2026-01-01',createdAt:'2026-01-01T00:00:00Z',isLucid:false,audioUri:null});
const old=(id,content)=>{const d=draft(id,content);return {...d,analysis:{...analyseDream(d),engineVersion:'local-oracle-1.2.4',symbols:[]}};};
test('refresh uses current interpretation without overwriting saved dream or future analyses',()=>{
 const a=old('a','I crossed a bridge over water.');const future={...a,id:'future',analysis:{...a.analysis,engineVersion:'local-oracle-2.0.0'}};
 const before=structuredClone(a);const r=observatoryIndex([a,future]);
 assert.equal(r.refreshed,1);assert.notEqual(r.dreams[0].analysis,a.analysis);assert.ok(r.dreams[0].analysis.symbols.length>0);assert.equal(r.dreams[1],future);assert.deepEqual(a,before);
 assert.equal(observatoryIndex([a]).dreams[0],r.dreams[0]);
 const edited={...a,content:'I saw a mountain.'};assert.notEqual(observatoryIndex([edited]).dreams[0],r.dreams[0]);
});
test('refresh workload is bounded and incomplete coverage is explicit',()=>{
 const entries=Array.from({length:130},(_,i)=>old('old-'+i,'I saw a bridge.'));
 const r=observatoryIndex(entries);assert.equal(r.refreshed,128);assert.equal(r.deferred,2);assert.equal(r.failed,0);assert.equal(r.dreams.length,130);assert.equal(r.dreams[129],entries[129]);
});
test('phase evidence deduplicates by dream and does not infer missing timing',()=>{
 const a=draft('a','In the dream, I felt afraid. In the dream, I felt afraid. I woke feeling calm.');
 const b=draft('b','I felt afraid. I felt afraid. My friend was angry.');
 const c=draft('c','I felt no fear. The sea was calm.');
 const r=feelingObservatory([a,b,c,a]);assert.equal(r.total,3);assert.equal(r.reported,2);
 assert.deepEqual(r.phases.map(p=>[p.phase,p.count]),[['dream',1],['waking',1],['unspecified',1]]);
 assert.deepEqual(r.phases[0].feelings,[{feeling:'afraid',ids:['a']}]);assert.deepEqual(r.paired.map(p=>p.id),['a']);
 assert.deepEqual(feelingObservatory([b]).paired,[]);
});

test('quoted dialogue across sentences is not attributed to the dreamer; real phase cues survive',()=>{
 const a=draft('q','She said “I felt terrified. I woke feeling sad.” In the dream, I felt afraid. I woke feeling calm and relieved.');
 const cues=explicitFeelingCues(a.content);
 assert.deepEqual(cues.map(c=>[c.feeling,c.phase]),[['afraid','dream'],['calm','waking'],['relieved','waking']]);
 assert.equal(a.content.slice(cues[2].index,cues[2].index+8),'relieved');
 assert.equal(feelingObservatory([a]).paired.length,1);
 assert.deepEqual(explicitFeelingCues('He said "I felt afraid. I woke feeling calm."'),[]);
 assert.deepEqual(explicitFeelingCues("She whispered 'I felt sad. I felt lonely.'"),[]);
 assert.deepEqual(explicitFeelingCues('“I felt scared. I woke feeling calm.'),[]);
});

test('self-attributed closed dialogue remains evidence and Unicode does not shift offsets',()=>{
 const own='I said “I felt sad. I felt calm.”';
 assert.deepEqual(explicitFeelingCues(own).map(c=>c.feeling),['sad','calm']);
 assert.deepEqual(explicitFeelingCues('If I said “I felt sad.”'),[]);
 assert.deepEqual(explicitFeelingCues('I said “I felt sad.'),[]);
 const mixed='İstanbul. I woke feeling CALM and RELIEVED.';
 const cues=explicitFeelingCues(mixed);
 assert.deepEqual(cues.map(c=>[c.feeling,c.phase]),[['calm','waking'],['relieved','waking']]);
 assert.equal(mixed.slice(cues[1].index,cues[1].index+8),'RELIEVED');
});
