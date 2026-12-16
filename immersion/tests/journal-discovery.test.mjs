import test from 'node:test';
import assert from 'node:assert/strict';
import {filterJournalDreams} from '../.core-build/src/core/map/journalDiscovery.js';
const make=(id,date,patch={})=>({id,title:id,content:'ocean memory',dreamDate:date,createdAt:date,isLucid:false,isPinned:false,isFavourite:false,analysis:{summary:'quiet shore',symbols:[{label:'Water'}],themes:[{label:'Change'}],emotions:[{key:'calm'}]},...patch});
const a=make('a','2024-01-01',{isPinned:true}),b=make('b','2025-01-01',{isLucid:true}),c=make('c','2023-01-01',{isFavourite:true});
test('journal order is stable and never mutates the vault',()=>{
 const ds=[a,b,c];
 assert.deepEqual(filterJournalDreams(ds,'','all','kept').map(d=>d.id),['a','c','b']);
 assert.deepEqual(filterJournalDreams(ds,'','all','newest').map(d=>d.id),['b','a','c']);
 assert.deepEqual(filterJournalDreams(ds,'','all','oldest').map(d=>d.id),['c','a','b']);
 assert.deepEqual(ds,[a,b,c]);
});
test('journal searches across dates, symbols, emotions and words without ignoring filters',()=>{
 assert.deepEqual(filterJournalDreams([a,b,c],' WATER  2025 calm ','lucid','kept').map(d=>d.id),['b']);
 assert.equal(filterJournalDreams([a,b,c],'water','pinned','newest').length,1);
 assert.equal(filterJournalDreams([a,b,c],'water nonexistent','all','newest').length,0);
});

test('field-specific, flag and date search remains scoped to actual records',()=>{
 const invalid=make('bad','2025-02-30',{title:'Moon river',isLucid:true});
 assert.deepEqual(filterJournalDreams([a,b,c,invalid],'is:lucid title:"moon river"','all','newest').map(d=>d.id),['bad']);
 assert.deepEqual(filterJournalDreams([a,b,c,invalid],'is:saved -is:pinned','all','newest').map(d=>d.id),['c']);
 assert.deepEqual(filterJournalDreams([a,b,c,invalid],'after:2024-01-01','all','newest').map(d=>d.id),['b']);
 assert.deepEqual(filterJournalDreams([a,b,c,invalid],'date:2025','all','newest').map(d=>d.id),['b']);
 for(const order of ['newest','oldest'])assert.equal(filterJournalDreams([a,b,c,invalid],'','all',order).at(-1).id,'bad');
 assert.equal(filterJournalDreams([a,b,c],'text:water','all','newest').length,0);
});

test('astral form selection preserves unrelated queries and searches stable dream identities',async()=>{
 const {selectDreamForm}=await import('../.core-build/src/core/map/dreamSearch.js');
 const {orbAppearance}=await import('../.core-build/src/core/map/orbAppearance.js');
 const ds=Array.from({length:60},(_,i)=>make('signature-'+i,'2026-01-01'));
 const family=orbAppearance(ds[0].id).family;
 const q=selectDreamForm('title:"signature" -mood:fear form:veil',family);
 assert.equal(q,'title:"signature" -mood:fear form:'+family);
 assert.deepEqual(filterJournalDreams(ds,q,'all','newest').map(d=>d.id).sort(),ds.filter(d=>orbAppearance(d.id).family===family).map(d=>d.id).sort());
 assert.equal(selectDreamForm('title:"form:rift" -form:drift FORM:VEIL',null),'title:"form:rift" -form:drift');
 assert.equal(selectDreamForm('title:"unfinished',family),'title:"unfinished');
});

test('visual hue and form compose independently of recorded colour words',async()=>{
 const {selectDreamHue,selectDreamForm}=await import('../.core-build/src/core/map/dreamSearch.js');
 const {orbAppearance,orbPaletteNames}=await import('../.core-build/src/core/map/orbAppearance.js');
 const ds=Array.from({length:120},(_,i)=>make('hue-'+i,'2026-01-01'));
 const a=orbAppearance(ds[0].id),h=orbPaletteNames[a.paletteIndex][0];
 const q=selectDreamHue(selectDreamForm('text:memory hue:gold',a.family),h);
 assert.equal(q,'text:memory form:'+a.family+' hue:'+h);
 assert.deepEqual(filterJournalDreams(ds,q,'all','newest').map(d=>d.id).sort(),ds.filter(d=>{const b=orbAppearance(d.id);return b.family===a.family&&b.paletteIndex===a.paletteIndex;}).map(d=>d.id).sort());
 assert.equal(selectDreamHue('title:"hue:gold" -hue:blue HUE:RED',null),'title:"hue:gold" -hue:blue');
 assert.equal(selectDreamHue('title:"unfinished',h),'title:"unfinished');
});

test('feeling search uses reported first-person wording rather than stored mood scores',()=>{
 const ds=[
  make('reported','2026-01-01',{content:'I felt calm. I woke feeling relieved.'}),
  make('waking','2026-01-01',{content:'I woke feeling calm.'}),
  make('dream','2026-01-01',{content:'In my dream, I felt calm.'}),
  make('other','2026-01-01',{content:'My friend was calm. I felt worried.'}),
  make('negated','2026-01-01',{content:'I was not calm.'}),
  make('hypothetical','2026-01-01',{content:'I wondered if I felt calm.'})
 ];
 const search=q=>filterJournalDreams(ds,q,'all','newest').map(d=>d.id).sort();
 assert.deepEqual(search('feeling:calm'),['dream','reported','waking']);
 assert.deepEqual(search('waking:calm'),['waking']);
 assert.deepEqual(search('dreamfeeling:calm'),['dream']);
 assert.deepEqual(search('feeling:calm waking:relieved'),['reported']);
 assert.deepEqual(search('mood:calm -feeling:calm'),['hypothetical','negated','other']);
 assert.deepEqual(search('feeling:cal'),[]);
});
