import Storage from 'expo-sqlite/kv-store';
const key='rem-oracle.vault-echo.v1';
export const echoStorage={
  supported:()=>true,
  read:()=>Storage.getItem(key),
  write:(raw:string)=>Storage.setItem(key,raw),
  remove:()=>Storage.removeItem(key),
};
export function withVaultEchoLock<T>(task:()=>Promise<T>):Promise<T>{return task();}
