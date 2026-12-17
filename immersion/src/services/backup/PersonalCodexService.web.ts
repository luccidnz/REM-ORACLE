import {decryptBackup,encryptBackup,encryptedBackupAvailable,validateEncryptedEnvelope} from './EncryptedEnvelope';
import {decodePersonalCodex,prepareLocalCodexUpdate} from '@/core/analysis/personalCodex';

const LOCAL_CODEX_KEY='rem-oracle.personal-codex.encrypted.v1';
let picking=false;
// Serialize cooperating tabs at the actual write boundary. Crypto runs outside
// the lock; a stale snapshot must be rejected after acquiring it.
async function withLocalWrite<T>(fn:()=>T):Promise<T>{
 const locks=typeof navigator!=='undefined'?navigator.locks:undefined;
 return locks?locks.request(LOCAL_CODEX_KEY,{mode:'exclusive'},fn):fn();
}
function localAvailable(){try{return encryptedBackupAvailable()&&typeof localStorage!=='undefined'&&typeof localStorage.getItem(LOCAL_CODEX_KEY)!=='undefined';}catch{return false;}}
async function sealVerified(raw:string,passphrase:string){
 decodePersonalCodex(raw);
 const sealed=await encryptBackup(raw,passphrase);
 if(await decryptBackup(sealed,passphrase)!==raw)throw Error('Encrypted codex verification failed.');
 return sealed;
}
export const PersonalCodexService={
 localAvailable,
 isPicking:()=>picking,
 hasLocal:()=>localAvailable()&&localStorage.getItem(LOCAL_CODEX_KEY)!==null,
 async storeLocal(raw:string,passphrase:string,maySave:()=>boolean=()=>true,replace=false){
  if(!localAvailable())throw Error('Local encrypted codex storage is unavailable.');
  const previous=localStorage.getItem(LOCAL_CODEX_KEY);
  const update=await prepareLocalCodexUpdate(raw,previous,passphrase,decryptBackup,replace);
  if(!maySave())throw Error('Codex save cancelled.');
  const sealed=await sealVerified(update.raw,passphrase);
  if(!maySave())throw Error('Codex save cancelled.');
  await withLocalWrite(()=>{
   if(!maySave())throw Error('Codex save cancelled.');
   if(localStorage.getItem(LOCAL_CODEX_KEY)!==previous)throw Error('Local codex changed during encryption. Reopen it before replacing.');
   // setItem is atomic on failure. Never restore an older snapshot after a
   // readback mismatch: another tab may already own the newer ciphertext.
   localStorage.setItem(LOCAL_CODEX_KEY,sealed);
   if(localStorage.getItem(LOCAL_CODEX_KEY)!==sealed)throw Error('Local codex changed during save. Reopen it to verify the current copy.');
  });
  return update.retained;
 },
 readLocal():string|null{
  if(!localAvailable())return null;
  const sealed=localStorage.getItem(LOCAL_CODEX_KEY);
  if(sealed!==null){if(sealed.length>2_500_000)throw Error('Personal codex is too large.');validateEncryptedEnvelope(sealed);}
  return sealed;
 },
 snapshotLocalForRemoval(){if(!localAvailable())throw Error('Local encrypted codex storage is unavailable.');return localStorage.getItem(LOCAL_CODEX_KEY);},
 async removeLocal(expected:string|null,mayRemove:()=>boolean=()=>true){
  if(!localAvailable())throw Error('Local encrypted codex storage is unavailable.');
  await withLocalWrite(()=>{
   if(!mayRemove())throw Error('Codex removal cancelled.');
   if(localStorage.getItem(LOCAL_CODEX_KEY)!==expected)throw Error('Local codex changed. Reopen before removing.');
   localStorage.removeItem(LOCAL_CODEX_KEY);
   if(localStorage.getItem(LOCAL_CODEX_KEY)!==null)throw Error('Local codex changed during removal. Reopen to verify.');
  });
 },
 available:encryptedBackupAvailable,
 async save(raw:string,passphrase:string,maySave:()=>boolean=()=>true){
  const sealed=await sealVerified(raw,passphrase);
  if(!maySave())throw Error('Codex export cancelled.');
  const uri=URL.createObjectURL(new Blob([sealed],{type:'application/json'}));
  const a=document.createElement('a');
  try{a.href=uri;a.download='rem-oracle-personal-codex-'+Date.now()+'.json';a.rel='noopener';document.body.appendChild(a);a.click();}
  finally{a.remove();window.setTimeout(()=>URL.revokeObjectURL(uri),1000);}
 },
 async pick():Promise<string|null>{
  if(picking)throw Error('A codex file picker is already open.');
  picking=true;
  return new Promise<string|null>((resolve,reject)=>{
   const input=document.createElement('input');input.type='file';input.accept='application/json,.json';input.style.display='none';document.body.appendChild(input);
   const cleanup=()=>input.remove();
   input.addEventListener('cancel',()=>{cleanup();resolve(null);},{once:true});
   input.addEventListener('change',async()=>{
    try{const f=input.files?.[0];if(!f){resolve(null);return;}if(f.size>2_500_000)throw Error('Personal codex is too large.');const sealed=await f.text();validateEncryptedEnvelope(sealed);resolve(sealed);}
    catch(e){reject(e);}finally{cleanup();}
   },{once:true});
   try{input.click();}catch(e){cleanup();reject(e);}
  }).finally(()=>{picking=false;});
 },
 async open(sealed:string,passphrase:string){const raw=await decryptBackup(sealed,passphrase);decodePersonalCodex(raw);return raw;},
};
