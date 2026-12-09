import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasLinkedScores, filterAtlasDreams, rediscoverDream, rediscoverCycle } from '../.core-build/src/core/map/atlasDiscovery.js';
const make = (id, flags={}) => ({id,title:'Dream '+id,content:'walking',dreamDate:'2026-11-01',isPinned:false,isFavourite:false,isLucid:false,analysis:{summary:'memory',symbols:[{label:'ocean'}],themes:[{label:'change'}]},...flags});
const dreams=[make('a'),make('b',{isPinned:true}),make('c',{isFavourite:true,isLucid:true})];
test('atlas finds pinned and favourite dreams without mutating the map order',()=>{
  assert.deepEqual(filterAtlasDreams(dreams,' OCEAN ','kept',new Map()).map(d=>d.id),['b','c']);
  assert.deepEqual(dreams.map(d=>d.id),['a','b','c']);
  assert.deepEqual(filterAtlasDreams(dreams,'change','lucid',new Map()).map(d=>d.id),['c']);
  assert.equal(filterAtlasDreams(dreams,'missing','all',new Map()).length,0);
});
test('connected lens is bidirectional, excludes self, sorts by strongest link and stays inside supplied view',()=>{
  const scores=atlasLinkedScores([{fromDreamId:'a',toDreamId:'b',score:.2},{fromDreamId:'c',toDreamId:'a',score:.9},{fromDreamId:'a',toDreamId:'b',score:.5},{fromDreamId:'a',toDreamId:'a',score:1},{fromDreamId:'a',toDreamId:'outside',score:1}], 'a');
  assert.deepEqual(filterAtlasDreams(dreams,'','linked',scores).map(d=>d.id),['c','b']);
  assert.equal(scores.get('b'),.5);
  assert.equal(atlasLinkedScores([],null).size,0);
});
test('rediscovery handles empty and singleton views and does not repeat current dream if alternatives exist',()=>{
  assert.equal(rediscoverDream([],null),undefined);
  assert.equal(rediscoverDream([dreams[0]],'a',()=>0).id,'a');
  assert.equal(rediscoverDream(dreams,'a',()=>0).id,'b');
  assert.equal(rediscoverDream(dreams,'a',()=>.999).id,'c');
  assert.equal(rediscoverDream(dreams,null,()=>1).id,'c');
});

test('rediscovery completes a filtered cycle before repeating and retains other-scope history',()=>{
 let history=['outside'],last=null;
 const picks=[];
 for(let i=0;i<3;i++){const result=rediscoverCycle(dreams,history,last,()=>0);picks.push(result.dream.id);history=result.history;last=result.dream.id;}
 assert.equal(new Set(picks).size,3);
 const next=rediscoverCycle(dreams,history,last,()=>0);
 assert.notEqual(next.dream.id,last);
 assert.ok(next.history.includes('outside'));
 assert.equal(next.history.length,2);
 assert.deepEqual(rediscoverCycle([],history,last).history,history);
 assert.equal(rediscoverCycle([dreams[1]],['b'],'b',()=>0).dream.id,'b');
});
