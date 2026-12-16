import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto,randomBytes} from 'node:crypto';
import {sealNativeCodex,unsealNativeCodex,parseNativeCodexEnvelope} from '../.core-build/src/core/analysis/nativeCodexCipher.js';
import {encodePersonalCodex} from '../.core-build/src/core/analysis/personalCodex.js';
const pass='fictional long test passphrase 🌀';
const raw=encodePersonalCodex([{motifId:'water',note:'Whānau and awa 🌊'}]);
const aad=new TextEncoder().encode('rem-oracle-encrypted-backup|1|PBKDF2-SHA256|600000|AES-256-GCM');
const rng=async n=>new Uint8Array(randomBytes(n));
async function browserKey(salt){
 const base=await webcrypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 return webcrypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
test('native codex and browser Web Crypto share authenticated Unicode envelope',async()=>{
 const sealed=await sealNativeCodex(raw,pass,rng);
 const e=JSON.parse(sealed),{salt,iv,data}=parseNativeCodexEnvelope(sealed),key=await browserKey(salt);
 const decoded=await webcrypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,data);
 assert.equal(new TextDecoder().decode(decoded),raw);
 const freshIv=await rng(12),browserData=await webcrypto.subtle.encrypt({name:'AES-GCM',iv:freshIv,additionalData:aad,tagLength:128},key,new TextEncoder().encode(raw));
 const browserSealed=JSON.stringify({...e,iv:Buffer.from(freshIv).toString('base64'),data:Buffer.from(browserData).toString('base64')});
 assert.equal(await unsealNativeCodex(browserSealed,pass),raw);
 assert.ok(!sealed.includes('Whānau')&&!sealed.includes(pass));
 assert.notEqual(await sealNativeCodex(raw,pass,rng),sealed);
 await assert.rejects(unsealNativeCodex(sealed,'incorrect long passphrase'),/Unable to unlock/);
 const tampered=Buffer.from(e.data,'base64');tampered[0]^=1;
 await assert.rejects(unsealNativeCodex(JSON.stringify({...e,data:tampered.toString('base64')}),pass),/Unable to unlock/);
 assert.throws(()=>parseNativeCodexEnvelope(JSON.stringify({...e,iterations:1})),/Unsupported/);
 await assert.rejects(sealNativeCodex(raw,pass,async()=>new Uint8Array(0)),/Secure random/);
});
