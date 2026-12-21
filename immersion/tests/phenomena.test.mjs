import {test} from 'node:test';
import assert from 'node:assert/strict';
import {passageDestination,derivePhenomena,phenomenonStep,evidenceStep,phenomenonBeacons,phenomenonPaths,passageSurvey} from '../.core-build/src/core/map/phenomena.js';
const dream=(id,dreamDate,symbols=[],isLucid=false)=>({id,dreamDate,isLucid,analysis:{symbols:symbols.map(s=>({canonical:s,label:s})),themes:[]}});
test('first recurrence becomes a genesis; long return becomes a rift instead',()=>{
 const a=dream('a','2026-01-01',['water']),b=dream('b','2026-01-02',['water']),c=dream('c','2026-02-01',['water']);
 assert.deepEqual(derivePhenomena([a]),[]);
 const events=derivePhenomena([c,b,a]);assert.deepEqual(events.map(e=>e.kind),['return','genesis']);
 assert.deepEqual(events[0].ids,['b','c']);
 assert.deepEqual(derivePhenomena([a,c]).map(e=>e.kind),['return']);
 assert.deepEqual(derivePhenomena([a,b,c]),events);
});
test('scope, invalid dates, duplicate motifs and record IDs cannot invent events',()=>{
 const a=dream('a','2026-01-01',['water','water']),b=dream('b','2026-02-30',['water']);
 assert.deepEqual(derivePhenomena([a,a,b]),[]);
 assert.deepEqual(derivePhenomena([dream('c','2026-02-01',['air']),a]),[]);
});
test('lucid bloom requires three visible marked dreams and cycles evidence',()=>{
 const ds=[dream('a','2026-01-01',[],true),dream('b','2026-01-02',[],true),dream('c','2026-01-03',[],true)];
 assert.equal(derivePhenomena(ds.slice(0,2)).length,0);
 const [e]=derivePhenomena(ds);assert.equal(e.kind,'lucid');assert.deepEqual(e.ids,['a','b','c']);
 assert.equal(evidenceStep(e,null),'a');assert.equal(evidenceStep(e,'c'),'a');
 assert.equal(phenomenonStep([e],e.key),e);assert.equal(phenomenonStep([],null),null);
});
test('events are bounded and only refer to visible dreams',()=>{
 const ds=Array.from({length:70},(_,i)=>dream(String(i),new Date(Date.UTC(2020,0,1+i*31)).toISOString().slice(0,10),['water']));
 Object.freeze(ds);const events=derivePhenomena(ds);assert.equal(events.length,12);
 for(const e of events)for(const id of e.ids)assert.ok(ds.some(d=>d.id===id));
});

test('survey is bounded, stable and does not pile multiple beacons onto an anchor',()=>{
 const es=derivePhenomena(Array.from({length:16},(_,i)=>dream(String(i),new Date(Date.UTC(2020,0,1+i*31)).toISOString().slice(0,10),['water'],true)));
 const survey=phenomenonBeacons(es,99);assert.equal(survey.length,6);
 assert.equal(new Set(survey.map(x=>x.id)).size,survey.length);
 assert.deepEqual(phenomenonBeacons(es,0),[]);
 assert.equal(phenomenonBeacons(es,2).length,2);
 assert.deepEqual(phenomenonBeacons(es),survey);
});
test('passages bend without displacing or inventing their evidence endpoints',()=>{
 const d=(id,x,y,z)=>({id,position:{x,y,z}});
 const ds=[d('a',0,0,0),d('b',5,0,0),d('c',5,5,0)];
 const e={key:'a unique event',kind:'lucid',ids:['a','b','c']};
 const paths=phenomenonPaths(e,ds);assert.equal(paths.length,2);
 assert.deepEqual(paths[0].points[0],[0,0,0]);assert.deepEqual(paths[0].points[3],[5,0,0]);
 assert.notEqual(paths[0].points[1][2],0);
 assert.deepEqual(phenomenonPaths(e,ds.slice().reverse()),paths);
 assert.equal(phenomenonPaths(e,ds.slice(0,2)).length,1);
 assert.deepEqual(phenomenonPaths(e,[d('a',0,0,0),d('b',0,0,0),d('c',0,NaN,0)]),[]);
 for(const path of paths)assert.ok(path.points.flat().every(Number.isFinite));
});

test('route overview includes all bends and faces a depth-only passage side-on',()=>{
 const e={key:'rift',kind:'return',ids:['a','b']};
 const ds=[{id:'a',position:{x:0,y:0,z:-6}},{id:'b',position:{x:0,y:0,z:8}},{id:'other',position:{x:100,y:100,z:100}}];
 const frame=passageSurvey(e,ds);
 assert.ok(Math.abs(Math.cos(frame.yaw))<1e-8);
 assert.deepEqual(frame.points.map(p=>Object.values(p.position)),phenomenonPaths(e,ds)[0].points);
 assert.deepEqual(passageSurvey(e,ds.slice().reverse()),frame);
 assert.equal(passageSurvey(e,ds.slice(1)),null);
 assert.equal(passageSurvey({...e,ids:['a','a']},ds),null);
});
test('three-dream route frames both legs, rejects invalid positions and keeps the scene intact',()=>{
 const e={key:'bloom',kind:'lucid',ids:['a','b','c']};
 const ds=e.ids.map((id,i)=>({id,position:{x:i,y:i*2,z:0}}));
 const before=structuredClone(ds);
 assert.equal(passageSurvey(e,ds).points.length,8);
 assert.deepEqual(ds,before);
 ds[1].position.x=NaN;assert.equal(passageSurvey(e,ds),null);
});

test('a current slides forward, counts distinct dreams and respects visible scope',()=>{
 const ds=['a','b','c','d'].map((id,i)=>dream(id,'2026-03-0'+(i+1),['sea','sea','water']));
 const currents=xs=>derivePhenomena(xs).filter(e=>e.kind==='current');
 assert.deepEqual(currents(ds.slice(0,2)),[]);
 assert.deepEqual(currents(ds.slice(0,3))[0].ids,['a','b','c']);
 const result=currents([...ds,ds[3]].reverse());
 assert.equal(result.length,1);
 assert.deepEqual(result[0].ids,['b','c','d']);
 assert.equal(result[0].detail,'sea · latest 3 of 4 dreams');
 assert.deepEqual(currents([ds[0],ds[2],ds[3]])[0].ids,['a','c','d']);
 assert.deepEqual(currents([...ds,dream('e','2026-04-03',['sea','water'])]),[]);
});
test('theme currents ignore unrelated entries, preserve same-day order and never merge symbols with themes',()=>{
 const t=id=>({...dream(id,'2026-03-01'),analysis:{symbols:[],themes:[{label:'Sky'}]}});
 const a=t('a'),b=t('b'),c=t('c'),d=dream('d','2026-03-01',['sky']);
 assert.equal(derivePhenomena([a,b,d]).length,1);
 assert.deepEqual(derivePhenomena([c,a,d,b]).find(e=>e.kind==='current').ids,['a','b','c']);
});
test('tapping a passage goes to the other end or towards the newer dream',()=>{
 const leg={from:'a',to:'b'};
 assert.equal(passageDestination(leg,'b'),'a');
 for(const id of ['a','c',null])assert.equal(passageDestination(leg,id),'b');
});
