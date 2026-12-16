import test from 'node:test';
import assert from 'node:assert/strict';
import {matchDreamMeanings} from '../.core-build/src/core/analysis/dreamMeanings.js';
import {archetypalReadings,recordedMotifEchoes} from '../.core-build/src/core/analysis/dreamPatterns.js';
const roles=s=>archetypalReadings(matchDreamMeanings(s));
const record=(id,content,day='2026-01-01')=>({id,title:'Fictional '+id,content,createdAt:day+'T12:00:00Z',dreamDate:day});
test('archetypal lenses require combinations, not isolated figures or colours',()=>{
 assert.deepEqual(roles('A dragon appeared.'),[]);
 assert.deepEqual(roles('A blue lake.'),[]);
 const r=roles('A wizard guided me through a forest and towards a cliff.');
 assert.ok(r.some(x=>x.id==='guide'));
 assert.ok(r.some(x=>x.id==='threshold'));
 for(const x of r){assert.ok(x.evidence.length>=2);assert.notEqual(x.symbolic,x.spiritual);assert.ok(x.question.endsWith('?'));}
});
test('all eight archetypes are reachable with specific fictional evidence',()=>{
 for(const [scene,id] of [
 ['A person guided me along the road.','guide'],
 ['I crossed a bridge.','threshold'],
 ['I realised I was dreaming and saw a mirror.','witness'],
 ['I saw a shadow figure in a mirror.','shadow'],
 ['My grandmother offered me a gift.','lineage'],
 ['A butterfly appeared beside a tree.','renewal'],
 ['A dog rescued me.','guardian'],
 ['I got lost in a maze.','seeker']
 ])assert.ok(roles(scene).some(r=>r.id===id),id);
 assert.ok(!roles('A wizard appeared. Nobody guided me through the forest.').some(r=>r.id==='guide'));
});
test('motif comparison counts distinct other records, not repetitions or self',()=>{
 const current=record('current','A bridge over a river, blue water and a bridge.');
 const a=record('a','A bridge over a lake and another bridge.');
 const b=record('b','There was no water. A tree stood there.');
 const c=record('c','A blue bird by the river.');
 const r=recordedMotifEchoes(current,[current,a,a,b,c]);
 assert.equal(r.checked,3);assert.equal(r.available,3);
 const water=r.motifs.find(x=>x.id==='water');
 assert.deepEqual(water.records.map(x=>x.id),['a','c']);
 assert.equal(r.motifs.find(x=>x.id==='bridge').records.length,1);
 assert.ok(!r.motifs.some(m=>m.records.some(d=>d.id==='current')));
 assert.ok(!JSON.stringify(r).includes('A bridge over a lake'));
});
test('motif comparison is bounded and deterministic and excludes general dream-state wording',()=>{
 const current=record('current','A lucid dream about a tree.');
 const others=Array.from({length:65},(_,i)=>record('r'+String(i).padStart(2,'0'),'A lucid dream about a tree.'));
 const r=recordedMotifEchoes(current,others);
 assert.equal(r.checked,60);assert.equal(r.available,65);
 assert.equal(r.motifs.find(m=>m.id==='tree').records.length,60);
 assert.ok(!r.motifs.some(m=>m.id==='lucidity'));
 assert.deepEqual(recordedMotifEchoes(current,others.slice().reverse()),r);
});
test('unmatched and distinct imagery produces no overlap rather than invented links',()=>{
 const current=record('current','A tree.');
 assert.deepEqual(recordedMotifEchoes(current,[record('a','A phone.')]).motifs,[]);
 assert.deepEqual(recordedMotifEchoes(record('current','Something happened.'),[]).motifs,[]);
});

test('echoes preserve different reported feelings rather than assigning a common emotion to shared imagery',()=>{
 const current=record('current','A river. I felt worried.');
 const other=record('other','A river. I felt calm. I woke feeling relieved.');
 const r=recordedMotifEchoes(current,[other]);
 assert.deepEqual(r.currentFeelings,['worried']);
 const echo=r.motifs.find(m=>m.id==='water').records[0];
 assert.deepEqual(echo.feelings,['calm','relieved']);
 assert.deepEqual(echo.waking,['relieved']);
 assert.equal(echo.dreamDate,other.dreamDate);
});

test('motif comparisons distinguish first mention order without treating it as chronology',()=>{
 const current=record('current','A tree stood near a phone.');
 const same=record('same','A tree. A phone.');
 const different=record('different','A phone. A tree.');
 const r=recordedMotifEchoes(current,[same,different]);
 assert.equal(r.combinations.find(x=>x.id==='same').order,'same');
 assert.equal(r.combinations.find(x=>x.id==='different').order,'different');
 assert.ok(!JSON.stringify(r).includes('A tree stood near'));
});

test('shared imagery can carry different explicit feeling words and waking cues',()=>{
 const a=record('a','A tree beside a phone. I felt calm. I woke feeling relieved.');
 const b=record('b','A tree beside a phone. I felt worried. I woke feeling relieved.');
 const r=recordedMotifEchoes(a,[b]).combinations[0];
 assert.deepEqual(r.feelingComparison,{shared:['relieved'],onlyCurrent:['calm'],onlyOther:['worried'],comparable:true});
 assert.deepEqual(r.wakingComparison,{shared:['relieved'],onlyCurrent:[],onlyOther:[],comparable:true});
 assert.equal(recordedMotifEchoes(a,[record('c','A tree beside a phone.')]).combinations[0].feelingComparison.comparable,false);
});

test('older dream windows expose earlier motifs without unbounded scans or duplicated entries',()=>{
 const current=record('current','A tree beside a phone.');
 const entries=Array.from({length:125},(_,i)=>record('r'+String(i).padStart(3,'0'),i>=120?'A tree beside a phone.':'A tree.'));
 const first=recordedMotifEchoes(current,entries,0),middle=recordedMotifEchoes(current,entries,1),last=recordedMotifEchoes(current,entries,2);
 assert.deepEqual([first.first,first.last,middle.first,middle.last,last.first,last.last],[1,60,61,120,121,125]);
 assert.equal(first.combinations.length,0);assert.equal(middle.combinations.length,0);assert.equal(last.combinations.length,5);
 assert.deepEqual(recordedMotifEchoes(current,entries,999),last);
 assert.deepEqual(recordedMotifEchoes(current,entries,NaN),first);
 assert.deepEqual(recordedMotifEchoes(current,entries.slice().reverse(),1),middle);
 assert.equal(new Set([first,middle,last].flatMap(x=>x.motifs.find(m=>m.id==='tree').records.map(d=>d.id))).size,125);
});

test('matching feeling words across different phases do not imply a shared in-dream feeling',()=>{
 const a=record('a','A tree beside a phone. In my dream, I felt calm. I woke feeling afraid. I felt curious.');
 const b=record('b','A tree beside a phone. In my dream, I felt afraid. I woke feeling calm. I felt curious.');
 const r=recordedMotifEchoes(a,[b]);
 const c=r.combinations[0];
 assert.deepEqual(r.currentInDream,['calm']);assert.deepEqual(r.currentUnspecified,['curious']);
 assert.deepEqual(c.dreamComparison,{shared:[],onlyCurrent:['calm'],onlyOther:['afraid'],comparable:true});
 assert.deepEqual(c.wakingComparison,{shared:[],onlyCurrent:['afraid'],onlyOther:['calm'],comparable:true});
 assert.deepEqual(c.unspecifiedComparison,{shared:['curious'],onlyCurrent:[],onlyOther:[],comparable:true});
 assert.equal(recordedMotifEchoes(a,[record('c','A tree beside a phone. I felt calm.')]).combinations[0].dreamComparison.comparable,false);
});
