import type { DreamRecord } from '@/core/models';
import { createBackupJson, importBackupJson, mergeBackupJson } from '@/services/backup/BackupCore';

function downloadJson(payload: string): string {
  const blob = new Blob([payload], { type: 'application/json' });
  const uri = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = uri;
  anchor.download = `rem-oracle-backup-${Date.now()}.json`;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(uri), 1_000);
  return uri;
}

export const BackupService = {
  async exportDreams(dreams: DreamRecord[]): Promise<string> {
    return downloadJson(createBackupJson(dreams));
  },

  importJson: importBackupJson,

  async pickAndImport(mayMutate:()=>boolean=()=>true):Promise<number|null>{
    const json=await pickJson();
    return json===null?null:importBackupJson(json,mayMutate);
  },
  async pickAndMerge(mayMutate:()=>boolean){
    const json=await pickJson();
    return json===null?null:mergeBackupJson(json,mayMutate);
  },
};

function pickJson():Promise<string|null>{
  return new Promise((resolve,reject)=>{
    const input=document.createElement('input');
    input.type='file';input.accept='application/json,.json,text/plain';input.style.display='none';
    document.body.appendChild(input);
    const cleanup=()=>input.remove();
    input.addEventListener('change',async()=>{
      try{
        const file=input.files?.[0];
        if(!file){resolve(null);return;}
        if(file.size>240_000_000)throw new Error('This backup is too large to import safely.');
        resolve(await file.text());
      }catch(error){reject(error);}finally{cleanup();}
    },{once:true});
    input.addEventListener('cancel',()=>{cleanup();resolve(null);},{once:true});
    try{input.click();}catch(error){cleanup();reject(error);}
  });
}
