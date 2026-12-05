const key='rem-oracle.private-draft.v1';
// localStorage writes synchronously, including the latest committed text before reload.
export async function loadDraft(){return globalThis.localStorage.getItem(key);}
export async function saveDraft(raw:string){globalThis.localStorage.setItem(key,raw);}
export async function clearDraft(){globalThis.localStorage.removeItem(key);}
