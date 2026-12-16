// Native encryption is not yet verified; never fall back to plaintext.
export const PersonalCodexService={
 available:()=>false,
 localAvailable:()=>false,
 hasLocal:()=>false,
 async storeLocal(_raw:string,_passphrase:string,_maySave:()=>boolean=()=>true):Promise<void>{throw Error('Encrypted local codex is unavailable on this platform.');},
 readLocal():string|null{return null;},
 removeLocal():void{throw Error('Encrypted local codex is unavailable on this platform.');},
 async save(_raw:string,_passphrase:string,_maySave:()=>boolean=()=>true):Promise<void>{throw Error('Encrypted personal codex is unavailable on this platform.');},
 async pick():Promise<string|null>{throw Error('Encrypted personal codex is unavailable on this platform.');},
 async open(_sealed:string,_passphrase:string):Promise<string>{throw Error('Encrypted personal codex is unavailable on this platform.');},
};
