import test from 'node:test';import assert from 'node:assert/strict';import {encodeRecoverableDraft,parseRecoverableDraft,hasRecoverableDraft} from '../.core-build/src/core/map/draftRecovery.js';
test('recovery preserves unfinished fragments and excludes voice URI and unknown fields',()=>{const draft={title:'Tākaka',content:'a fragment',dreamDate:'2026-12-05',isLucid:true,audioUri:'private'};const raw=encodeRecoverableDraft(draft);assert.ok(!raw.includes('audioUri'));assert.deepEqual(parseRecoverableDraft(raw),{title:draft.title,content:draft.content,dreamDate:draft.dreamDate,isLucid:true});assert.ok(hasRecoverableDraft(draft,'2026-12-05'));});
test('recovery rejects corrupt storage and bounds loaded text',()=>{assert.equal(parseRecoverableDraft('bad'),null);assert.equal(parseRecoverableDraft('{}'),null);assert.equal(parseRecoverableDraft(JSON.stringify({version:1,title:'x'.repeat(500),content:'x'.repeat(30000),dreamDate:'2026-12-05',isLucid:false})).content.length,20000);assert.equal(hasRecoverableDraft({title:' ',content:'',dreamDate:'2026-12-05',isLucid:false},'2026-12-05'),false);});

test('capture date shortcuts respect the local calendar and count words without blank tokens',async()=>{
 const {captureDateOffset,captureWordCount}=await import('../.core-build/src/core/map/draftRecovery.js');
 assert.equal(captureDateOffset(new Date(2026,0,1,0,5),-1),'2025-12-31');
 assert.equal(captureDateOffset(new Date(2024,2,1,23,50),-1),'2024-02-29');
 assert.equal(captureDateOffset(new Date(NaN),0),null);
 assert.equal(captureDateOffset(new Date(),.5),null);
 assert.equal(captureWordCount('  one\n two\tthree  '),3);
 assert.equal(captureWordCount('   '),0);
});

test('empty and unreadable recovery copies are distinguishable',async()=>{
 const {draftReadState}=await import('../.core-build/src/core/map/draftRecovery.js');
 assert.equal(draftReadState(null),'empty');assert.equal(draftReadState(''),'unreadable');assert.equal(draftReadState('{bad'),'unreadable');
 assert.equal(draftReadState(encodeRecoverableDraft({title:'a',content:'b',dreamDate:'2026-12-05',isLucid:false})),'recoverable');
});
test('native recovery adapter verifies writes and erasure and rejects silent failures',async()=>{
 const {verifiedDraftStorage}=await import('../.core-build/src/core/map/verifiedDraftStorage.js');
 let raw=null,ignore=false;
 const store=verifiedDraftStorage({read:async()=>raw,write:async v=>{if(!ignore)raw=v;},remove:async()=>{if(!ignore)raw=null;}});
 await store.write('fictional');assert.equal(await store.read(),'fictional');
 ignore=true;await assert.rejects(store.write('other'),/verified/);await assert.rejects(store.remove(),/verified/);
 assert.equal(await store.read(),'fictional');ignore=false;await store.remove();assert.equal(await store.read(),null);
});
