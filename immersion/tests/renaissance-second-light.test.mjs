import test from 'node:test';
import assert from 'node:assert/strict';
import {agencyCues,narrativeLens,agencyObservatory} from '../.core-build/src/core/analysis/narrativeLens.js';
import {encodePersonalCodex,decodePersonalCodex,mergePersonalCodex,prepareLocalCodexUpdate} from '../.core-build/src/core/analysis/personalCodex.js';
import {orbAppearance} from '../.core-build/src/core/map/orbAppearance.js';
import {astralMesh,astralEngraving,astralPortrait} from '../.core-build/src/core/map/astralGeometry.js';
import {realmTopology} from '../.core-build/src/core/map/nebulaProfile.js';

test('agency lens grounds choice, constraint and accomplishment in exact wording',()=>{
 const content="I decided to enter. I couldn't open the door. I tried to turn the key but I managed to find another way.";
 const cues=agencyCues(content);
 assert.deepEqual(cues.map(c=>c.kind),['choice','constraint','attempt','achievement']);
 for(const cue of cues)assert.equal(content.slice(cue.index,cue.index+cue.wording.length),cue.wording);
 assert.ok(narrativeLens(content).reflection.includes('expressed choice'));
 assert.deepEqual(agencyCues('He said I decided to leave. If I managed to cross. The girl tried to open the door. I did not choose to go.'),[]);
 assert.equal(narrativeLens('The sky was blue.').reflection,null);
});
test('agency observatory counts distinct records, preserves ordering and limits pages',()=>{
 const d=(id,content)=>({id,title:id,content,dreamDate:'2026-01-01',createdAt:'2026-01-01T00:00:00Z'});
 const a=d('a','I tried to open it. I managed to climb. I tried to jump. I managed to land.');
 const b=d('b','I tried to walk. I managed to leave.');
 const out=agencyObservatory([a,b,a]);
 const group=out.groups.find(g=>g.key==='attempt>achievement');
 assert.equal(out.total,2);assert.equal(group.records.length,2);
 assert.deepEqual(group.records[0].wording,['I tried to open it','I managed to climb']);
 const many=Array.from({length:205},(_,i)=>d('x'+i,'I decided to stay.'));
 assert.equal(agencyObservatory(many,0).checked,100);
 assert.equal(agencyObservatory(many,99).checked,5);
});
test('personal codex validates version, rejects duplicate IDs, preserves Unicode and current notes',()=>{
 const original=[{motifId:'water',note:'Whānau at the awa 🌊'},{motifId:'door',note:'A new beginning'}];
 assert.deepEqual(decodePersonalCodex(encodePersonalCodex(original)),original);
 assert.throws(()=>decodePersonalCodex(JSON.stringify({format:'rem-oracle-personal-codex',version:2,notes:original})),/Unsupported/);
 assert.throws(()=>encodePersonalCodex([...original,original[0]]),/duplicate/);
 assert.throws(()=>encodePersonalCodex([{motifId:'water',note:'a'.repeat(401)}]),/Invalid/);
 assert.throws(()=>decodePersonalCodex(JSON.stringify({format:'rem-oracle-backup',version:1,dreams:[]})),/Unsupported/);
 assert.deepEqual(mergePersonalCodex([{motifId:'water',note:'My own current note'}],original),{notes:[{motifId:'water',note:'My own current note'},original[1]],added:1,skipped:1});
});
test('new astral forms remain within the existing highest mesh budget, with finite vertices at every quality',()=>{
 const families=new Set();
 for(let i=0;i<80;i++){
  const a=orbAppearance('renaissance-'+i);families.add(a.family);
  for(const quality of ['battery','balanced','high']){
   const m=astralMesh(a,quality);
   assert.ok(m.positions.length/3<=1815);
   assert.ok(m.indices.length/3<=3200);
   assert.ok(m.positions.every(Number.isFinite));
   assert.ok(m.indices.every(i=>i>=0&&i<m.positions.length/3));
  }
 }
 assert.equal(families.size,5);
});
test('all four selectable atmosphere keys get unique large-scale topologies',()=>{
 assert.deepEqual(['oracle','aurora','abyss','ember'].map(realmTopology),[0,2,1,4]);
 assert.equal(realmTopology('ocean'),3);
 assert.ok(realmTopology('unknown')>=0&&realmTopology('unknown')<5);
});

test('agency lens excludes speech spanning sentences and retains unquoted contractions',()=>{
 const content='He said “I tried to run. I managed to hide.” I couldn’t climb. I chose to wait.';
 const cues=agencyCues(content);
 assert.deepEqual(cues.map(c=>c.kind),['constraint','choice']);
 for(const c of cues)assert.equal(content.slice(c.index,c.index+c.wording.length),c.wording);
 assert.deepEqual(agencyCues('She said "Hello. I decided to stay."'),[]);
 assert.deepEqual(agencyCues("He whispered 'Hello. I tried to escape.'"),[]);
 assert.deepEqual(agencyCues('“I managed to leave. I decided to go.'),[]);
});

test('expanded folio engraving is deterministic, bounded and uses the same astral mesh identity',()=>{
 const families=new Set();
 for(let i=0;i<80;i++){
  const a=orbAppearance('folio-'+i);families.add(a.family);
  const lines=astralEngraving(a,112);
  assert.deepEqual(lines,astralEngraving(a,112));
  assert.ok(lines.length>0&&lines.length<=112);
  assert.ok(lines.every(l=>Object.values(l).every(Number.isFinite)&&l.x>=0&&l.x<=1&&l.y>=0&&l.y<=1&&l.length>0));
 }
 assert.equal(families.size,5);
});

test('local codex update authenticates old copy and preserves unseen symbols unless explicitly replaced',async()=>{
 const current=encodePersonalCodex([{motifId:'water',note:'new note'}]);
 const saved=encodePersonalCodex([{motifId:'water',note:'old note'},{motifId:'door',note:'unseen note'}]);
 const unlock=async(sealed,pass)=>{assert.equal(sealed,'ciphertext');if(pass!=='correct')throw Error('Authentication failed');return saved;};
 const merged=await prepareLocalCodexUpdate(current,'ciphertext','correct',unlock);
 assert.equal(merged.retained,1);assert.deepEqual(decodePersonalCodex(merged.raw),[{motifId:'water',note:'new note'},{motifId:'door',note:'unseen note'}]);
 assert.deepEqual(await prepareLocalCodexUpdate(current,'ciphertext','correct',unlock,true),{raw:current,retained:0});
 await assert.rejects(prepareLocalCodexUpdate(current,'ciphertext','incorrect',unlock,true),/Authentication failed/);
 assert.deepEqual(await prepareLocalCodexUpdate(current,null,'new',unlock),{raw:current,retained:0});
});

test('compact astral portrait matches mesh engraving and remains bounded across cache eviction',()=>{
 const a=orbAppearance('portrait-original');
 const first=astralPortrait(a,32);
 assert.deepEqual(first,astralEngraving(a,32));
 assert.equal(astralPortrait(a,32),first);
 for(let i=0;i<120;i++)assert.ok(astralPortrait(orbAppearance('portrait-'+i),32).length<=32);
 assert.deepEqual(astralPortrait(a,32),first);
 assert.ok(astralPortrait(a,Infinity).length<=24);
});

test('structured astral searches do not eagerly inspect private dream text or unrelated analysis',async()=>{
 const {compileDreamQuery}=await import('../.core-build/src/core/map/dreamSearch.js');
 const id='lazy-portrait-search',a=orbAppearance(id);
 const dream={id,get content(){throw Error('unnecessary content access');},get title(){throw Error('unnecessary title access');},analysis:{get symbols(){throw Error('unnecessary symbols');},get themes(){throw Error('unnecessary themes');}}};
 assert.equal(compileDreamQuery('form:'+a.family)(dream),true);
 const {orbPaletteNames}=await import('../.core-build/src/core/map/orbAppearance.js');
 assert.equal(compileDreamQuery('form:'+a.family+' hue:'+orbPaletteNames[a.paletteIndex][0])(dream),true);
 assert.equal(compileDreamQuery('-form:'+a.family)(dream),false);
});

test('journey rediscovery prefers unseen records, cycles without immediate repeats and respects filtered scope',async()=>{
 const {rediscoverJourney}=await import('../.core-build/src/core/map/atlasDiscovery.js');
 const all=['a','b','c'].map(id=>({id}));
 let history=[],visited=['a'],current='a';
 let r=rediscoverJourney(all,visited,history,current,()=>0);
 assert.equal(r.dream.id,'b');history=r.history;visited.push('b');current='b';
 r=rediscoverJourney(all,visited,history,current,()=>0);
 assert.equal(r.dream.id,'c');history=r.history;visited.push('c');current='c';
 const cycle=[];
 for(let i=0;i<3;i++){r=rediscoverJourney(all,visited,history,current,()=>0);assert.notEqual(r.dream.id,current);current=r.dream.id;history=r.history;cycle.push(current);}
 assert.equal(new Set(cycle).size,3);
 assert.equal(rediscoverJourney([all[1]],visited,history,'a',()=>0).dream.id,'b');
 assert.equal(rediscoverJourney([],visited,history,'a',()=>0).dream,undefined);
 assert.equal(rediscoverJourney([all[0],all[1]],['b'],[],'a',()=>0).dream.id,'b');
});

test('Atlas recurring motif lens counts distinct dreams within the supplied scene, not mentions',async()=>{
 const {atlasRecurringIndex,filterAtlasDreams}=await import('../.core-build/src/core/map/atlasDiscovery.js');
 const d=(id,labels,themes=[])=>({id,title:id,content:'',dreamDate:'2026-01-01',isPinned:false,isFavourite:false,isLucid:false,analysis:{summary:'',symbols:labels.map(label=>({label,canonical:label.toLowerCase()})),themes:themes.map(label=>({label}))}});
 const a=d('a',['Water','Water'],['Return']),b=d('b',['water'],['Return']),c=d('c',['Door','Door']),outside=d('outside',['Door']);
 const scene=[a,b,c,a];
 const index=atlasRecurringIndex(scene);
 assert.equal(index.has('c'),false);
 assert.deepEqual(index.get('a').map(m=>[m.key,m.count]),[['symbol:water',2],['theme:return',2]]);
 assert.deepEqual(filterAtlasDreams([a,b,c],'','recurring',new Map(),new Set(),index).map(d=>d.id),['a','b']);
 assert.deepEqual(filterAtlasDreams([a,b,c],'title:b','recurring',new Map()).map(d=>d.id),['b']);
 assert.ok(atlasRecurringIndex([...scene,outside]).has('c'));
 assert.equal(atlasRecurringIndex([a,a]).size,0);
});
test('threshold shares parsed narrative and separates explicit phase evidence from unplaced feelings',async()=>{
 const {dreamNarrative}=await import('../.core-build/src/core/analysis/dreamNarrative.js');
 const text='I felt lonely. In the dream, I felt afraid. I woke feeling calm and relieved.';
 const parsed=dreamNarrative(text);
 const lens=narrativeLens(text,parsed);
 assert.deepEqual(lens.phaseEvidence,{dream:['afraid'],waking:['calm','relieved'],unspecified:['lonely']});
 assert.equal(lens.beats,parsed.beats);
 assert.ok(lens.phaseQuestion.includes('afraid'));
 assert.equal(narrativeLens('I felt sad. I woke feeling calm.').phaseQuestion,null);
});

test('portrait outline budget is deduplicated, deterministic and distributed without exceeding limits',async()=>{
 const {astralLines}=await import('../.core-build/src/core/map/astralGeometry.js');
 const families=new Set();
 for(let i=0;i<100;i++){
  const a=orbAppearance('outline-qa-'+i);families.add(a.family);
  const lines=astralLines(a,56,true);
  const keys=lines.map(l=>[l.x,l.y,l.length,((l.angle%180)+180)%180/180].map(v=>Math.round(v*10000)).join(':'));
  assert.ok(lines.length>0&&lines.length<=56);
  assert.ok(lines.every(l=>l.edge&&Object.values(l).filter(v=>typeof v==='number').every(Number.isFinite)));
  assert.equal(new Set(keys).size,keys.length);
  assert.deepEqual(lines,astralLines(a,56,true));
  assert.ok(astralLines(a,0,true).length===0);
 }
 assert.equal(families.size,5);
});
test('recurring motif drilldown composes with search and distinguishes symbol from theme',async()=>{
 const {atlasRecurringIndex,atlasRecurringChoices,filterAtlasDreams}=await import('../.core-build/src/core/map/atlasDiscovery.js');
 const d=(id,symbols,themes)=>({id,title:id,content:'',dreamDate:'2026-01-01',isPinned:false,isFavourite:false,isLucid:false,analysis:{summary:'',symbols:symbols.map(label=>({canonical:label.toLowerCase(),label})),themes:themes.map(label=>({label}))}});
 const scene=[d('a',['Water'],[]),d('b',['Water'],['Water']),d('c',[],['Water'])];
 const index=atlasRecurringIndex(scene);
 assert.deepEqual(atlasRecurringChoices(index).map(m=>m.key),['symbol:water','theme:water']);
 assert.deepEqual(filterAtlasDreams(scene,'','recurring',new Map(),new Set(),index,'symbol:water').map(d=>d.id),['a','b']);
 assert.deepEqual(filterAtlasDreams(scene,'title:c','recurring',new Map(),new Set(),index,'theme:water').map(d=>d.id),['c']);
 assert.deepEqual(filterAtlasDreams(scene,'title:c','recurring',new Map(),new Set(),index,'symbol:water'),[]);
});

test('organic sculpture meshes preserve triangle budgets, finite bounds and closed braid rings at every LOD',()=>{
 const expected={veil:[504,1056,1920],helix:[504,1056,1920],calyx:[62,62,62],rift:[208,392,680],drift:[840,1760,3200]};
 const families=new Set();
 for(let i=0;i<240;i++){
  const a=orbAppearance('closed-braid-qa-'+i);families.add(a.family);
  for(const [q,quality] of ['battery','balanced','high'].entries()){
   const m=astralMesh(a,quality);
   assert.equal(m.indices.length/3,expected[a.family][q]);
   assert.ok(m.positions.every(Number.isFinite));
   for(let j=0;j<m.positions.length;j+=3)assert.ok(Math.hypot(...m.positions.slice(j,j+3))<=2.1);
   for(const [u,v] of m.seams)assert.ok(Math.hypot(...[0,1,2].map(k=>m.positions[u*3+k]-m.positions[v*3+k]))<1e-7);
   if(a.family==='helix')assert.ok(m.seams.length>=3*(15+7));
   for(let j=0;j<m.indices.length;j+=3){
    const [p,r,s]=m.indices.slice(j,j+3).map(n=>m.positions.slice(n*3,n*3+3));
    const u=r.map((v,k)=>v-p[k]),v=s.map((x,k)=>x-p[k]);
    assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-12);
   }
  }
 }
 assert.equal(families.size,5);
});
test('connected seam corner normals are averaged once and independent of seam order',async()=>{
 const {smoothAstralSeams}=await import('../.core-build/src/core/map/astralGeometry.js');
 const a=[1,0,0,0,1,0,0,0,1,1,0,0,0,-1,0];
 const pairs=[[0,1],[2,3],[0,2],[1,3]];
 const left=smoothAstralSeams(a.slice(),pairs),right=smoothAstralSeams(a.slice(),pairs.slice().reverse());
 for(let i=0;i<4;i++){
  assert.ok(Math.hypot(...left.slice(i*3,i*3+3))>0.99999);
  for(let k=0;k<3;k++)assert.ok(Math.abs(left[i*3+k]-left[k])<1e-10);
 }
 for(let i=0;i<a.length;i++)assert.ok(Math.abs(left[i]-right[i])<1e-10);
 assert.deepEqual(left.slice(12),a.slice(12));
});

test('resonance particle timing preserves direction, scale, and bounded frame gaps',async()=>{
 const {advancePulseAge,resonancePulseProgress,resonancePulseRadius,resonancePulseOpacity,resonanceCurve}=await import('../.core-build/src/core/map/resonancePath.js');
 assert.equal(advancePulseAge(0,10),.1);
 assert.equal(advancePulseAge(1,-3),1);
 assert.equal(advancePulseAge(NaN,NaN),0);
 for(let i=0;i<1000;i++){
  const score=i/999,age=i*.013;
  for(const focused of [true,false]){
   const t=resonancePulseProgress(score,i%14,focused,false,age,age);
   const reverse=resonancePulseProgress(score,i%14,focused,true,age,age);
   assert.ok(t>=0&&t<=1);
   assert.ok(Math.abs(t+reverse-1)<1e-12);
   const p=resonanceCurve({x:0,y:0,z:0},{x:1,y:2,z:3},'fixture')(t);
   assert.ok(Object.values(p).every(Number.isFinite));
   const radius=resonancePulseRadius(focused,t);
   assert.ok(radius>0&&radius<=.0760000001);
   assert.ok(resonancePulseOpacity(t)>=0&&resonancePulseOpacity(t)<=1);
   assert.ok(Math.abs(resonancePulseOpacity(t)-resonancePulseOpacity(reverse))<1e-12);
  }
 }
 assert.equal(resonancePulseProgress(NaN,Infinity,true,false,NaN,NaN),0);
 assert.equal(resonancePulseOpacity(0),0);assert.equal(resonancePulseOpacity(1),0);assert.equal(resonancePulseOpacity(.5),1);
});

test('native and web mount one shared line, particle and bounded ribbon batch',async()=>{
 const {readFileSync}=await import('node:fs');
 const read=name=>readFileSync(new URL('../src/components/map/'+name,import.meta.url),'utf8');
 for(const [file,host] of [['DreamConnections.tsx','@react-three/fiber/native'],['DreamConnections.web.tsx','@react-three/fiber']]){
  const wrapper=read(file);
  assert.ok(wrapper.includes("from '"+host+"'"));
  assert.match(wrapper,/bindDreamConnections\(useFrame\)/);
  assert.doesNotMatch(wrapper,/<mesh|<lineSegments|<points/);
 }
 const shared=read('ConnectionField.tsx');
 assert.match(shared,/vertexColors:\s*true/);
 assert.equal((shared.match(/<lineSegments\b/g)||[]).length,1);
 assert.equal((shared.match(/<points\b/g)||[]).length,1);
 assert.doesNotMatch(shared,/<sphereGeometry/);
 assert.equal((shared.match(/<mesh\b/g)||[]).length,1,'one shared ribbon mesh, never a mesh per edge');
 assert.match(shared,/name="resonance-ribbon-field"/);
 assert.match(shared,/resonanceRibbonPlan\(visible,selectedId,quality,dreams.length\)/);
 assert.match(shared,/waves&&!reduceMotion/);
 assert.match(shared,/pulseOpacity/);
});

test('constellation render plan scopes deduplicated members, preserves spanning trees and battery policy',async()=>{
 const {formationRenderPlan}=await import('../.core-build/src/core/map/formationEnvelope.js');
 for(let i=0;i<250;i++){
  const dreams=Array.from({length:12},(_,j)=>({id:'d'+j,position:{x:Math.sin(i+j)*7,y:Math.cos(i*j+1)*4,z:(j-5)*.3}}));
  const groups=[{key:'a',ids:['d0','d1','d2','d2','missing']},{key:'b',ids:['d4','d5','d6','d7']},{key:'c',ids:['d8']},{key:'a',ids:['d9','d10']}];
  for(const quality of ['high','balanced','battery']){
   const p=formationRenderPlan(dreams,groups,'b',quality);
   assert.equal(p.branches.length,5);assert.equal(p.fields.length,quality==='battery'?1:2);
   assert.deepEqual(p,formationRenderPlan(dreams,groups,'b',quality));
   assert.deepEqual(p.branches.map(b=>b.key),['a','a','b','b','b']);
   for(const f of p.fields){
    assert.ok(f.scale.every(s=>Number.isFinite(s)&&s>0));
    for(const id of groups.find(g=>g.key===f.key).ids){
     const d=dreams.find(d=>d.id===id);
     if(d)assert.ok(Math.hypot((d.position.x-f.centre.x)/f.scale[0],(d.position.y-f.centre.y)/f.scale[1],(d.position.z-f.centre.z)/f.scale[2])<=1);
    }
   }
  }
  assert.equal(formationRenderPlan(dreams,groups,null,'battery').fields.length,0);
 }
});

test('celestial animation freezes without phase reset and bounds background frame jumps',async()=>{
 const {advanceSkyTime}=await import('../.core-build/src/core/map/nebulaProfile.js');
 let t=0;
 for(let i=0;i<600;i++)t=advanceSkyTime(t,1/60,false);
 assert.ok(Math.abs(t-10)<1e-9);
 assert.equal(advanceSkyTime(t,200,true),t);
 assert.equal(advanceSkyTime(t,200,false),t+.1);
 assert.equal(advanceSkyTime(t,-1,false),t);
 assert.equal(advanceSkyTime(t,NaN,false),t);
 assert.equal(advanceSkyTime(NaN,NaN,true),0);
});
test('celestial background is shared, ignores translation, and cannot intercept dreams',async()=>{
 const {readFileSync}=await import('node:fs');
 const read=name=>readFileSync(new URL('../src/components/map/'+name,import.meta.url),'utf8');
 for(const [file,host] of [['StarField.tsx','@react-three/fiber/native'],['StarField.web.tsx','@react-three/fiber']]){
  assert.ok(read(file).includes("from '"+host+"'"));
  assert.match(read(file),/bindStarField\(useFrame\)/);
 }
 const shared=read('CelestialStarField.tsx');
 assert.match(shared,/mat3\(viewMatrix\)\*mat3\(modelMatrix\)\*position/);
 assert.match(shared,/gl_Position=clip\.xyww/);
 assert.match(shared,/length\(direction\)/);
 assert.match(shared,/depthWrite:false,depthTest:true/);
 assert.match(shared,/raycast=\{\(\)=>null\}/);
 assert.equal((shared.match(/<points\b/g)||[]).length,1);
});

test('signature gallery preserves filtered scope and stable order within each visual identity group',async()=>{
 const {atlasSignatureOrder}=await import('../.core-build/src/core/map/atlasDiscovery.js');
 const {orbFamilies}=await import('../.core-build/src/core/map/orbAppearance.js');
 for(let n=1;n<=100;n++){
  const input=Array.from({length:n},(_,i)=>({id:'gallery-'+(n*31+i),rank:i}));
  const result=atlasSignatureOrder(input);
  assert.equal(result.length,input.length);
  assert.deepEqual(new Set(result.map(d=>d.id)),new Set(input.map(d=>d.id)));
  assert.deepEqual(atlasSignatureOrder(input),result);
  assert.equal(atlasSignatureOrder([...input,input[0]]).length,input.length);
  for(let i=1;i<result.length;i++){
   const a=orbAppearance(result[i-1].id),b=orbAppearance(result[i].id);
   const order=orbFamilies.indexOf(a.family)-orbFamilies.indexOf(b.family)||a.paletteIndex-b.paletteIndex;
   assert.ok(order<=0);
   if(order===0)assert.ok(result[i-1].rank<result[i].rank);
  }
 }
});

test('reversible dream trail preserves exact repeated visits, scoped skips and forward history',async()=>{
 const {emptyDreamTrail,recordDreamTrail,trailDestination,pruneDreamTrail}=await import('../.core-build/src/core/map/explorationTrail.js');
 const visible=new Set(['a','b','c','d']);
 let t=emptyDreamTrail();
 for(const id of ['a','b','a','c'])t=recordDreamTrail(t,id);
 assert.deepEqual(t,{entries:['a','b','a','c'],cursor:3});
 const back=trailDestination(t,-1,visible,'c');assert.deepEqual(back,{id:'a',cursor:2});
 t={...t,cursor:back.cursor};
 assert.equal(recordDreamTrail(t,'a'),t);
 assert.deepEqual(trailDestination(t,1,visible,'a'),{id:'c',cursor:3});
 assert.deepEqual(trailDestination(t,-1,visible,'a'),{id:'b',cursor:1});
 assert.equal(trailDestination(t,-1,new Set(['a','c']),'a'),null);
 assert.deepEqual(recordDreamTrail(t,'d'),{entries:['a','b','a','d'],cursor:3});
 assert.deepEqual(pruneDreamTrail(t,new Set(['a','c'])),{entries:['a','a','c'],cursor:1});
 assert.deepEqual(pruneDreamTrail(t,new Set(['c'])),{entries:['c'],cursor:-1});
 assert.deepEqual(trailDestination({entries:['c'],cursor:-1},1,visible,null),{id:'c',cursor:0});
 let bounded=emptyDreamTrail();for(let i=0;i<100;i++)bounded=recordDreamTrail(bounded,String(i));
 assert.equal(bounded.entries.length,24);assert.equal(bounded.cursor,23);assert.equal(bounded.entries[0],'76');
});

test('echo exploration prioritises unvisited neighbours and avoids immediate reversal when possible',async()=>{
 const {unseenNeighbour}=await import('../.core-build/src/core/map/explorationTrail.js');
 const a={id:'a'},b={id:'b'},c={id:'c'};
 assert.equal(unseenNeighbour([a,b,c],['a','b'],'b','a'),c);
 assert.equal(unseenNeighbour([a,b,c],['a','b','c'],'b','a'),c);
 assert.equal(unseenNeighbour([a,b],['a','b'],'b','a'),a);
 assert.equal(unseenNeighbour([b],['b'],'b','a'),undefined);
});

test('organic discoveries show each return/long-span dream pair only once',async()=>{
 const {organicDiscoveries}=await import('../.core-build/src/core/map/livingUniverse.js');
 const dream=(id,dreamDate,symbols)=>({id,title:id,dreamDate,isLucid:false,position:{x:0,y:0,z:0},analysis:{symbols:symbols.map(canonical=>({canonical,label:canonical})),themes:[],dominantMood:'calm'}});
 const first=dream('first','2026-01-01',['water','door']);
 const second=dream('second','2026-03-01',['water','door']);
 const samePair=organicDiscoveries([first,second]).filter(item=>item.ids.length===2);
 assert.equal(samePair.length,1,'two matched motifs on the same pair should produce one landmark');
 assert.ok(samePair[0].body.includes('water')&&samePair[0].body.includes('door'));
 const third=dream('third','2026-05-01',['water']);
 const all=organicDiscoveries([first,second,third]).filter(item=>item.ids.length===2);
 assert.equal(new Set(all.map(item=>JSON.stringify(item.ids))).size,all.length);
 assert.ok(all.some(item=>item.key==='long'&&item.ids.join(',')==='first,third'),'a distinct long-span pair remains available');
});
