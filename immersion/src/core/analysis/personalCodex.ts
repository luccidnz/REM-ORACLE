import {PERSONAL_NOTE_LIMIT,type PersonalAssociation} from './personalSymbolism.js';

export const CODEX_FORMAT='rem-oracle-personal-codex';
export const CODEX_LIMIT=256;
const idPattern=/^[a-z0-9][a-z0-9-]{0,119}$/;
function validate(input:unknown):PersonalAssociation[]{
 if(!Array.isArray(input)||input.length>CODEX_LIMIT)throw Error('Invalid personal codex notes.');
 const seen=new Set<string>();
 return input.map(value=>{
  if(!value||typeof value!=='object'||typeof value.motifId!=='string'||!idPattern.test(value.motifId)||typeof value.note!=='string'||!value.note.trim()||value.note.length>PERSONAL_NOTE_LIMIT||seen.has(value.motifId))throw Error('Invalid or duplicate personal association.');
  seen.add(value.motifId);
  return {motifId:value.motifId,note:value.note};
 });
}
// Deliberately separate from dream backups. No dream IDs, dream text, device
// metadata or inferred meanings are included in this user-authored document.
export function encodePersonalCodex(notes:readonly PersonalAssociation[]):string{
 const clean=validate(notes.filter(n=>n.note.trim()));
 return JSON.stringify({format:CODEX_FORMAT,version:1,notes:clean});
}
export function decodePersonalCodex(raw:string):PersonalAssociation[]{
 if(typeof raw!=='string'||raw.length>400000)throw Error('Personal codex is too large.');
 let obj;try{obj=JSON.parse(raw);}catch{throw Error('Invalid personal codex.');}
 if(!obj||obj.format!==CODEX_FORMAT||obj.version!==1)throw Error('Unsupported personal codex format.');
 return validate(obj.notes);
}
export function mergePersonalCodex(current:readonly PersonalAssociation[],incoming:readonly PersonalAssociation[]){
 const safeCurrent=validate(current.filter(n=>n.note.trim())),safeIncoming=validate(incoming);
 const byId=new Map(safeCurrent.map(n=>[n.motifId,n]));
 let added=0,skipped=0;
 for(const n of safeIncoming){if(byId.has(n.motifId)){skipped++;continue;}byId.set(n.motifId,n);added++;}
 const notes=validate([...byId.values()]);
 return {notes,added,skipped};
}

// Authenticated, non-destructive local updates. A partial reading must not
// silently discard symbols from other dreams. Replacement is an explicit mode.
export async function prepareLocalCodexUpdate(raw:string,previous:string|null,passphrase:string,unlock:(sealed:string,passphrase:string)=>Promise<string>,replace=false){
 const current=decodePersonalCodex(raw);
 if(previous===null)return {raw:encodePersonalCodex(current),retained:0};
 const saved=decodePersonalCodex(await unlock(previous,passphrase));
 if(replace)return {raw:encodePersonalCodex(current),retained:0};
 const merged=mergePersonalCodex(current,saved);
 return {raw:encodePersonalCodex(merged.notes),retained:merged.added};
}
