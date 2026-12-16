import test from 'node:test';
import assert from 'node:assert/strict';
import {DREAM_MEANINGS,interpretDreamMeanings,searchDreamMeanings,matchDreamMeanings,MEANING_CATEGORIES,meaningCategory,reportedDreamFeelings} from '../.core-build/src/core/analysis/dreamMeanings.js';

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

test('every entry belongs to exactly one browse collection and category search stays scoped',()=>{
 assert.equal(DREAM_MEANINGS.length,150);
 const groups=MEANING_CATEGORIES.filter(c=>c!=='All');
 const entries=groups.flatMap(c=>searchDreamMeanings('',c));
 assert.equal(entries.length,150);
 assert.equal(new Set(entries.map(e=>e.id)).size,150);
 for(const c of groups)assert.ok(searchDreamMeanings('',c).every(e=>meaningCategory(e.id)===c));
 assert.equal(searchDreamMeanings('azure','Colours')[0].id,'blue');
 assert.deepEqual(searchDreamMeanings('azure','Animals'),[]);
 assert.equal(searchDreamMeanings('','All').length,150);
});
test('specific threshold and ancestral combinations have distinct whole-reading lenses',()=>{
 const door=interpretDreamMeanings('I held a key beside a locked door.');
 assert.ok(door.together.some(p=>p.includes('tension between access')));
 assert.ok(door.spiritualTogether.some(p=>p.includes('closed threshold')));
 const elder=interpretDreamMeanings('My grandfather offered me a gift.');
 assert.ok(elder.together.some(p=>p.includes('inherited values')));
 assert.ok(elder.spiritualTogether.some(p=>p.includes('Lineage and receiving')));
});
test('lucid awareness, transformation and underwater adaptation do not imply supernatural certainty',()=>{
 const lucid=interpretDreamMeanings('I realised I was dreaming. A chair transformed into a tree.');
 assert.ok(lucid.matches.some(m=>m.entry.id==='lucidity'));
 assert.ok(lucid.together.some(p=>p.includes('distinct question about agency')));
 assert.ok(lucid.together.some(p=>p.includes('contains a transformation')));
 const wet=interpretDreamMeanings('I could breathe underwater.');
 assert.ok(wet.matches.some(m=>m.entry.id==='breathing-underwater'));
 assert.ok(wet.spiritualTogether.some(p=>p.includes('contemplative metaphor')));
});
test('negative and ambiguous wording does not invent motifs',()=>{
 const ids=s=>matchDreamMeanings(s).map(m=>m.entry.id);
 assert.ok(!ids("I wasn't drowning.").includes('drowning'));
 assert.ok(!ids("I couldn't breathe underwater.").includes('breathing-underwater'));
 assert.ok(ids("I couldn't breathe underwater.").includes('drowning'));
 assert.ok(!ids('A leaf was floating on the river.').includes('flight'));
 assert.ok(ids('I floated above the trees.').includes('flight'));
 assert.ok(!ids('The music made me smile.').includes('coercion'));
 assert.ok(!ids('A stranger followed me.').includes('guide'));
});

test('first expansion covers every new entry in exactly one collection',()=>{
 for(const id of ['butterfly','wolf','dragon','whale','rainbow','snow','desert','garden','oasis','candle','tower','island','mask','letter','empty','rescue','searching','jumping','return','childhood']){
  const e=DREAM_MEANINGS.find(e=>e.id===id);
  assert.ok(e,id);
  assert.ok(meaningCategory(id),id);
  assert.ok(searchDreamMeanings(e.title,meaningCategory(id)).some(x=>x.id===id),id);
 }
});
test('new contextual pairings provide distinct readings in both lenses',()=>{
 for(const [scene,ordinary,spiritual] of [
  ['I wore a mask and looked in a mirror.','presentation and recognition','roles we inhabit'],
  ['I walked through a desert and found an oasis.','exposure and refuge','solitude and restoration'],
  ['I was searching for a key.','access or finding a way forward','inquiry and readiness'],
  ['I returned to my childhood house.','past and present','earlier aspects'],
  ['I jumped off a cliff.','choosing to enter uncertainty','chosen leap'],
  ['I swam in murky water.','without full visibility','staying present amid uncertainty'],
  ['I got lost in a maze.','orientation','non-linear path'],
  ['I called my friend on the phone.','connection at the centre','listening and reciprocity']
 ]){
  const r=interpretDreamMeanings(scene);
  assert.ok(r.together.some(t=>t.includes(ordinary)),scene);
  assert.ok(r.spiritualTogether.some(t=>t.includes(spiritual)),scene);
 }
});
test('coercion suppresses voluntary threshold inference',()=>{
 const r=interpretDreamMeanings('Someone forced me and I jumped off a cliff.');
 assert.ok(!r.together.some(t=>t.includes('choosing to enter uncertainty')));
 assert.ok(!r.spiritualTogether.some(t=>t.includes('chosen leap')));
});

test('reported feelings use explicit first-person wording and preserve mixed emotions',()=>{
 assert.deepEqual(reportedDreamFeelings('I felt calm, curious and relieved.'),['calm','curious','relieved']);
 assert.deepEqual(reportedDreamFeelings('I woke with grief and relief.'),['grief','relief']);
 assert.deepEqual(reportedDreamFeelings('The angry man was scared. The sea was calm.'),[]);
 assert.deepEqual(reportedDreamFeelings('I felt no fear. I was not feeling sad.'),[]);
 assert.deepEqual(reportedDreamFeelings('I felt confused. Later I felt calm.'),['confused','calm']);
 assert.deepEqual(interpretDreamMeanings('I felt happy beside a tree.').reportedFeelings,['happy']);
});

test('specific variations have their own searchable entries without confusing broad motifs',()=>{
 assert.equal(searchDreamMeanings('teeth falling out')[0].id,'teeth-loss');
 assert.equal(searchDreamMeanings('broken mirror')[0].id,'broken-mirror');
 assert.equal(searchDreamMeanings('doppelgänger')[0].id,'double');
 assert.ok(matchDreamMeanings('My teeth fell out.').some(m=>m.entry.id==='teeth-loss'));
 assert.ok(!matchDreamMeanings('I heard a bell ring.').some(m=>m.entry.id==='ring'));
 for(const id of ['teeth-loss','broken-mirror','elevator','train','station','window-broken','volcano','beach','turtle','crow','bee','flowers','ring','clock-broken','food','music-performance','alien','space','time-travel','double'])assert.ok(meaningCategory(id),id);
});

test('150-entry expansion includes specific contextual variations in both lenses',()=>{
 assert.equal(searchDreamMeanings('broken bridge')[0].id,'bridge-broken');
 assert.equal(searchDreamMeanings('seashell')[0].id,'shell');
 for(const [scene,symbolic,spiritual] of [
  ['A broken bridge over water.','interrupted bridge','damaged crossing'],
  ['I was at school and had not studied.','expectations and readiness','assess your readiness'],
  ['I was locked out of my house.','belonging, privacy','contemplation of boundaries'],
  ['I lost my keys.','interrupted means of access','shift in how you approach access'],
  ['I saw the high tide on the beach.','boundary that is not fixed','metaphor for rhythms'],
  ['I got lost while holding a map.','having a plan','finding your own way']
 ]){
  const r=interpretDreamMeanings(scene);
  assert.ok(r.together.some(p=>p.includes(symbolic)),scene);
  assert.ok(r.spiritualTogether.some(p=>p.includes(spiritual)),scene);
 }
});

test('targeted matching is identical to a filtered full reading and compound phrases stay distinct',()=>{
 const text='I saw crystal clear water beside a tree. I ran into a friend. Later I found a crystal.';
 const ids=new Set(['water','clear-water','crystal','running']);
 assert.deepEqual(matchDreamMeanings(text,ids),matchDreamMeanings(text).filter(m=>ids.has(m.entry.id)));
 assert.ok(!matchDreamMeanings('I saw crystal clear water.').some(m=>m.entry.id==='crystal'));
 assert.ok(matchDreamMeanings('I held a crystal.').some(m=>m.entry.id==='crystal'));
 assert.ok(!matchDreamMeanings('I ran into a friend.').some(m=>m.entry.id==='running'));
 assert.ok(matchDreamMeanings('I ran across a field.').some(m=>m.entry.id==='running'));
 assert.deepEqual(matchDreamMeanings(text,new Set()),[]);
});

test('explicit feelings can support both lenses even without dictionary images',()=>{
 const single=interpretDreamMeanings('I woke feeling calm.');
 assert.equal(single.matches.length,0);
 assert.equal(single.limited,false);
 assert.ok(single.together.some(p=>p.includes('calm (on waking)')));
 assert.ok(single.spiritualTogether.some(p=>p.includes('calm')));
 const mixed=interpretDreamMeanings('In my dream, I felt calm. I woke feeling worried.');
 assert.ok(mixed.together.some(p=>p.includes('on waking (worried)')));
 assert.ok(mixed.spiritualTogether.some(p=>p.includes('worried')));
 const none=interpretDreamMeanings('Something happened.');
 assert.equal(none.limited,true);assert.deepEqual(none.together,[]);
});
