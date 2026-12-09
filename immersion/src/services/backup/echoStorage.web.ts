const key='rem-oracle.vault-echo.v1';
export const echoStorage={
  supported:()=>typeof navigator!=='undefined'&&Boolean(navigator.locks)&&typeof localStorage!=='undefined',
  read:async()=>globalThis.localStorage.getItem(key),
  write:async(raw:string)=>{globalThis.localStorage.setItem(key,raw);},
  remove:async()=>{globalThis.localStorage.removeItem(key);},
};
export function withVaultEchoLock<T>(task:()=>Promise<T>):Promise<T>{
  return typeof navigator!=='undefined'&&navigator.locks
    ? navigator.locks.request('rem-oracle.vault-operation.v1',task)
    : task();
}
