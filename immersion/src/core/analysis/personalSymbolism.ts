import type { MatchedMeaning } from './dreamMeanings.js';

export const PERSONAL_NOTE_LIMIT=400;
export type PersonalAssociation={motifId:string;note:string};
export type PersonalReflection={motifId:string;title:string;association:string;question:string};
// Session-only user-authored material. Never infer personal history from a note,
// persist it in the vault, or replace the user's words with a generated claim.
export function personalReflections(matches:readonly MatchedMeaning[],associations:readonly PersonalAssociation[]):PersonalReflection[]{
 const known=new Map(matches.map(m=>[m.entry.id,m.entry]));
 const notes=new Map<string,string>();
 for(const a of associations){
  if(!known.has(a.motifId))continue;
  const note=a.note.trim().slice(0,PERSONAL_NOTE_LIMIT);
  if(note)notes.set(a.motifId,note);else notes.delete(a.motifId);
 }
 return matches.flatMap(m=>{
  const note=notes.get(m.entry.id);
  if(!note)return [];
  return [{motifId:m.entry.id,title:m.entry.title,association:note,question:'How does your own association with '+m.entry.title.toLowerCase()+' change which of the possible interpretations feels relevant?'}];
 });
}
