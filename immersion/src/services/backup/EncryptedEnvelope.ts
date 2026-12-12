// Browser Web Crypto only. No network, persistent passphrase, or plaintext fallback.
const FORMAT='rem-oracle-encrypted-backup';
const ITERATIONS=600_000;
const MAX_BYTES=32_000_000;
const MAX_ENVELOPE=43_000_000;
const encoder=new TextEncoder();
function available(){return typeof globalThis.crypto!=='undefined'&&!!globalThis.crypto.subtle&&typeof globalThis.crypto.getRandomValues==='function';}
export const encryptedBackupAvailable=available;
function encode(bytes:Uint8Array){let out='';for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out);}
function decode(value:unknown,max:number):Uint8Array<ArrayBuffer>{
 if(typeof value!=='string'||value.length>Math.ceil(max/3)*4||value.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw new Error('Invalid encrypted backup.');
 const raw=atob(value),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 if(bytes.length>max||encode(bytes)!==value)throw new Error('Invalid encrypted backup.');
 return bytes;
}
function passwordBytes(passphrase:string){if(typeof passphrase!=='string'||passphrase.length<16||passphrase.length>1024)throw new Error('Use a unique passphrase of at least 16 characters (maximum 1024).');return encoder.encode(passphrase);}
async function key(passphrase:string,salt:Uint8Array<ArrayBuffer>){
 if(!available())throw new Error('Encrypted backups are unavailable in this browser.');
 const bytes=passwordBytes(passphrase);
 try{const base=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);return await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}finally{bytes.fill(0);}
}
const aad=encoder.encode(FORMAT+'|1|PBKDF2-SHA256|600000|AES-256-GCM');
export async function encryptBackup(payload:string,passphrase:string):Promise<string>{
 if(!available())throw new Error('Encrypted backups are unavailable in this browser.');
 if(payload.length>MAX_BYTES)throw new Error('Vault exceeds the encrypted export size limit.');
 const plain=encoder.encode(payload);
 try{
  if(plain.length>MAX_BYTES)throw new Error('Vault exceeds the encrypted export size limit.');
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const secret=await key(passphrase,salt);
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},secret,plain);
  return JSON.stringify({format:FORMAT,version:1,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,cipher:'AES-256-GCM',salt:encode(salt),iv:encode(iv),data:encode(new Uint8Array(data))});
 }finally{plain.fill(0);}
}
function parseEnvelope(envelope:string){
 if(envelope.length>MAX_ENVELOPE)throw new Error('Encrypted backup is too large.');
 let value;
 try{value=JSON.parse(envelope);}catch{throw new Error('Not a valid encrypted REM ORACLE backup.');}
 if(!value||value.format!==FORMAT||value.version!==1||value.kdf!=='PBKDF2-SHA256'||value.iterations!==ITERATIONS||value.cipher!=='AES-256-GCM')throw new Error('Unsupported encrypted backup format.');
 const salt=decode(value.salt,16),iv=decode(value.iv,12),data=decode(value.data,MAX_BYTES+16);
 if(salt.length!==16||iv.length!==12||data.length<16)throw new Error('Invalid encrypted backup.');
 return {salt,iv,data};
}
// Structure only. Authentication still requires the passphrase and GCM tag.
export function validateEncryptedEnvelope(envelope:string):void{parseEnvelope(envelope);}
export async function decryptBackup(envelope:string,passphrase:string):Promise<string>{
 if(!available())throw new Error('Encrypted backups are unavailable in this browser.');
 const {salt,iv,data}=parseEnvelope(envelope);
 const secret=await key(passphrase,salt);
 let plaintext:ArrayBuffer;
 try{plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},secret,data);}catch{throw new Error('Unable to unlock backup. Check your passphrase or file integrity.');}
 const bytes=new Uint8Array(plaintext);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}finally{bytes.fill(0);}
}
