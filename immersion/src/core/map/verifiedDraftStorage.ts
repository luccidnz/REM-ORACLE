// Same existing draft key and encoding. Verify exact readback before reporting
// success. The caller serialises native operations; web uses synchronous IO.
export type DraftStorageAdapter={read:()=>string|null|Promise<string|null>;write:(raw:string)=>void|Promise<void>;remove:()=>void|Promise<void>};
export function verifiedDraftStorage(storage:DraftStorageAdapter){
 return {
  read:()=>storage.read(),
  async write(raw:string){await storage.write(raw);if(await storage.read()!==raw)throw new Error('Draft recovery write could not be verified.');},
  async remove(){await storage.remove();if(await storage.read()!==null)throw new Error('Draft recovery removal could not be verified.');}
 };
}
