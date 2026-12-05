const key='rem-oracle.universe.preferences.v1';
export async function loadUniverse(){return globalThis.localStorage.getItem(key);}
export async function saveUniverse(value:string){globalThis.localStorage.setItem(key,value);}
