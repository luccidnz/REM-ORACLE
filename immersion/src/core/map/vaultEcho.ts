// Storage-independent checkpoint foundation. The caller owns opt-in,
// validated serialization, retention, and explicit deletion semantics.
export type VaultEchoEnvelope={version:1;capturedAt:string;recordCount:number;payload:string};
export type VaultEchoStorage={read:()=>Promise<string|null>;write:(value:string)=>Promise<void>;remove:()=>Promise<void>};
export function decodeVaultEcho(raw:string):VaultEchoEnvelope{
  const value:unknown=JSON.parse(raw);
  if(!value||typeof value!=='object')throw new Error('Invalid recovery checkpoint');
  const v=value as Partial<VaultEchoEnvelope>;
  if(v.version!==1||typeof v.capturedAt!=='string'||!Number.isFinite(Date.parse(v.capturedAt))||
    typeof v.recordCount!=='number'||!Number.isSafeInteger(v.recordCount)||v.recordCount<1||
    typeof v.payload!=='string'||!v.payload.trim())throw new Error('Invalid recovery checkpoint');
  return {version:1,capturedAt:v.capturedAt,recordCount:v.recordCount,payload:v.payload};
}
// Never overwrite a good checkpoint with an empty read, an unverified read,
// or a snapshot from an earlier operation. No automatic restore.
export function createVaultEcho(storage:VaultEchoStorage){
  let tail:Promise<unknown>=Promise.resolve();
  function serial<T>(fn:()=>Promise<T>):Promise<T>{
    const run=tail.then(fn,fn);tail=run.then(()=>undefined,()=>undefined);return run;
  }
  return {
    inspect:()=>serial(async()=>{const raw=await storage.read();if(raw===null)return null;const {capturedAt,recordCount}=decodeVaultEcho(raw);return {capturedAt,recordCount};}),
    checkpoint:(next:VaultEchoEnvelope,verified:boolean)=>serial(async()=>{
      if(!verified||next.recordCount===0)return false;
      const encoded=JSON.stringify(decodeVaultEcho(JSON.stringify(next)));
      const previous=await storage.read();
      if(previous!==null&&Date.parse(decodeVaultEcho(previous).capturedAt)>Date.parse(next.capturedAt))return false;
      // Atomic replacement is a requirement of the platform adapter.
      await storage.write(encoded);
      if(await storage.read()!==encoded)throw new Error('Recovery checkpoint readback failed');
      return true;
    }),
    // The explicit privacy-erasure path must clear the checkpoint as well.
    erase:()=>serial(async()=>{await storage.remove();if(await storage.read()!==null)throw new Error('Recovery checkpoint erasure could not be verified');}),
  };
}
