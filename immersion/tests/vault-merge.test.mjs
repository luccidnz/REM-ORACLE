import test from 'node:test';
import assert from 'node:assert/strict';
import {missingVaultRecords} from '../.core-build/src/core/map/vaultMerge.js';
test('existing local narratives and audio take precedence over backup conflicts',()=>{
 const existing=[{id:'a',content:'current',audioUri:'file://local'}];
 const incoming=[{id:'a',content:'old',audioUri:null},{id:'b',content:'recovered',audioUri:null}];
 const before=JSON.stringify(existing);
 const plan=missingVaultRecords(existing,incoming);
 assert.deepEqual(plan.missing,[incoming[1]]);
 assert.equal(plan.skipped,1);
 assert.deepEqual([...plan.expectedIds],['a','b']);
 assert.equal(JSON.stringify(existing),before);
});
test('duplicate IDs within a backup are accepted at most once',()=>{
 const a={id:'a',title:'first'},b={id:'a',title:'second'};
 const plan=missingVaultRecords([],[a,b]);
 assert.deepEqual(plan.missing,[a]);assert.equal(plan.skipped,1);
});
test('repeated and empty restores never create additional records',()=>{
 const a={id:'a'},b={id:'b'};
 const first=missingVaultRecords([a],[b]);
 assert.deepEqual(missingVaultRecords([a,...first.missing],[b]).missing,[]);
 assert.equal(missingVaultRecords([a],[]).expectedIds.size,1);
});
