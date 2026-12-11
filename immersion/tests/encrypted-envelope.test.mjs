import test from 'node:test';
import assert from 'node:assert/strict';
import {encryptBackup,decryptBackup} from '../src/services/backup/EncryptedEnvelope.ts';
const phrase='fictional random test passphrase only';
const payload=JSON.stringify({dreams:[{content:'Fictional private memory 🌌 — ngā moemoeā'}]});
test('encrypted envelope round trips Unicode and does not expose plaintext',async()=>{
 const a=await encryptBackup(payload,phrase),b=await encryptBackup(payload,phrase);
 assert.equal(await decryptBackup(a,phrase),payload);
 assert.ok(!a.includes('Fictional private memory'));assert.ok(!a.includes(phrase));
 assert.notEqual(JSON.parse(a).salt,JSON.parse(b).salt);
 assert.notEqual(JSON.parse(a).iv,JSON.parse(b).iv);
 assert.notEqual(JSON.parse(a).data,JSON.parse(b).data);
});
test('wrong password and modified ciphertext cannot unlock',async()=>{
 const a=await encryptBackup(payload,phrase);
 await assert.rejects(decryptBackup(a,'incorrect fictional passphrase'),/Unable to unlock/);
 const v=JSON.parse(a),raw=Buffer.from(v.data,'base64');raw[0]^=1;v.data=raw.toString('base64');
 await assert.rejects(decryptBackup(JSON.stringify(v),phrase),/Unable to unlock/);
});
test('unsupported parameters and malformed envelope are rejected before recovery',async()=>{
 const a=JSON.parse(await encryptBackup(payload,phrase));
 for(const patch of [{version:2},{iterations:999999999},{cipher:'none'},{salt:'AA=='},{iv:'AA=='},{data:'!invalid'}])await assert.rejects(decryptBackup(JSON.stringify({...a,...patch}),phrase));
 await assert.rejects(encryptBackup(payload,'short'),/16 characters/);
 await assert.rejects(decryptBackup('not json',phrase));
});
