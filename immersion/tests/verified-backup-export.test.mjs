import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedBackupExport} from '../.core-build/src/core/map/verifiedBackupExport.js';
const payload='{"fictional":"test ā 🌌"}';
function fixture(failure){
 let raw='',events=[];
 return {events,adapter:{
  async write(v){events.push('write');if(failure==='write')throw Error('write failed');raw=v;},
  async read(){events.push('read');if(failure==='read')throw Error('read failed');return failure==='corrupt'?raw+'x':raw;},
  async share(){events.push('share');if(failure==='share')throw Error('share failed');},
  async discardFailedOutput(){events.push('discard');raw='';if(failure==='read')throw Error('cleanup failed');}
 }};
}
test('verified temporary output never claims a durable external file',async()=>{
 const f=fixture();assert.deepEqual(await verifiedBackupExport(payload,f.adapter),{temporaryVerified:true,externalCopyConfirmed:false});
 assert.deepEqual(f.events,['write','read','share']);
});
test('write, read and corruption failures prevent sharing and discard only failed output',async()=>{
 for(const reason of ['write','read','corrupt']){
  const f=fixture(reason);await assert.rejects(verifiedBackupExport(payload,f.adapter),reason==='corrupt'?/verified/:new RegExp(reason+' failed'));
  assert.equal(f.events.includes('share'),false);assert.equal(f.events.at(-1),'discard');
 }
});
test('share failure is reported without hiding it behind temporary cleanup',async()=>{
 const f=fixture('share');await assert.rejects(verifiedBackupExport(payload,f.adapter),/share failed/);
 assert.deepEqual(f.events,['write','read','share','discard']);
});
