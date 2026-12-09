import { DreamRepository } from '@/db/repositories/DreamRepository';
import { decodeBackupJson } from './BackupCodec';
export { createBackupJson, decodeBackupJson } from './BackupCodec';

export async function importBackupJson(json: string,mayMutate:()=>boolean=()=>true): Promise<number> {
  const dreams=decodeBackupJson(json);
  if(!mayMutate())throw new Error('Vault busy or unavailable; no replacement was started.');
  await DreamRepository.replaceAll(dreams);
  return dreams.length;
}

export async function mergeBackupJson(json:string,mayMutate:()=>boolean=()=>true){
  const dreams=decodeBackupJson(json);
  if(!mayMutate())throw new Error('Vault busy or unavailable; no recovery was started.');
  return DreamRepository.mergeMissing(dreams);
}
