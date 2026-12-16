import Storage from 'expo-sqlite/kv-store';
import {verifiedDraftStorage} from '@/core/map/verifiedDraftStorage';
const key='rem-oracle.private-draft.v1';
let tail:Promise<unknown>=Promise.resolve();
function enqueue<T>(fn:()=>Promise<T>):Promise<T>{const run=tail.catch(()=>undefined).then(fn);tail=run;return run;}
const verified=verifiedDraftStorage({read:()=>Storage.getItem(key),write:raw=>Storage.setItem(key,raw),remove:()=>Storage.removeItem(key)});
export const loadDraft=()=>enqueue(async()=>verified.read());
export const saveDraft=(raw:string)=>enqueue(()=>verified.write(raw));
export const clearDraft=()=>enqueue(()=>verified.remove());
