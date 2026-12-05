import Storage from 'expo-sqlite/kv-store';
const key='rem-oracle.private-draft.v1';
let tail:Promise<unknown>=Promise.resolve();
function enqueue<T>(fn:()=>Promise<T>):Promise<T>{const run=tail.catch(()=>undefined).then(fn);tail=run;return run;}
export const loadDraft=()=>enqueue(()=>Storage.getItem(key));
export const saveDraft=(raw:string)=>enqueue(()=>Storage.setItem(key,raw));
export const clearDraft=()=>enqueue(()=>Storage.removeItem(key));
