import Storage from 'expo-sqlite/kv-store';
const key='rem-oracle.universe.preferences.v1';
export const loadUniverse=()=>Storage.getItem(key);
export const saveUniverse=(value:string)=>Storage.setItem(key,value);
