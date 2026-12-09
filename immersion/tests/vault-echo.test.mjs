import test from 'node:test';
import assert from 'node:assert/strict';
import {createVaultEcho,decodeVaultEcho} from '../.core-build/src/core/map/vaultEcho.js';
const envelope=(recordCount=2,capturedAt='2026-12-09T00:00:00Z')=>({version:1,recordCount,capturedAt,payload:'fictional-test-payload'});
function fixture(){let raw=null;return {read:async()=>raw,write:async(value)=>{raw=value;},remove:async()=>{raw=null;}};}
test('verified checkpoint is inspectable without exposing its payload',async()=>{
 const s=fixture(),v=createVaultEcho(s);
 assert.equal(await v.checkpoint(envelope(),true),true);
 assert.deepEqual(await v.inspect(),{capturedAt:envelope().capturedAt,recordCount:2});
 const raw=await s.read();
 assert.equal(await v.checkpoint(envelope(0),true),false);
 assert.equal(await v.checkpoint(envelope(3),false),false);
 assert.equal(await v.checkpoint(envelope(1,'2026-12-08T00:00:00Z'),true),false);
 assert.equal(await s.read(),raw);
 await v.erase();assert.equal(await v.inspect(),null);
});
test('failed storage readback is not reported as success',async()=>{
 const v=createVaultEcho({...fixture(),write:async()=>{}});
 await assert.rejects(v.checkpoint(envelope(),true),/readback/);
});
test('malformed snapshots are refused instead of overwritten',async()=>{
 const s=fixture();await s.write('bad json');const v=createVaultEcho(s);
 await assert.rejects(v.checkpoint(envelope(),true));
 assert.equal(await s.read(),'bad json');
 assert.throws(()=>decodeVaultEcho(JSON.stringify(envelope(0))));
});
test('serialized competing checkpoints retain the most recent verified snapshot',async()=>{
 const v=createVaultEcho(fixture());
 await Promise.all([v.checkpoint(envelope(4,'2026-12-10T00:00:00Z'),true),v.checkpoint(envelope(),true)]);
 assert.equal((await v.inspect()).recordCount,4);
});
