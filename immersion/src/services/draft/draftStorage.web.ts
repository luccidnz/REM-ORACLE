const key='rem-oracle.private-draft.v1';
// localStorage writes synchronously, including the latest committed text before reload.
export async function loadDraft(){return globalThis.localStorage.getItem(key);}
export async function saveDraft(raw:string){const store=globalThis.localStorage;store.setItem(key,raw);if(store.getItem(key)!==raw)throw new Error('Draft recovery write could not be verified.');}
export async function clearDraft(){const store=globalThis.localStorage;store.removeItem(key);if(store.getItem(key)!==null)throw new Error('Draft recovery removal could not be verified.');}
