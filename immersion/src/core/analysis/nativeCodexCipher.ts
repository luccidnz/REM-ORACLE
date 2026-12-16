// Native-compatible portable codex envelope. Standard audited library primitives;
// no homemade cipher, no Math.random, no plaintext persistence. Same format/AAD
// as the existing browser Web Crypto envelope. The platform supplies secure RNG.
import {gcm} from '@noble/ciphers/aes';
import {pbkdf2Async} from '@noble/hashes/pbkdf2';
import {sha256} from '@noble/hashes/sha256';
import {decodePersonalCodex} from './personalCodex.js';
const FORMAT='rem-oracle-encrypted-backup',ITERATIONS=600_000,MAX=2_500_000;
const aadText=FORMAT+'|1|PBKDF2-SHA256|600000|AES-256-GCM';
const encoder=()=>new TextEncoder();
function base64(bytes:Uint8Array){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
function bytes(value:unknown,max:number){
 if(typeof value!=='string'||value.length%4!==0||value.length>Math.ceil(max/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw Error('Invalid encrypted codex.');
 const decoded=atob(value),out=Uint8Array.from(decoded,c=>c.charCodeAt(0));
 if(out.length>max||base64(out)!==value)throw Error('Invalid encrypted codex.');
 return out;
}
export function parseNativeCodexEnvelope(raw:string){
 if(typeof raw!=='string'||raw.length>MAX)throw Error('Encrypted codex is too large.');
 let obj;try{obj=JSON.parse(raw);}catch{throw Error('Invalid encrypted codex.');}
 if(!obj||obj.format!==FORMAT||obj.version!==1||obj.kdf!=='PBKDF2-SHA256'||obj.iterations!==ITERATIONS||obj.cipher!=='AES-256-GCM')throw Error('Unsupported encrypted codex format.');
 const salt=bytes(obj.salt,16),iv=bytes(obj.iv,12),data=bytes(obj.data,MAX);
 if(salt.length!==16||iv.length!==12||data.length<16)throw Error('Invalid encrypted codex.');
 return {salt,iv,data};
}
async function key(pass:string,salt:Uint8Array){
 if(typeof pass!=='string'||pass.length<16||pass.length>1024)throw Error('Use a unique passphrase of 16–1024 characters.');
 const p=encoder().encode(pass);
 try{return await pbkdf2Async(sha256,p,salt,{c:ITERATIONS,dkLen:32,asyncTick:8});}finally{p.fill(0);}
}
export async function sealNativeCodex(raw:string,pass:string,secureRandom:(size:number)=>Promise<Uint8Array>){
 decodePersonalCodex(raw);
 const plain=encoder().encode(raw);
 let secret:Uint8Array|undefined;
 try{
  const salt=await secureRandom(16),iv=await secureRandom(12);
  if(salt.length!==16||iv.length!==12)throw Error('Secure random source unavailable.');
  secret=await key(pass,salt);
  const encrypted=gcm(secret,iv,encoder().encode(aadText)).encrypt(plain);
  const sealed=JSON.stringify({format:FORMAT,version:1,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,cipher:'AES-256-GCM',salt:base64(salt),iv:base64(iv),data:base64(encrypted)});
  parseNativeCodexEnvelope(sealed);return sealed;
 }finally{plain.fill(0);secret?.fill(0);}
}
export async function unsealNativeCodex(sealed:string,pass:string){
 const {salt,iv,data}=parseNativeCodexEnvelope(sealed);
 const secret=await key(pass,salt);let plain:Uint8Array|undefined;
 try{
  try{plain=gcm(secret,iv,encoder().encode(aadText)).decrypt(data);}catch{throw Error('Unable to unlock codex. Check passphrase or file integrity.');}
  // Expo SDK 57 decoder implementations may not expose fatal UTF-8 semantics.
  // Authenticated bytes are decoded strictly by the built-in URI UTF-8 decoder.
  const parts=Array.from(plain,b=>'%'+b.toString(16).padStart(2,'0'));
  const raw=decodeURIComponent(parts.join(''));decodePersonalCodex(raw);return raw;
 }finally{secret.fill(0);plain?.fill(0);}
}
