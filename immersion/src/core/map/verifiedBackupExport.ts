// Share only after exact temporary-file readback. A successful share request
// is not evidence of a durable external copy, and no vault mutation occurs.
export type BackupExportAdapter={write:(payload:string)=>Promise<void>;read:()=>Promise<string>;share:()=>Promise<void>;discardFailedOutput:()=>Promise<void>};
export async function verifiedBackupExport(payload:string,adapter:BackupExportAdapter){
 try{
  await adapter.write(payload);
  if(await adapter.read()!==payload)throw new Error('The temporary backup could not be verified. No export was requested.');
  await adapter.share();
 }catch(error){
  try{await adapter.discardFailedOutput();}catch{/* retain original failure */}
  throw error;
 }
 return {temporaryVerified:true as const,externalCopyConfirmed:false as const};
}
