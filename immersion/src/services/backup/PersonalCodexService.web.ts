import {decryptBackup,encryptBackup,encryptedBackupAvailable,validateEncryptedEnvelope} from './EncryptedEnvelope';
import {decodePersonalCodex} from '@/core/analysis/personalCodex';

export const PersonalCodexService={
 available:encryptedBackupAvailable,
 async save(raw:string,passphrase:string,maySave:()=>boolean=()=>true){
  decodePersonalCodex(raw);
  const sealed=await encryptBackup(raw,passphrase);
  if(await decryptBackup(sealed,passphrase)!==raw)throw Error('Encrypted codex verification failed.');
  if(!maySave())throw Error('Codex export cancelled.');
  const uri=URL.createObjectURL(new Blob([sealed],{type:'application/json'}));
  const a=document.createElement('a');
  try{a.href=uri;a.download='rem-oracle-personal-codex-'+Date.now()+'.json';a.rel='noopener';document.body.appendChild(a);a.click();}
  finally{a.remove();window.setTimeout(()=>URL.revokeObjectURL(uri),1000);}
 },
 async pick():Promise<string|null>{
  return new Promise((resolve,reject)=>{
   const input=document.createElement('input');input.type='file';input.accept='application/json,.json';input.style.display='none';document.body.appendChild(input);
   const cleanup=()=>input.remove();
   input.addEventListener('cancel',()=>{cleanup();resolve(null);},{once:true});
   input.addEventListener('change',async()=>{
    try{const f=input.files?.[0];if(!f){resolve(null);return;}if(f.size>2_500_000)throw Error('Personal codex is too large.');const sealed=await f.text();validateEncryptedEnvelope(sealed);resolve(sealed);}
    catch(e){reject(e);}finally{cleanup();}
   },{once:true});
   try{input.click();}catch(e){cleanup();reject(e);}
  });
 },
 async open(sealed:string,passphrase:string){const raw=await decryptBackup(sealed,passphrase);decodePersonalCodex(raw);return raw;},
};
