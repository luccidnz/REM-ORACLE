import test from 'node:test';
import assert from 'node:assert/strict';
import {pbkdf2Sync,createCipheriv,createDecipheriv} from 'node:crypto';
import {encryptBackup,decryptBackup,validateEncryptedEnvelope} from '../src/services/backup/EncryptedEnvelope.ts';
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

test('v1 envelope interoperates with independent Node cipher APIs in both directions',async()=>{
 // These constants belong to the published wire format, not imported internals.
 const aad=Buffer.from('rem-oracle-encrypted-backup|1|PBKDF2-SHA256|600000|AES-256-GCM','utf8');
 const password='fictional Unicode passphrase — ngā whetū';
 const exported=JSON.parse(await encryptBackup(payload,password));
 const bytes=Buffer.from(exported.data,'base64');
 const externalKey=pbkdf2Sync(Buffer.from(password,'utf8'),Buffer.from(exported.salt,'base64'),600000,32,'sha256');
 try{
  const decipher=createDecipheriv('aes-256-gcm',externalKey,Buffer.from(exported.iv,'base64'),{authTagLength:16});
  decipher.setAAD(aad);decipher.setAuthTag(bytes.subarray(-16));
  assert.equal(Buffer.concat([decipher.update(bytes.subarray(0,-16)),decipher.final()]).toString('utf8'),payload);
 }finally{externalKey.fill(0);}
 // Fixed salt and IV are ONLY used for this fictional test vector.
 const salt=Buffer.from('000102030405060708090a0b0c0d0e0f','hex');
 const iv=Buffer.from('101112131415161718191a1b','hex');
 const fixtureKey=pbkdf2Sync(Buffer.from(password,'utf8'),salt,600000,32,'sha256');
 try{
  const cipher=createCipheriv('aes-256-gcm',fixtureKey,iv,{authTagLength:16});
  cipher.setAAD(aad);
  const ciphertext=Buffer.concat([cipher.update(payload,'utf8'),cipher.final(),cipher.getAuthTag()]);
  const fixture={format:'rem-oracle-encrypted-backup',version:1,kdf:'PBKDF2-SHA256',iterations:600000,cipher:'AES-256-GCM',salt:salt.toString('base64'),iv:iv.toString('base64'),data:ciphertext.toString('base64')};
  assert.equal(await decryptBackup(JSON.stringify(fixture),password),payload);
  for(const field of ['iv','salt','data']){
   const bad=Buffer.from(fixture[field],'base64');bad[bad.length-1]^=1;
   await assert.rejects(decryptBackup(JSON.stringify({...fixture,[field]:bad.toString('base64')}),password),/Unable to unlock/);
  }
 }finally{fixtureKey.fill(0);}
});

test('file selection checks envelope shape without claiming authentication',async()=>{
 const a=JSON.parse(await encryptBackup(payload,phrase));
 assert.doesNotThrow(()=>validateEncryptedEnvelope(JSON.stringify(a)));
 for(const patch of [{version:2},{iterations:1},{salt:'AA=='},{iv:'AA=='},{data:'!invalid'}])assert.throws(()=>validateEncryptedEnvelope(JSON.stringify({...a,...patch})));
 assert.throws(()=>validateEncryptedEnvelope(payload));
 const bytes=Buffer.from(a.data,'base64');bytes[0]^=1;
 const modified=JSON.stringify({...a,data:bytes.toString('base64')});
 assert.doesNotThrow(()=>validateEncryptedEnvelope(modified),'Shape validation is not authentication');
 await assert.rejects(decryptBackup(modified,phrase),/Unable to unlock/);
});
