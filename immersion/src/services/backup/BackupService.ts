import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {verifiedBackupExport} from '@/core/map/verifiedBackupExport';
import type { DreamRecord } from '@/core/models';
import { createBackupJson, importBackupJson, mergeBackupJson } from '@/services/backup/BackupCore';

export const BackupService = {
  encryptedAvailable:()=>false,
  async exportEncrypted(_dreams:DreamRecord[],_passphrase:string):Promise<string>{throw new Error('Encrypted backup is not yet available in the native app.');},
  async pickEncrypted():Promise<string|null>{throw new Error('Encrypted backup is not yet available in the native app.');},
  async mergeEncrypted(_sealed:string,_passphrase:string,_mayMutate:()=>boolean):Promise<Awaited<ReturnType<typeof mergeBackupJson>>>{throw new Error('Encrypted backup is not yet available in the native app.');},
  async exportDreams(dreams: DreamRecord[]): Promise<string> {
    const payload = createBackupJson(dreams);
    if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is unavailable. No temporary backup was created.');
    const directory = FileSystem.cacheDirectory;
    if (!directory) throw new Error('No writable cache directory is available.');
    const uri = `${directory}rem-oracle-backup-${Date.now()}.json`;
    await verifiedBackupExport(payload,{
      write:raw=>FileSystem.writeAsStringAsync(uri,raw,{encoding:FileSystem.EncodingType.UTF8}),
      read:()=>FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.UTF8}),
      share:()=>Sharing.shareAsync(uri,{mimeType:'application/json',dialogTitle:'Export private REM ORACLE backup'}),
      // Remove only our own failed temporary output; never touch a selected file or the vault.
      discardFailedOutput:()=>FileSystem.deleteAsync(uri,{idempotent:true}),
    });
    return uri;
  },

  importJson: importBackupJson,

  async pickAndImport(mayMutate:()=>boolean=()=>true): Promise<number | null> {
    const json=await pickJson();
    return json===null?null:importBackupJson(json,mayMutate);
  },
  async pickAndMerge(mayMutate:()=>boolean){
    const json=await pickJson();
    return json===null?null:mergeBackupJson(json,mayMutate);
  },
};

async function pickJson():Promise<string|null>{
  const result=await DocumentPicker.getDocumentAsync({type:['application/json','text/json','text/plain'],copyToCacheDirectory:true,multiple:false});
  if(result.canceled)return null;
  const asset=result.assets[0];
  if(!asset)throw new Error('The selected file could not be read.');
  if(typeof asset.size==='number'&&asset.size>240_000_000)throw new Error('This backup is too large to import safely.');
  return FileSystem.readAsStringAsync(asset.uri,{encoding:FileSystem.EncodingType.UTF8});
}
