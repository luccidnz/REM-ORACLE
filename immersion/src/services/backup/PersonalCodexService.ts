import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {prepareLocalCodexUpdate} from '@/core/analysis/personalCodex';
import {parseNativeCodexEnvelope,sealNativeCodex,unsealNativeCodex} from '@/core/analysis/nativeCodexCipher';

let db:SQLite.SQLiteDatabase|undefined;
let picking=false;
const MAX=2_500_000;
function available(){return typeof TextEncoder==='function'&&typeof btoa==='function'&&typeof atob==='function'&&typeof Crypto.getRandomBytesAsync==='function';}
// Separate database, never the dream vault or its recovery checkpoint.
function storage(){
 if(!available())throw Error('Encrypted codex is unavailable on this device.');
 if(!db){const next=SQLite.openDatabaseSync('rem-oracle-personal-codex.db');
  try{next.execSync('CREATE TABLE IF NOT EXISTS sealed_codex (id INTEGER PRIMARY KEY CHECK(id=1), envelope TEXT NOT NULL)');db=next;}
  catch(e){next.closeSync();throw e;}
 }
 return db;
}
function read(database=storage()){return database.getFirstSync<{envelope:string}>('SELECT envelope FROM sealed_codex WHERE id=1')?.envelope??null;}
async function verified(raw:string,pass:string){
 const sealed=await sealNativeCodex(raw,pass,Crypto.getRandomBytesAsync);
 if(await unsealNativeCodex(sealed,pass)!==raw)throw Error('Encrypted codex verification failed.');
 return sealed;
}
export const PersonalCodexService={
 available,localAvailable:()=>{try{storage();return true;}catch{return false;}},isPicking:()=>picking,
 hasLocal:()=>available()&&read()!==null,
 readLocal():string|null{const sealed=read();if(sealed!==null)parseNativeCodexEnvelope(sealed);return sealed;},
 async storeLocal(raw:string,passphrase:string,maySave:()=>boolean=()=>true,replace=false){
  const database=storage(),previous=read(database);
  const update=await prepareLocalCodexUpdate(raw,previous,passphrase,unsealNativeCodex,replace);
  if(!maySave())throw Error('Codex save cancelled.');
  const sealed=await verified(update.raw,passphrase);
  if(!maySave())throw Error('Codex save cancelled.');
  database.withTransactionSync(()=>{
   if(read(database)!==previous)throw Error('Local codex changed during encryption. Reopen it first.');
   database.runSync('INSERT INTO sealed_codex(id,envelope) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET envelope=excluded.envelope',sealed);
   if(read(database)!==sealed)throw Error('Local codex readback failed.');
  });
  return update.retained;
 },
 snapshotLocalForRemoval(){return read();},
 removeLocal(expected:string|null,mayRemove:()=>boolean=()=>true){
  const database=storage();database.withTransactionSync(()=>{
   if(!mayRemove())throw Error('Codex removal cancelled.');
   if(read(database)!==expected)throw Error('Local codex changed. Reopen before removing.');
   database.runSync('DELETE FROM sealed_codex WHERE id=1');
   if(read(database)!==null)throw Error('Could not remove local codex.');
  });
 },
 async save(raw:string,passphrase:string,maySave:()=>boolean=()=>true){
  if(!await Sharing.isAvailableAsync()||!FileSystem.cacheDirectory)throw Error('Encrypted file sharing is unavailable.');
  const sealed=await verified(raw,passphrase);
  if(!maySave())throw Error('Codex export cancelled.');
  const uri=FileSystem.cacheDirectory+'rem-oracle-personal-codex-'+Date.now()+'-'+Crypto.randomUUID()+'.json';
  try{
   await FileSystem.writeAsStringAsync(uri,sealed,{encoding:FileSystem.EncodingType.UTF8});
   if(await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.UTF8})!==sealed)throw Error('Encrypted file readback failed.');
   if(!maySave())throw Error('Codex export cancelled.');
   await Sharing.shareAsync(uri,{mimeType:'application/json',dialogTitle:'Export encrypted personal codex'});
   // The receiving Android app may still need its content URI after sharing
   // returns. Retain only this encrypted cache file for OS cache eviction.
  }catch(error){await FileSystem.deleteAsync(uri,{idempotent:true}).catch(()=>{});throw error;}
 },
 async pick():Promise<string|null>{
  if(picking)throw Error('A codex file picker is already open.');
  picking=true;
  try{
   const result=await DocumentPicker.getDocumentAsync({type:['application/json','text/json','text/plain'],copyToCacheDirectory:true,multiple:false});
   if(result.canceled)return null;
   const asset=result.assets[0];if(!asset)throw Error('No codex file selected.');
   // Only discard Expo's own temporary picker copy, never the original
   // selected document or any unrelated app cache path.
   const prefix=FileSystem.cacheDirectory?FileSystem.cacheDirectory+'DocumentPicker/':null;
   const leaf=prefix&&asset.uri.startsWith(prefix)?asset.uri.slice(prefix.length):'';
   const ownPickerCopy=Boolean(leaf&&/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(leaf));
   try{
    if(typeof asset.size==='number'&&asset.size>MAX)throw Error('Personal codex is too large.');
    const info=await FileSystem.getInfoAsync(asset.uri);if(!info.exists||info.isDirectory||info.size>MAX)throw Error('Personal codex is too large or unavailable.');
    const sealed=await FileSystem.readAsStringAsync(asset.uri,{encoding:FileSystem.EncodingType.UTF8});parseNativeCodexEnvelope(sealed);return sealed;
   }finally{if(ownPickerCopy)await FileSystem.deleteAsync(asset.uri,{idempotent:true}).catch(()=>{});}
  }finally{picking=false;}
 },
 open:unsealNativeCodex,
};
