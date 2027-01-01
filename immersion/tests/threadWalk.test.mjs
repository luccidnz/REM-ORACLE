import test from 'node:test';
import assert from 'node:assert/strict';
import {threadRoute} from '../.core-build/src/core/map/horizonNavigation.js';
const dreams=Array.from('abcdefghijkl',id=>({id,title:id,position:{x:0,y:1,z:0}}));
const edge=(fromDreamId,toDreamId,score=1,symbol='river')=>({fromDreamId,toDreamId,score,reasons:['shared-symbol'],sharedSymbols:[symbol]});
const ids=(edges,seen=[])=>threadRoute(dreams,edges,'a',seen).map(d=>d.id);
test('never cycles, even on parallel or reversed edges',()=>{
 assert.deepEqual(ids([edge('b','a'),edge('a','b'),edge('b','c'),edge('c','a')]),['a','b','c']);
});
test('no phantom route through hidden, invalid or visited neighbours',()=>{
 assert.deepEqual(ids([edge('a','a'),edge('a','z'),edge('a','c',NaN),edge('b','a')],['b']),[]);
 assert.deepEqual(ids([edge('a','b'),edge('a','c',.1)],['b']),['a','c']);
});
test('retains a close motif, defers to clearly stronger edges and caps length',()=>{
 const edges=[edge('a','b'),edge('b','c',1,'door'),edge('b','d',.95)];
 assert.deepEqual(ids(edges),['a','b','d']);
 assert.deepEqual(ids([...edges].reverse()),['a','b','d']);
 assert.deepEqual(ids([...edges.slice(0,2),edge('b','d',.5)]),['a','b','c']);
 assert.equal(ids(dreams.slice(1).map((d,i)=>edge(dreams[i].id,d.id))).length,8);
});
