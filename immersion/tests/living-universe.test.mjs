import test from 'node:test';
import assert from 'node:assert/strict';
import {livingConstellations,recurringMotifs,constellationFrame,directResonance,compareDreams,archaeology,organicDiscoveries,motifTimelines,describeDreamSpan} from '../.core-build/src/core/map/livingUniverse.js';
import {parseUniversePreferences,DEFAULT_UNIVERSE} from '../.core-build/src/core/map/universePreferences.js';
const make=(id,date,symbols=[],themes=[],isLucid=false)=>({id,title:id,dreamDate:date,isLucid,position:{x:0,y:0,z:0},analysis:{symbols:symbols.map(s=>({canonical:s,label:s})),themes:themes.map(label=>({label})),dominantMood:'calm'}});
const a=make('a','2025-01-01',['water','water'],['change']);
const b=make('b','2025-04-01',['water'],['change'],true);
const c=make('c','2025-05-01',['door'],['change']);
test('motifs count distinct dreams, not mentions; no duplicated or lost constellation nodes',()=>{
 const ds=[a,b,c];const result=livingConstellations(ds);
 assert.equal(recurringMotifs(ds).find(g=>g.key==='symbol:water').ids.size,2);
 assert.equal(new Set(result.dreams.map(d=>d.id)).size,3);
 assert.equal(result.dreams.length,3);assert.equal(a.position.x,0);
 assert.equal(result.groups.flatMap(g=>g.ids).length,new Set(result.groups.flatMap(g=>g.ids)).size);
 assert.ok(result.groups.every(g=>['Crescent','Spiral','Branch','Wave','Crown'].includes(g.form)));
 assert.ok(result.dreams.every(d=>Object.values(d.position).every(Number.isFinite)));
 const reverse=livingConstellations([...ds].reverse());
 for(const d of result.dreams)assert.deepEqual(d.position,reverse.dreams.find(x=>x.id===d.id).position);
 assert.equal(livingConstellations(ds,0).groups.length,0);
 assert.equal(livingConstellations([]).dreams.length,0);
});
test('constellation camera frames members without exposing unrelated nodes',()=>{
 const d=[{...a,position:{x:-2,y:0,z:0}},{...b,position:{x:2,y:0,z:0}},{...c,position:{x:90,y:90,z:90}}];
 assert.deepEqual(constellationFrame(d,['a','b']).target,[0,0,0]);
 assert.equal(constellationFrame(d,['a','b']).distance,10);
 assert.equal(constellationFrame(d,['missing']),null);
});
test('resonance is direct, bidirectional, finite and clamped',()=>{
 const scores=directResonance([{fromDreamId:'a',toDreamId:'b',score:.4},{fromDreamId:'c',toDreamId:'a',score:2},{fromDreamId:'a',toDreamId:'a',score:1},{fromDreamId:'b',toDreamId:'d',score:1},{fromDreamId:'a',toDreamId:'e',score:NaN}],'a');
 assert.deepEqual([...scores],[['b',.4],['c',1]]);
 assert.equal(directResonance([],null).size,0);
});
test('archaeology only compares actual shared motifs across distinct dreams',()=>{
 const compare=compareDreams(a,b);assert.equal(compare.shared.length,2);assert.equal(compare.daysApart,90);
 const data=archaeology([c,b,a]);assert.equal(data.oldest.id,'a');assert.equal(data.pairs[0].daysApart,120);
 assert.ok(data.pairs.every(p=>p.first.id!==p.second.id&&p.shared.length>0));
 assert.equal(data.earlier.length,2);
 assert.equal(archaeology([a]).pairs.length,0);assert.equal(archaeology([]).oldest,undefined);
});
test('discoveries have real evidence and no invented milestones',()=>{
 assert.equal(organicDiscoveries([]).length,0);
 const found=organicDiscoveries([a,b,c]);assert.ok(found.some(x=>x.key==='lucid'));assert.ok(found.some(x=>x.key==='long'));
 assert.ok(found.every(x=>x.ids.every(id=>['a','b','c'].includes(id))));
});
test('preferences tolerate invalid or old storage without losing safe defaults',()=>{
 assert.deepEqual(parseUniversePreferences('{'),DEFAULT_UNIVERSE);
 assert.deepEqual(parseUniversePreferences(JSON.stringify({material:'bad',volume:100,waves:false,drift:'bad'})),{...DEFAULT_UNIVERSE,waves:false});
 assert.deepEqual(parseUniversePreferences(JSON.stringify({material:'crystal',volume:.28,waves:false,drift:false})),{material:'crystal',volume:.28,waves:false,drift:false,soundscape:'beyond-the-waking-veil'});
});

test('large vaults remain bounded, deterministic and retain every dream',()=>{
 const ds=Array.from({length:1000},(_,i)=>make('large-'+i,'2025-01-01',i<700?['water']:[]));
 const result=livingConstellations(ds);
 assert.equal(result.dreams.length,1000);assert.equal(new Set(result.dreams.map(d=>d.id)).size,1000);
 assert.equal(result.groups[0].ids.length,700);
 for(const d of result.dreams){assert.ok(Math.abs(d.position.x)<=12);assert.ok(Math.abs(d.position.y)<=12);assert.ok(Math.abs(d.position.z)<=5);}
 const reverse=livingConstellations([...ds].reverse());const byId=new Map(reverse.dreams.map(d=>[d.id,d.position]));
 for(const d of result.dreams)assert.deepEqual(d.position,byId.get(d.id));
 assert.ok(constellationFrame(result.dreams,result.groups[0].ids).distance<=38);
 assert.equal(livingConstellations(ds,0).groups.length,0);
});

test('same-day archaeology uses recording order and avoids arbitrary ID order',()=>{
 const first={...a,id:'z',dreamDate:'2025-02-01',createdAt:'2025-02-01T01:00:00Z'};
 const second={...b,id:'a',dreamDate:'2025-02-01',createdAt:'2025-02-01T02:00:00Z'};
 const archive=archaeology([second,first]);assert.equal(archive.oldest.id,'z');assert.equal(archive.pairs[0].first.id,'z');assert.equal(archive.pairs[0].daysApart,0);
});

test('motif timelines respect the supplied window, deduplicate and order entries',()=>{
 const timelines=motifTimelines([c,b,a]);
 const water=timelines.find(t=>t.key==='symbol:water');
 assert.deepEqual(water.entries.map(d=>d.id),['a','b']);assert.equal(water.daysApart,90);
 assert.deepEqual(water.moods,['calm']);
 assert.ok(!motifTimelines([b,c]).some(t=>t.key==='symbol:water'));
 assert.deepEqual(motifTimelines([a]),[]);
 assert.equal(describeDreamSpan(0),'Same dream date');
 assert.equal(describeDreamSpan(1),'1 day apart');
 assert.equal(describeDreamSpan(null),'Dates unavailable');
});

test('old studio preferences migrate to the default soundscape; invalid choices and gain are bounded',async()=>{const {ambienceGain}=await import('../.core-build/src/core/map/universePreferences.js');assert.equal(parseUniversePreferences(JSON.stringify({soundscape:'bad'})).soundscape,'beyond-the-waking-veil');assert.equal(parseUniversePreferences(JSON.stringify({soundscape:'mist-forest'})).soundscape,'beyond-the-waking-veil');assert.equal(ambienceGain(100),.22);assert.equal(ambienceGain(NaN),0);assert.ok(ambienceGain(.06)<ambienceGain(.28));});

test('overlapping formation membership stays within the permitted scene and keeps unique primary placement',async()=>{const {formationMembers}=await import('../.core-build/src/core/map/livingUniverse.js');const d=[make('a','2025-01-01',['water','house']),make('b','2025-01-01',['water','house']),make('c','2025-01-01',['water']),make('d','2025-01-01',['house']),make('e','2025-01-01',['house']),make('f','2025-01-01',['water']),make('g','2025-01-01',['water'])];const result=livingConstellations(d);const water=result.groups.find(g=>g.key==='symbol:water');assert.ok(water);assert.equal(water.ids.length,5);assert.equal(water.allIds.length,5);const house=result.groups.find(g=>g.key==='symbol:house');assert.ok(house);assert.equal(house.ids.length,2);assert.equal(house.allIds.length,4);assert.equal(formationMembers(result.dreams,house,false).length,2);assert.equal(formationMembers(result.dreams,house,true).length,4);assert.equal(formationMembers(result.dreams.filter(d=>d.id!=='a'),house,true).length,3);assert.equal(new Set(result.groups.flatMap(g=>g.ids)).size,7);});

test('appending a later recording preserves established positions and new independent formations do not rotate the earlier ones',()=>{const entry=(id,day,symbol)=>({...make(id,'2025-01-'+day,[symbol]),createdAt:'2025-03-'+day+'T00:00:00Z'});const initial=[entry('a','01','water'),entry('b','02','water'),entry('c','03','house'),entry('d','04','house')];const added=[entry('0-new','05','water'),entry('e','06','light'),entry('f','07','light')];const before=livingConstellations(initial),after=livingConstellations([...initial,...added]);for(const d of before.dreams)assert.deepEqual(after.dreams.find(x=>x.id===d.id).position,d.position);assert.equal(after.groups.length,3);assert.equal(after.groups.find(g=>g.key==='symbol:water').ids.length,3);});

test('motifs returning in the same dream pair are consolidated',()=>{const a=make('a','2026-01-01',['bridge','light']),b=make('b','2026-07-01',['bridge','light']);const events=organicDiscoveries([a,b]).filter(x=>x.key.startsWith('return:'));assert.equal(events.length,1);assert.match(events[0].body,/bridge/);assert.match(events[0].body,/light/);});

test('isolated formation arrangement is deterministic, separated, non-mutating and scoped',async()=>{const {focusFormationLayout}=await import('../.core-build/src/core/map/livingUniverse.js');for(const n of [0,1,2,6,7,12,36,100,1000]){const input=Array.from({length:n},(_,i)=>make('focus-'+i,'2026-01-01',['water']));const result=focusFormationLayout(input,'symbol:water');assert.equal(result.length,n);assert.deepEqual(result,focusFormationLayout(input.slice().reverse(),'symbol:water'));assert.equal(new Set(result.map(d=>d.id)).size,n);assert.ok(input.every(d=>d.position.x===0&&d.position.y===0&&d.position.z===0));for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=result[i].position,b=result[j].position;assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=2.19,'minimum planar separation');}assert.ok(result.every(d=>Object.values(d.position).every(Number.isFinite)));}});

test('invalid dates do not invent historical echoes or replace valid dated endpoints',()=>{const bad=make('bad','2025-02-30',['water']),old=make('old','2025-01-01',['water']),newer=make('new','2025-04-01',['water']);assert.ok(Number.isNaN(compareDreams(bad,old).daysApart));assert.equal(archaeology([bad,old,newer]).oldest.id,'old');assert.equal(archaeology([bad,old,newer]).pairs[0].daysApart,90);assert.equal(motifTimelines([old,newer,bad])[0].daysApart,90);assert.equal(organicDiscoveries([bad]).some(d=>d.key==='first'),false);assert.equal(archaeology([bad]).pairs.length,0);});
