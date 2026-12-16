import test from 'node:test';
import assert from 'node:assert/strict';
import {sameVaultIdentity,verifyVaultIdentities,hasUnrelatedMissingCheckpointRecords,checkpointCoverage} from '../.core-build/src/core/map/vaultIntegrity.js';
const record=(id)=>({id,title:'Fictional '+id,content:'A fictional scene.',dreamDate:'2026-01-01',createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z',isLucid:false,isPinned:false,isFavourite:false,audioUri:null});
test('verification accepts reordering and derived graph changes, but never loss or duplication',()=>{
 const a=record('a'),b=record('b');assert.equal(verifyVaultIdentities([a,b],[{...b,position:{x:1,y:2,z:3}},a]),2);
 assert.throws(()=>verifyVaultIdentities([a,b],[a]),/count/);
 assert.throws(()=>verifyVaultIdentities([a,b],[a,a]),/identities/);
 assert.throws(()=>verifyVaultIdentities([a,a],[a,b]),/identities/);
 assert.throws(()=>verifyVaultIdentities([a,b],[a,record('c')]),/readback/);
});
test('all saved user-owned fields are checked exactly',()=>{
 const a=record('a');for(const patch of [{id:'b'},{title:'different'},{content:'different'},{dreamDate:'2026-01-02'},{createdAt:'different'},{updatedAt:'different'},{isLucid:true},{isPinned:true},{isFavourite:true},{audioUri:'file://fictional'}]){
  assert.equal(sameVaultIdentity(a,{...a,...patch}),false);assert.throws(()=>verifyVaultIdentities([a],[{...a,...patch}]));
 }
 assert.equal(sameVaultIdentity(a,{...a}),true);
});
test('single deletion cannot invalidate a surviving copy of unrelated missing records',()=>{
 const a=record('a'),b=record('b'),c=record('c');
 assert.equal(hasUnrelatedMissingCheckpointRecords([a,b],[a,b,c],'a'),true);
 assert.equal(hasUnrelatedMissingCheckpointRecords([a,b],[a,b],'a'),false);
 assert.equal(hasUnrelatedMissingCheckpointRecords([a,b],[a],'a'),false);
 assert.equal(hasUnrelatedMissingCheckpointRecords([b],[a,b],'a'),false);
});

test('checkpoint coverage detects equal-sized but different sets without exposing contents',()=>{
 const result=checkpointCoverage(['a','b'],[record('a'),record('c')]);
 assert.deepEqual(result,{missingFromJournal:1,missingFromCheckpoint:1});
 assert.deepEqual(checkpointCoverage(['a','a'],[record('a'),record('a')]),{missingFromJournal:0,missingFromCheckpoint:0});
 assert.deepEqual(checkpointCoverage([], [record('a')]),{missingFromJournal:1,missingFromCheckpoint:0});
});

test('optional voice URI and SQLite null are equivalent only when no audio is attached',()=>{
 const a=record('a'),{audioUri,...without}=a;
 assert.equal(sameVaultIdentity(a,without),true);
 assert.equal(verifyVaultIdentities([without],[a]),1);
 assert.equal(sameVaultIdentity({...a,audioUri:'file://fictional'},without),false);
});
