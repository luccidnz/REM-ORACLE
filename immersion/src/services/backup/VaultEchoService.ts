import type { DreamRecord } from '@/core/models';
import { hasUnrelatedMissingCheckpointRecords,checkpointCoverage } from '@/core/map/vaultIntegrity';
import { createVaultEcho, decodeVaultEcho } from '@/core/map/vaultEcho';
import { createBackupJson, decodeBackupJson } from './BackupCodec';
import { echoStorage } from './echoStorage';

// One atomic storage value contains consent and the current checkpoint. No
// network, background timers, hidden history, or automatic restoration.
type EchoState={version:1;enabled:true;checkpoint:string|null};
const LIMIT=1_000_000;
let warning:string|null=null;
async function readState():Promise<EchoState|null>{
  const raw=await echoStorage.read();
  if(raw===null)return null;
  const state=JSON.parse(raw) as Partial<EchoState>|null;
  if(!state||state.version!==1||state.enabled!==true||(state.checkpoint!==null&&typeof state.checkpoint!=='string'))throw new Error('Recovery checkpoint settings are unreadable.');
  return {version:1,enabled:true,checkpoint:state.checkpoint};
}
async function writeState(state:EchoState){
  const raw=JSON.stringify(state);
  if(raw.length>LIMIT)throw new Error('Recovery checkpoint exceeds the local snapshot limit.');
  await echoStorage.write(raw);
  if(await echoStorage.read()!==raw)throw new Error('Recovery checkpoint write could not be verified.');
}
async function eraseState(){
  await echoStorage.remove();
  if(await echoStorage.read()!==null)throw new Error('Recovery checkpoint erasure could not be verified.');
}
const echo=createVaultEcho({
  read:async()=> (await readState())?.checkpoint??null,
  write:async(checkpoint)=>{const state=await readState();if(!state)throw new Error('Recovery checkpoints are disabled.');await writeState({...state,checkpoint});},
  remove:async()=>{const state=await readState();if(state)await writeState({...state,checkpoint:null});},
});
function verifiedRecords(raw:string){
  const snapshot=decodeVaultEcho(raw);
  const records=decodeBackupJson(snapshot.payload);
  if(records.length!==snapshot.recordCount)throw new Error('Recovery checkpoint record count is invalid.');
  return records;
}
// All service calls must run under the repository's serialized operation lock.
export const VaultEchoService={
  noteReadFailure(){warning='Recovery checkpoint could not be refreshed because the vault read was not verified.';},
  async status(currentIds?:readonly string[]){
    try{
      if(!echoStorage.supported())return {enabled:false,available:false,checkpoint:null,coverage:null,warning:'Recovery checkpoints are unavailable on this platform.'};
      const state=await readState();
      const records=state?.checkpoint?verifiedRecords(state.checkpoint):null;
      const coverage=records&&currentIds?checkpointCoverage(currentIds,records):null;
      return {enabled:Boolean(state),available:true,checkpoint:await echo.inspect(),coverage,warning};
    }catch{return {enabled:false,available:false,checkpoint:null,coverage:null,warning:'Recovery checkpoint status could not be verified. Keep an external backup.'};}
  },
  async enable(){
    if(!echoStorage.supported())throw new Error('Recovery checkpoints require supported local storage and browser locking.');
    if(!(await readState()))await writeState({version:1,enabled:true,checkpoint:null});
    warning=null;
  },
  async disable(){await eraseState();warning=null;},
  async capture(records:DreamRecord[]){
    try{
      if(!echoStorage.supported())return;
      const state=await readState();
      if(!state)return;
      if(state.checkpoint){
        const currentIds=new Set(records.map(d=>d.id));
        if(verifiedRecords(state.checkpoint).some(d=>!currentIds.has(d.id))){
          warning='A previous checkpoint contains missing records. It has been preserved instead of overwritten.';return;
        }
      }
      if(!records.length)return;
      const payload=createBackupJson(records);
      const saved=await echo.checkpoint({version:1,capturedAt:new Date().toISOString(),recordCount:records.length,payload},true);
      warning=saved?null:'Recovery checkpoint was not updated.';
    }catch{warning='Recovery checkpoint could not be updated. Your journal and external backup options are separate.';}
  },
  async guardSingleDeletion(current:DreamRecord[],id:string){
    // Fail closed if an existing checkpoint cannot be decoded. Explicit
    // checkpoint disable remains available as a separate privacy decision.
    const state=await readState();
    if(state?.checkpoint&&hasUnrelatedMissingCheckpointRecords(current,verifiedRecords(state.checkpoint),id)){
      warning='Recovery checkpoint contains other missing dreams. Recover them before deleting an entry.';
      throw new Error(warning);
    }
  },
  // Invalidate BEFORE a deliberate delete/replacement. A failure blocks the
  // destructive operation rather than retaining a hidden copy of deleted text.
  async invalidate(){
    const raw=await echoStorage.read();
    if(raw===null)return;
    let state:EchoState|null;
    try{state=await readState();}catch{await eraseState();warning=null;return;}
    if(state?.checkpoint!==null)await echo.erase();
    warning=null;
  },
  async records(){
    if(!echoStorage.supported())throw new Error('Recovery checkpoint access is unavailable.');
    const state=await readState();
    return state?.checkpoint?verifiedRecords(state.checkpoint):null;
  },
};
